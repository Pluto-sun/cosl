<template>
 <div class="lcb-wrap">
  <!-- 左侧：拉取并检索客户零代码平台已发布表单列表 -->
  <aside class="lcb-list-panel">
   <div class="lcb-panel-head">
    <strong>客户零代码平台 · 已发布表单</strong>
    <el-tag size="small" type="info">{{forms.length}} 个可用</el-tag>
   </div>
   <div class="lcb-filters">
    <el-input v-model="keyword" size="small" clearable placeholder="搜索表单名称 / 编码 / formId"/>
    <el-select v-model="category" size="small" clearable placeholder="全部分类" style="width:100%">
     <el-option v-for="c in TEMPLATE_CATEGORIES" :key="c" :label="c" :value="c"/>
    </el-select>
   </div>
   <div class="lcb-form-list">
    <div v-for="f in forms" :key="f.formId" class="lcb-form-item"
     :class="{'is-selected': f.formId === modelValue}" @click="selectForm(f)">
     <div class="lcb-item-top">
      <strong class="lcb-item-name">{{f.formName}}</strong>
      <el-tag v-if="f.formId === modelValue" size="small" type="primary" effect="dark">已绑定</el-tag>
      <el-tag v-else-if="f.boundByFlow" size="small" type="warning" effect="plain">流程已锁</el-tag>
     </div>
     <div class="lcb-item-code">{{f.formId}} · {{f.formCode}} · {{f.formVersion}}</div>
     <div class="lcb-item-meta">
      <span>{{f.category}} · {{f.fieldCount}} 字段</span>
      <span :class="f.conditionFieldCount > 0 ? 'lcb-cond-ok' : 'lcb-cond-none'">
       {{f.conditionFieldCount > 0 ? `${f.conditionFieldCount} 个条件字段` : '无条件字段'}}
      </span>
     </div>
    </div>
    <el-empty v-if="!forms.length" :image-size="60" description="暂无匹配的已发布零代码表单"/>
   </div>
  </aside>

  <!-- 右侧：所选零代码表单只读结构预览 -->
  <section class="lcb-preview-panel">
   <el-alert type="info" :closable="false" show-icon class="lcb-lock-banner"
    title="客户零代码平台已锁定关联流程的表单不可修改，本模块仅绑定 formId，不存储表单结构快照。"
    description="取消页面自建拖拽表单设计器：表单字段增删改由客户零代码平台统一维护；Step 3 条件分支仅自动读取下方标注为「可用于条件分支（必填金额/单选）」的字段。"/>

   <div v-if="selectedSchema" class="lcb-schema-card">
    <div class="lcb-schema-head">
     <div>
      <div class="lcb-schema-title">
       <strong>{{selectedSchema.formName}}</strong>
       <el-tag size="small" type="primary" effect="plain">formId: {{selectedSchema.formId}}</el-tag>
       <el-tag size="small" type="info">{{selectedSchema.formCode}} · {{selectedSchema.formVersion}}</el-tag>
       <el-tag v-if="selectedSchema.boundByFlow" size="small" type="warning">零代码侧已锁定结构</el-tag>
      </div>
      <div class="lcb-schema-sub">
       分类：{{selectedSchema.category}} · 发布时间：{{selectedSchema.publishedAt}} · 共 {{selectedSchema.fields.length}} 个字段（其中 <strong>{{eligibleCount}}</strong> 个可用于 Step 3 条件分支）
      </div>
     </div>
    </div>

    <el-alert v-if="eligibleCount === 0" type="warning" :closable="false" style="margin-bottom:12px"
     title="当前绑定表单不含「必填金额（数字）」或「必填单选」字段，Step 3 条件分支将被禁用（仍可配置审批人与抄送人节点）。"/>

    <!-- 字段元数据表格（只读） -->
    <el-table :data="selectedSchema.fields" border size="small" class="lcb-field-table">
     <el-table-column type="index" label="#" width="44"/>
     <el-table-column label="字段标签" prop="label" min-width="150">
      <template #default="{row}">
       <strong>{{row.label}}</strong>
       <span v-if="row.required" class="lcb-req">*</span>
      </template>
     </el-table-column>
     <el-table-column label="字段 Key" prop="key" width="128">
      <template #default="{row}"><code>{{row.key}}</code></template>
     </el-table-column>
     <el-table-column label="控件类型" width="112">
      <template #default="{row}">
       <el-tag size="small" :type="FIELD_TYPE_META[row.type]?.tag || 'info'" effect="plain">
        {{FIELD_TYPE_META[row.type]?.label || row.type}}
       </el-tag>
      </template>
     </el-table-column>
     <el-table-column label="必填" width="74">
      <template #default="{row}">
       <el-tag size="small" :type="row.required ? 'danger' : 'info'" effect="plain">{{row.required ? '必填' : '选填'}}</el-tag>
      </template>
     </el-table-column>
     <el-table-column label="条件分支资格" min-width="210">
      <template #default="{row}">
       <el-tag v-if="row.conditionEligible" size="small" type="success" effect="dark">可用于条件分支（必填金额/单选）</el-tag>
       <span v-else class="lcb-not-eligible">{{notEligibleReason(row)}}</span>
      </template>
     </el-table-column>
     <el-table-column label="选项 / 单位 / 提示" min-width="175">
      <template #default="{row}">
       <span v-if="row.options?.length">{{row.options.join(' / ')}}</span>
       <span v-else-if="row.unit">单位：{{row.unit}}</span>
       <span v-else-if="row.tip">{{row.tip}}</span>
       <span v-else class="lcb-muted">{{row.placeholder || '—'}}</span>
      </template>
     </el-table-column>
    </el-table>

    <!-- 表单视觉预览（只读） -->
    <div class="lcb-visual-preview">
     <div class="lcb-visual-head">
      <span>零代码表单渲染预览（只读 · P15 发起与 P16/P17 详情按此 JSON 动态渲染）</span>
      <el-tag size="small" type="info" effect="plain">GET /lightApproval/lowCodeForms/{{selectedSchema.formId}}/fields</el-tag>
     </div>
     <div class="lcb-visual-grid">
      <div v-for="f in selectedSchema.fields" :key="f.key" class="lcb-visual-field"
       :class="{'is-eligible': f.conditionEligible}">
       <div class="lcb-vf-label">
        <span><b v-if="f.required" class="lcb-req">* </b>{{f.label}}</span>
        <el-tag v-if="f.conditionEligible" size="small" type="success" effect="plain">条件可用</el-tag>
       </div>
       <div class="lcb-vf-box">
        {{previewBoxText(f)}}
       </div>
      </div>
     </div>
    </div>
   </div>

   <el-empty v-else description="请从左侧拉取列表选择一个已发布的零代码表单进行绑定"/>
  </section>
 </div>
</template>
<script setup>
import {computed, ref} from 'vue'
import {FIELD_TYPE_META, TEMPLATE_CATEGORIES, getLowCodeFormSchema, listPublishedLowCodeForms} from '../approval-store'

const props = defineProps({
  modelValue: {type: String, default: ''},
})
const emit = defineEmits(['update:modelValue', 'change'])

const keyword = ref('')
const category = ref('')

const forms = computed(() => listPublishedLowCodeForms({keyword: keyword.value, category: category.value}))
const selectedSchema = computed(() => (props.modelValue ? getLowCodeFormSchema(props.modelValue) : null))
const eligibleCount = computed(() => (selectedSchema.value?.fields || []).filter(f => f.conditionEligible).length)

function selectForm(f) {
  if (f.formId === props.modelValue) return
  emit('update:modelValue', f.formId)
  emit('change', f)
}

function notEligibleReason(row) {
  if (row.type === 'number' || row.type === 'select') {
    return '非必填项（不可用于条件分支）'
  }
  return `${FIELD_TYPE_META[row.type]?.label || row.type}类型（不支持条件分支）`
}

function previewBoxText(f) {
  if (f.type === 'select') return `单选：${(f.options || []).join(' / ')}`
  if (f.type === 'checkbox') return `多选：${(f.options || []).join(' / ')}`
  if (f.type === 'number') return `${f.placeholder || '请输入数值'}${f.unit ? `（${f.unit}）` : ''}`
  if (f.type === 'attachment') return `📎 ${f.tip || '附件上传（复用平台文件服务）'}`
  return f.placeholder || `请输入${f.label}`
}
</script>
<style scoped>
.lcb-wrap{display:grid;grid-template-columns:330px minmax(0,1fr);height:100%;background:#f2f4f7;overflow:hidden}
.lcb-list-panel{background:#fff;border-right:1px solid #e4e7ed;display:flex;flex-direction:column;min-height:0}
.lcb-panel-head{display:flex;align-items:center;justify-content:space-between;padding:13px 14px 10px;border-bottom:1px solid #ebeef5;font-size:13px;color:#1f2d3d}
.lcb-filters{padding:10px 14px;display:flex;flex-direction:column;gap:8px;border-bottom:1px solid #f0f2f5;background:#fafbfd}
.lcb-form-list{flex:1;overflow:auto;padding:10px 12px;display:flex;flex-direction:column;gap:8px}
.lcb-form-item{padding:10px 12px;border:1.5px solid #e4e7ed;border-radius:8px;background:#fff;cursor:pointer;transition:all .15s}
.lcb-form-item:hover{border-color:#065798;background:#f7fbff}
.lcb-form-item.is-selected{border-color:#065798;background:#eef6fd;box-shadow:0 2px 8px rgba(6,87,152,.12)}
.lcb-item-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.lcb-item-name{font-size:13px;color:#1f2d3d;line-height:1.35}
.lcb-item-code{font-size:11px;color:#606266;margin-top:4px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.lcb-item-meta{display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#909399;margin-top:6px}
.lcb-cond-ok{color:#166d4d;font-weight:600}
.lcb-cond-none{color:#926116}

.lcb-preview-panel{padding:16px 20px 28px;overflow:auto;min-height:0;display:flex;flex-direction:column;gap:14px}
.lcb-lock-banner{flex-shrink:0}
.lcb-schema-card{background:#fff;border:1px solid #e4e7ed;border-radius:8px;padding:16px 18px;box-shadow:0 1px 4px rgba(15,35,66,.04)}
.lcb-schema-head{margin-bottom:14px;padding-bottom:12px;border-bottom:1px solid #ebeef5}
.lcb-schema-title{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:15px;color:#1f2d3d}
.lcb-schema-sub{font-size:12px;color:#606266;margin-top:6px}
.lcb-req{color:#e23e1d;margin-left:2px}
.lcb-not-eligible{font-size:12px;color:#909399}
.lcb-muted{color:#909399;font-size:12px}
.lcb-field-table code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#065798;background:#f0f6fc;padding:1px 5px;border-radius:3px}

.lcb-visual-preview{margin-top:16px;padding:14px;background:#f8fafc;border:1px solid #e4e7ed;border-radius:6px}
.lcb-visual-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;font-size:12px;font-weight:600;color:#1f2d3d;margin-bottom:10px}
.lcb-visual-grid{display:grid;grid-template-columns:repeat(auto-fill, minmax(240px, 1fr));gap:10px}
.lcb-visual-field{padding:9px 11px;border:1px solid #e4e7ed;border-radius:6px;background:#fff}
.lcb-visual-field.is-eligible{border-color:#95d475;background:#f6ffed}
.lcb-vf-label{display:flex;align-items:center;justify-content:space-between;gap:6px;font-size:12px;color:#303133;margin-bottom:6px;font-weight:500}
.lcb-vf-box{font-size:12px;color:#909399;background:#f7f8fa;border:1px dashed #dcdfe6;border-radius:4px;padding:6px 8px}
</style>
