<template>
 <div class="ac-page">
  <div class="ac-head">
   <el-tabs v-model="tab" class="ac-tabs">
    <el-tab-pane name="pending">
     <template #label>待我审批 <el-badge v-if="pendingList.length" :value="pendingList.length" class="ac-badge"/></template>
    </el-tab-pane>
    <el-tab-pane :label="`我发起的 (${mineList.length})`" name="mine"/>
    <el-tab-pane :label="`我已审批 (${handledList.length})`" name="handled"/>
    <el-tab-pane :label="`抄送我的 (${ccList.length})`" name="cc"/>
   </el-tabs>
   <div class="ac-filters">
    <el-input v-model="keyword" clearable placeholder="搜索单号 / 模板 / 发起人" style="width:220px" size="small"/>
    <el-select v-model="statusFilter" clearable placeholder="全部状态" style="width:120px" size="small">
     <el-option v-for="(m, k) in STATUS_META" :key="k" :label="m.label" :value="k"/>
    </el-select>
    <el-button type="primary" size="small" @click="$emit('go-launch')">发起新审批</el-button>
   </div>
  </div>

  <div class="ac-table-wrap">
   <el-table :data="rows" row-key="id" height="100%" highlight-current-row empty-text="当前视图暂无审批记录">
    <el-table-column label="审批单号" prop="id" width="160"/>
    <el-table-column label="审批模板" min-width="180">
     <template #default="{row}">
      <strong>{{row.templateName}}</strong>
      <el-tag size="small" type="info" style="margin-left:6px">V{{row.templateVersion}}</el-tag>
     </template>
    </el-table-column>
    <el-table-column label="核心摘要" min-width="210" show-overflow-tooltip>
     <template #default="{row}">{{summaryOf(row)}}</template>
    </el-table-column>
    <el-table-column label="发起人" width="130">
     <template #default="{row}">{{row.applicantName}} · {{row.applicantDept.slice(0,4)}}</template>
    </el-table-column>
    <el-table-column label="当前节点" min-width="150">
     <template #default="{row}">{{currentNodeText(row)}}</template>
    </el-table-column>
    <el-table-column label="状态" width="95">
     <template #default="{row}">
      <el-tag :type="STATUS_META[row.status]?.tag || 'info'" size="small">{{STATUS_META[row.status]?.label}}</el-tag>
     </template>
    </el-table-column>
    <el-table-column label="提交时间" prop="createdAt" width="145"/>
    <el-table-column label="操作" width="160" fixed="right">
     <template #default="{row}">
      <el-button type="primary" size="small" @click="selectedId = row.id">
       {{isPendingForUser(row, store.currentUserId) ? '立即审批' : '查看详情'}}
      </el-button>
     </template>
    </el-table-column>
   </el-table>
  </div>

  <ApprovalDetailDrawer v-if="selectedInst" :instance="selectedInst" @close="selectedId=''"
   @relaunch="handleRelaunch" @preview-h5="$emit('preview-h5', $event)"/>

  <DynamicFormDialog v-if="relaunchCtx" :template="relaunchCtx.template" :initial-values="relaunchCtx.values"
   @close="relaunchCtx=null" @submitted="onRelaunched"/>
 </div>
</template>
<script setup>
import {computed, ref} from 'vue'
import {ElMessage} from 'element-plus'
import ApprovalDetailDrawer from './ApprovalDetailDrawer.vue'
import DynamicFormDialog from './DynamicFormDialog.vue'
import {STATUS_META, store, isPendingForUser, isHandledByUser} from '../approval-store'

defineEmits(['go-launch', 'preview-h5'])
const tab = ref('pending')
const keyword = ref('')
const statusFilter = ref('')
const selectedId = ref('')
const relaunchCtx = ref(null)

const pendingList = computed(() => store.instances.filter(i => isPendingForUser(i, store.currentUserId)))
const mineList = computed(() => store.instances.filter(i => i.applicantId === store.currentUserId))
const handledList = computed(() => store.instances.filter(i => isHandledByUser(i, store.currentUserId)))
const ccList = computed(() => store.instances.filter(i => i.ccUserIds?.includes(store.currentUserId)))

const rows = computed(() => {
  const base = tab.value === 'pending' ? pendingList.value
    : tab.value === 'mine' ? mineList.value
      : tab.value === 'handled' ? handledList.value : ccList.value
  return base.filter(i => {
    if (statusFilter.value && i.status !== statusFilter.value) return false
    if (keyword.value && !i.id.includes(keyword.value) && !i.templateName.includes(keyword.value) && !i.applicantName.includes(keyword.value)) return false
    return true
  })
})

const selectedInst = computed(() => store.instances.find(i => i.id === selectedId.value) || null)

function summaryOf(row) {
  const vals = row.formValues || {}
  const parts = []
  for (const f of row.frozenFormSchema.slice(0, 2)) {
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
  const tpl = store.templates.find(t => t.id === inst.templateId)
  if (!tpl) return ElMessage.error('原模板不存在')
  selectedId.value = ''
  relaunchCtx.value = {template: tpl, values: inst.formValues}
}

function onRelaunched(newInst) {
  relaunchCtx.value = null
  tab.value = 'mine'
  selectedId.value = newInst.id
}

function openInstance(id) {
  tab.value = 'mine'
  selectedId.value = id
}
defineExpose({openInstance})
</script>
<style scoped>
.ac-page{display:flex;flex-direction:column;height:100%;padding:12px 16px;background:#fff;box-sizing:border-box;overflow:hidden}
.ac-head{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #ebeef5;margin-bottom:12px;gap:12px;flex-wrap:wrap}
.ac-tabs :deep(.el-tabs__header){margin:0}
.ac-tabs :deep(.el-tabs__nav-wrap::after){display:none}
.ac-badge{margin-left:4px}
.ac-filters{display:flex;align-items:center;gap:8px;padding-bottom:6px}
.ac-table-wrap{flex:1;min-height:0}
</style>
