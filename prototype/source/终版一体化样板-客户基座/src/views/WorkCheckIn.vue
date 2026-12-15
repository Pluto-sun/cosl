<template>
 <div :class="['p10-view', { 'is-embedded': embedded }]">
  <!-- 对齐 cosl-oc-h5-sys-develop user/index.vue 弧形海油蓝渐变顶区 -->
  <div class="p10-header-bg"></div>

  <div class="p10-shell">
   <header class="p10-navbar">
    <button class="p10-nav-btn" type="button" @click="$emit('close')">‹ 返回</button>
    <div class="p10-nav-title">会议签到（P10）</div>
    <button class="p10-nav-btn" type="button" @click="loadDetail">刷新</button>
   </header>

   <!-- 方案 A：顶部 2 步进度条（van-steps：1. 会议信息 -> 2. 会议签到，无邀请确认、无打分） -->
   <nav class="p10-steps-wrap" aria-label="会议签到两步进度条">
    <ol class="p10-van-steps">
     <li :class="['p10-van-step', { 'is-active': viewStep === 1, 'is-done': viewStep === 2 || detail?.signed }]" data-step="1" @click="goStep(1)">
      <div class="p10-step-node">{{ (viewStep === 2 || detail?.signed) ? '✓' : '1' }}</div>
      <div class="p10-step-label">1. 会议信息</div>
     </li>
     <li :class="['p10-van-step', { 'is-active': viewStep === 2, 'is-done': detail?.signed, 'is-locked': uiPhase === 'not_invited' }]" data-step="2" @click="goStep(2)">
      <div class="p10-step-node">{{ detail?.signed ? '✓' : '2' }}</div>
      <div class="p10-step-label">2. 会议签到</div>
     </li>
    </ol>
   </nav>

   <main class="p10-body" v-if="detail">
    <!-- 独立演示模式：快捷切换会议类型（普通会子会议/阶段会）与状态 -->
    <section v-if="!embedded" class="p10-card p10-demo-bar">
     <div class="p10-demo-row">
      <label class="p10-demo-item">
       <span>样例类型</span>
       <select v-model="demoKind" aria-label="P10会议类型切换" @change="applyDemoPreset">
        <option value="normal">普通会（子会议）</option>
        <option value="stage">阶段会（STAGE）</option>
       </select>
      </label>
      <label class="p10-demo-item">
       <span>演示状态</span>
       <select v-model="demoState" aria-label="P10演示状态切换" @change="applyDemoPreset">
        <option value="info">Step 1：会议信息</option>
        <option value="ready">Step 2：待一键签到</option>
        <option value="signed">Step 2：已签到凭证</option>
        <option value="closed">Step 2：签到未开/已结束</option>
        <option value="not_invited">非参会名单脱敏拦截</option>
       </select>
      </label>
     </div>
    </section>

    <!-- 非参会名单脱敏拦截（不泄露会议敏感信息） -->
    <template v-if="uiPhase==='not_invited'">
     <section class="p10-card">
      <div class="p10-group-title">
       <span class="p10-bar"></span>
       <span class="p10-group-text">会议信息（已脱敏）</span>
       <span class="p10-org">组织人：{{detail.organizerName}}</span>
      </div>
      <h1 class="p10-title">{{detail.title}}</h1>
      <div class="p10-info-list">
       <div class="p10-info-item"><span class="p10-k">当前账号</span><span class="p10-v">{{detail.currentUser.userName}}</span></div>
       <div class="p10-info-item"><span class="p10-k">受邀状态</span><span class="p10-v">不在本场名单内</span></div>
      </div>
     </section>
     <section class="p10-card p10-hero">
      <div class="p10-hero-icon is-denied">✕</div>
      <div class="p10-hero-title">暂无本场会议签到权限</div>
      <div class="p10-hero-desc">{{detail.nextStepHint}}</div>
     </section>
    </template>

    <!-- ==================== STEP 1：会议信息与材料预览（无需邀请确认） ==================== -->
    <template v-else-if="viewStep===1">
     <section class="p10-card">
      <div class="p10-group-title">
       <span class="p10-bar"></span>
       <span class="p10-group-text">{{meetingTypeTitle}}</span>
       <span class="p10-org">组织人：{{detail.organizerName}}</span>
      </div>
      <h1 class="p10-title">{{detail.title}}</h1>
      <div class="p10-info-list">
       <div v-if="detail.topicTitle" class="p10-info-item"><span class="p10-k">所属普通会主题</span><span class="p10-v">{{detail.topicTitle}}（第 {{detail.sessionNo}} 次）</span></div>
       <div class="p10-info-item"><span class="p10-k">关联项目 / 阶段</span><span class="p10-v">{{detail.bizTitle || '—'}}{{detail.stageName ? ' / ' + detail.stageName : ''}}</span></div>
       <div class="p10-info-item"><span class="p10-k">计划时间</span><span class="p10-v">{{detail.startAt}} ~ {{(detail.endAt || '').slice(11, 16)}}</span></div>
       <div class="p10-info-item"><span class="p10-k">会议室地点</span><span class="p10-v">{{detail.roomNo || '—'}}</span></div>
       <div class="p10-info-item">
        <span class="p10-k">参会身份</span>
        <span class="p10-v">{{detail.currentUser.userName}} · {{detail.meetingType==='STAGE'?'阶段会指定参会人':'参会人员'}}</span>
       </div>
      </div>
     </section>

     <!-- 会议材料预览卡 -->
     <section class="p10-card">
      <div class="p10-group-title">
       <span class="p10-bar"></span>
       <span class="p10-group-text">会议材料文档</span>
       <span class="p10-org">无需邀请确认，可直接查阅</span>
      </div>
      <ul class="p10-mat-list">
       <li v-for="m in meetingMaterials" :key="m.id">
        <div class="p10-mat-left">
         <span class="p10-file-badge">{{m.fileType}}</span>
         <span class="p10-mat-name">{{m.name}}</span>
        </div>
        <button type="button" class="p10-link-btn" @click="previewDoc = m">预览</button>
       </li>
      </ul>
     </section>
    </template>

    <!-- ==================== STEP 2：会议签到（无打分步骤） ==================== -->
    <template v-else>
     <!-- 精简会议信息提示卡（支持随时点击 Step 1 回看完整会议信息与材料） -->
     <section class="p10-card p10-compact-card">
      <div class="p10-group-title" style="margin-bottom:4px">
       <span class="p10-bar"></span>
       <span class="p10-group-text">{{meetingTypeTitle}}</span>
       <button type="button" class="p10-link-btn" @click="goStep(1)">回看会议信息</button>
      </div>
      <div class="p10-compact-title">{{detail.title}}</div>
      <div class="p10-compact-meta">{{detail.startAt}} · {{detail.roomNo || '—'}} · {{detail.currentUser.userName}}</div>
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
      <div class="p10-hero-desc">您已成功完成本场{{detail.meetingType==='STAGE'?'阶段会':'普通会议'}}签到（无需评分）。</div>
      <div class="p10-voucher">
       <div class="p10-v-row"><span>签到人</span><strong>{{detail.currentUser.userName}}</strong></div>
       <div class="p10-v-row"><span>签到时间</span><strong class="mono">{{detail.signedAt}}</strong></div>
       <div class="p10-v-row"><span>凭证编号</span><strong class="mono">{{detail.attendanceId}}</strong></div>
       <div class="p10-v-row"><span>后续提示</span><span>{{detail.nextStepHint}}</span></div>
      </div>
     </section>

     <section class="p10-card p10-hero" v-else-if="uiPhase==='closed'">
      <div class="p10-hero-icon is-closed">⏹</div>
      <div class="p10-hero-title">{{detail.ineligibleReason==='CHECK_IN_NOT_STARTED' ? '本场签到尚未发起' : '签到已结束，无法再签'}}</div>
      <div class="p10-hero-desc">{{detail.nextStepHint}}</div>
     </section>
    </template>

    <div v-if="toastMsg" class="p10-toast" role="status">{{toastMsg}}</div>
   </main>

   <!-- 底部固定操作栏 -->
   <footer class="p10-sticky-bar" v-if="detail">
    <button v-if="uiPhase==='not_invited'" class="p10-btn is-disabled" disabled>不在参会名单内</button>
    <button v-else-if="viewStep===1" class="p10-btn is-primary" type="button" @click="goStep(2)">
     {{detail.signed ? '查看签到凭证（Step 2）' : '前往签到'}}
    </button>
    <button v-else-if="uiPhase==='ready'" class="p10-btn is-primary" type="button" :disabled="submitting" @click="submitCheckIn">
     {{submitting ? '正在签到...' : '一键签到'}}
    </button>
    <button v-else-if="uiPhase==='signed'" class="p10-btn is-success" disabled>
     已完成签到（{{detail.signedAt?.slice(11)}}）
    </button>
    <button v-else class="p10-btn is-disabled" disabled>
     {{detail.ineligibleReason==='CHECK_IN_NOT_STARTED' ? '签到尚未开启' : '签到已结束'}}
    </button>
   </footer>
  </div>

  <!-- 会议材料预览弹层 -->
  <div v-if="previewDoc" class="p10-modal-mask" @click.self="previewDoc=null">
   <div class="p10-modal-box">
    <div class="p10-modal-head">
     <strong>{{previewDoc.name}}</strong>
     <button type="button" class="p10-link-btn" @click="previewDoc=null">关闭</button>
    </div>
    <p class="p10-modal-desc">{{previewDoc.summary}}</p>
    <div class="p10-modal-note">文档预览测试态（{{previewDoc.fileType}} · 仅参会人员可见）</div>
   </div>
  </div>
 </div>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { meetingCheckInApi } from '../api/owpApi'
import { mkRequestId } from '../meeting-mock'

const props = defineProps({
  meetingId: { type: [Number, String], default: 822 },
  userId: { type: [Number, String], default: null },
  embedded: { type: Boolean, default: false },
})
const emit = defineEmits(['close', 'signed'])

const query = new URLSearchParams(window.location.search)
const initState = query.get('state') || 'info'
const initKind = query.get('type') === 'stage' ? 'stage' : 'normal'

const demoKind = ref(initKind)
const demoState = ref(['info', 'ready', 'signed', 'closed', 'not_invited'].includes(initState) ? initState : 'info')
const viewStep = ref(initState === 'info' ? 1 : 2)
const detail = ref(null)
const submitting = ref(false)
const toastMsg = ref('')
const previewDoc = ref(null)

function buildPreset(kind, state) {
  const isStage = kind === 'stage'
  const base = isStage
    ? {
        meetingId: 802,
        meetingType: 'STAGE',
        topicTitle: null,
        sessionNo: null,
        title: '海上油田绿色解堵技术阶段总结会',
        bizTitle: '海上油田绿色解堵技术',
        stageName: '方案论证阶段',
        startAt: '2026-12-17 09:00:00',
        endAt: '2026-12-17 10:30:00',
        roomNo: 'B-205',
        organizerName: '陈工',
        currentUser: { userId: 202, userName: '陈工', inviteRole: 2, inviteResponse: null },
      }
    : {
        meetingId: 822,
        meetingType: 'NORMAL',
        topicTitle: '耐高温钻井液配方工艺讨论会',
        sessionNo: 2,
        title: '第2次高温流变试验方案研讨会',
        bizTitle: '耐高温钻井液配方研发',
        stageName: '第2次子会议',
        startAt: '2026-12-18 14:00:00',
        endAt: '2026-12-18 16:00:00',
        roomNo: '研发楼302',
        organizerName: '李建国',
        currentUser: { userId: 204, userName: '郑青', inviteRole: 2, inviteResponse: null },
      }

  if (state === 'not_invited') {
    return {
      ...base,
      bizTitle: null,
      stageName: null,
      roomNo: null,
      currentUser: { userId: 999, userName: '张敏', inviteRole: 0, inviteResponse: null },
      inRoster: false,
      eligible: false,
      ineligibleReason: 'NOT_INVITED',
      signed: false,
      signedAt: null,
      attendanceId: null,
      nextStepHint: '您不在本场会议参会名单中，无法进行签到。',
    }
  }
  if (state === 'signed') {
    return {
      ...base,
      inRoster: true,
      eligible: true,
      ineligibleReason: 'NONE',
      signed: true,
      signedAt: isStage ? '2026-12-17 09:04:12' : '2026-12-18 14:03:08',
      attendanceId: isStage ? 300800000000012 : 300800000000041,
      nextStepHint: '已完成签到，请按会务安排准时参会（本场会议无需评分）。',
    }
  }
  if (state === 'closed') {
    return {
      ...base,
      inRoster: true,
      eligible: false,
      ineligibleReason: 'CHECK_IN_CLOSED',
      signed: false,
      signedAt: null,
      attendanceId: null,
      nextStepHint: `组织人 ${base.organizerName} 已结束本场签到；如有疑问请联系组织人。`,
    }
  }
  // info | ready
  return {
    ...base,
    inRoster: true,
    eligible: true,
    ineligibleReason: 'NONE',
    signed: false,
    signedAt: null,
    attendanceId: null,
    nextStepHint: '请确认本人参会后点击下方【一键签到】，完成本场会议签到。',
  }
}

const meetingTypeTitle = computed(() => {
  if (!detail.value) return '会议信息'
  if (detail.value.meetingType === 'STAGE') return '阶段会（来源业务发起）'
  return '普通会议（子会议）'
})

const meetingMaterials = computed(() => {
  if (detail.value?.meetingType === 'STAGE') {
    return [
      { id: 7101, fileType: 'PDF', name: '海上油田绿色解堵技术阶段汇报材料.pdf', summary: '包含方案论证阶段里程碑达成情况、试验关键指标与下阶段工作计划。' },
      { id: 7102, fileType: 'WORD', name: '阶段会议程与参会角色清单.docx', summary: '明确 PROJECT_MGR、TECH_LEAD 参会分工及讨论议题。' },
    ]
  }
  return [
    { id: 7201, fileType: 'PDF', name: '220℃高温流变试验方案讨论稿.pdf', summary: '汇总第 1 次澄清会结论及本次子会议拟定试验参数矩阵。' },
  ]
})

const uiPhase = computed(() => {
  const d = detail.value
  if (!d) return 'not_invited'
  if (!d.inRoster || d.ineligibleReason === 'NOT_INVITED') return 'not_invited'
  if (d.signed) return 'signed'
  if (['CHECK_IN_NOT_STARTED', 'CHECK_IN_CLOSED', 'MEETING_ENDED', 'MEETING_CANCELED'].includes(d.ineligibleReason)) return 'closed'
  return 'ready'
})

function goStep(step) {
  if (uiPhase.value === 'not_invited') {
    toastMsg.value = '您不在本场会议参会名单中，无法进入签到步骤。'
    return
  }
  viewStep.value = step
}

function applyDemoPreset() {
  toastMsg.value = ''
  detail.value = buildPreset(demoKind.value, demoState.value)
  viewStep.value = demoState.value === 'info' ? 1 : 2
}

async function loadDetail() {
  toastMsg.value = ''
  if (!props.embedded && !query.get('id')) {
    applyDemoPreset()
    return
  }
  const targetMeetingId = Number(props.embedded ? props.meetingId : (query.get('id') || props.meetingId || 822))
  const targetUserId = Number(props.embedded ? (props.userId || 204) : (query.get('uid') || props.userId || 204))
  detail.value = await meetingCheckInApi.detail(targetMeetingId, { userId: targetUserId })
  viewStep.value = detail.value?.signed ? 2 : 1
}

watch(() => [props.meetingId, props.userId], () => {
  if (props.embedded) loadDetail()
})

async function submitCheckIn() {
  if (submitting.value || !detail.value) return
  submitting.value = true
  toastMsg.value = ''
  try {
    if (!props.embedded && !query.get('id')) {
      detail.value.signed = true
      detail.value.signedAt = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' })
      detail.value.attendanceId = 300800000000088
      detail.value.nextStepHint = '已完成签到，请按会务安排准时参会（本场会议无需评分）。'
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

onMounted(loadDetail)
</script>

<style scoped>
/* 参照 cosl-oc-h5-sys-develop 范式 2：弧形海油蓝渐变 + 方案 A 两步 van-steps + 悬浮圆角白卡 */
.p10-view, .p10-view * { box-sizing: border-box; }
.p10-view { min-height: 100dvh; background: #F7F8FA; color: #303133; font: 14px/1.5 "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif; position: relative; overflow-x: hidden; }
.p10-header-bg { position: absolute; top: 0; left: 0; width: 100%; height: 220px; border-radius: 0 0 35% 35%; background: linear-gradient(to bottom left, rgba(6, 84, 148, 0.992) 0%, rgba(21, 122, 179, 0.992) 49%, rgba(48, 189, 234, 1) 100%); z-index: 0; }
.p10-shell { position: relative; z-index: 1; min-height: 100dvh; display: flex; flex-direction: column; }
.p10-navbar { height: 48px; color: #fff; display: flex; align-items: center; justify-content: space-between; padding: 0 12px; }
.p10-nav-title { font-size: 16px; font-weight: 700; color: #fff; }
.p10-nav-btn { background: transparent; border: none; color: rgba(255,255,255,0.95); font-size: 14px; padding: 6px 8px; cursor: pointer; }

/* 方案 A：顶部 2 步进度条（van-steps） */
.p10-steps-wrap { width: min(100%, 480px); margin: 4px auto 6px; padding: 0 15px; }
.p10-van-steps { margin: 0; padding: 10px 16px; list-style: none; display: grid; grid-template-columns: repeat(2, 1fr); background: rgba(255,255,255,0.96); border-radius: 10px; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08); }
.p10-van-step { display: flex; flex-direction: column; align-items: center; gap: 4px; position: relative; cursor: pointer; user-select: none; }
.p10-van-step:first-child::after { content: ''; position: absolute; top: 12px; left: 50%; width: 100%; height: 2px; background: #dcdfe6; z-index: 0; }
.p10-van-step.is-done:first-child::after { background: #1D9B28; }
.p10-step-node { position: relative; z-index: 1; width: 24px; height: 24px; border-radius: 50%; background: #e4e7ed; color: #909399; font-size: 12px; font-weight: 700; display: grid; place-items: center; border: 2px solid #fff; box-shadow: 0 0 0 1px #dcdfe6; }
.p10-step-label { font-size: 12px; color: #606266; font-weight: 500; }
.p10-van-step.is-active .p10-step-node { background: #065798; color: #fff; box-shadow: 0 0 0 2px #9ec5e6; }
.p10-van-step.is-active .p10-step-label { color: #065798; font-weight: 700; }
.p10-van-step.is-done .p10-step-node { background: #1D9B28; color: #fff; box-shadow: 0 0 0 1px #1D9B28; }
.p10-van-step.is-done.is-active .p10-step-node { background: #065798; box-shadow: 0 0 0 2px #9ec5e6; }
.p10-van-step.is-locked { opacity: .5; cursor: not-allowed; }

.p10-body { width: min(100%, 480px); margin: 0 auto; padding: 6px 15px 104px; display: flex; flex-direction: column; gap: 12px; flex: 1; }
.p10-card { background: #fff; border-radius: 10px; padding: 14px 16px; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.06); }
.p10-demo-bar { padding: 10px 14px; background: #f4f8fc; border: 1px solid #d4e6f6; }
.p10-demo-row { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
.p10-demo-item { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: #606266; }
.p10-demo-item select { height: 30px; border: 1px solid #dcdfe6; border-radius: 4px; background: #fff; color: #303133; padding: 0 6px; font: inherit; }

.p10-group-title { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.p10-bar { width: 3px; height: 16px; border-radius: 2px; background: #0067C0; flex: none; }
.p10-group-text { font-size: 14px; font-weight: 600; color: #065798; flex: 1; }
.p10-org { font-size: 12px; color: #818694; }
.p10-title { font-size: 17px; font-weight: 700; margin: 4px 0 10px; line-height: 1.45; color: #303133; }

.p10-info-list { display: flex; flex-direction: column; }
.p10-info-item { display: flex; justify-content: space-between; gap: 12px; padding: 9px 0; border-top: 1px solid #f0f0f0; font-size: 13px; }
.p10-k { color: #818694; flex-shrink: 0; }
.p10-v { color: #303133; text-align: right; font-weight: 500; }

.p10-mat-list { list-style: none; margin: 0; padding: 0; }
.p10-mat-list li { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 9px 0; border-top: 1px solid #f0f0f0; font-size: 13px; }
.p10-mat-left { display: flex; align-items: center; gap: 6px; min-width: 0; }
.p10-file-badge { font-size: 10px; font-weight: 700; padding: 1px 5px; border-radius: 3px; background: #e8f2fb; color: #065798; flex: none; }
.p10-mat-name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; }
.p10-link-btn { border: 0; background: transparent; color: #065798; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; padding: 2px 4px; flex: none; }

.p10-compact-card { padding: 12px 16px; }
.p10-compact-title { font-size: 15px; font-weight: 700; color: #303133; }
.p10-compact-meta { font-size: 12px; color: #818694; margin-top: 3px; }

.p10-hero { padding: 24px 18px; text-align: center; display: flex; flex-direction: column; align-items: center; gap: 8px; }
.p10-hero-icon { width: 52px; height: 52px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 24px; font-weight: 700; margin-bottom: 4px; }
.p10-hero-icon.is-ready { background: #e8f3ff; color: #065798; border: 2px solid #a3d0f2; }
.p10-hero-icon.is-signed { background: #f0faf2; color: #1D9B28; border: 2px solid #b7ebbf; }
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
.p10-btn.is-disabled { background: #ebedf0; color: #909399; cursor: not-allowed; }

.p10-modal-mask { position: fixed; inset: 0; background: rgba(0,0,0,.5); z-index: 20; display: flex; align-items: flex-end; justify-content: center; }
.p10-modal-box { width: min(100vw, 480px); background: #fff; border-radius: 14px 14px 0 0; padding: 16px 16px 22px; }
.p10-modal-head { display: flex; align-items: center; justify-content: space-between; padding-bottom: 10px; border-bottom: 1px solid #ebedf0; margin-bottom: 10px; }
.p10-modal-desc { font-size: 13px; color: #606266; line-height: 1.6; margin: 0 0 10px; }
.p10-modal-note { font-size: 12px; color: #065798; background: #f0f7fd; padding: 8px 10px; border-radius: 6px; }

.p10-view.is-embedded { min-height: 540px; max-height: 68vh; overflow-y: auto; border: 1px solid #dcdfe6; border-radius: 12px; }
.p10-view.is-embedded .p10-shell { min-height: 540px; }
.p10-view.is-embedded .p10-body { padding-bottom: 24px; }
.p10-view.is-embedded .p10-sticky-bar { position: sticky; left: auto; right: auto; bottom: 0; }
</style>
