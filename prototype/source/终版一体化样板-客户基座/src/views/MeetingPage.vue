<template>
 <c-page ref="cPageRef" class="p08-sheet" search-placeholder="请输入会议或主题名称" search-label="会议/主题名称"
  search-keyword-field="title" insert-label="新建普通会议主题" :table-ref="tableRef"
  :form="form" :form-ref="searchFormRef" resource-code="meetingApi"
  :page-api-func="meetingApi.page" :enable-ai-search="false" :enable-query-tabs="false"
  :enable-import="false" :enable-export="false" :enable-export-attachments="false"
  :enable-batch-delete="false" :enable-cross-page-selection="false"
  :preserve-fields="['orderBys']" :convert-field-value="formatFilter"
  @insert="dialog = 'insert'" @reset-search="resetSearch">
  <template #header-top>
   <div class="p08-controls">
    <el-form class="p08-inline-query" :inline="true" :model="form" @submit.prevent="applySearch">
     <el-form-item label="会议/主题名称" prop="title"><el-input v-model="form.title" clearable placeholder="请输入会议或主题名称"/></el-form-item>
     <el-form-item label="会议类型" prop="type">
      <el-select v-model="form.type" clearable placeholder="全部类型">
       <el-option v-for="(label,val) in typeLabels" :key="val" :value="val" :label="label"/>
      </el-select>
     </el-form-item>
     <el-form-item label="状态" prop="state">
      <el-select v-model="form.state" clearable placeholder="全部状态">
       <el-option v-for="opt in listStateFilterOptions" :key="opt.value" :value="opt.value" :label="opt.label"/>
      </el-select>
     </el-form-item>
     <el-form-item class="p08-query-actions">
      <el-button type="primary" native-type="submit">搜索</el-button>
      <el-button @click="resetSearch">重置</el-button>
      <el-button @click="cPageRef?.setSearchDrawerVisible(true)">更多筛选</el-button>
     </el-form-item>
    </el-form>
    <div class="p08-toolbar">
     <el-button type="primary" @click="dialog='insert'">新建普通会议主题</el-button>
     <span class="p08-toolbar-note">普通会议采用「主题 + 子会议（1..N）」两级管理；阶段会与评审会保持单场只读/联调结构</span>
    </div>
   </div>
  </template>
  <template v-slot="{hasPermission,tableSortClass,handleSortChange}">
   <el-table ref="tableRef" height="100%" empty-text="暂无数据" table-layout="fixed" highlight-current-row row-key="id"
    :data="pageContent.data" :header-cell-class-name="tableSortClass" @sort-change="handleSortChange">
    <el-table-column type="index" label="序号" width="54" :index="indexMethod"/>
    <el-table-column prop="title" label="会议 / 主题名称" min-width="175" show-overflow-tooltip>
     <template #default="{row}">
      <span class="p08-title-cell">
       <el-tag v-if="row.rowKind==='TOPIC'" size="small" type="primary" effect="plain" class="p08-kind-tag">主题</el-tag>
       <span class="p08-title-text">{{row.title}}</span>
      </span>
     </template>
    </el-table-column>
    <el-table-column prop="type" label="类型" width="76">
     <template #default="{row}">
      <el-tag size="small" :type="row.type==='REVIEW'?'primary':row.type==='STAGE'?'warning':'info'" effect="light">{{typeLabels[row.type]}}</el-tag>
     </template>
    </el-table-column>
    <el-table-column prop="projectName" label="关联项目 / 阶段" min-width="125" show-overflow-tooltip>
     <template #default="{row}">{{row.projectName || '—'}}<template v-if="row.stageName"> / {{row.stageName}}</template></template>
    </el-table-column>
    <el-table-column prop="progressText" label="进度(计划/已开)" width="118">
     <template #default="{row}">
      <template v-if="row.rowKind==='TOPIC'">
       <el-tooltip placement="top" :content="`计划 ${row.plannedCount} 次 · 进行中+已结束 ${row.actualCount} 次，不含已取消（已排 ${row.scheduledCount} 场，已取消 ${row.canceledCount} 场）`">
        <span class="p08-progress-cell">
         <el-tag size="small" :type="row.actualCount >= row.plannedCount ? 'success' : 'primary'" effect="dark" class="p08-progress-pill">
          {{row.progressText}}
         </el-tag>
         <el-tag v-if="row.hasExtra" size="small" type="warning" effect="plain" class="p08-extra-tag">含追加</el-tag>
        </span>
       </el-tooltip>
      </template>
      <span v-else class="p08-single-label">单场</span>
     </template>
    </el-table-column>
    <el-table-column prop="startAt" label="最近时间 / 地点" width="132" show-overflow-tooltip>
     <template #default="{row}">
      <div class="p08-time-cell">
       <span>{{row.startAt ? row.startAt.slice(0, 16) : '待排期'}}</span>
       <span v-if="row.roomNo" class="p08-room-sub">{{row.roomNo}}</span>
      </div>
     </template>
    </el-table-column>
    <el-table-column prop="state" label="状态" width="74">
     <template #default="{row}">
      <el-tag size="small" :type="stateTagType(row)" effect="plain">{{row.rowKind==='TOPIC' ? topicStateLabels[row.state] : stateLabels[row.state]}}</el-tag>
     </template>
    </el-table-column>
    <el-table-column prop="checkInState" label="签到状态" width="118">
     <template #default="{row}">
      <span v-if="row.type==='STAGE'">—</span>
      <template v-else-if="row.rowKind==='TOPIC'">
       <el-tag v-if="row.openCheckInCount > 0" size="small" type="success" effect="plain">{{row.openCheckInCount}}场签到中</el-tag>
       <span v-else class="p08-ci-sub">按子会议维护</span>
      </template>
      <span v-else-if="row.checkInState" class="p08-ci-cell">
       <el-tag size="small" :type="row.checkInState==='OPEN' ? 'success' : row.checkInState==='CLOSED' ? 'info' : 'warning'" effect="plain">
        {{checkInStateLabels[row.checkInState] || row.checkInState}}
       </el-tag>
       <span class="p08-ci-ratio">{{(row.checkInProgressText || '').replace(/^[^\(]+/, '')}}</span>
      </span>
      <span v-else>—</span>
     </template>
    </el-table-column>
    <el-table-column label="操作" width="228" fixed="right">
     <template #default="{row}">
      <div class="p08-op-group">
       <template v-if="row.rowKind==='TOPIC'">
        <el-button type="info" size="small" @click="open('topicDetail', row)">查看详情</el-button>
        <el-button v-if="editableTopic(row) && hasPermission('UPDATE')" type="primary" size="small" plain @click="openQuickAddSession(row)">
         {{ (row.scheduledCount - row.canceledCount) >= row.plannedCount ? '追加会议' : '添加子会议' }}
        </el-button>
        <el-dropdown v-if="editableTopic(row)" trigger="click" @command="command=>handleTopicAction(command, row)" class="p08-row-more">
         <el-button type="info" size="small">更多<el-icon class="el-icon--right"><IconArrowDown/></el-icon></el-button>
         <template #dropdown><el-dropdown-menu>
          <el-dropdown-item command="editTopic">编辑主题</el-dropdown-item>
          <el-dropdown-item command="endTopic">结束主题</el-dropdown-item>
          <el-dropdown-item command="cancelTopic" divided>取消主题</el-dropdown-item>
         </el-dropdown-menu></template>
        </el-dropdown>
       </template>
       <template v-else>
        <el-button type="info" size="small" @click="open('detail', row)">查看</el-button>
       </template>
      </div>
     </template>
    </el-table-column>
   </el-table>
  </template>
  <template #search-form>
   <el-form ref="searchFormRef" :model="form" label-position="top">
    <el-form-item label="会议类型" prop="type"><el-select v-model="form.type" clearable placeholder="全部类型"><el-option v-for="(label,val) in typeLabels" :key="val" :value="val" :label="label"/></el-select></el-form-item>
    <el-form-item label="状态" prop="state"><el-select v-model="form.state" clearable placeholder="全部状态"><el-option v-for="opt in listStateFilterOptions" :key="opt.value" :value="opt.value" :label="opt.label"/></el-select></el-form-item>
    <el-form-item label="签到状态" prop="checkInState">
     <el-select v-model="form.checkInState" clearable placeholder="全部签到状态">
      <el-option label="未开启" value="NOT_STARTED"/>
      <el-option label="签到中" value="OPEN"/>
      <el-option label="已结束" value="CLOSED"/>
     </el-select>
    </el-form-item>
    <el-form-item label="关联项目" prop="projectId"><el-select v-model="form.projectId" clearable placeholder="全部项目"><el-option v-for="p in meetingProjects" :key="p.id" :value="p.id" :label="p.name"/></el-select></el-form-item>
    <el-form-item label="开始日期范围" prop="dateRange"><el-date-picker v-model="form.dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"/></el-form-item>
   </el-form>
  </template>
 </c-page>

 <!-- 新建普通会议主题弹窗 -->
 <el-dialog :model-value="dialog === 'insert'" @update:model-value="value=>closeIf('insert',value)" title="新建普通会议主题" width="min(680px, 94vw)" :close-on-click-modal="false" destroy-on-close draggable>
  <MeetingInsert @success="saveComplete" @handle-cancel="close"/>
 </el-dialog>

 <!-- 编辑普通会议主题弹窗 -->
 <el-dialog :model-value="dialog === 'updateTopic'" @update:model-value="value=>closeIf('updateTopic',value)" title="编辑普通会议主题" width="min(680px, 94vw)" :close-on-click-modal="false" destroy-on-close draggable>
  <MeetingUpdate :data-id="currentId" @success="saveComplete" @handle-cancel="close"/>
 </el-dialog>

 <!-- P09 普通会议主题详情弹窗（含子会议清单与单场下钻工作台） -->
 <el-dialog :model-value="dialog === 'topicDetail'" @update:model-value="value=>closeIf('topicDetail',value)"
  :title="activeSessionId ? '子会议单场工作台' : '普通会议主题详情'" class="p09-modal"
  width="min(max(980px, 74vw), 95vw)" :close-on-click-modal="false" destroy-on-close draggable>
  <MeetingDetail v-if="activeSessionId" :data-id="activeSessionId" :current-page-data-ids="[]"
   @handle-cancel="close" @back-to-topic="activeSessionId = null" @changed="onTopicOrSessionChanged"/>
  <MeetingTopicDetail v-else :topic-id="currentId" @handle-cancel="close" @open-session="id => activeSessionId = id"
   @edit-topic="openEditFromDetail" @changed="refresh"/>
 </el-dialog>

 <!-- P09 阶段会 / 评审会单场详情弹窗（100% 保持原样零退化） -->
 <el-dialog :model-value="dialog === 'detail'" @update:model-value="value=>closeIf('detail',value)" title="会议详情" class="p09-modal" width="min(max(920px, 68vw), 94vw)" :close-on-click-modal="false" destroy-on-close draggable>
  <MeetingDetail :data-id="currentId" :current-page-data-ids="singleMeetingIds" @handle-cancel="close" @set-row-select="selectDetail" @changed="refresh"/>
 </el-dialog>

 <!-- P08 快捷添加/追加子会议弹窗 -->
 <SessionFormDialog v-model="quickSessionOpen" :mode="quickSessionMode" :topic="quickTopicDetail" @saved="refresh"/>
</template>
<script setup>
import { computed, nextTick, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import CPage from '@/components/CPage.vue'
import MeetingDetail from './MeetingDetail.vue'
import MeetingInsert from './MeetingInsert.vue'
import MeetingUpdate from './MeetingUpdate.vue'
import MeetingTopicDetail from './MeetingTopicDetail.vue'
import SessionFormDialog from './SessionFormDialog.vue'
import { meetingApi, meetingTopicApi } from '../api/owpApi'
import {
  checkInStateLabels,
  editableTopic,
  listStateFilterOptions,
  meetingProjects,
  mkRequestId,
  stateLabels,
  topicStateLabels,
  typeLabels,
} from '../meeting-mock'

const cPageRef = ref(null)
const tableRef = ref(null)
const searchFormRef = ref(null)
const dialog = ref(null)
const selected = ref(null)
const activeSessionId = ref(null)
const saving = ref(false)
const quickSessionOpen = ref(false)
const quickSessionMode = ref('add')
const quickTopicDetail = ref(null)

const defaults = { title: null, type: null, state: null, checkInState: null, projectId: null, dateRange: null, orderBys: 'createDate descending' }
const form = reactive({ ...defaults })
const pageContent = computed(() => cPageRef.value?.pageContent || { data: [], pageNum: 1, pageSize: 10 })
const indexMethod = i => (pageContent.value.pageNum - 1) * pageContent.value.pageSize + i + 1
const currentId = computed(() => selected.value?.id ?? null)
const singleMeetingIds = computed(() => pageContent.value.data.filter(r => r.rowKind !== 'TOPIC').map(r => r.id))

function stateTagType(row) {
  if (row.rowKind === 'TOPIC') {
    return row.state === 'ACTIVE' ? 'primary' : row.state === 'ENDED' ? 'info' : 'danger'
  }
  return row.state === 'RUNNING' ? 'success' : row.state === 'PLANNED' ? 'warning' : row.state === 'CANCELED' ? 'danger' : 'info'
}

function formatFilter(value, key) {
  if (key === 'type') return typeLabels[value]
  if (key === 'state') return listStateFilterOptions.find(o => o.value === value)?.label || stateLabels[value]
  if (key === 'checkInState') return checkInStateLabels[value]
  if (key === 'projectId') return meetingProjects.find(p => p.id === value)?.name
  if (key === 'dateRange') return value.join(' 至 ')
  return value
}

const refresh = () => cPageRef.value?.getPageData(true)
function applySearch() { return cPageRef.value?.handleConfirmSearch() }
function resetSearch() { Object.assign(form, defaults); tableRef.value?.clearSort(); return cPageRef.value?.handleConfirmSearch() }
function close() { dialog.value = null; activeSessionId.value = null }
function closeIf(name, value) { if (!value && dialog.value === name) close() }
function selectDetail(id) { const row = pageContent.value.data.find(item => item.id === id); if (row) tableRef.value?.setCurrentRow(row) }
function open(name, row) {
  selected.value = row
  activeSessionId.value = null
  dialog.value = name
  if (name === 'detail' || name === 'topicDetail') selectDetail(row.id)
}
function saveComplete(shouldClose) { if (shouldClose) close(); return refresh() }
function onTopicOrSessionChanged() { refresh() }
function openEditFromDetail(topic) {
  selected.value = { id: topic.id, title: topic.title, rowKind: 'TOPIC' }
  activeSessionId.value = null
  dialog.value = 'updateTopic'
}

async function openQuickAddSession(row) {
  try {
    const detail = await meetingTopicApi.detail(row.id)
    quickTopicDetail.value = detail
    quickSessionMode.value = detail.nonCanceledCount >= detail.plannedCount ? 'append' : 'add'
    quickSessionOpen.value = true
  } catch (err) {
    ElMessage.error(err.message || '读取主题详情失败')
  }
}

async function handleTopicAction(command, row) {
  if (!editableTopic(row)) return
  if (command === 'editTopic') {
    open('updateTopic', row)
    return
  }
  if (saving.value) return
  saving.value = true
  try {
    const detail = await meetingTopicApi.detail(row.id)
    const unfinishedCount = detail.sessions.filter(s => s.state === 'PLANNED' || s.state === 'RUNNING' || s.checkInState === 'OPEN').length
    const isEnd = command === 'endTopic'
    const tip = isEnd
      ? unfinishedCount > 0
        ? `当前主题进度为 ${detail.progressText}，尚有 ${unfinishedCount} 场未结束子会议。确认手动结束主题「${detail.title}」并级联关闭未结束子会议及签到窗口？结束后将禁止再添加或追加子会议。`
        : `当前主题进度为 ${detail.progressText}（无论是否达到计划次数均可手动结束）。确认结束主题「${detail.title}」？结束后将禁止再添加或追加子会议。`
      : `确认取消普通会议主题「${detail.title}」？${unfinishedCount > 0 ? `将同事务取消 ${unfinishedCount} 场未结束子会议并关闭签到窗口。` : ''}`
    await ElMessageBox.confirm(tip, isEnd ? '结束主题确认' : '取消主题确认', {
      type: 'warning',
      confirmButtonText: isEnd ? '确认结束主题' : '确认取消主题',
      cancelButtonText: '返回',
    })
    const res = await meetingTopicApi.changeState(detail.id, {
      targetState: isEnd ? 2 : 3,
      forceCloseActiveSessions: unfinishedCount > 0,
      version: detail.version,
      requestId: mkRequestId(),
    })
    await refresh()
    ElMessage.success(isEnd ? `主题已手动结束${res.closedSessionCount ? `（同步关闭 ${res.closedSessionCount} 场未结束子会议）` : ''}` : '主题已取消')
  } catch (err) {
    if (err instanceof Error) ElMessage.error(err.message)
  } finally {
    saving.value = false
  }
}

onMounted(async () => { await nextTick(); refresh() })
defineExpose({ refresh: resetSearch })
</script>
<style scoped>
.p08-sheet > :deep(.el-header){padding:0}
.p08-sheet > :deep(.el-header > .el-space){display:none}
.p08-sheet > :deep(.el-main){margin:0 20px;padding:0!important}
.p08-controls{padding-top:15px;padding-bottom:16px}
.p08-inline-query{display:flex;align-items:center;flex-wrap:wrap;gap:8px 18px;min-height:32px}
.p08-inline-query :deep(.el-form-item){margin:0}
.p08-inline-query :deep(.el-input),.p08-inline-query :deep(.el-select){width:168px}
.p08-inline-query :deep(.el-form-item__label){font-weight:400}
.p08-toolbar{display:flex;align-items:center;gap:12px;margin-top:14px;flex-wrap:wrap}
.p08-toolbar-note{font-size:12px;color:var(--el-text-color-secondary)}
.p08-sheet :deep(.el-table th.el-table__cell){background:#f7f8f9;font-weight:600}
.p08-sheet :deep(.el-table td.el-table__cell){padding:8px 0}
.p08-sheet :deep(.el-table .el-table__cell .cell){padding-inline:8px}
.p08-sheet :deep(.el-table .el-button--info){--el-button-bg-color:#0083a8;--el-button-border-color:#0083a8;--el-button-hover-bg-color:#128fb0;--el-button-hover-border-color:#128fb0;--el-button-active-bg-color:#006080;--el-button-active-border-color:#006080}
.p08-op-group{display:inline-flex;align-items:center;gap:5px;white-space:nowrap}
.p08-op-group :deep(.el-button){padding:5px 8px;margin-left:0!important}
.p08-title-cell{display:inline-flex;align-items:center;gap:6px;max-width:100%}
.p08-kind-tag{flex:none}
.p08-title-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.p08-progress-cell{display:inline-flex;align-items:center;gap:5px;cursor:default}
.p08-progress-pill{font-weight:700;letter-spacing:0.3px;min-width:44px;justify-content:center}
.p08-extra-tag{padding:0 5px}
.p08-single-label{color:var(--el-text-color-secondary);font-size:12px}
.p08-time-cell{display:flex;flex-direction:column;line-height:1.35;font-size:12px}
.p08-room-sub{color:var(--el-text-color-secondary);font-size:11px}
.p08-row-more{margin-left:0;vertical-align:middle}
.p08-ci-cell{display:inline-flex;align-items:center;gap:4px}
.p08-ci-sub{font-size:12px;color:var(--el-text-color-secondary)}
.p08-ci-ratio{font-size:12px;color:var(--el-text-color-secondary)}
.p08-sheet :deep(.c-page-bottom-zone){padding:14px 0 24px;margin-inline:20px;border-top:1px solid var(--el-border-color-lighter)}
</style>
