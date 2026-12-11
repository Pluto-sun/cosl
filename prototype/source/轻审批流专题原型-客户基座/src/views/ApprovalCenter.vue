<template>
 <CPage ref="pageRef" class="cfg-page m5-center-page" :form="query" :form-ref="drawerForm" :table-ref="tableRef"
  resource-code="lightApprovalInstanceApi" search-label="审批单号" search-keyword-field="keyword"
  :page-api-func="fetchPage" :enable-insert="false" :enable-ai-search="false" :enable-query-tabs="false"
  :enable-import="false" :enable-export="false" :enable-export-attachments="false"
  :enable-batch-delete="false" :enable-cross-page-selection="false" @reset-search="resetQuery">
  <template #header-top>
   <div class="cfg-controls m5-center-controls">
    <div class="ac-head">
     <el-tabs v-model="query.tab" class="ac-tabs" @tab-change="applySearch">
      <el-tab-pane name="TODO">
       <template #label>待我审批 <el-badge v-if="pendingCount" :value="pendingCount" class="ac-badge"/></template>
      </el-tab-pane>
      <el-tab-pane :label="`我已审批 (${handledCount})`" name="DONE"/>
      <el-tab-pane :label="`我发起的 (${mineCount})`" name="INITIATED"/>
      <el-tab-pane :label="`抄送我的 (${ccCount})`" name="CC"/>
     </el-tabs>
     <div class="m5-role-switch">
      <span class="cfg-muted">模拟身份：</span>
      <el-select v-model="store.currentUserId" size="small" style="width:196px" aria-label="切换演示账号">
       <el-option v-for="u in DEMO_USERS" :key="u.id" :label="u.name + '（' + u.title + '）'" :value="u.id"/>
      </el-select>
     </div>
    </div>
    <el-form :model="query" inline class="cfg-query" @submit.prevent="applySearch">
     <el-form-item label="关键词">
      <el-input v-model="query.keyword" clearable placeholder="单号 / 模板 / 发起人"/>
     </el-form-item>
     <el-form-item label="单据状态">
      <el-select v-model="query.state" clearable placeholder="全部状态">
       <el-option v-for="(m, k) in STATUS_META" :key="k" :label="m.label" :value="k"/>
      </el-select>
     </el-form-item>
     <el-form-item>
      <el-button type="primary" native-type="submit">搜索</el-button>
      <el-button @click="resetQuery">重置</el-button>
     </el-form-item>
     <el-form-item style="margin-left:auto">
      <el-button type="primary" @click="$emit('go-launch')">发起新审批</el-button>
     </el-form-item>
    </el-form>
   </div>
  </template>

  <template #default>
   <el-table ref="tableRef" :data="page.data" row-key="id" height="100%" table-layout="auto" highlight-current-row empty-text="当前视图暂无审批记录">
    <el-table-column type="index" label="序号" width="60" :index="i => (page.pageNum - 1) * page.pageSize + i + 1"/>
    <el-table-column label="审批单号" prop="id" width="155"/>
    <el-table-column label="审批模板" min-width="190">
     <template #default="{row}">
      <strong>{{row.templateName}}</strong>
      <el-tag size="small" type="info" style="margin-left:6px">V{{row.templateVersion}}</el-tag>
     </template>
    </el-table-column>
    <el-table-column label="核心摘要" min-width="200" show-overflow-tooltip>
     <template #default="{row}">{{summaryOf(row)}}</template>
    </el-table-column>
    <el-table-column label="发起人" width="136">
     <template #default="{row}">{{row.applicantName}} · {{row.applicantDept.slice(0,4)}}</template>
    </el-table-column>
    <el-table-column label="当前节点" min-width="145" show-overflow-tooltip>
     <template #default="{row}">{{currentNodeText(row)}}</template>
    </el-table-column>
    <el-table-column label="状态" width="92">
     <template #default="{row}">
      <el-tag :type="STATUS_META[row.status]?.tag || 'info'" size="small">{{STATUS_META[row.status]?.label || row.status}}</el-tag>
     </template>
    </el-table-column>
    <el-table-column label="提交时间" prop="createdAt" width="142"/>
    <el-table-column label="操作" width="136" fixed="right">
     <template #default="{row}">
      <el-button :type="isPendingForUser(row, store.currentUserId) ? 'primary' : 'info'" @click="selectedId = row.id">
       {{isPendingForUser(row, store.currentUserId) ? '立即审批' : '查看详情'}}
      </el-button>
     </template>
    </el-table-column>
   </el-table>
  </template>

  <template #search-form>
   <el-form ref="drawerForm" :model="query" label-position="top">
    <el-form-item label="单据状态" prop="state">
     <el-select v-model="query.state" clearable placeholder="全部状态">
      <el-option v-for="(m, k) in STATUS_META" :key="k" :label="m.label" :value="k"/>
     </el-select>
    </el-form-item>
   </el-form>
  </template>
 </CPage>

 <ApprovalDetailDrawer v-if="selectedInst" :instance="selectedInst" @close="selectedId=''"
  @relaunch="handleRelaunch" @preview-h5="$emit('preview-h5', $event)"/>

 <DynamicFormDialog v-if="relaunchCtx" :template="relaunchCtx.template" :initial-values="relaunchCtx.values"
  :copied-from-instance-id="relaunchCtx.copiedFromInstanceId" :source-form-data-id="relaunchCtx.sourceFormDataId"
  @close="relaunchCtx=null" @submitted="onRelaunched"/>
</template>
<script setup>
import {computed, nextTick, onMounted, reactive, ref, watch} from 'vue'
import {ElMessage} from 'element-plus'
import CPage from '@/components/CPage.vue'
import ApprovalDetailDrawer from './ApprovalDetailDrawer.vue'
import DynamicFormDialog from './DynamicFormDialog.vue'
import {
  DEMO_USERS,
  STATUS_META,
  getCopyDraftPayload,
  getLowCodeFormData,
  getLowCodeFormFields,
  handleLightApproval,
  isHandledByUser,
  isPendingForUser,
  store,
} from '../approval-store'

defineEmits(['go-launch', 'preview-h5'])
const pageRef = ref(null)
const tableRef = ref(null)
const drawerForm = ref(null)

const query = reactive({tab: 'TODO', keyword: '', state: ''})
const selectedId = ref('')
const relaunchCtx = ref(null)

const page = computed(() => pageRef.value?.pageContent || {data: [], pageNum: 1, pageSize: 10})
const pendingCount = computed(() => store.instances.filter(i => isPendingForUser(i, store.currentUserId)).length)
const handledCount = computed(() => store.instances.filter(i => isHandledByUser(i, store.currentUserId)).length)
const mineCount = computed(() => store.instances.filter(i => i.applicantId === store.currentUserId).length)
const ccCount = computed(() => store.instances.filter(i => i.ccUserIds?.includes(store.currentUserId)).length)

const selectedInst = computed(() => store.instances.find(i => i.id === selectedId.value) || null)

function fetchPage(pageNum, pageSize, params) {
  return handleLightApproval(`/lightApproval/instance/${pageNum}/${pageSize}`, 'GET', {
    ...params,
    userId: store.currentUserId,
  })
}

function refresh() {
  return pageRef.value?.getPageData(true)
}
function applySearch() {
  return pageRef.value?.handleConfirmSearch()
}
function resetQuery() {
  query.keyword = ''
  query.state = ''
  return pageRef.value?.handleConfirmSearch()
}

function summaryOf(row) {
  const fields = getLowCodeFormFields(row.formId)
  const vals = getLowCodeFormData(row.formId, row.formDataId)
  const parts = []
  for (const f of fields.slice(0, 2)) {
    const v = vals[f.key]
    if (v !== undefined && v !== '' && !(Array.isArray(v) && !v.length)) {
      parts.push(`${f.label}：${Array.isArray(v) ? v.join('~') : v}${f.unit || ''}`)
    }
  }
  return parts.join(' | ') || '—'
}

function currentNodeText(row) {
  if (row.status === 'APPROVED') return '已全部通过归档'
  if (row.status === 'REJECTED') return '已驳回终止'
  if (row.status === 'WITHDRAWN') return '发起人已撤回'
  const step = row.steps[row.currentStepIndex]
  return step ? step.title : '处理中'
}

function handleRelaunch(inst) {
  try {
    const draft = getCopyDraftPayload(inst.id)
    const tpl = store.templates.find(t => t.id === draft.templateId)
    if (!tpl) return ElMessage.error('原模板不存在')
    selectedId.value = ''
    relaunchCtx.value = {
      template: tpl,
      values: draft.prefillFormData,
      copiedFromInstanceId: draft.copiedFromInstanceId,
      sourceFormDataId: draft.sourceFormDataId,
    }
  } catch (e) {
    ElMessage.error(e.message || '加载回填数据失败')
  }
}

function onRelaunched(newInst) {
  relaunchCtx.value = null
  query.tab = 'INITIATED'
  refresh()
  selectedId.value = newInst.id
}

function openInstance(id) {
  query.tab = 'INITIATED'
  refresh()
  selectedId.value = id
}

watch(
  () => [store.currentUserId, store.instances.map(i => `${i.id}:${i.status}:${i.version}`).join('|')],
  () => refresh(),
)

onMounted(async () => {
  await nextTick()
  refresh()
})

defineExpose({openInstance, refresh})
</script>
<style scoped>
.m5-center-controls{padding-top:6px;padding-bottom:12px}
.ac-head{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid var(--el-border-color-lighter);margin-bottom:10px;gap:12px;flex-wrap:wrap}
.ac-tabs :deep(.el-tabs__header){margin:0}
.ac-tabs :deep(.el-tabs__nav-wrap::after){display:none}
.ac-badge{margin-left:4px}
.m5-role-switch{display:inline-flex;align-items:center;gap:6px;padding-bottom:4px}
</style>
