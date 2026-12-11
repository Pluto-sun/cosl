<template>
 <el-dialog :model-value="true" :title="`发起审批 · ${template.name}（V${template.version}）`" width="700px" :close-on-click-modal="false" draggable @close="$emit('close')">
  <div class="df-form-meta">
   <span>动态渲染自客户零代码平台表单：<strong>{{formSchema?.formName || template.formName}}</strong></span>
   <el-tag size="small" type="primary" effect="plain">formId: {{template.formId}}</el-tag>
   <el-tag v-if="sourceFormDataId" size="small" type="warning" effect="plain">回填来源: {{sourceFormDataId}}</el-tag>
  </div>

  <el-form label-position="top" class="df-form">
   <el-form-item v-for="f in formFields" :key="f.key" :required="f.required">
    <template #label>
     <span>{{f.label}}</span>
     <el-tag v-if="f.conditionEligible" size="small" type="success" effect="plain" style="margin-left:6px">条件路由字段（必填金额/单选）</el-tag>
    </template>

    <el-input v-if="f.type==='text'" v-model="values[f.key]" :placeholder="f.placeholder||'请输入内容'"/>
    <el-input v-else-if="f.type==='textarea'" v-model="values[f.key]" type="textarea" :rows="3" :placeholder="f.placeholder||'请输入详细说明'"/>
    <div v-else-if="f.type==='number'" class="df-num">
     <el-input-number v-model="values[f.key]" :min="0" :precision="2" :controls="false" :placeholder="f.placeholder||'请输入数值'" style="width:240px"/>
     <span v-if="f.unit" class="df-unit">{{f.unit}}</span>
    </div>
    <el-date-picker v-else-if="f.type==='date'" v-model="values[f.key]" type="date" value-format="YYYY-MM-DD" :placeholder="f.placeholder||'请选择日期'" style="width:100%"/>
    <el-date-picker v-else-if="f.type==='daterange'" v-model="values[f.key]" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期" style="width:100%"/>
    <el-select v-else-if="f.type==='select'" v-model="values[f.key]" :placeholder="f.placeholder||'请选择'" style="width:100%">
     <el-option v-for="o in (f.options||[])" :key="o" :label="o" :value="o"/>
    </el-select>
    <el-checkbox-group v-else-if="f.type==='checkbox'" v-model="values[f.key]">
     <el-checkbox v-for="o in (f.options||[])" :key="o" :value="o">{{o}}</el-checkbox>
    </el-checkbox-group>
    <el-select v-else-if="f.type==='user'" v-model="values[f.key]" clearable :placeholder="f.placeholder||'请选择人员'" style="width:100%">
     <el-option v-for="u in DEMO_USERS" :key="u.id" :label="u.name + ' · ' + u.dept" :value="u.name"/>
    </el-select>
    <el-select v-else-if="f.type==='dept'" v-model="values[f.key]" :placeholder="f.placeholder||'请选择部门'" style="width:100%">
     <el-option v-for="d in DEMO_DEPTS" :key="d" :label="d" :value="d"/>
    </el-select>
    <div v-else-if="f.type==='attachment'" class="df-att">
     <el-button size="small" @click="addMockFile(f.key)">添加模拟附件</el-button>
     <span class="df-att-tip">{{f.tip||'复用平台文件服务'}}</span>
     <div v-if="values[f.key]?.length" class="df-att-list">
      <el-tag v-for="(fn, idx) in values[f.key]" :key="idx" closable size="small" @close="values[f.key].splice(idx, 1)">{{fn}}</el-tag>
     </div>
    </div>
   </el-form-item>
  </el-form>

  <!-- 实时匹配审批流程预览 -->
  <div class="df-flow-preview">
   <div class="df-flow-head">实时匹配审批路径（随必填金额 / 单选字段动态计算）</div>
   <div class="df-flow-chain">
    <div class="df-step-chip is-start">
     <div class="df-step-title">发起人</div>
     <div class="df-step-actor">{{me.name}}</div>
    </div>
    <template v-for="(s, idx) in previewSteps" :key="idx">
     <span class="df-arrow">→</span>
     <div class="df-step-chip" :class="s.type==='CC' ? 'is-cc' : 'is-app'">
      <div class="df-step-title">{{s.title}}</div>
      <div class="df-step-actor">
       {{s.actors.map(a => a.name).join('、')}}
       <span v-if="s.type==='APPROVER' && s.actors.length>1">（{{s.multiMode==='AND'?'会签':'或签'}}）</span>
      </div>
     </div>
    </template>
   </div>
   <div class="df-submit-note">
    两步提交契约：① 先调用客户零代码平台保存表单数据生成 <code>formDataId</code> → ② 再调用轻审批发起接口仅绑定 <code>formId + formDataId</code>（不存表单快照）。
   </div>
  </div>

  <template #footer>
   <el-button @click="$emit('close')">取消</el-button>
   <el-button type="primary" @click="submit">提交审批</el-button>
  </template>
 </el-dialog>
</template>
<script setup>
import {computed, reactive} from 'vue'
import {ElMessage} from 'element-plus'
import {
  DEMO_DEPTS,
  DEMO_USERS,
  currentUser,
  getLowCodeFormSchema,
  launchApprovalTwoStep,
  resolveFlowSteps,
} from '../approval-store'

const props = defineProps({
  template: {type: Object, required: true},
  initialValues: {type: Object, default: null},
  copiedFromInstanceId: {type: String, default: null},
  sourceFormDataId: {type: String, default: ''},
})
const emit = defineEmits(['close', 'submitted'])

const me = computed(() => currentUser())
const formSchema = computed(() => getLowCodeFormSchema(props.template.formId))
const formFields = computed(() => formSchema.value?.fields || [])
const values = reactive({})

for (const f of formFields.value) {
  if (props.initialValues && props.initialValues[f.key] !== undefined) {
    values[f.key] = JSON.parse(JSON.stringify(props.initialValues[f.key]))
  } else if (f.type === 'checkbox' || f.type === 'attachment') {
    values[f.key] = []
  } else if (f.type === 'number') {
    values[f.key] = undefined
  } else if (f.type === 'dept') {
    values[f.key] = me.value.dept
  } else {
    values[f.key] = ''
  }
}

const previewSteps = computed(() => resolveFlowSteps(props.template.flowTree, values, me.value))

function addMockFile(key) {
  if (!Array.isArray(values[key])) values[key] = []
  values[key].push(`附件材料_${values[key].length + 1}.pdf`)
}

function submit() {
  for (const f of formFields.value) {
    if (!f.required) continue
    const v = values[f.key]
    const empty = v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)
    if (empty) {
      return ElMessage.warning(`请填写必填项「${f.label}」`)
    }
  }
  try {
    const inst = launchApprovalTwoStep(props.template.id, values, props.copiedFromInstanceId || null)
    ElMessage.success(`已保存零代码数据 ${inst.formDataId}，审批单 ${inst.id} 已发起`)
    emit('submitted', inst)
  } catch (e) {
    ElMessage.error(e.message || '提交审批失败')
  }
}
</script>
<style scoped>
.df-form-meta{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:8px 12px;margin-bottom:12px;background:#f4f8fc;border:1px solid #d6e6f5;border-radius:6px;font-size:12px;color:#303133}
.df-form{max-height:48vh;overflow:auto;padding-right:6px}
.df-num{display:flex;align-items:center;gap:8px}
.df-unit{color:#606266;font-size:13px}
.df-att{display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.df-att-tip{font-size:12px;color:#909399}
.df-att-list{display:flex;flex-wrap:wrap;gap:6px}
.df-flow-preview{margin-top:12px;padding:12px 14px;background:#f4f8fc;border:1px solid #d6e6f5;border-radius:6px}
.df-flow-head{font-size:12px;font-weight:600;color:#065798;margin-bottom:8px}
.df-flow-chain{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.df-step-chip{padding:6px 10px;border-radius:6px;background:#fff;border:1px solid #dcdfe6;min-width:110px}
.df-step-chip.is-start{border-color:#065798}
.df-step-chip.is-app{border-color:#e67e22}
.df-step-chip.is-cc{border-color:#2e86de}
.df-step-title{font-size:12px;font-weight:600;color:#1f2d3d}
.df-step-actor{font-size:11px;color:#606266;margin-top:2px}
.df-arrow{color:#909399;font-weight:700}
.df-submit-note{margin-top:8px;font-size:11px;color:#606266}
.df-submit-note code{color:#065798;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
</style>
