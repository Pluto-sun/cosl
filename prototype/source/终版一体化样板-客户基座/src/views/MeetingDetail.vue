<template>
 <CDetail class="p09-detail" ref="cDetailRef" :data="detail" :fields="fields"
  title="会议详情" :all-data-ids="currentPageDataIds" :detail-api-func="meetingApi.detail"
  :enable-export="false" @handle-cancel="emit('handleCancel')" @navigate="navigate" @loaded="loaded">
  <template v-if="detail.id">
   <!-- 普通会子会议顶部面包屑与返回主题详情栏 -->
   <div v-if="detail.type==='NORMAL' && detail.topicId" class="p09-crumb-bar">
    <div class="p09-crumb-path">
     <span class="p09-crumb-node">会议管理</span>
     <span class="p09-crumb-sep">/</span>
     <el-button link type="primary" size="small" class="p09-crumb-link" @click="emit('back-to-topic')">{{ detail.topicTitle }}</el-button>
     <span class="p09-crumb-sep">/</span>
     <strong class="p09-crumb-curr">第 {{ detail.sessionNo }} 次：{{ detail.title }}</strong>
     <el-tag v-if="detail.isExtra===1" size="small" type="warning" effect="plain" style="margin-left:6px">追加</el-tag>
    </div>
    <el-button size="small" type="primary" plain @click="emit('back-to-topic')">← 返回主题详情</el-button>
   </div>

   <div class="p09-head-row">
    <div class="p09-head-tags">
     <el-tag size="small" :type="detail.type==='REVIEW'?'primary':detail.type==='STAGE'?'warning':'info'">{{typeLabels[detail.type]}}</el-tag>
     <el-tag size="small" :type="detail.state==='RUNNING'?'success':detail.state==='PLANNED'?'warning':detail.state==='CANCELED'?'danger':'info'">{{stateLabels[detail.state]}}</el-tag>
     <el-tag v-if="detail.topicProgressText" size="small" type="primary" effect="plain">所属主题进度 {{ detail.topicProgressText }}</el-tag>
     <el-tag v-if="checkInStatus" size="small" :type="checkInStatus.checkInState==='OPEN'?'success':checkInStatus.checkInState==='CLOSED'?'warning':'info'">
      {{checkInStateLabels[checkInStatus.checkInState]}}{{checkInStatus.checkInCloseReason?'（'+closeReasonLabels[checkInStatus.checkInCloseReason]+'）':''}}
     </el-tag>
    </div>
    <div v-if="(detail.type==='NORMAL' && detail.topicId && detail.topicState===1) || detail.type==='STAGE'" class="p09-actions">
     <el-button v-if="detail.permissions?.startSession" type="success" size="small" :loading="busy==='START'" :disabled="!!busy" @click="changeSessionState('START')">开始会议</el-button>
     <el-button v-if="detail.permissions?.endSession" type="warning" size="small" :loading="busy==='END'" :disabled="!!busy" @click="changeSessionState('END')">结束会议</el-button>
     <el-button v-if="detail.permissions?.cancelSession" type="danger" size="small" plain :loading="busy==='CANCEL'" :disabled="!!busy" @click="changeSessionState('CANCEL')">取消场次</el-button>
    </div>
   </div>

   <el-alert v-if="detail.type==='NORMAL' && detail.topicId && detail.topicState!==1" type="info" :closable="false" show-icon style="margin:6px 0 8px"
    title="所属普通会议主题已结束或已取消，本场子会议参会人、签到与纪要当前仅支持只读查看与下载。"/>

   <el-divider content-position="left">基本信息</el-divider>
   <el-descriptions :column="2" border size="small">
    <el-descriptions-item v-for="item in basic" :key="item.label" :label="item.label" :span="item.span||1">
     <template v-if="item.label==='会议资料' && detail.materials?.length">
      <el-button v-for="file in detail.materials" :key="file.filename" link type="primary" @click="downloadLocal(file)">{{file.title}}</el-button>
     </template>
     <span v-else>{{ item.value ?? '—' }}</span>
    </el-descriptions-item>
   </el-descriptions>

   <template v-if="checkInStatus">
    <el-divider content-position="left">参会与签到（本场独立维护 · 严禁 Web 代签）</el-divider>
    <div class="p09-checkin-toolbar">
     <div class="p09-checkin-meta">
      <span v-if="checkInStatus.checkInOpenedAt">开启时间：{{checkInStatus.checkInOpenedAt}}</span>
      <span v-else-if="detail.type==='REVIEW'">仅已接受邀请专家具备签到资格</span>
      <span v-else>参会人员通过海能 Work 模板 1021 卡片直达 P10 H5（2步式）完成签到</span>
      <span v-if="checkInStatus.checkInClosedAt">· 结束时间：{{checkInStatus.checkInClosedAt}}</span>
      <span v-if="detail.type==='NORMAL' || detail.type==='STAGE'" class="p09-h5-link">· H5 链接：<code>/owp/meetingCheckIn?source=hnwork&amp;id={{detail.id}}</code></span>
     </div>
     <div class="p09-actions">
      <el-button v-if="detail.permissions?.manageAttendees" size="small" :disabled="!!busy" @click="openAttendeesModal">维护本场参会人</el-button>
      <el-button v-if="checkInStatus.canOpen" type="primary" size="small" :loading="busy==='open'" :disabled="!!busy" @click="openCheckIn(false)">发起签到</el-button>
      <el-button v-if="checkInStatus.canReopen" type="primary" size="small" :loading="busy==='reopen'" :disabled="!!busy" @click="openCheckIn(true)">重新开启签到</el-button>
      <el-button v-if="checkInStatus.checkInState==='OPEN'" type="warning" size="small" :loading="busy==='remind'"
       :disabled="!!busy || !checkInStatus.canRemind" @click="remindCheckIn">
       {{checkInStatus.remindCooldownSeconds>0?`催签未签人 (${checkInStatus.remindCooldownSeconds}s)`:`催签未签人（${checkInStatus.summary.unsignedCount}）`}}
      </el-button>
      <el-button v-if="checkInStatus.canClose" type="danger" size="small" :loading="busy==='close'" :disabled="!!busy" @click="closeCheckIn">结束签到</el-button>
      <el-button v-if="(detail.type==='NORMAL' || detail.type==='STAGE') && checkInStatus.members?.length" size="small" type="success" plain :disabled="!!busy" @click="openH5Simulator">模拟 P10 H5 签到</el-button>
      <el-button size="small" :loading="loadingCheckIn" :disabled="!!busy" @click="refreshCheckIn(detail.id)">刷新状态</el-button>
     </div>
    </div>

    <div class="p09-kpi-grid">
     <div class="p09-kpi-box">
      <div class="p09-kpi-label">{{detail.type==='REVIEW'?'受邀总数':'本场参会总数'}}</div>
      <div class="p09-kpi-val">{{checkInStatus.summary.totalInvitedCount}}</div>
     </div>
     <div class="p09-kpi-box">
      <div class="p09-kpi-label">{{detail.type==='REVIEW'?'已接受（可签）':'应签人数'}}</div>
      <div class="p09-kpi-val is-blue">{{checkInStatus.summary.eligibleTargetCount}}</div>
     </div>
     <div class="p09-kpi-box">
      <div class="p09-kpi-label">已签到</div>
      <div class="p09-kpi-val is-green">{{checkInStatus.summary.signedCount}}</div>
     </div>
     <div class="p09-kpi-box">
      <div class="p09-kpi-label">待签到</div>
      <div class="p09-kpi-val is-orange">{{checkInStatus.summary.unsignedCount}}</div>
     </div>
     <div class="p09-kpi-box">
      <div class="p09-kpi-label">催签次数</div>
      <div class="p09-kpi-val">{{checkInStatus.checkInRemindCount}}</div>
     </div>
    </div>

    <div class="p09-progress-row">
     <span>签到进度</span>
     <el-progress :percentage="progressPct" :stroke-width="10" style="flex:1" :format="()=>`${checkInStatus.summary.signedCount} / ${checkInStatus.summary.eligibleTargetCount} (${progressPct}%)`"/>
    </div>

    <el-table :data="checkInStatus.members || []" border size="small" empty-text="暂无本场参会人员，可点击上方【维护本场参会人】添加" v-loading="loadingCheckIn">
     <el-table-column label="姓名" prop="userName" width="84"/>
     <el-table-column label="所属部门" prop="deptName" min-width="135" show-overflow-tooltip/>
     <el-table-column label="参会角色" width="90"><template #default="{row}">{{row.inviteRole===1?'评审专家':'参会人员'}}</template></el-table-column>
     <el-table-column label="邀请答复" width="100">
      <template #default="{row}">
       <el-tag v-if="detail.type==='REVIEW'" size="small" :type="row.inviteResponse==='ACCEPTED'?'success':row.inviteResponse==='PENDING'?'warning':'danger'">
        {{row.inviteResponse==='ACCEPTED'?'已接受':row.inviteResponse==='PENDING'?'未答复':'已拒绝'}}
       </el-tag>
       <span v-else class="p09-muted">—</span>
      </template>
     </el-table-column>
     <el-table-column label="签到资格" width="98">
      <template #default="{row}">
       <span :style="{color:row.eligibleForCheckIn?'#1d63b8':'#909399'}">{{row.eligibleForCheckIn?'可签到':'暂不可签'}}</span>
      </template>
     </el-table-column>
     <el-table-column label="海能推送" width="96">
      <template #default="{row}">
       <el-tag v-if="row.latestPushState==='SUCCESS'" size="small" type="primary">已推送</el-tag>
       <el-tag v-else-if="row.latestPushState==='FAILED'" size="small" type="danger">失败</el-tag>
       <span v-else class="p09-muted">未推送</span>
      </template>
     </el-table-column>
     <el-table-column label="签到状态" width="92">
      <template #default="{row}">
       <el-tag v-if="!row.eligibleForCheckIn" size="small" type="info">—</el-tag>
       <el-tag v-else-if="row.signed" size="small" type="success">已签到</el-tag>
       <el-tag v-else size="small" type="warning">待签到</el-tag>
      </template>
     </el-table-column>
     <el-table-column label="签到时间" min-width="155"><template #default="{row}">{{row.signedAt || '—'}}</template></el-table-column>
    </el-table>

    <div v-if="checkInStatus.pushLogs?.length" class="p09-push-logs">
     <div class="p09-push-title">海能卡片推送记录</div>
     <div v-for="log in checkInStatus.pushLogs.slice(0, 3)" :key="log.batchNo" class="p09-push-item">
      <span>[{{log.pushedAt}}] {{log.pushType}} · 成功 {{log.successCount}} 人<template v-if="log.failCount">，失败 {{log.failCount}} 人</template>（{{log.targetNames}}）</span>
     </div>
    </div>

    <div v-if="detail.review && (detail.permissions?.openScoring || detail.review.state!=='READY')" class="p09-section-line p09-actions p09-scoring-entry">
     <el-button v-if="detail.permissions?.openScoring && detail.review.state==='READY'" type="success" size="small"
      :disabled="!!busy || checkInStatus.summary.signedCount < detail.review.minExpertCount" :loading="busy==='roster'" @click="previewScoring">
      发起打分（已签 {{checkInStatus.summary.signedCount}} / 最低 {{detail.review.minExpertCount}} 人）
     </el-button>
     <el-button v-else-if="detail.review.state!=='READY'" type="primary" size="small"
      :disabled="!!busy" @click="progressOpen=true">查看打分进度</el-button>
     <el-button v-if="detail.review.state==='SCORING'" type="warning" size="small" :loading="busy==='remindScoring'"
      :disabled="!!busy || detail.review.unsubmittedCount===0 || scoringCooldown>0" @click="remindScoring">
      {{scoringCooldown>0?`催办打分 (${scoringCooldown}s)`:`催办打分（未交 ${detail.review.unsubmittedCount} 人）`}}
     </el-button>
     <span>{{detail.review.state==='READY'?'确认发起打分后将锁定参评名单、自动结束签到并向专家推送海能打分通知。':'已自动发送打分通知，可点击「催办打分」向未提交专家再次发送提醒。'}}</span>
    </div>
   </template>

   <el-divider content-position="left">会议纪要（本场独立归档）</el-divider>
   <div class="p09-section-line p09-actions" v-if="detail.permissions?.minutes">
    <el-button size="small" type="primary" @click="openFile('minutes')">导入成品纪要</el-button>
    <span v-if="detail.type==='STAGE'">阶段会支持文本纪要（AI草稿）与成品纪要双重留痕</span>
   </div>
   <el-table :data="detail.minutes || []" border size="small" empty-text="暂无本场纪要版本">
    <el-table-column label="版本" width="62"><template #default="{row}">V{{row.version}}</template></el-table-column>
    <el-table-column prop="title" label="纪要名称" min-width="130" show-overflow-tooltip/>
    <el-table-column label="来源" min-width="98"><template #default="{row}">{{row.state==='IMPORTED'?'导入成品':'人工确认'}}</template></el-table-column>
    <el-table-column prop="uploader" label="记录人" min-width="90"/>
    <el-table-column prop="at" label="记录时间" min-width="138"/>
    <el-table-column label="操作" min-width="124">
     <template #default="{row}">
      <el-button link type="primary" size="small" @click="showMinutes(row)">查看</el-button>
      <el-button link type="primary" size="small" @click="download(row)">{{row.state==='IMPORTED'?'下载':'导出'}}</el-button>
     </template>
    </el-table-column>
   </el-table>
   <div v-if="detail.permissions?.text" class="p09-text">
    <div class="p09-section-line"><strong>文本纪要</strong><span>支持手工录入或导入 .txt 文本生成纪要草稿</span></div>
    <el-input v-model="sourceText" type="textarea" :rows="3" maxlength="12000" show-word-limit aria-label="会议文本"
     placeholder="请输入本场会议记录内容，或点击下方导入文本"/>
    <div class="p09-section-line p09-actions">
     <el-button size="small" @click="openFile('text')">导入文本</el-button>
     <el-button size="small" :disabled="!!busy || !sourceText.trim()" @click="storeText">保存文本</el-button>
     <el-button type="primary" size="small" :loading="busy==='generate'" :disabled="!!busy || !sourceText.trim()" @click="generate">
      {{detail.job?.state==='FAILED'?'重试生成':'生成纪要'}}
     </el-button>
    </div>
    <el-alert v-if="detail.job?.state==='FAILED'" title="纪要生成失败，已保留会议文本，可点击重试生成。" type="warning" :closable="false" show-icon/>
    <template v-if="detail.job?.state==='DRAFT'">
     <div class="p09-section-line p09-actions"><strong>纪要草稿</strong><span>核对确认后生成正式纪要版本</span></div>
     <el-input v-model="draftText" type="textarea" :rows="5" maxlength="15000" show-word-limit aria-label="纪要草稿"/>
     <div class="p09-section-line p09-actions"><el-button type="primary" size="small" :loading="busy==='confirm'" :disabled="!!busy || !draftText.trim()" @click="confirmDraft">确认生成正式纪要</el-button></div>
    </template>
   </div>

   <!-- 维护本场独立参会人弹窗 -->
   <el-dialog v-model="attendeeModalOpen" title="维护本场参会人员（仅影响当前子会议）" width="min(540px, 94vw)" append-to-body :close-on-click-modal="false" destroy-on-close>
    <el-form label-width="96px">
     <el-form-item label="当前场次">{{ detail.title }}</el-form-item>
     <el-form-item label="本场参会人">
      <el-select v-model="editAttendeeIds" multiple filterable clearable placeholder="请选择本场参会人员" style="width:100%">
       <el-option v-for="p in meetingPeople" :key="p.id" :value="p.id" :label="`${p.name}（${p.deptName}）`"/>
      </el-select>
     </el-form-item>
    </el-form>
    <template #footer>
     <el-button :disabled="busy==='attendees'" @click="attendeeModalOpen=false">取消</el-button>
     <el-button type="primary" :loading="busy==='attendees'" @click="saveAttendees">保存名单</el-button>
    </template>
   </el-dialog>

   <!-- P10 H5 嵌入式模拟签到弹窗 -->
   <el-dialog v-model="h5SimOpen" title="海能 Work P10 会议签到模拟（模板 1021 深链）" width="min(460px, 94vw)" append-to-body destroy-on-close>
    <div class="p09-h5-sim-bar">
     <span>切换模拟签到人：</span>
     <el-select v-model="h5SimUserId" size="small" style="width:200px">
      <el-option v-for="m in (checkInStatus?.members || [])" :key="m.userId" :value="m.userId" :label="`${m.userName}（${m.signed ? '已签' : '待签'}）`"/>
     </el-select>
    </div>
    <WorkCheckIn :meeting-id="detail.id" :user-id="h5SimUserId" :embedded="true" @close="h5SimOpen=false" @signed="onH5Signed"/>
   </el-dialog>

   <el-dialog v-model="scoringConfirmOpen" title="确认发起打分" width="min(660px, 94vw)" class="p09-scoring-confirm"
    append-to-body :close-on-click-modal="false" :close-on-press-escape="busy!=='start'" :show-close="busy!=='start'" destroy-on-close>
    <template v-if="scoringPreview">
     <el-descriptions :column="1" border size="small">
      <el-descriptions-item label="评分表">{{scoringPreview.sheet}}</el-descriptions-item>
      <el-descriptions-item label="评审规则">{{scoringPreview.rule}}（至少 {{scoringPreview.minExpertCount}} 位已签到专家）</el-descriptions-item>
      <el-descriptions-item label="当前签到状态">{{checkInStateLabels[scoringPreview.checkInState]}}（已接受 {{scoringPreview.acceptedCount}} 人 / 已签到 {{scoringPreview.signedCount}} 人）</el-descriptions-item>
     </el-descriptions>
     <p><strong>合格参评专家（{{scoringPreview.eligible.length}} / 最低 {{scoringPreview.minExpertCount}} 人）</strong></p>
     <el-table :data="scoringPreview.eligible" size="small" border empty-text="暂无符合条件的已签到专家">
      <el-table-column label="专家" prop="expertName"/>
      <el-table-column label="签到时间" prop="signedAt"/>
     </el-table>
     <div v-if="scoringPreview.eligible.length >= scoringPreview.minExpertCount" class="cfg-line cfg-spaced">
      <span><strong>评审组长{{scoringPreview.leaderRequired ? '（规则必填）' : '（选填）'}}</strong></span>
      <el-select v-model="leaderId" clearable aria-label="P09选择组长" placeholder="从合格已签到专家中选择" style="width:220px">
       <el-option v-for="x in scoringPreview.eligible" :key="x.expertId" :value="x.expertId" :label="x.expertName"/>
      </el-select>
     </div>
     <el-alert v-if="scoringPreview.eligible.length < scoringPreview.minExpertCount" class="p09-scoring-note"
      :title="'合格已签到专家人数（'+scoringPreview.eligible.length+'）不足规则最低人数（'+scoringPreview.minExpertCount+' 人），请等待专家完成签到后再试。'" type="warning" :closable="false"/>
     <p v-else class="p09-scoring-note">确认发起后将锁定参评名单、自动结束本场签到，并向入围专家推送个人评分任务。</p>
    </template>
    <template #footer>
     <el-button :disabled="busy==='start'" @click="scoringConfirmOpen=false">返回</el-button>
     <el-button type="primary" :loading="busy==='start'" :disabled="!canConfirmScoring" @click="startScoring">确认发起</el-button>
    </template>
   </el-dialog>

   <el-dialog v-model="progressOpen" title="评审打分状态提示" width="min(520px, 94vw)" append-to-body destroy-on-close>
    <p style="margin:0;line-height:1.7;">当前评审会已发起打分，完整评分进度、更正审批及正式结论请在「评审流程管理 → 统一评审查询」查看。</p>
    <template #footer><el-button type="primary" @click="progressOpen=false">知道了</el-button></template>
   </el-dialog>

   <el-dialog v-model="panelOpen" :title="panelMode==='preview'?'查看纪要':panelMode==='text'?'导入会议文本':'导入成品纪要'"
    width="min(520px, 94vw)" append-to-body :close-on-click-modal="false" destroy-on-close>
    <template v-if="panelMode==='preview' && preview">
     <el-descriptions :column="1" border><el-descriptions-item label="版本">V{{preview.version}}</el-descriptions-item><el-descriptions-item label="名称">{{preview.title}}</el-descriptions-item></el-descriptions>
     <pre v-if="preview.text || preview.file?.text" class="p09-preview">{{preview.text||preview.file?.text}}</pre>
     <p v-else>该文件不支持弹窗内预览，请下载后查看。</p>
    </template>
    <template v-else>
     <p>{{panelMode==='text'?'支持导入 .txt 文本文件（不超过 256 KB）。':'支持导入 .txt、.pdf、.docx 纪要文件。'}}</p>
     <input type="file" aria-label="选择本地文件" :accept="panelMode==='text'?'.txt':'.txt,.pdf,.docx'" @change="e=>localFile=e.target.files?.[0]||null"/>
    </template>
    <template #footer>
     <el-button @click="panelOpen=false">{{panelMode==='preview'?'关闭':'取消'}}</el-button>
     <el-button v-if="panelMode!=='preview'" type="primary" :loading="busy==='file'" :disabled="!!busy || !localFile" @click="importFile">确定导入</el-button>
    </template>
   </el-dialog>
  </template>
 </CDetail>
</template>
<script setup>
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import CDetail from '@/components/CDetail.vue'
import WorkCheckIn from './WorkCheckIn.vue'
import { meetingApi, reviewRoundApi } from '../api/owpApi'
import { checkInStateLabels, closeReasonLabels, downloadLocal, meetingPeople, mkRequestId, readLocalFile, stageAttachment, stateLabels, typeLabels } from '../meeting-mock'

const props = defineProps({ dataId: { type: [Number, String], default: null }, currentPageDataIds: { type: Array, default: () => [] } })
const emit = defineEmits(['handleCancel', 'setRowSelect', 'changed', 'back-to-topic'])
const cDetailRef = ref(null), detail = reactive({ id: null }), checkInStatus = ref(null), loadingCheckIn = ref(false)
const sourceText = ref(''), draftText = ref(''), busy = ref('')
const panelOpen = ref(false), panelMode = ref(''), localFile = ref(null), preview = ref(null)
const scoringConfirmOpen = ref(false), progressOpen = ref(false), scoringPreview = ref(null), leaderId = ref(null)
const attendeeModalOpen = ref(false), editAttendeeIds = ref([])
const h5SimOpen = ref(false), h5SimUserId = ref(null)
const scoringCooldown = ref(0)
let cooldownTimer = null

function syncScoringCooldown(sec) {
  scoringCooldown.value = Math.max(0, Number(sec || 0))
  if (cooldownTimer) { clearInterval(cooldownTimer); cooldownTimer = null }
  if (scoringCooldown.value > 0) {
    cooldownTimer = setInterval(() => {
      if (scoringCooldown.value > 0) scoringCooldown.value--
      else { clearInterval(cooldownTimer); cooldownTimer = null }
    }, 1000)
  }
}
onUnmounted(() => { if (cooldownTimer) clearInterval(cooldownTimer) })

const progressPct = computed(() => {
  const s = checkInStatus.value?.summary
  if (!s || !s.eligibleTargetCount) return 0
  return Math.round((s.signedCount / s.eligibleTargetCount) * 100)
})
const canConfirmScoring = computed(() => {
  const sp = scoringPreview.value
  if (!sp || busy.value || sp.eligible.length < sp.minExpertCount) return false
  if (sp.leaderRequired && !sp.eligible.some(x => x.expertId === leaderId.value)) return false
  return true
})
const fields = [{ label: '会议名称', key: 'title' }, { label: '会议类型', key: 'type' }, { label: '会议状态', key: 'state' }]
const basic = computed(() => {
  const items = [
    { label: '会议名称', value: detail.title, span: 2 },
    { label: '关联项目 / 阶段', value: (detail.projectName || '未关联') + (detail.stageName ? ' / ' + detail.stageName : '') },
    { label: '会议室 / 地点', value: detail.roomNo || '—' },
    { label: '开始时间', value: detail.startAt },
    { label: '结束时间', value: detail.endAt },
    { label: '组织人', value: detail.organizer },
    { label: '会议资料', value: '无' },
  ]
  if (detail.type === 'NORMAL' && detail.topicId) {
    items.unshift({ label: '所属普通会主题', value: `${detail.topicTitle}（第 ${detail.sessionNo} 次${detail.isExtra === 1 ? ' · 追加场次' : ''}）`, span: 2 })
  }
  if (detail.type === 'STAGE') {
    items.push({ label: '指定参会角色', value: detail.roleCodes?.length ? detail.roleCodes.join('、') : 'PROJECT_MGR、TECH_LEAD' })
    items.push({ label: '会议说明', value: '来源业务发起的阶段会，支持海能 1021 签到控台及文本/成品纪要管理' })
  }
  if (detail.review) {
    items.push(
      { label: '评审轮次', value: '第 ' + detail.review.round + ' 轮 · ' + detail.review.reference },
      { label: '评审进度', value: detail.review.progress },
    )
  }
  return items
})

onMounted(() => cDetailRef.value?.getDetail(props.dataId))
watch(() => props.dataId, val => { if (val != null) cDetailRef.value?.getDetail(val) })
function navigate(id) { emit('setRowSelect', id) }

async function refreshCheckIn(id) {
  if (!id) return
  loadingCheckIn.value = true
  try { const st = await meetingApi.checkInStatus(id); if (detail.id === id) checkInStatus.value = st }
  catch (err) { if (detail.id === id) ElMessage.error(err.message) }
  finally { if (detail.id === id) loadingCheckIn.value = false }
}

function loaded(row) {
  sourceText.value = row.content?.text || ''
  draftText.value = row.job?.state === 'DRAFT' ? row.job?.text || '' : ''
  panelOpen.value = false
  checkInStatus.value = row.checkInStatus || null
  loadingCheckIn.value = false
  scoringConfirmOpen.value = false
  progressOpen.value = false
  scoringPreview.value = null
  leaderId.value = null
  syncScoringCooldown(row.review?.scoringRemindCooldownSeconds || 0)
}

async function fresh(id, { draft = false } = {}) {
  const row = await meetingApi.detail(id)
  if (detail.id !== id) return
  Object.assign(detail, row)
  checkInStatus.value = row.checkInStatus || null
  syncScoringCooldown(row.review?.scoringRemindCooldownSeconds || 0)
  if (draft) draftText.value = row.job?.state === 'DRAFT' ? row.job?.text || '' : ''
}

async function act(key, fn) {
  if (busy.value) return
  const id = detail.id
  busy.value = key
  try { await fn(id) } catch (err) { ElMessage.error(err.message || '操作失败') }
  finally { busy.value = '' }
}

function openAttendeesModal() {
  editAttendeeIds.value = [...(detail.attendeeIds || [])]
  attendeeModalOpen.value = true
}

const saveAttendees = () => act('attendees', async id => {
  await meetingApi.saveAttendees(id, { userIds: editAttendeeIds.value, version: detail.version, requestId: mkRequestId() })
  await fresh(id)
  emit('changed')
  attendeeModalOpen.value = false
  ElMessage.success('本场参会人员已更新')
})

function openH5Simulator() {
  const members = checkInStatus.value?.members || []
  const unsigned = members.find(m => !m.signed) || members[0]
  h5SimUserId.value = unsigned?.userId || 204
  h5SimOpen.value = true
}

async function onH5Signed() {
  await fresh(detail.id)
  emit('changed')
}

async function changeSessionState(action) {
  const labelMap = { START: '开始会议', END: '结束会议', CANCEL: '取消场次' }
  const warnMap = {
    START: `确定开始「${detail.title}」？主题实际开会数将实时 +1。`,
    END: `确定结束「${detail.title}」？未结束的签到窗口将同事务自动关闭。`,
    CANCEL: `确定取消「${detail.title}」？未结束的签到窗口将同事务自动关闭${['RUNNING', 'ENDED'].includes(detail.state) ? '，且主题实际开会数实时 -1' : ''}。`,
  }
  try {
    await ElMessageBox.confirm(warnMap[action], `${labelMap[action]}确认`, { type: action === 'CANCEL' ? 'warning' : 'info' })
  } catch { return }
  await act(action, async id => {
    const res = await meetingApi.changeState(id, { action, version: detail.version, requestId: mkRequestId() })
    await fresh(id)
    emit('changed')
    ElMessage.success(`${labelMap[action]}成功${res.topicProgressText ? `，主题进度 ${res.topicProgressText}` : ''}`)
  })
}

const openCheckIn = (reopen = false) => act(reopen ? 'reopen' : 'open', async id => {
  const res = await meetingApi.openCheckIn(id, { requestId: mkRequestId(), reopen })
  await fresh(id); emit('changed')
  ElMessage.success((reopen ? '已重新开启签到' : '已发起签到') + '，并向 ' + res.pushSuccessCount + ' 人推送海能 Work 卡片')
})

const remindCheckIn = () => act('remind', async id => {
  const res = await meetingApi.remindCheckIn(id, { requestId: mkRequestId(), userIds: [] })
  await fresh(id)
  ElMessage.success('已向 ' + res.remindedCount + ' 名未签人员发送海能 Work 催签提醒')
})

const closeCheckIn = () => act('close', async id => {
  await meetingApi.closeCheckIn(id, { requestId: mkRequestId() })
  await fresh(id); emit('changed')
  ElMessage.success('已手动结束签到')
})

const previewScoring = () => act('roster', async id => {
  const previewData = await reviewRoundApi.scoringPreview(detail.review.roundId)
  if (detail.id !== id) return
  scoringPreview.value = { ...previewData, requestId: mkRequestId() }; leaderId.value = null; scoringConfirmOpen.value = true
})

const startScoring = () => act('start', async id => {
  const sp = scoringPreview.value
  const res = await reviewRoundApi.openScoring(sp.roundId, { roundVersion: sp.roundVersion, meetingVersion: sp.meetingVersion, leaderId: leaderId.value, requestId: sp.requestId })
  await fresh(id); emit('changed'); scoringConfirmOpen.value = false
  ElMessage.success('已锁定 ' + res.lockedCount + ' 位专家名单并发起打分，签到已自动结束，已向 ' + res.notifySuccessCount + ' 位专家推送海能打分通知')
})

const remindScoring = () => act('remindScoring', async id => {
  const res = await reviewRoundApi.remind(detail.review.roundId, { category: 1, source: 'p09', requestId: mkRequestId() })
  await fresh(id)
  syncScoringCooldown(res.remindCooldownSeconds || 60)
  ElMessage.success(res.message || ('已向 ' + res.recipientCount + ' 位未提交专家发送打分催办通知'))
})

const storeText = () => act('text', async id => { await meetingApi.saveContent(id, { sourceType: 1, text: sourceText.value, requestId: mkRequestId() }); await fresh(id, { draft: true }); ElMessage.success('文本已保存') })
const generate = () => act('generate', async id => {
  let content = detail.content
  if (content?.text !== sourceText.value.trim()) { const res = await meetingApi.saveContent(id, { sourceType: 1, text: sourceText.value, requestId: mkRequestId() }); content = { id: res.contentId } }
  await meetingApi.generateMinutes(id, { contentId: content.id, requestId: mkRequestId() }); await fresh(id, { draft: true })
})
const confirmDraft = () => act('confirm', async id => { await meetingApi.confirmMinutes(id, { jobId: detail.job.id, confirmedText: draftText.value, version: detail.job.version, requestId: mkRequestId() }); await fresh(id, { draft: true }); ElMessage.success('纪要已确认') })
function openFile(mode) { panelMode.value = mode; localFile.value = null; panelOpen.value = true }
function showMinutes(row) { preview.value = row; panelMode.value = 'preview'; panelOpen.value = true }
const importFile = () => act('file', async id => {
  const textMode = panelMode.value === 'text'
  const file = await readLocalFile(localFile.value, textMode ? ['txt'] : ['txt', 'pdf', 'docx'])
  if (detail.id !== id) return
  const attachmentId = stageAttachment(file)
  if (textMode) { await meetingApi.saveContent(id, { sourceType: 2, attachmentId, requestId: mkRequestId() }); sourceText.value = file.text.trim() }
  else await meetingApi.importMinutes(id, { attachmentId, title: file.filename, requestId: mkRequestId() })
  await fresh(id, { draft: textMode }); panelOpen.value = false; ElMessage.success(textMode ? '文本已导入' : '成品纪要已导入')
})
const download = row => act('download', async id => { downloadLocal(row.state === 'IMPORTED' ? row.file : await meetingApi.exportMinutes(id, row.id, { format: 'TXT' })) })
</script>
<style>
.p09-modal.el-dialog{height:82vh;display:flex;flex-direction:column}
.p09-modal>.el-dialog__body{height:auto;min-height:0;flex:1;display:flex;flex-direction:column}
.p09-detail{flex:1;min-height:0}
.p09-detail>.el-main{overflow:auto;min-height:0;padding-inline-end:6px!important}
.p09-detail>.el-footer{border-top:1px solid var(--el-border-color-lighter);margin-top:8px}
.p09-crumb-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;background:#f0f6fc;border:1px solid #d4e6f6;border-radius:6px;padding:7px 12px;margin-bottom:10px;font-size:13px}
.p09-crumb-path{display:flex;align-items:center;flex-wrap:wrap;gap:4px}
.p09-crumb-node{color:var(--el-text-color-secondary)}
.p09-crumb-sep{color:#a8abb2;margin:0 2px}
.p09-crumb-link{padding:0!important;height:auto!important;font-size:13px}
.p09-crumb-curr{color:#065798}
.p09-head-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px}
.p09-head-tags{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.p09-detail .el-divider--horizontal{margin:14px 0 12px}
.p09-detail .el-descriptions__table.is-bordered .el-descriptions__cell{padding:6px 10px}
.p09-detail .el-descriptions__label{width:130px}
.p09-checkin-toolbar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
.p09-checkin-meta{font-size:12px;color:var(--el-text-color-secondary);line-height:1.5}
.p09-h5-link code{background:#f4f4f5;padding:1px 5px;border-radius:3px;color:#065798;font-size:11px}
.p09-h5-sim-bar{display:flex;align-items:center;gap:8px;margin-bottom:10px;font-size:13px}
.p09-kpi-grid{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-bottom:10px}
.p09-kpi-box{background:#f8fafc;border:1px solid var(--el-border-color-lighter);border-radius:4px;padding:7px 10px}
.p09-kpi-label{font-size:12px;color:var(--el-text-color-secondary)}
.p09-kpi-val{font-size:18px;font-weight:700;color:var(--el-text-color-primary)}
.p09-kpi-val.is-blue{color:#1d63b8}
.p09-kpi-val.is-green{color:#2f8e2e}
.p09-kpi-val.is-orange{color:#cf8220}
.p09-progress-row{display:flex;align-items:center;gap:12px;margin-bottom:10px;font-size:12px;color:var(--el-text-color-regular)}
.p09-push-logs{margin-top:10px;background:#fafafa;border:1px dashed var(--el-border-color);border-radius:4px;padding:8px 12px;font-size:12px;color:var(--el-text-color-regular)}
.p09-push-title{font-weight:600;margin-bottom:4px;color:var(--el-text-color-primary)}
.p09-push-item{line-height:1.6}
.p09-section-line{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;color:var(--el-text-color-secondary);font-size:13px;margin:8px 0}
.p09-section-line strong{color:var(--el-text-color-primary)}
.p09-actions{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.p09-actions .el-button+.el-button{margin-left:0}
.p09-muted{color:var(--el-text-color-placeholder)}
.p09-text{margin:14px 0}
.p09-scoring-entry{margin-top:12px;padding-top:10px;border-top:1px solid var(--el-border-color-lighter)}
.p09-scoring-note{margin-top:12px;color:var(--el-text-color-secondary);font-size:13px;line-height:1.6}
.p09-preview{white-space:pre-wrap;overflow-wrap:anywhere;max-height:42vh;overflow:auto}
</style>
