<template>
 <div :class="['p10-view', { 'is-embedded': embedded }]">
  <!-- 对齐 cosl-oc-h5-sys-develop user/index.vue 弧形海油蓝渐变顶区 -->
  <div class="p10-header-bg"></div>

  <div class="p10-shell">
   <header class="p10-navbar">
    <button class="p10-nav-btn" type="button" @click="$emit('close')">‹ 返回</button>
    <div class="p10-nav-title">会议签到</div>
    <button class="p10-nav-btn" type="button" @click="loadDetail">刷新</button>
   </header>

   <main class="p10-body" v-if="detail">
    <!-- 悬浮白色主卡：会议基础信息（参照 user-card + info-item） -->
    <section class="p10-card">
     <div class="p10-group-title">
      <span class="p10-bar"></span>
      <span class="p10-group-text">{{detail.inRoster ? (detail.meetingType==='REVIEW'?'评审会签到':'普通会议签到') : '会议信息'}}</span>
      <span class="p10-org">组织人：{{detail.organizerName}}</span>
     </div>
     <h1 class="p10-title">{{detail.title}}</h1>
     <div class="p10-info-list" v-if="detail.inRoster">
      <div class="p10-info-item"><span class="p10-k">关联项目 / 阶段</span><span class="p10-v">{{detail.bizTitle}}{{detail.stageName ? ' / ' + detail.stageName : ''}}</span></div>
      <div class="p10-info-item"><span class="p10-k">计划时间</span><span class="p10-v">{{detail.startAt}} ~ {{detail.endAt.slice(11)}}</span></div>
      <div class="p10-info-item"><span class="p10-k">会议室地点</span><span class="p10-v">{{detail.roomNo || '—'}}</span></div>
      <div class="p10-info-item">
       <span class="p10-k">参会身份</span>
       <span class="p10-v">
        {{detail.currentUser.userName}} · {{detail.currentUser.inviteRole===1?'评审专家':'参会人员'}}
        <template v-if="detail.meetingType==='REVIEW'">
         （<span :style="{color: detail.currentUser.inviteResponse==='ACCEPTED' ? '#1D9B28' : '#B56F00'}">{{inviteText}}</span>）
        </template>
       </span>
      </div>
     </div>
     <div class="p10-info-list" v-else>
      <div class="p10-info-item"><span class="p10-k">当前账号</span><span class="p10-v">{{detail.currentUser.userName}}</span></div>
      <div class="p10-info-item"><span class="p10-k">受邀状态</span><span class="p10-v">不在本场名单内</span></div>
     </div>
    </section>

    <!-- 签到状态与凭证白卡 -->
    <section class="p10-card p10-hero" v-if="uiPhase==='ready'">
     <div class="p10-hero-icon is-ready">✓</div>
     <div class="p10-hero-title">签到进行中</div>
     <div class="p10-hero-desc">{{detail.nextStepHint}}</div>
    </section>

    <section class="p10-card p10-hero" v-else-if="uiPhase==='signed'">
     <div class="p10-hero-icon is-signed">✔</div>
     <div class="p10-hero-title">已完成签到</div>
     <div class="p10-hero-desc">您已成功完成本场会议签到。</div>
     <div class="p10-voucher">
      <div class="p10-v-row"><span>签到人</span><strong>{{detail.currentUser.userName}}</strong></div>
      <div class="p10-v-row"><span>签到时间</span><strong class="mono">{{detail.signedAt}}</strong></div>
      <div class="p10-v-row"><span>凭证编号</span><strong class="mono">{{detail.attendanceId}}</strong></div>
      <div class="p10-v-row"><span>后续提示</span><span>{{detail.nextStepHint}}</span></div>
     </div>
    </section>

    <section class="p10-card p10-hero" v-else-if="uiPhase==='invite_blocked'">
     <div class="p10-hero-icon is-warn">!</div>
     <div class="p10-hero-title">{{detail.ineligibleReason==='INVITATION_DECLINED' ? '已拒绝邀请，无法签到' : '尚未接受邀请，暂不可签到'}}</div>
     <div class="p10-hero-desc">{{detail.nextStepHint}}</div>
    </section>

    <section class="p10-card p10-hero" v-else-if="uiPhase==='closed'">
     <div class="p10-hero-icon is-closed">⏹</div>
     <div class="p10-hero-title">{{detail.ineligibleReason==='CHECK_IN_NOT_STARTED' ? '本场签到尚未发起' : '签到已结束，无法再签'}}</div>
     <div class="p10-hero-desc">{{detail.nextStepHint}}</div>
    </section>

    <section class="p10-card p10-hero" v-else>
     <div class="p10-hero-icon is-denied">✕</div>
     <div class="p10-hero-title">暂无本场会议签到权限</div>
     <div class="p10-hero-desc">{{detail.nextStepHint}}</div>
    </section>

    <div v-if="toastMsg" class="p10-toast">{{toastMsg}}</div>
   </main>

   <footer class="p10-sticky-bar" v-if="detail">
    <button v-if="uiPhase==='ready'" class="p10-btn is-primary" :disabled="submitting" @click="submitCheckIn">
     {{submitting ? '正在签到...' : '确认签到'}}
    </button>
    <button v-else-if="uiPhase==='signed'" class="p10-btn is-success" disabled>
     已完成签到（{{detail.signedAt?.slice(11)}}）
    </button>
    <template v-else-if="uiPhase==='invite_blocked'">
     <button class="p10-btn is-disabled" disabled>{{detail.ineligibleReason==='INVITATION_DECLINED' ? '不可签到（已拒绝邀请）' : '不可签到（待答复邀请）'}}</button>
     <button v-if="detail.ineligibleReason==='INVITATION_PENDING'" class="p10-btn is-secondary" @click="goInvitation">前往接受邀请</button>
    </template>
    <button v-else-if="uiPhase==='closed'" class="p10-btn is-disabled" disabled>
     {{detail.ineligibleReason==='CHECK_IN_NOT_STARTED' ? '签到尚未开启' : '签到已结束'}}
    </button>
    <button v-else class="p10-btn is-disabled" disabled>不在受邀名单内</button>
   </footer>
  </div>
 </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { meetingCheckInApi } from '../api/owpApi'
import { mkRequestId } from '../meeting-mock'

const props = defineProps({
  meetingId: { type: [Number, String], default: 803 },
  userId: { type: [Number, String], default: null },
  embedded: { type: Boolean, default: false },
})
const emit = defineEmits(['close', 'openInvitation', 'signed'])

const query = new URLSearchParams(window.location.search)
const forcedState = query.get('state') || ''

const detail = ref(null)
const submitting = ref(false)
const toastMsg = ref('')

const statePresets = {
  ready: { meetingId: 803, meetingType: 'REVIEW', title: '耐高温钻井液配方研发立项评审会', bizTitle: '耐高温钻井液配方研发', stageName: '立项评审', startAt: '2026-12-16 09:00:00', endAt: '2026-12-16 10:30:00', roomNo: 'A-502', organizerName: '李建国', currentUser: { userId: 204, userName: '郑青', inviteRole: 1, inviteResponse: 'ACCEPTED' }, inRoster: true, eligible: true, ineligibleReason: 'NONE', signed: false, signedAt: null, attendanceId: null, nextStepHint: '请确认本人到场参会后点击下方确认签到；开启打分后将通知您进入个人评分任务。' },
  signed: { meetingId: 803, meetingType: 'REVIEW', title: '耐高温钻井液配方研发立项评审会', bizTitle: '耐高温钻井液配方研发', stageName: '立项评审', startAt: '2026-12-16 09:00:00', endAt: '2026-12-16 10:30:00', roomNo: 'A-502', organizerName: '李建国', currentUser: { userId: 201, userName: '李研', inviteRole: 1, inviteResponse: 'ACCEPTED' }, inRoster: true, eligible: true, ineligibleReason: 'NONE', signed: true, signedAt: '2026-12-16 09:02:14', attendanceId: 300800000000001, nextStepHint: '请在海能 Work 留意接收个人评分任务通知卡片。' },
  invite_blocked: { meetingId: 803, meetingType: 'REVIEW', title: '耐高温钻井液配方研发立项评审会', bizTitle: '耐高温钻井液配方研发', stageName: '立项评审', startAt: '2026-12-16 09:00:00', endAt: '2026-12-16 10:30:00', roomNo: 'A-502', organizerName: '李建国', currentUser: { userId: 205, userName: '许晨', inviteRole: 1, inviteResponse: 'PENDING' }, inRoster: true, eligible: false, ineligibleReason: 'INVITATION_PENDING', signed: false, signedAt: null, attendanceId: null, nextStepHint: '本场评审会仅已接受邀请的专家可签到，请先前往评审邀请卡片接受邀请。' },
  closed: { meetingId: 803, meetingType: 'REVIEW', title: '耐高温钻井液配方研发立项评审会', bizTitle: '耐高温钻井液配方研发', stageName: '立项评审', startAt: '2026-12-16 09:00:00', endAt: '2026-12-16 10:30:00', roomNo: 'A-502', organizerName: '李建国', currentUser: { userId: 204, userName: '郑青', inviteRole: 1, inviteResponse: 'ACCEPTED' }, inRoster: true, eligible: false, ineligibleReason: 'CHECK_IN_CLOSED', signed: false, signedAt: null, attendanceId: null, nextStepHint: '组织人已发起打分，本场签到已自动结束；如有疑问请联系组织人李建国。' },
  not_invited: { meetingId: 803, meetingType: 'REVIEW', title: '耐高温钻井液配方研发立项评审会', bizTitle: null, stageName: null, startAt: '2026-12-16 09:00:00', endAt: '2026-12-16 10:30:00', roomNo: null, organizerName: '李建国', currentUser: { userId: 999, userName: '张敏', inviteRole: 0, inviteResponse: null }, inRoster: false, eligible: false, ineligibleReason: 'NOT_INVITED', signed: false, signedAt: null, attendanceId: null, nextStepHint: '您不在本场会议参会名单中，无法进行签到。' },
}

const inviteText = computed(() => {
  const r = detail.value?.currentUser?.inviteResponse
  return r === 'ACCEPTED' ? '已接受邀请' : r === 'PENDING' ? '待答复' : '已拒绝'
})

const uiPhase = computed(() => {
  const d = detail.value
  if (!d) return 'not_invited'
  if (!d.inRoster || d.ineligibleReason === 'NOT_INVITED') return 'not_invited'
  if (d.signed) return 'signed'
  if (['INVITATION_PENDING', 'INVITATION_DECLINED'].includes(d.ineligibleReason)) return 'invite_blocked'
  if (['CHECK_IN_NOT_STARTED', 'CHECK_IN_CLOSED', 'MEETING_ENDED', 'MEETING_CANCELED'].includes(d.ineligibleReason)) return 'closed'
  return 'ready'
})

async function loadDetail() {
  if (!props.embedded && forcedState && statePresets[forcedState]) {
    detail.value = JSON.parse(JSON.stringify(statePresets[forcedState]))
    return
  }
  const targetMeetingId = Number(props.embedded ? props.meetingId : (query.get('id') || props.meetingId || 803))
  const targetUserId = Number(props.embedded ? (props.userId || 204) : (query.get('uid') || props.userId || 204))
  detail.value = await meetingCheckInApi.detail(targetMeetingId, { userId: targetUserId })
}

watch(() => [props.meetingId, props.userId], () => {
  if (props.embedded) {
    toastMsg.value = ''
    loadDetail()
  }
})

async function submitCheckIn() {
  if (submitting.value || !detail.value) return
  submitting.value = true
  toastMsg.value = ''
  try {
    if (forcedState === 'ready' && !props.embedded) {
      detail.value.signed = true
      detail.value.signedAt = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' })
      detail.value.attendanceId = 300800000000018
      detail.value.nextStepHint = '已完成签到，请在海能 Work 留意接收个人评分任务通知卡片。'
    } else {
      const res = await meetingCheckInApi.submit(detail.value.meetingId, { requestId: mkRequestId(), userId: detail.value.currentUser.userId })
      detail.value.signed = true
      detail.value.signedAt = res.signedAt
      detail.value.attendanceId = res.attendanceId
      detail.value.nextStepHint = res.nextStepHint
      emit('signed', res)
    }
    toastMsg.value = '签到成功'
  } catch (e) {
    toastMsg.value = e.message || '签到失败，请重试'
  } finally {
    submitting.value = false
  }
}

function goInvitation() {
  emit('openInvitation')
}

onMounted(loadDetail)
</script>

<style scoped>
/* 参照 cosl-oc-h5-sys-develop 范式 2：.page-header-bg 弧形海油蓝渐变 + 悬浮圆角白卡 */
.p10-view, .p10-view * { box-sizing: border-box; }
.p10-view { min-height: 100dvh; background: #F7F8FA; color: #303133; font: 14px/1.5 "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif; position: relative; overflow-x: hidden; }
.p10-header-bg { position: absolute; top: 0; left: 0; width: 100%; height: 214px; border-radius: 0 0 35% 35%; background: linear-gradient(to bottom left, rgba(6, 84, 148, 0.992) 0%, rgba(21, 122, 179, 0.992) 49%, rgba(48, 189, 234, 1) 100%); z-index: 0; }
.p10-shell { position: relative; z-index: 1; min-height: 100dvh; display: flex; flex-direction: column; }
.p10-navbar { height: 50px; color: #fff; display: flex; align-items: center; justify-content: space-between; padding: 0 12px; }
.p10-nav-title { font-size: 16px; font-weight: 700; color: #fff; }
.p10-nav-btn { background: transparent; border: none; color: rgba(255,255,255,0.95); font-size: 14px; padding: 6px 8px; cursor: pointer; }

.p10-body { width: min(100%, 480px); margin: 0 auto; padding: 8px 15px 110px; display: flex; flex-direction: column; gap: 14px; flex: 1; }
.p10-card { background: #fff; border-radius: 10px; padding: 16px 18px; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06); }
.p10-group-title { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.p10-bar { width: 3px; height: 16px; border-radius: 2px; background: #0067C0; flex: none; }
.p10-group-text { font-size: 14px; font-weight: 600; color: #065798; flex: 1; }
.p10-org { font-size: 12px; color: #818694; }
.p10-title { font-size: 17px; font-weight: 700; margin: 4px 0 10px; line-height: 1.45; color: #303133; }

.p10-info-list { display: flex; flex-direction: column; }
.p10-info-item { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-top: 1px solid #f0f0f0; font-size: 13px; }
.p10-k { color: #818694; flex-shrink: 0; }
.p10-v { color: #303133; text-align: right; font-weight: 500; }

.p10-hero { padding: 24px 18px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.p10-hero-icon { width: 52px; height: 52px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: 700; margin-bottom: 4px; }
.p10-hero-icon.is-ready { background: #e8f3ff; color: #065798; border: 2px solid #a3d0f2; }
.p10-hero-icon.is-signed { background: #f0faf2; color: #1D9B28; border: 2px solid #b7ebbf; }
.p10-hero-icon.is-warn { background: #fff7e6; color: #B56F00; border: 2px solid #ffd8b0; }
.p10-hero-icon.is-closed { background: #f2f3f5; color: #818694; border: 2px solid #dcdfe6; }
.p10-hero-icon.is-denied { background: #fff1ed; color: #E23E1D; border: 2px solid #fbc4ca; }
.p10-hero-title { font-size: 17px; font-weight: 700; color: #303133; }
.p10-hero-desc { font-size: 13px; color: #606266; line-height: 1.6; max-width: 310px; }

.p10-voucher { width: 100%; margin-top: 10px; background: #f6ffed; border: 1px solid #d9f7be; border-radius: 8px; padding: 10px 12px; display: flex; flex-direction: column; gap: 6px; font-size: 12px; color: #1D9B28; }
.p10-v-row { display: flex; justify-content: space-between; gap: 10px; text-align: right; }
.p10-v-row>span:first-child { color: #606266; flex: none; }
.mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.p10-toast { background: #ecf5ff; color: #065798; border-left: 3px solid #065798; padding: 8px 12px; border-radius: 4px; font-size: 13px; }

.p10-sticky-bar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 10; background: #fff; border-top: 1px solid #ebedf0; padding: 10px 16px 14px; display: flex; flex-direction: column; gap: 8px; align-items: center; }
.p10-btn { width: min(100%, 450px); height: 44px; border: none; border-radius: 10px; font-size: 15px; font-weight: 700; cursor: pointer; }
.p10-btn.is-primary { background: linear-gradient(to right, #1e90ff, #0066cc); color: #fff; box-shadow: 0 4px 10px rgba(6, 87, 152, 0.25); }
.p10-btn.is-success { background: #f0faf2; color: #1D9B28; border: 1px solid #b7ebbf; cursor: default; }
.p10-btn.is-secondary { background: #f0f7fd; color: #065798; border: 1px solid #a3d0f2; }
.p10-btn.is-disabled { background: #ebedf0; color: #909399; cursor: not-allowed; }
.p10-view.is-embedded { min-height: 540px; max-height: 68vh; overflow-y: auto; border: 1px solid #dcdfe6; border-radius: 12px; }
.p10-view.is-embedded .p10-shell { min-height: 540px; }
.p10-view.is-embedded .p10-body { padding-bottom: 24px; }
.p10-view.is-embedded .p10-sticky-bar { position: sticky; left: auto; right: auto; bottom: 0; }
</style>
