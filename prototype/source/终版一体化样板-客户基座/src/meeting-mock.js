export const meetingProjects = [
  { id: 101, name: '耐高温钻井液配方研发' },
  { id: 102, name: '海上油田绿色解堵技术' },
  { id: 103, name: '高盐储层防膨剂配方研究' },
]

export const meetingPeople = [
  { id: 201, name: '李研', deptName: '工程技术研究院' },
  { id: 202, name: '陈工', deptName: '海工装备研究所' },
  { id: 203, name: '周宁', deptName: '油气开发工程部' },
  { id: 204, name: '郑青', deptName: '安全环保部' },
  { id: 205, name: '许晨', deptName: '装备制造中心' },
  { id: 206, name: '吴磊', deptName: '钻井作业公司' },
]

export const typeLabels = { NORMAL: '普通会议', STAGE: '阶段会', REVIEW: '评审会' }
export const stateLabels = { PLANNED: '未开始', RUNNING: '进行中', ENDED: '已结束', CANCELED: '已取消' }
export const checkInStateLabels = { NOT_STARTED: '未开启', NOT_OPEN: '未开启', OPEN: '签到中', CLOSED: '已结束' }
export const checkInStateCodes = { NOT_STARTED: 1, NOT_OPEN: 1, OPEN: 2, CLOSED: 3 }
export const closeReasonLabels = {
  MANUAL: '组织人手动结束',
  SCORING_OPENED: '发起打分自动关闭',
  MEETING_ENDED: '会议结束自动关闭',
  MEETING_CANCELED: '会议/轮次取消自动关闭',
}

export const editableMeeting = row => row?.type === 'NORMAL' && ['PLANNED', 'RUNNING'].includes(row.state)
export const meetingPersonName = id => meetingPeople.find(p => p.id === Number(id))?.name || '—'
export const meetingPersonDept = id => meetingPeople.find(p => p.id === Number(id))?.deptName || '工程技术研究院'
const projectName = id => meetingProjects.find(p => p.id === Number(id))?.name || ''

const KEY = 'cosl-owp-final-meeting-v2'
const clone = x => JSON.parse(JSON.stringify(x))
const idGen = prefix => prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)
export const mkRequestId = () => idGen('P09')
const nowTime = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' })
const fixtureTime = (row, minutes) =>
  new Date(Math.max(Date.now(), (Date.parse((row.startAt || '').replace(' ', 'T')) || 0) + minutes * 60000)).toLocaleString('sv-SE', {
    timeZone: 'Asia/Shanghai',
  })

let attendanceSeq = 300800000000010

const fixtures = [
  ['钻完井课题工作周会', 'NORMAL', 'PLANNED', 101, 'A-301', null, [201, 203, 204]],
  ['海上油田绿色解堵技术阶段总结会', 'STAGE', 'ENDED', 102, 'B-205', '方案论证', [202, 204]],
  ['耐高温钻井液配方研发立项评审会', 'REVIEW', 'PLANNED', 101, 'A-502', '立项评审', [201, 202, 203, 204, 205, 206]],
  ['油化产品研发月度例会', 'NORMAL', 'RUNNING', null, 'A-303', null, [201, 202]],
  ['配方试验计划协调会', 'NORMAL', 'CANCELED', 103, 'B-403', null, [205]],
  ['高盐储层防膨剂中试阶段记录会', 'STAGE', 'ENDED', 103, 'C-401', '中试验证', [201, 203]],
  ['试验数据校核周会', 'NORMAL', 'PLANNED', null, '', null, [204, 205]],
  ['绿色解堵技术立项评审会', 'REVIEW', 'ENDED', 102, 'A-502', '立项评审', [201, 202, 203]],
  ['科研材料内部协调会', 'NORMAL', 'ENDED', 101, 'B-202', null, [202]],
  ['深水半潜平台井控系统方案评审会', 'REVIEW', 'PLANNED', 103, '研发大厦1208', '方案设计评审', [201, 202, 203, 204, 205]],
]

function buildCheckInSeed(rowId, type, state, attendeeIds, startAt) {
  if (type === 'STAGE') return null
  if (rowId === 803) {
    // 4 ACCEPTED (201/202/203 signed, 204 pending sign), 205 PENDING invite, 206 DECLINED invite
    const members = attendeeIds.map((uid, idx) => {
      const inviteResponse = idx < 4 ? 'ACCEPTED' : idx === 4 ? 'PENDING' : 'DECLINED'
      const signed = idx < 3
      return {
        userId: uid,
        userName: meetingPersonName(uid),
        deptName: meetingPersonDept(uid),
        inviteRole: 1,
        inviteResponse,
        signed,
        signedAt: signed ? startAt.slice(0, 11) + `09:0${idx + 2}:14` : null,
        attendanceId: signed ? 300800000000001 + idx : null,
        latestPushState: inviteResponse === 'ACCEPTED' ? 'SUCCESS' : null,
        latestPushAt: inviteResponse === 'ACCEPTED' ? startAt.slice(0, 11) + '09:00:02' : null,
      }
    })
    return {
      checkInState: 'OPEN',
      checkInOpenedAt: startAt.slice(0, 11) + '09:00:00',
      checkInClosedAt: null,
      checkInCloseReason: null,
      checkInRemindCount: 0,
      lastRemindedMs: 0,
      members,
      pushLogs: [
        { batchNo: 'BATCH-803-1', pushType: '发起签到', pushedAt: startAt.slice(0, 11) + '09:00:02', successCount: 4, failCount: 0, targetNames: '李研、陈工、周宁、郑青' },
      ],
    }
  }
  if (rowId === 808) {
    const members = attendeeIds.map((uid, idx) => ({
      userId: uid,
      userName: meetingPersonName(uid),
      deptName: meetingPersonDept(uid),
      inviteRole: 1,
      inviteResponse: 'ACCEPTED',
      signed: true,
      signedAt: startAt.slice(0, 11) + `09:0${idx + 1}:10`,
      attendanceId: 300800000000020 + idx,
      latestPushState: 'SUCCESS',
      latestPushAt: startAt.slice(0, 11) + '08:55:00',
    }))
    return {
      checkInState: 'CLOSED',
      checkInOpenedAt: startAt.slice(0, 11) + '08:55:00',
      checkInClosedAt: startAt.slice(0, 11) + '09:10:00',
      checkInCloseReason: 'SCORING_OPENED',
      checkInRemindCount: 0,
      lastRemindedMs: 0,
      members,
      pushLogs: [
        { batchNo: 'BATCH-808-1', pushType: '发起签到', pushedAt: startAt.slice(0, 11) + '08:55:00', successCount: 3, failCount: 0, targetNames: '李研、陈工、周宁' },
      ],
    }
  }
  // 810 or normal meetings
  const members = attendeeIds.map((uid, idx) => ({
    userId: uid,
    userName: meetingPersonName(uid),
    deptName: meetingPersonDept(uid),
    inviteRole: type === 'REVIEW' ? 1 : 2,
    inviteResponse: type === 'REVIEW' ? (idx < 4 ? 'ACCEPTED' : 'PENDING') : null,
    signed: false,
    signedAt: null,
    attendanceId: null,
    latestPushState: null,
    latestPushAt: null,
  }))
  const closed = state === 'ENDED' || state === 'CANCELED'
  return {
    checkInState: closed ? 'CLOSED' : 'NOT_STARTED',
    checkInOpenedAt: null,
    checkInClosedAt: closed ? startAt : null,
    checkInCloseReason: state === 'ENDED' ? 'MEETING_ENDED' : state === 'CANCELED' ? 'MEETING_CANCELED' : null,
    checkInRemindCount: 0,
    lastRemindedMs: 0,
    members,
    pushLogs: [],
  }
}

function seed() {
  return fixtures.map(([title, type, state, projectId, roomNo, stageName, attendeeIds], i) => {
    const day = '2026-12-' + String(18 - i).padStart(2, '0')
    const id = 801 + i
    const startAt = day + ' 09:00:00'
    return {
      id,
      title,
      type,
      state,
      projectId,
      projectName: projectName(projectId),
      startAt,
      endAt: day + ' 10:30:00',
      roomNo,
      stageName,
      attendeeIds,
      organizer: i === 2 || i === 9 ? '李建国' : meetingPersonName(meetingPeople[i % meetingPeople.length].id),
      createDate: day.replace('-12-', '-11-') + 'T08:00:00.000Z',
      version: id === 803 ? 5 : 1,
      checkIn: buildCheckInSeed(id, type, state, attendeeIds, startAt),
    }
  })
}

let rows = seed()
try {
  const saved = JSON.parse(localStorage.getItem(KEY))
  if (Array.isArray(saved)) rows = saved
} catch {}
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(rows))
  } catch {}
}
export function resetMeetings() {
  rows = seed()
  persist()
}

const initialP09 = () => ({ content: null, job: null, minutes: [], notice: null, scoring: null })
const failNext = new Map()
export const failNextDraft = meetingId => failNext.set(Number(meetingId), true)
const attachments = new Map()
export function stageAttachment(file) {
  const attachmentId = Date.now() + Math.floor(Math.random() * 1000)
  attachments.set(attachmentId, file)
  return attachmentId
}

export async function readLocalFile(file, valid) {
  if (!file) throw new Error('请选择文件')
  const extension = file.name.split('.').at(-1).toLowerCase()
  if (!valid.includes(extension)) throw new Error('仅支持 ' + valid.map(x => '.' + x).join('、'))
  if (!file.size || file.size > 256 * 1024) throw new Error('请选择 256 KB 以内的非空文件')
  const mime = {
    txt: 'text/plain',
    pdf: 'application/pdf',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  }[extension]
  const reader = new FileReader()
  const encoded = await new Promise((resolve, reject) => {
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.onerror = () => reject(new Error('无法读取本地文件'))
    reader.readAsDataURL(file)
  })
  return { filename: file.name, mime, encoded, size: file.size, ...(extension === 'txt' ? { text: await file.text() } : {}) }
}

export function downloadLocal(file) {
  const data = file.encoded ? Uint8Array.from(atob(file.encoded), c => c.charCodeAt(0)) : file.text || ''
  const objectUrl = URL.createObjectURL(new Blob([data], { type: file.mime || 'text/plain;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = objectUrl
  a.download = file.filename
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(objectUrl), 2000)
}

const reviewMeta = row =>
  row.id === 803
    ? {
        reviewId: 301,
        roundId: 3001,
        reference: 'RV-2026-01',
        sheet: '科研项目立项评分表 V2',
        rule: '组长通过且超过半数通过 · V1',
        minExpertCount: 3,
        leaderRequired: true,
        signatureRequired: true,
      }
    : row.id === 810
      ? {
          reviewId: 309,
          roundId: 3009,
          reference: 'RV-2026-09',
          sheet: '科研项目立项评分表 V2',
          rule: '组长通过且超过半数通过 · V1',
          minExpertCount: 3,
          leaderRequired: true,
          signatureRequired: true,
        }
      : {
          reviewId: 302,
          roundId: 3002,
          reference: 'RV-2026-02',
          sheet: '科研项目立项评分表 V2',
          rule: '过半通过且平均总分大于 80 · V2',
          minExpertCount: 3,
          leaderRequired: false,
          signatureRequired: true,
        }

function isMemberEligible(row, m) {
  if (row.type === 'NORMAL') return true
  if (row.type === 'REVIEW') return m.inviteResponse === 'ACCEPTED'
  return false
}

function buildCheckInStatus(row, roundSummary) {
  const ci = row.checkIn
  if (!ci) return null
  const eligibleMembers = ci.members.filter(m => isMemberEligible(row, m))
  const signedMembers = eligibleMembers.filter(m => m.signed)
  const unsignedMembers = eligibleMembers.filter(m => !m.signed)
  const closedByScoring = ci.checkInCloseReason === 'SCORING_OPENED' || (roundSummary && roundSummary.state !== 'READY')
  const closedMeeting = ['ENDED', 'CANCELED'].includes(row.state)
  const cooldown = ci.lastRemindedMs ? Math.max(0, Math.ceil((ci.lastRemindedMs + 60000 - Date.now()) / 1000)) : 0
  return {
    meetingId: row.id,
    meetingType: row.type,
    meetingState: row.state,
    roundState: roundSummary?.state || null,
    checkInState: ci.checkInState,
    checkInOpenedAt: ci.checkInOpenedAt,
    checkInClosedAt: ci.checkInClosedAt,
    checkInCloseReason: ci.checkInCloseReason,
    canOpen: row.type !== 'STAGE' && !closedMeeting && !closedByScoring && ci.checkInState === 'NOT_STARTED',
    canReopen: row.type !== 'STAGE' && !closedMeeting && !closedByScoring && ci.checkInState === 'CLOSED',
    canRemind: ci.checkInState === 'OPEN' && unsignedMembers.length > 0 && cooldown === 0,
    canClose: ci.checkInState === 'OPEN',
    remindCooldownSeconds: cooldown,
    checkInRemindCount: ci.checkInRemindCount,
    meetingVersion: row.version || 1,
    summary: {
      totalInvitedCount: ci.members.length,
      acceptedCount: row.type === 'REVIEW' ? eligibleMembers.length : ci.members.length,
      eligibleTargetCount: eligibleMembers.length,
      signedCount: signedMembers.length,
      unsignedCount: unsignedMembers.length,
    },
    members: ci.members.map(m => ({ ...m, eligibleForCheckIn: isMemberEligible(row, m) })),
    pushLogs: ci.pushLogs || [],
  }
}

function reviewSummary(row, record) {
  const meta = reviewMeta(row)
  const state = row.id === 808 ? 'FINALIZED' : record?.scoring ? 'SCORING' : 'READY'
  const tasks = record?.scoring?.tasks || []
  const unsubmittedCount = tasks.filter(t => t.state !== 'SUBMITTED').length
  const elapsed = record?.scoring?.lastRemindAt ? Math.floor((Date.now() - record.scoring.lastRemindAt) / 1000) : 999
  const scoringRemindCooldownSeconds = Math.max(0, 60 - elapsed)
  return {
    ...meta,
    round: row.id === 808 ? 2 : 1,
    state,
    progress: { READY: '未发起打分', SCORING: '打分与个人签字进行中', FINALIZED: '评审已完成' }[state],
    conclusion: state === 'FINALIZED' ? '通过' : '尚未形成正式结论',
    lockedCount: tasks.length,
    unsubmittedCount,
    scoringRemindCount: record?.scoring?.remindCount || 0,
    scoringRemindCooldownSeconds,
    lastScoringNotifyAt: record?.scoring?.lastNotifyAt || null,
  }
}

function permissions(row, record) {
  const review = row.type === 'REVIEW'
  const readOnly = row.state === 'CANCELED' || row.id === 808 || row.type === 'STAGE'
  const summary = review ? reviewSummary(row, record) : null
  return {
    notify: review && row.id !== 808 && row.state !== 'CANCELED',
    checkIn: row.type !== 'STAGE' && !readOnly && (!summary || summary.state === 'READY'),
    minutes: row.state !== 'CANCELED' && row.id !== 808,
    text: row.type !== 'STAGE' && !readOnly,
    openScoring: review && row.id !== 808 && row.state !== 'CANCELED',
  }
}

const requirePerm = (ok, msg = '当前状态或权限不允许此操作') => {
  if (!ok) throw new Error(msg)
}

export async function handleMeeting(path, method, d = {}) {
  // 1. Page query
  const page = path.match(/^\/meeting\/(\d+)\/(\d+)$/)
  if (page && method === 'GET') {
    const [, p, s] = page.map(Number)
    const query = String(d.title || '').trim().toLowerCase()
    const [from, to] = String(d.dateRange || '').split(',')
    const filtered = rows.filter(
      r =>
        (!query || r.title.toLowerCase().includes(query)) &&
        (!d.type || r.type === d.type) &&
        (!d.state || r.state === d.state) &&
        (!d.checkInState || (r.checkIn?.checkInState === d.checkInState || (d.checkInState === 'NOT_OPEN' && r.checkIn?.checkInState === 'NOT_STARTED'))) &&
        (!d.projectId || r.projectId === Number(d.projectId)) &&
        (!from || r.startAt.slice(0, 10) >= from) &&
        (!to || r.startAt.slice(0, 10) <= to),
    )
    const [sort = 'createDate', direction = 'descending'] = String(d.orderBys || 'createDate descending').split(/\s+/)
    if (['createDate', 'title', 'startAt', 'endAt', 'state', 'type'].includes(sort)) {
      filtered.sort((a, b) => String(a[sort] ?? '').localeCompare(String(b[sort] ?? ''), 'zh-CN') * (direction === 'ascending' ? 1 : -1))
    }
    const results = filtered.slice((p - 1) * s, p * s).map(r => {
      const st = buildCheckInStatus(r)
      const isStage = r.type === 'STAGE' || !st
      return {
        ...clone(r),
        checkInState: isStage ? null : st.checkInState,
        checkInStateCode: isStage ? null : (checkInStateCodes[st.checkInState] || 1),
        checkInProgressText: isStage ? '—' : `${checkInStateLabels[st.checkInState]} (${st.summary.signedCount}/${st.summary.eligibleTargetCount})`,
      }
    })
    return { pageNum: p, total: filtered.length, results }
  }

  // 2. Normal meeting create/update
  if (path === '/meeting' && (method === 'POST' || method === 'PUT')) {
    const title = String(d.title || '').trim()
    if (!title || title.length > 100 || !d.startAt || !d.endAt || d.endAt <= d.startAt || String(d.roomNo || '').length > 30) {
      throw new Error('请检查会议名称、时间顺序（结束须晚于开始）或房间号')
    }
    const previous = method === 'PUT' ? rows.find(r => r.id === Number(d.id)) : null
    if (method === 'PUT' && !editableMeeting(previous)) throw new Error('仅未开始或进行中的普通会议可编辑')
    const id = previous ? previous.id : Math.max(800, ...rows.map(r => r.id)) + 1
    const record = previous || {
      id,
      type: 'NORMAL',
      state: 'PLANNED',
      attendeeIds: [],
      organizer: '李建国',
      createDate: new Date().toISOString(),
      version: 1,
      checkIn: buildCheckInSeed(id, 'NORMAL', 'PLANNED', [], d.startAt),
    }
    Object.assign(record, {
      title,
      projectId: d.projectId ? Number(d.projectId) : null,
      projectName: projectName(d.projectId),
      startAt: d.startAt,
      endAt: d.endAt,
      roomNo: String(d.roomNo || '').trim(),
    })
    if (previous) record.version++
    else rows.unshift(record)
    persist()
    return clone(record)
  }

  // 3. P10 H5 Meeting Check-In endpoints (/meetingCheckIn/{meetingId}[/submit])
  const h5Match = path.match(/^\/meetingCheckIn\/(\d+)(?:\/(submit))?$/)
  if (h5Match) {
    const row = rows.find(r => r.id === Number(h5Match[1]))
    if (!row) throw new Error('会议记录不存在')
    if (row.type === 'STAGE' || !row.checkIn) throw new Error('阶段会不支持会议签到')
    const uid = Number(d.userId || 204)
    const ci = row.checkIn
    const member = ci.members.find(m => m.userId === uid)
    const action = h5Match[2] || ''

    if (!action && method === 'GET') {
      if (!member) {
        return clone({
          meetingId: row.id,
          meetingType: row.type,
          title: row.title,
          bizTitle: null,
          stageName: null,
          startAt: row.startAt,
          endAt: row.endAt,
          roomNo: null,
          organizerName: row.organizer,
          meetingState: row.state,
          checkInState: ci.checkInState,
          currentUser: { userId: uid, userName: meetingPersonName(uid) || '访客用户', inviteRole: 0, inviteResponse: null },
          inRoster: false,
          eligible: false,
          ineligibleReason: 'NOT_INVITED',
          signed: false,
          signedAt: null,
          attendanceId: null,
          nextStepHint: '您不在本场会议参会/受邀名单中，无法进行签到。',
        })
      }
      let ineligibleReason = 'NONE'
      let eligible = true
      let nextStepHint = row.type === 'REVIEW'
        ? '请确认本人参会后点击下方按钮完成一键签到；组织人发起打分后将通知您进入个人评分任务。'
        : '请确认本人参会后点击下方按钮完成一键签到。'
      if (row.type === 'REVIEW' && member.inviteResponse !== 'ACCEPTED') {
        eligible = false
        ineligibleReason = member.inviteResponse === 'DECLINED' ? 'INVITATION_DECLINED' : 'INVITATION_PENDING'
        nextStepHint = member.inviteResponse === 'DECLINED'
          ? '您已拒绝本轮评审邀请，无法进行签到。'
          : '本场评审会仅已接受邀请的专家可签到，请先前往评审邀请卡片确认接受邀请。'
      } else if (row.state === 'CANCELED') {
        eligible = false
        ineligibleReason = 'MEETING_CANCELED'
        nextStepHint = '本场会议已取消，签到通道已关闭。'
      } else if (row.state === 'ENDED') {
        eligible = false
        ineligibleReason = 'MEETING_ENDED'
        nextStepHint = '本场会议已结束。'
      } else if (ci.checkInState === 'NOT_STARTED') {
        eligible = false
        ineligibleReason = 'CHECK_IN_NOT_STARTED'
        nextStepHint = `组织人 ${row.organizer} 尚未发起签到，开启并推送通知后即可点击签到。`
      } else if (ci.checkInState === 'CLOSED') {
        eligible = false
        ineligibleReason = 'CHECK_IN_CLOSED'
        nextStepHint = ci.checkInCloseReason === 'SCORING_OPENED'
          ? `组织人已于 ${ci.checkInClosedAt || ''} 发起正式打分，本场签到已自动结束。`
          : `组织人已于 ${ci.checkInClosedAt || ''} 结束本场签到。`
      }
      if (member.signed) {
        eligible = true
        ineligibleReason = 'NONE'
        nextStepHint = row.type === 'REVIEW'
          ? '已完成签到，请在海能 Work 留意接收「个人评分任务」通知。'
          : '已完成签到，请按会务安排准时参会。'
      }
      return clone({
        meetingId: row.id,
        meetingType: row.type,
        title: row.title,
        bizTitle: row.projectName || '常规协同会议',
        stageName: row.stageName || null,
        startAt: row.startAt,
        endAt: row.endAt,
        roomNo: row.roomNo || '—',
        organizerName: row.organizer,
        meetingState: row.state,
        checkInState: ci.checkInState,
        checkInOpenedAt: ci.checkInOpenedAt,
        checkInClosedAt: ci.checkInClosedAt,
        checkInCloseReason: ci.checkInCloseReason,
        currentUser: {
          userId: member.userId,
          userName: member.userName,
          deptName: member.deptName,
          inviteRole: member.inviteRole,
          inviteResponse: member.inviteResponse,
        },
        inRoster: true,
        eligible,
        ineligibleReason,
        signed: member.signed,
        signedAt: member.signedAt,
        attendanceId: member.attendanceId,
        nextStepHint,
      })
    }

    if (action === 'submit' && method === 'POST') {
      requirePerm(d.requestId, '缺少请求标识 requestId')
      requirePerm(member, '您不在本场会议参会名单内，无权签到')
      if (row.type === 'REVIEW' && member.inviteResponse !== 'ACCEPTED') {
        throw new Error('仅已接受邀请的专家可签到，请先完成邀请答复')
      }
      if (member.signed) {
        return clone({
          attendanceId: member.attendanceId,
          meetingId: row.id,
          userId: member.userId,
          userName: member.userName,
          inviteRole: member.inviteRole,
          signedAt: member.signedAt,
          alreadySigned: true,
          nextStepHint: '您已完成签到，无需重复提交。',
        })
      }
      requirePerm(!['ENDED', 'CANCELED'].includes(row.state), '当前会议状态不允许签到')
      requirePerm(ci.checkInState === 'OPEN', '本场会议签到未开启或已结束，无法签到')
      member.signed = true
      member.signedAt = nowTime()
      member.attendanceId = ++attendanceSeq
      row.version = (row.version || 1) + 1
      persist()
      return clone({
        attendanceId: member.attendanceId,
        meetingId: row.id,
        userId: member.userId,
        userName: member.userName,
        inviteRole: member.inviteRole,
        signedAt: member.signedAt,
        alreadySigned: false,
        nextStepHint: row.type === 'REVIEW' ? '签到成功！开评后请在海能 Work 查收个人评分任务。' : '签到成功！',
      })
    }
  }

  // 4. Review round scoring preview, openScoring & P09 scoring remind
  const scoringPreviewMatch = path.match(/^\/reviewRound\/(\d+)\/scoringPreview$/)
  const openScoringMatch = path.match(/^\/reviewRound\/(\d+)\/openScoring$/)
  const scoringRemindMatch = path.match(/^\/reviewRound\/(\d+)\/remind$/)
  if (scoringPreviewMatch || openScoringMatch || scoringRemindMatch) {
    const roundId = Number((scoringPreviewMatch || openScoringMatch || scoringRemindMatch)[1])
    const row = rows.find(r => r.type === 'REVIEW' && reviewMeta(r).roundId === roundId)
    if (!row) throw new Error('未找到关联评审轮次')
    const record = row.p09 || (row.p09 = initialP09())
    const summary = reviewSummary(row, record)
    const ciStatus = buildCheckInStatus(row, summary)
    const eligible = ciStatus.members.filter(m => m.eligibleForCheckIn && m.signed).map(m => ({
      attendeeId: m.userId,
      expertId: m.userId,
      expertName: m.userName,
      attendanceId: m.attendanceId,
      signedAt: m.signedAt,
    }))
    const excluded = ciStatus.members.filter(m => !m.eligibleForCheckIn || !m.signed).map(m => ({
      attendeeId: m.userId,
      expertId: m.userId,
      expertName: m.userName,
      reason: !m.eligibleForCheckIn ? '未接受评审邀请' : '已接受邀请但尚未在 H5 签到',
    }))

    if (scoringRemindMatch && method === 'POST') {
      requirePerm(summary.state === 'SCORING', '当前仅在评分进行中允许催办打分')
      requirePerm(summary.unsubmittedCount > 0, '全部参评专家已提交评分，无需催办')
      requirePerm(summary.scoringRemindCooldownSeconds === 0, `催办冷却中，请 ${summary.scoringRemindCooldownSeconds} 秒后再试`)
      const targetIds = record.scoring.tasks.filter(t => t.state !== 'SUBMITTED').map(t => t.attendeeId)
      const targetNames = targetIds.map(id => ciStatus.members.find(m => m.userId === id)?.userName || String(id))
      record.scoring.lastRemindAt = Date.now()
      record.scoring.remindCount = (record.scoring.remindCount || 0) + 1
      record.scoring.lastNotifyAt = nowTime()
      if (row.checkIn) {
        row.checkIn.pushLogs = [
          {
            batchNo: 'SC-REM-' + Date.now(),
            pushedAt: nowTime(),
            pushType: '催办打分通知（模板 1021）',
            successCount: targetIds.length,
            failCount: 0,
            targetNames: targetNames.join('、'),
          },
          ...(row.checkIn.pushLogs || []),
        ]
      }
      persist()
      return {
        roundId,
        recipientCount: targetIds.length,
        sent: true,
        remindCooldownSeconds: 60,
        nextAllowedRemindAt: new Date(Date.now() + 60000).toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' }),
        message: `已向 ${targetIds.length} 位未提交专家发送海能 Work 打分催办通知（${targetNames.join('、')}）`,
      }
    }

    if (scoringPreviewMatch && method === 'GET') {
      requirePerm(summary.state === 'READY', '本轮已经发起打分')
      return clone({
        roundId,
        meetingId: row.id,
        sheet: summary.sheet,
        rule: summary.rule,
        minExpertCount: summary.minExpertCount,
        leaderRequired: summary.leaderRequired,
        roundVersion: row.version || 1,
        meetingVersion: row.version || 1,
        checkInState: ciStatus.checkInState,
        acceptedCount: ciStatus.summary.acceptedCount,
        signedCount: ciStatus.summary.signedCount,
        canOpenScoring: eligible.length >= summary.minExpertCount,
        blockingReason: eligible.length < summary.minExpertCount ? `合格已签到专家不足 ${summary.minExpertCount} 人` : null,
        eligible,
        excluded,
      })
    }

    if (openScoringMatch && method === 'POST') {
      requirePerm(summary.state === 'READY', '本轮已发起打分，不重复创建任务')
      requirePerm(d.meetingVersion === (row.version || 1), '已有新专家完成签到，请刷新开评预览后再确认发起打分')
      requirePerm(eligible.length >= summary.minExpertCount, '合格已签到专家人数（' + eligible.length + '）不足最低要求（' + summary.minExpertCount + ' 人）')
      const lid = d.leaderId == null || d.leaderId === '' ? null : Number(d.leaderId)
      if (summary.leaderRequired) {
        requirePerm(eligible.some(e => e.expertId === lid), '当前规则要求必须从合格已签到名单中指定一位组长')
      } else if (lid != null) {
        requirePerm(eligible.some(e => e.expertId === lid), '所选组长不在合格名单内')
      }
      record.scoring = {
        requestId: d.requestId,
        openedAt: fixtureTime(row, 16),
        meetingVersion: row.version || 1,
        leaderId: lid,
        lastNotifyAt: nowTime(),
        remindCount: 0,
        lastRemindAt: 0,
        tasks: eligible.map(e => ({ attendeeId: e.expertId, leader: e.expertId === lid, state: 'NOT_SUBMITTED' })),
      }
      // 同事务自动结束签到、置评审会为进行中，并自动推送一次海能 Work 打分通知卡片
      if (row.checkIn) {
        row.checkIn.checkInState = 'CLOSED'
        row.checkIn.checkInClosedAt = nowTime()
        row.checkIn.checkInCloseReason = 'SCORING_OPENED'
        row.checkIn.pushLogs = [
          {
            batchNo: 'SC-OPEN-' + Date.now(),
            pushedAt: nowTime(),
            pushType: '开评自动打分通知（模板 1021）',
            successCount: eligible.length,
            failCount: 0,
            targetNames: eligible.map(e => e.expertName).join('、'),
          },
          ...(row.checkIn.pushLogs || []),
        ]
      }
      row.state = 'RUNNING'
      row.version = (row.version || 1) + 1
      persist()
      return {
        roundId,
        meetingId: row.id,
        lockedCount: eligible.length,
        roundState: 'SCORING',
        meetingState: 'RUNNING',
        checkInState: 'CLOSED',
        checkInCloseReason: 'SCORING_OPENED',
        notifyTargetCount: eligible.length,
        notifySuccessCount: eligible.length,
        notifyFailCount: 0,
        failedUserIds: [],
      }
    }
  }

  // 5. Meeting detail & sub-actions
  const m = path.match(/^\/meeting\/(\d+)(?:\/([a-zA-Z0-9_/]+))?$/)
  if (!m) throw new Error('接口路径不存在')
  const row = rows.find(r => r.id === Number(m[1]))
  if (!row) throw new Error('未找到该会议')
  const suffix = m[2] || ''
  const record = row.p09 || (row.p09 = initialP09())
  const summary = row.type === 'REVIEW' ? reviewSummary(row, record) : null
  const perm = permissions(row, record)

  if (method === 'GET' && !suffix) {
    await new Promise(resolve => setTimeout(resolve, 0))
    return clone({
      ...row,
      p09: undefined,
      checkIn: undefined,
      permissions: perm,
      materials: row.id === 803 || row.id === 810 ? [{ title: '立项评审议程.txt', filename: '立项评审议程.txt', text: '一、项目背景介绍。\n二、专家评议。\n三、会议记录与后续事项。' }] : [],
      review: summary,
      checkInStatus: buildCheckInStatus(row, summary),
      notice: record.notice,
      content: record.content,
      job: record.job,
      minutes: record.minutes,
    })
  }

  if (suffix === 'attendees' && method === 'PUT') {
    requirePerm(editableMeeting(row), '仅普通会可维护参会人员')
    const nextIds = [...new Set((d.userIds || []).map(Number))]
    row.attendeeIds = nextIds
    if (row.checkIn) {
      const existing = new Map(row.checkIn.members.map(x => [x.userId, x]))
      row.checkIn.members = nextIds.map(uid => existing.get(uid) || {
        userId: uid,
        userName: meetingPersonName(uid),
        deptName: meetingPersonDept(uid),
        inviteRole: 2,
        inviteResponse: null,
        signed: false,
        signedAt: null,
        attendanceId: null,
        latestPushState: null,
        latestPushAt: null,
      })
    }
    row.version++
    persist()
    return { attendeeCount: row.attendeeIds.length, version: row.version }
  }

  if (suffix === 'state' && method === 'POST') {
    requirePerm(editableMeeting(row), '评审会/阶段会不支持在此手动结束或取消')
    if (d.action === 'END' && row.state === 'RUNNING') {
      row.state = 'ENDED'
      if (row.checkIn && row.checkIn.checkInState !== 'CLOSED') {
        row.checkIn.checkInState = 'CLOSED'
        row.checkIn.checkInClosedAt = nowTime()
        row.checkIn.checkInCloseReason = 'MEETING_ENDED'
      }
    } else if (d.action === 'CANCEL') {
      row.state = 'CANCELED'
      if (row.checkIn && row.checkIn.checkInState !== 'CLOSED') {
        row.checkIn.checkInState = 'CLOSED'
        row.checkIn.checkInClosedAt = nowTime()
        row.checkIn.checkInCloseReason = 'MEETING_CANCELED'
      }
    } else throw new Error('当前会议状态不允许此操作')
    row.version++
    persist()
    return { state: row.state, version: row.version }
  }

  if (suffix === 'checkIn/status' && method === 'GET') {
    requirePerm(row.type !== 'STAGE', '阶段会仅保留只读留痕，不支持会议签到')
    return clone(buildCheckInStatus(row, summary))
  }

  if (suffix === 'checkIn/open' && method === 'POST') {
    requirePerm(row.type !== 'STAGE', '阶段会不支持发起签到')
    requirePerm(!['ENDED', 'CANCELED'].includes(row.state), '已结束或已取消会议不可发起签到')
    requirePerm(!summary || summary.state === 'READY', '当前评审轮次已开评，签到已永久关闭不可重开')
    const ci = row.checkIn
    if (ci.checkInState === 'OPEN') {
      const elig = ci.members.filter(x => isMemberEligible(row, x))
      return clone({
        meetingId: row.id,
        checkInState: 'OPEN',
        checkInOpenedAt: ci.checkInOpenedAt,
        targetCount: elig.length,
        pushSuccessCount: elig.length,
        pushFailCount: 0,
        failedUserIds: [],
        meetingVersion: row.version,
        idempotentHit: true,
      })
    }
    const eligible = ci.members.filter(x => isMemberEligible(row, x))
    requirePerm(eligible.length > 0, row.type === 'REVIEW' ? '当前评审会尚无已接受邀请的专家，暂不可发起签到' : '请先添加参会人员后再发起签到')
    const ts = nowTime()
    ci.checkInState = 'OPEN'
    if (!ci.checkInOpenedAt) ci.checkInOpenedAt = ts
    ci.checkInClosedAt = null
    ci.checkInCloseReason = null
    const pushTargets = d.reopen ? eligible.filter(x => !x.signed) : eligible
    pushTargets.forEach(x => {
      x.latestPushState = 'SUCCESS'
      x.latestPushAt = ts
    })
    ci.pushLogs = ci.pushLogs || []
    ci.pushLogs.unshift({
      batchNo: 'BATCH-' + Date.now(),
      pushType: d.reopen ? '重新开启补推' : '发起签到',
      pushedAt: ts,
      successCount: pushTargets.length,
      failCount: 0,
      targetNames: pushTargets.map(x => x.userName).join('、') || '全员已签',
    })
    row.version = (row.version || 1) + 1
    persist()
    return clone({
      meetingId: row.id,
      checkInState: 'OPEN',
      checkInOpenedAt: ci.checkInOpenedAt,
      targetCount: pushTargets.length,
      pushSuccessCount: pushTargets.length,
      pushFailCount: 0,
      failedUserIds: [],
      meetingVersion: row.version,
      idempotentHit: false,
    })
  }

  if (suffix === 'checkIn/remind' && method === 'POST') {
    const ci = row.checkIn
    requirePerm(ci && ci.checkInState === 'OPEN', '当前签到未处于进行中状态，不可发送催签')
    const nowMs = Date.now()
    if (ci.lastRemindedMs && nowMs - ci.lastRemindedMs < 60000) {
      const wait = Math.ceil((ci.lastRemindedMs + 60000 - nowMs) / 1000)
      throw new Error(`催签过于频繁，请于 ${wait} 秒后再试`)
    }
    const unsigned = ci.members.filter(x => isMemberEligible(row, x) && !x.signed)
    requirePerm(unsigned.length > 0, '全部符合资格人员已完成签到，无需重复催签')
    const filterIds = Array.isArray(d.userIds) && d.userIds.length ? new Set(d.userIds.map(Number)) : null
    const targets = filterIds ? unsigned.filter(x => filterIds.has(x.userId)) : unsigned
    requirePerm(targets.length > 0, '所选人员均已完成签到或不具备催签条件')
    const ts = nowTime()
    ci.checkInRemindCount += 1
    ci.lastRemindedMs = nowMs
    targets.forEach(x => {
      x.latestPushState = 'SUCCESS'
      x.latestPushAt = ts
    })
    ci.pushLogs.unshift({
      batchNo: 'REMIND-' + Date.now(),
      pushType: `第 ${ci.checkInRemindCount} 次催签`,
      pushedAt: ts,
      successCount: targets.length,
      failCount: 0,
      targetNames: targets.map(x => x.userName).join('、'),
    })
    persist()
    return {
      meetingId: row.id,
      remindedCount: targets.length,
      pushSuccessCount: targets.length,
      pushFailCount: 0,
      checkInRemindCount: ci.checkInRemindCount,
      nextAllowedRemindAt: new Date(nowMs + 60000).toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' }),
    }
  }

  if (suffix === 'checkIn/close' && method === 'POST') {
    const ci = row.checkIn
    requirePerm(ci && ci.checkInState !== 'NOT_STARTED', '本场会议尚未发起签到，无需结束')
    if (ci.checkInState === 'CLOSED') {
      return { meetingId: row.id, checkInState: 'CLOSED', checkInClosedAt: ci.checkInClosedAt, checkInCloseReason: ci.checkInCloseReason, meetingVersion: row.version }
    }
    ci.checkInState = 'CLOSED'
    ci.checkInClosedAt = nowTime()
    ci.checkInCloseReason = 'MANUAL'
    row.version = (row.version || 1) + 1
    persist()
    return { meetingId: row.id, checkInState: 'CLOSED', checkInClosedAt: ci.checkInClosedAt, checkInCloseReason: 'MANUAL', meetingVersion: row.version }
  }

  if (suffix === 'notifyExperts' && method === 'POST') {
    requirePerm(perm.notify && d.requestId)
    if (record.notice?.requestId !== d.requestId) {
      record.notice = { requestId: d.requestId, recipientCount: row.attendeeIds.length, sent: true }
    }
    persist()
    return clone(record.notice)
  }

  if (suffix === 'minutes/import' && method === 'POST') {
    requirePerm(perm.minutes)
    const file = attachments.get(Number(d.attachmentId))
    requirePerm(file, '附件不存在或已绑定')
    const entry = {
      id: Date.now() + record.minutes.length + 1,
      state: 'IMPORTED',
      version: record.minutes.length + 1,
      title: d.title || file.filename,
      uploader: '李建国',
      file,
      at: nowTime(),
    }
    record.minutes.push(entry)
    attachments.delete(Number(d.attachmentId))
    persist()
    return { minutesId: entry.id, versionNo: entry.version }
  }

  if (suffix === 'content' && method === 'POST') {
    requirePerm(perm.text)
    const text = d.sourceType === 2 ? attachments.get(Number(d.attachmentId))?.text : d.text
    requirePerm(String(text || '').trim(), '会议源文本不能为空')
    if (d.attachmentId) attachments.delete(Number(d.attachmentId))
    record.content = { id: Date.now(), text: String(text).trim() }
    persist()
    return { contentId: record.content.id }
  }

  if (suffix === 'minutes/generate' && method === 'POST') {
    requirePerm(perm.text && record.content)
    if (failNext.get(row.id)) {
      failNext.delete(row.id)
      record.job = { id: Date.now(), state: 'FAILED', failureMessage: '纪要生成服务暂不可用，请重试' }
    } else {
      const draft = [
        '【会议纪要草稿】' + row.title,
        '会议时间：' + row.startAt + ' 至 ' + row.endAt,
        '摘要内容：',
        record.content.text,
        '后续安排：请各责任人按节点推进并复核。',
      ].join('\n')
      record.job = { id: Date.now(), state: 'DRAFT', text: draft, version: 1 }
    }
    persist()
    return clone(record.job)
  }

  if (suffix === 'minutes/confirm' && method === 'POST') {
    requirePerm(perm.text && record.job?.state === 'DRAFT' && String(d.confirmedText || '').trim())
    const entry = {
      id: Date.now(),
      state: 'CONFIRMED',
      version: record.minutes.length + 1,
      title: row.title + '纪要 V' + (record.minutes.length + 1),
      uploader: '李建国',
      text: String(d.confirmedText).trim(),
      at: nowTime(),
    }
    record.minutes.push(entry)
    record.job.state = 'CONFIRMED'
    persist()
    return { minutesId: entry.id, versionNo: entry.version }
  }

  const exportMatch = suffix.match(/^minutes\/(\d+)\/export$/)
  if (exportMatch && method === 'GET') {
    const entry = record.minutes.find(x => x.id === Number(exportMatch[1]))
    requirePerm(entry?.state === 'CONFIRMED', '仅可导出已确认的文本纪要')
    return { filename: row.title + '-纪要-V' + entry.version + '.txt', text: entry.text }
  }

  throw new Error('未支持的会议操作：' + suffix)
}
