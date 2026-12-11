<template>
 <div class="td-overlay">
  <header class="td-header">
   <div class="td-left">
    <el-button link @click="$emit('close')">← 返回列表</el-button>
    <span class="td-sep">|</span>
    <strong class="td-name">{{draft.name || '未命名模板'}}</strong>
    <el-tag size="small" type="info">V{{draft.version}}</el-tag>
    <el-tag v-if="draft.formId" size="small" type="primary" effect="plain">表单: {{draft.formId}}</el-tag>
   </div>
   <nav class="td-steps" aria-label="设计器步骤">
    <button type="button" :class="{active: step===1}" @click="step=1"><span>1</span>基础设置</button>
    <button type="button" :class="{active: step===2}" @click="step=2"><span>2</span>绑定零代码表单</button>
    <button type="button" :class="{active: step===3}" @click="step=3"><span>3</span>流程设计</button>
   </nav>
   <div class="td-right">
    <el-button size="small" @click="openCompilePreview">预览 Flowable 编译结构</el-button>
    <el-button v-if="canEdit" size="small" @click="handleSave(false)">保存草稿</el-button>
    <el-button v-if="canPublish" type="primary" size="small" @click="handleSave(true)">发布上线</el-button>
   </div>
  </header>

  <main class="td-body">
   <!-- Step 1: 基础设置 -->
   <div v-if="step===1" class="td-basic-wrap">
    <el-card class="td-basic-card" shadow="never">
     <el-form :model="draft" label-width="110px">
      <el-form-item label="审批模板名称" required>
       <el-input v-model="draft.name" maxlength="40" placeholder="如：实验室物资领用申请"/>
      </el-form-item>
      <el-form-item label="模板编码" required>
       <el-input v-model="draft.code" :disabled="Boolean(props.template.id)" maxlength="64" placeholder="大写字母、数字或下划线，如 LAB_MATERIAL"/>
      </el-form-item>
      <el-form-item label="模板分类" required>
       <el-select v-model="draft.category" style="width:100%">
        <el-option v-for="c in TEMPLATE_CATEGORIES" :key="c" :label="c" :value="c"/>
       </el-select>
      </el-form-item>
      <el-form-item label="图标主色">
       <div class="td-colors">
        <span v-for="col in ['#065798','#1D74C0','#0B7A75','#D97706','#6C5CE7']" :key="col"
         class="td-swatch" :class="{active: draft.color===col}" :style="{background: col}" @click="draft.color=col"></span>
       </div>
      </el-form-item>
      <el-form-item label="可见发起范围">
       <el-radio-group v-model="draft.visibility.scope">
        <el-radio value="ALL">全员可发起</el-radio>
        <el-radio value="DEPT">指定部门</el-radio>
        <el-radio value="ROLE">指定角色</el-radio>
       </el-radio-group>
      </el-form-item>
      <el-form-item v-if="draft.visibility.scope==='DEPT'" label="选择允许部门">
       <el-select v-model="draft.visibility.depts" multiple style="width:100%">
        <el-option v-for="d in DEMO_DEPTS" :key="d" :label="d" :value="d"/>
       </el-select>
      </el-form-item>
      <el-form-item v-if="draft.visibility.scope==='ROLE'" label="选择允许角色">
       <el-select v-model="draft.visibility.roles" multiple style="width:100%">
        <el-option v-for="r in DEMO_ROLES" :key="r.code" :label="r.name" :value="r.code"/>
       </el-select>
      </el-form-item>
      <el-form-item label="模板说明">
       <el-input v-model="draft.description" type="textarea" :rows="3" maxlength="120" placeholder="展示在「发起审批」卡片上的简短说明"/>
      </el-form-item>
     </el-form>
    </el-card>
   </div>

   <!-- Step 2: 绑定客户零代码平台已发布表单 -->
   <LowCodeFormBinder v-else-if="step===2" v-model="draft.formId" @change="onFormChanged"/>

   <!-- Step 3: 仿钉钉节点树 -->
   <FlowTreeDesigner v-else v-model="draft.flowTree" :form-fields="boundFormFields" :form-id="draft.formId" :form-name="draft.formName"/>
  </main>

  <!-- Flowable 自动编译结构预览弹窗 -->
  <el-dialog v-model="compileOpen" title="Flowable 标准 BPMN 自动编译预览" width="780px" append-to-body>
   <el-alert type="success" :closable="false" style="margin-bottom:12px"
    :title="`发布时后端将自动调用 Flowable BpmnModel + BpmnAutoLayout 生成标准流程定义：${compiled?.processKey || ''}`"/>
   <el-table v-if="compiled" :data="compiled.elements" border size="small">
    <el-table-column label="BPMN 元素 ID" prop="id" width="175"/>
    <el-table-column label="标准类型" prop="bpmnType" width="150"/>
    <el-table-column label="节点名称" prop="name" width="170"/>
    <el-table-column label="自动编译配置 / 表达式" prop="detail"/>
   </el-table>
   <template #footer>
    <el-button type="primary" @click="compileOpen=false">我知道了</el-button>
   </template>
  </el-dialog>
 </div>
</template>
<script setup>
import {computed, ref} from 'vue'
import {ElMessage} from 'element-plus'
import LowCodeFormBinder from './LowCodeFormBinder.vue'
import FlowTreeDesigner from './FlowTreeDesigner.vue'
import {
  DEMO_DEPTS,
  DEMO_ROLES,
  TEMPLATE_CATEGORIES,
  compileToBpmnPreview,
  getLowCodeFormFields,
  getLowCodeFormSchema,
  hasLightPermission,
  pruneInvalidConditionsForForm,
  saveTemplate,
  validateFlowTree,
} from '../approval-store'

const props = defineProps({template: {type: Object, required: true}})
const emit = defineEmits(['close', 'saved'])

const draft = ref(JSON.parse(JSON.stringify(props.template)))
delete draft.value.formSchema
const step = ref(props.template.id ? 2 : 1)
const compileOpen = ref(false)
const compiled = ref(null)
const canEdit = computed(() => hasLightPermission('UPDATE'))
const canPublish = computed(() => hasLightPermission('PUBLISH'))

const boundFormFields = computed(() => getLowCodeFormFields(draft.value.formId))

function onFormChanged(formSummary) {
  draft.value.formId = formSummary.formId
  draft.value.formName = formSummary.formName
  const cleared = pruneInvalidConditionsForForm(draft.value.flowTree, formSummary.formId)
  if (cleared.length) {
    ElMessage.warning(`已切换绑定表单「${formSummary.formName}」；Step 3 中 ${cleared.length} 条原条件分支（${cleared.join('、')}）引用的旧字段已失效并自动清空，请前往「步骤 3 · 流程设计」重新选择条件字段或删除条件分支。`)
  } else {
    ElMessage.success(`已绑定客户零代码平台表单「${formSummary.formName}」（${formSummary.formId}）`)
  }
}

function openCompilePreview() {
  if (!draft.value.formId) return ElMessage.warning('请先在步骤 2 绑定客户零代码平台已发布表单')
  const errs = validateFlowTree(draft.value.flowTree, draft.value.formId)
  if (errs.length) return ElMessage.warning(errs[0])
  compiled.value = compileToBpmnPreview(draft.value)
  compileOpen.value = true
}

function handleSave(publish) {
  if (!draft.value.name?.trim()) return ElMessage.warning('请填写审批模板名称')
  if (!draft.value.formId) return ElMessage.warning('请先在步骤 2 绑定客户零代码平台已发布表单')
  const schema = getLowCodeFormSchema(draft.value.formId)
  if (schema) draft.value.formName = schema.formName
  try {
    const saved = saveTemplate(draft.value, publish)
    ElMessage.success(publish ? `已发布「${saved.name}」V${saved.version}，员工现可在「发起审批」中使用` : `已保存草稿「${saved.name}」`)
    emit('saved', saved)
  } catch (e) {
    ElMessage.error(e.message || '保存失败')
  }
}
</script>
<style scoped>
.td-overlay{position:fixed;inset:0;z-index:2000;background:#f2f4f7;display:flex;flex-direction:column}
.td-header{height:54px;background:#fff;border-bottom:1px solid #dcdfe6;display:flex;align-items:center;justify-content:space-between;padding:0 18px;box-shadow:0 1px 4px rgba(0,0,0,.04)}
.td-left{display:flex;align-items:center;gap:10px}
.td-sep{color:#dcdfe6}
.td-name{font-size:14px;color:#1f2d3d}
.td-steps{display:flex;gap:6px}
.td-steps button{display:flex;align-items:center;gap:6px;border:0;background:transparent;padding:8px 16px;font-size:13px;font-weight:600;color:#606266;border-bottom:2px solid transparent;cursor:pointer}
.td-steps button span{width:20px;height:20px;border-radius:50%;background:#e4e7ed;color:#606266;font-size:12px;display:inline-flex;align-items:center;justify-content:center}
.td-steps button.active{color:#065798;border-bottom-color:#065798}
.td-steps button.active span{background:#065798;color:#fff}
.td-right{display:flex;gap:8px}
.td-body{flex:1;min-height:0;overflow:hidden}
.td-basic-wrap{height:100%;overflow:auto;padding:28px 16px;display:flex;justify-content:center}
.td-basic-card{width:min(640px, 95vw);height:fit-content}
.td-colors{display:flex;gap:10px}
.td-swatch{width:24px;height:24px;border-radius:6px;cursor:pointer;border:2px solid transparent}
.td-swatch.active{border-color:#1f2d3d;transform:scale(1.1)}
</style>
