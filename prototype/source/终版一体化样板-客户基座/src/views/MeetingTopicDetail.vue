<template>
 <div class="p09-topic-shell" v-loading="loading">
  <div class="p09-topic-main" v-if="detail">
   <!-- 顶部标签与操作栏 -->
   <div class="p09-topic-header">
    <div class="p09-topic-tags">
     <el-tag size="small" type="primary">普通会议主题</el-tag>
     <el-tag size="small" :type="detail.state===1?'success':detail.state===2?'info':'danger'">
      {{ topicStateLabels[detail.state] }}
     </el-tag>
     <el-tag size="small" :type="detail.actualCount>=detail.plannedCount?'success':'primary'" effect="dark">
      开会进度 {{ detail.progressText }}
     </el-tag>
     <el-tag v-if="detail.hasExtra" size="small" type="warning" effect="plain">含追加会议</el-tag>
    </div>
    <div class="p09-topic-actions" v-if="detail.state===1">
     <el-tooltip :disabled="detail.nonCanceledCount < detail.plannedCount" content="计划内场次已排满，请点击【追加一次会议】以增加计划数并建会" placement="top">
      <el-button type="primary" size="small" :disabled="!!busy || detail.nonCanceledCount >= detail.plannedCount" @click="openSessionModal('add')">
       添加子会议
      </el-button>
     </el-tooltip>
     <el-button type="warning" size="small" :disabled="!!busy" @click="openSessionModal('append')">追加一次会议</el-button>
     <el-button size="small" :disabled="!!busy" @click="emit('edit-topic', detail)">编辑主题</el-button>
     <el-button type="success" size="small" plain :loading="busy==='end'" :disabled="!!busy" @click="changeTopicState(2)">结束主题</el-button>
     <el-button type="danger" size="small" plain :loading="busy==='cancel'" :disabled="!!busy" @click="changeTopicState(3)">取消主题</el-button>
    </div>
   </div>

   <el-alert v-if="detail.state!==1" :type="detail.state===2?'info':'error'" :closable="false" show-icon class="p09-closed-alert"
    :title="detail.state===2 ? `该主题已于 ${detail.endedAt || '—'} 由组织人手动结束，已禁止继续添加或追加子会议（历史子会议记录与纪要保持只读可查）。` : '该主题已取消，已禁止继续添加或追加子会议。'"/>

   <!-- KPI 概览与进度条 -->
   <div class="p09-topic-kpis">
    <div class="p09-tk-card">
     <div class="p09-tk-label">计划开会次数</div>
     <div class="p09-tk-val is-brand">{{ detail.plannedCount }}</div>
     <div class="p09-tk-sub">追加会议时自动 +1</div>
    </div>
    <div class="p09-tk-card">
     <div class="p09-tk-label">实际已开次数</div>
     <div class="p09-tk-val is-green">{{ detail.actualCount }}</div>
     <div class="p09-tk-sub">仅含进行中 + 已结束</div>
    </div>
    <div class="p09-tk-card">
     <div class="p09-tk-label">已排子会议</div>
     <div class="p09-tk-val">{{ detail.scheduledCount }}</div>
     <div class="p09-tk-sub">待开始 {{ detail.plannedSessionCount }} · 进行中 {{ detail.runningCount }}</div>
    </div>
    <div class="p09-tk-card">
     <div class="p09-tk-label">已取消场次</div>
     <div class="p09-tk-val is-muted">{{ detail.canceledCount }}</div>
     <div class="p09-tk-sub">不计入实际开会数</div>
    </div>
    <div class="p09-tk-card">
     <div class="p09-tk-label">计划达成率</div>
     <div class="p09-tk-val is-orange">{{ progressPct }}%</div>
     <div class="p09-tk-sub">达 100% 不自动结束</div>
    </div>
   </div>

   <div class="p09-topic-progress">
    <span class="p09-tp-label">主题开会进度（计划/实际已开）</span>
    <el-progress :percentage="Math.min(100, progressPct)" :stroke-width="10" style="flex:1"
     :status="detail.actualCount>=detail.plannedCount ? 'success' : ''"
     :format="() => `${detail.progressText}（计划 ${detail.plannedCount} 次 / 有效已开 ${detail.actualCount} 次）`"/>
   </div>

   <!-- 主题基础信息卡 -->
   <el-divider content-position="left">主题基本信息</el-divider>
   <el-descriptions :column="2" border size="small">
    <el-descriptions-item label="主题名称" :span="2"><strong>{{ detail.title }}</strong></el-descriptions-item>
    <el-descriptions-item label="关联项目">{{ detail.projectName || '未关联项目' }}</el-descriptions-item>
    <el-descriptions-item label="发起人 / 组织人">{{ detail.organizerName || '—' }}</el-descriptions-item>
    <el-descriptions-item label="主题状态">
     {{ topicStateLabels[detail.state] }}
     <span v-if="detail.state===1" class="p09-inline-hint">（仅支持组织人手动结束）</span>
    </el-descriptions-item>
    <el-descriptions-item label="手动结束时间">{{ detail.endedAt || '—' }}</el-descriptions-item>
    <el-descriptions-item label="主题说明" :span="2">{{ detail.description || '—' }}</el-descriptions-item>
   </el-descriptions>

   <!-- 子会议清单表 -->
   <el-divider content-position="left">子会议清单（共 {{ detail.sessions.length }} 场 · 每场独立维护参会人、海能签到与纪要）</el-divider>
   <el-table :data="detail.sessions" border size="small" empty-text="暂未排期子会议，请点击上方【添加子会议】按需逐条创建">
    <el-table-column label="场次" width="96">
     <template #default="{row}">
      <span class="p09-sess-no">第 {{ row.sessionNo }} 次</span>
      <el-tag v-if="row.isExtra===1" size="small" type="warning" effect="plain" class="p09-sess-extra">追加</el-tag>
     </template>
    </el-table-column>
    <el-table-column prop="title" label="子会议名称" min-width="165" show-overflow-tooltip/>
    <el-table-column label="会议时间" width="160">
     <template #default="{row}">
      <div class="p09-sess-time">
       <span>{{ row.startAt }}</span>
       <span>至 {{ (row.endAt || '').slice(11) }}</span>
      </div>
     </template>
    </el-table-column>
    <el-table-column prop="roomNo" label="地点" width="94" show-overflow-tooltip>
     <template #default="{row}">{{ row.roomNo || '—' }}</template>
    </el-table-column>
    <el-table-column label="参会" width="64" align="center">
     <template #default="{row}">{{ row.attendeeCount }}人</template>
    </el-table-column>
    <el-table-column label="会议状态" width="80">
     <template #default="{row}">
      <el-tag size="small" :type="row.state==='RUNNING'?'success':row.state==='PLANNED'?'warning':row.state==='CANCELED'?'danger':'info'" effect="plain">
       {{ stateLabels[row.state] }}
      </el-tag>
     </template>
    </el-table-column>
    <el-table-column label="签到 / 纪要" width="136">
     <template #default="{row}">
      <div class="p09-sess-ci">
       <el-tag size="small" :type="row.checkInState==='OPEN'?'success':row.checkInState==='CLOSED'?'info':'warning'" effect="plain">
        {{ checkInStateLabels[row.checkInState] }} ({{ row.signedCount }}/{{ row.attendeeCount }})
       </el-tag>
       <span class="p09-sess-min">纪要 {{ row.minutesCount }}</span>
      </div>
     </template>
    </el-table-column>
    <el-table-column label="操作" width="236" fixed="right">
     <template #default="{row}">
      <div class="p09-sess-ops">
       <el-button link type="primary" size="small" @click="emit('open-session', row.id)">场次详情</el-button>
       <template v-if="detail.state===1">
        <el-button v-if="row.state==='PLANNED' || row.state==='RUNNING'" link type="primary" size="small" @click="openSessionModal('edit', row)">编辑</el-button>
        <el-button v-if="row.state==='PLANNED'" link type="success" size="small" :disabled="!!busy" @click="changeSessionState(row, 'START')">开始会议</el-button>
        <el-button v-if="row.state==='RUNNING'" link type="warning" size="small" :disabled="!!busy" @click="changeSessionState(row, 'END')">结束会议</el-button>
        <el-button v-if="row.state!=='CANCELED'" link type="danger" size="small" :disabled="!!busy" @click="changeSessionState(row, 'CANCEL')">取消场次</el-button>
       </template>
      </div>
     </template>
    </el-table-column>
   </el-table>
  </div>

  <div class="p09-topic-footer">
   <el-button @click="emit('handle-cancel')">关闭</el-button>
  </div>

  <SessionFormDialog v-model="sessionModalOpen" :mode="sessionModalMode" :topic="detail" :session="editingSession" @saved="onSessionSaved"/>
 </div>
</template>
<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { meetingApi, meetingTopicApi } from '../api/owpApi'
import { checkInStateLabels, mkRequestId, stateLabels, topicStateLabels } from '../meeting-mock'
import SessionFormDialog from './SessionFormDialog.vue'

const props = defineProps({ topicId: { type: [Number, String], default: null } })
const emit = defineEmits(['handle-cancel', 'open-session', 'edit-topic', 'changed'])

const detail = ref(null)
const loading = ref(false)
const busy = ref('')
const sessionModalOpen = ref(false)
const sessionModalMode = ref('add')
const editingSession = ref(null)

const progressPct = computed(() => {
  if (!detail.value || !detail.value.plannedCount) return 0
  return Math.round((detail.value.actualCount / detail.value.plannedCount) * 100)
})

async function load() {
  if (!props.topicId) return
  loading.value = true
  try {
    detail.value = await meetingTopicApi.detail(props.topicId)
  } catch (err) {
    ElMessage.error(err.message || '加载主题详情失败')
  } finally {
    loading.value = false
  }
}

watch(() => props.topicId, () => load())
onMounted(load)

function openSessionModal(mode, session = null) {
  sessionModalMode.value = mode
  editingSession.value = session
  sessionModalOpen.value = true
}

async function onSessionSaved() {
  await load()
  emit('changed')
}

async function changeSessionState(row, action) {
  if (busy.value) return
  const labelMap = { START: '开始会议', END: '结束会议', CANCEL: '取消场次' }
  const warnMap = {
    START: `确定开始「${row.title}」？会议状态将变为「进行中」，主题实际开会数实时 +1。`,
    END: `确定结束「${row.title}」？若本场签到仍开启将同事务自动关闭。`,
    CANCEL: `确定取消「${row.title}」？将同事务关闭本场未结束签到${['RUNNING', 'ENDED'].includes(row.state) ? '，且主题实际开会数将实时 -1' : ''}。`,
  }
  try {
    await ElMessageBox.confirm(warnMap[action], `${labelMap[action]}确认`, {
      type: action === 'CANCEL' ? 'warning' : 'info',
      confirmButtonText: '确定',
      cancelButtonText: '返回',
    })
  } catch {
    return
  }
  busy.value = `${action}-${row.id}`
  try {
    const res = await meetingApi.changeState(row.id, { action, version: row.version, requestId: mkRequestId() })
    await load()
    emit('changed')
    ElMessage.success(`${labelMap[action]}成功${res.topicProgressText ? `，当前主题进度 ${res.topicProgressText}` : ''}`)
  } catch (err) {
    ElMessage.error(err.message || '状态更新失败')
  } finally {
    busy.value = ''
  }
}

async function changeTopicState(targetState) {
  if (busy.value || !detail.value) return
  const isEnd = targetState === 2
  const unfinished = detail.value.sessions.filter(s => s.state === 'PLANNED' || s.state === 'RUNNING' || s.checkInState === 'OPEN')
  const msg = isEnd
    ? unfinished.length > 0
      ? `当前主题进度 ${detail.value.progressText}，尚有 ${unfinished.length} 场未结束子会议。确认手动结束主题并级联关闭未结束子会议及签到窗口？结束后将禁止继续添加或追加子会议。`
      : `当前主题进度 ${detail.value.progressText}（达到计划次数不自动结束，未达计划次数亦可手动结束）。确认手动结束主题「${detail.value.title}」？结束后将彻底禁止添加或追加子会议。`
    : `确认取消主题「${detail.value.title}」？${unfinished.length > 0 ? `将同事务取消 ${unfinished.length} 场未结束子会议并关闭签到窗口。` : ''}`
  try {
    await ElMessageBox.confirm(msg, isEnd ? '结束主题确认' : '取消主题确认', {
      type: 'warning',
      confirmButtonText: isEnd ? '确认结束主题' : '确认取消主题',
      cancelButtonText: '返回',
    })
  } catch {
    return
  }
  busy.value = isEnd ? 'end' : 'cancel'
  try {
    const res = await meetingTopicApi.changeState(detail.value.id, {
      targetState,
      forceCloseActiveSessions: unfinished.length > 0,
      version: detail.value.version,
      requestId: mkRequestId(),
    })
    await load()
    emit('changed')
    ElMessage.success(isEnd ? `主题已手动结束${res.closedSessionCount ? `（同步关闭 ${res.closedSessionCount} 场子会议）` : ''}` : '主题已取消')
  } catch (err) {
    ElMessage.error(err.message || '操作失败')
  } finally {
    busy.value = ''
  }
}
</script>
<style scoped>
.p09-topic-shell{flex:1;min-height:0;display:flex;flex-direction:column}
.p09-topic-main{flex:1;min-height:0;overflow:auto;padding:2px 6px 12px 2px}
.p09-topic-header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.p09-topic-tags{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.p09-topic-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.p09-topic-actions .el-button+.el-button{margin-left:0}
.p09-closed-alert{margin-bottom:12px}
.p09-topic-kpis{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-bottom:10px}
.p09-tk-card{background:#f8fafc;border:1px solid var(--el-border-color-lighter);border-radius:4px;padding:8px 12px}
.p09-tk-label{font-size:12px;color:var(--el-text-color-secondary)}
.p09-tk-val{font-size:20px;font-weight:700;color:var(--el-text-color-primary);line-height:1.35}
.p09-tk-val.is-brand{color:#065798}
.p09-tk-val.is-green{color:#2f8e2e}
.p09-tk-val.is-orange{color:#cf8220}
.p09-tk-val.is-muted{color:#909399}
.p09-tk-sub{font-size:11px;color:var(--el-text-color-placeholder)}
.p09-topic-progress{display:flex;align-items:center;gap:12px;margin-bottom:8px;font-size:12px;color:var(--el-text-color-regular)}
.p09-tp-label{flex:none;font-weight:500}
.p09-inline-hint{font-size:12px;color:var(--el-text-color-secondary);margin-left:4px}
.p09-sess-no{font-weight:600;color:#065798}
.p09-sess-extra{margin-left:4px;padding:0 4px}
.p09-sess-time{display:flex;flex-direction:column;font-size:12px;line-height:1.35}
.p09-sess-ci{display:flex;flex-direction:column;gap:3px;align-items:flex-start}
.p09-sess-min{font-size:11px;color:var(--el-text-color-secondary)}
.p09-sess-ops{display:flex;flex-wrap:wrap;gap:2px 6px;align-items:center}
.p09-sess-ops .el-button+.el-button{margin-left:0}
.p09-topic-footer{border-top:1px solid var(--el-border-color-lighter);padding-top:10px;display:flex;justify-content:flex-end}
</style>
