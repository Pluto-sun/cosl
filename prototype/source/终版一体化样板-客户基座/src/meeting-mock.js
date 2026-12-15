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
export const stateLabels = {
  ACTIVE: '进行中',
  PLANNED: '未开始',
  RUNNING: '进行中',
  ENDED: '已结束',
  CANCELED: '已取消',
  CANCELLED: '已取消',
}
export const meetingStateCodes = { PLANNED: 1, RUNNING: 2, ENDED: 3, CANCELED: 4 }
// 对齐 DDL 字典 #15: owp_meeting_topic_state (1-ACTIVE-进行中, 2-ENDED-已结束, 3-CANCELLED-已取消)
export const topicStateLabels = { ACTIVE: '进行中', ENDED: '已结束', CANCELLED: '已取消', 1: '进行中', 2: '已结束', 3: '已取消' }
export const topicStateCodes = { ACTIVE: 1, ENDED: 2, CANCELLED: 3 }
export const topicStateKeyByCode = { 1: 'ACTIVE', 2: 'ENDED', 3: 'CANCELLED' }

export const listStateFilterOptions = [
  { value: 'ACTIVE', label: '进行中（主题/单场）' },
  { value: 'PLANNED', label: '未开始（单场）' },
  { value: 'ENDED', label: '已结束' },
  { value: 'CANCELED', label: '已取消' },
]

export const checkInStateLabels = { NOT_STARTED: '未开启', NOT_OPEN: '未开启', OPEN: '签到中', CLOSED: '已结束' }
export const checkInStateCodes = { NOT_STARTED: 1, NOT_OPEN: 1, OPEN: 2, CLOSED: 3 }
export const closeReasonLabels = {
  MANUAL: '组织人手动结束',
  SCORING_OPENED: '发起打分自动关闭',
  MEETING_ENDED: '会议结束自动关闭',
  MEETING_CANCELED: '会议/轮次取消自动关闭',
}

export const editableTopic = row => row?.rowKind === 'TOPIC' && (row.topicState === 1 || row.state === 'ACTIVE')
export const editableMeeting = row => (row?.type === 'NORMAL' || row?.type === 'STAGE') && row?.rowKind !== 'TOPIC' && ['PLANNED', 'RUNNING'].includes(row.state)
export const meetingPersonName = id => meetingPeople.find(p => p.id === Number(id))?.name || '—'
export const meetingPersonDept = id => meetingPeople.find(p => p.id === Number(id))?.deptName || '工程技术研究院'
const projectName = id => meetingProjects.find(p => p.id === Number(id))?.name || ''

const KEY = 'cosl-owp-final-meeting-v4'
const clone = x => JSON.parse(JSON.stringify(x))
const idGen = prefix => prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8)
export const mkRequestId = () => idGen('P09')
const nowTime = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' })
const fixtureTime = (row, minutes) =>
  new Date(Math.max(Date.now(), (Date.parse((row.startAt || '').replace(' ', 'T')) || 0) + minutes * 60000)).toLocaleString('sv-SE', {
    timeZone: 'Asia/Shanghai',
  })

let attendanceSeq = 300800000000050

// V1.5：STAGE 阶段会升级为来源业务发起、支持指定角色/参会人、PLANNED->RUNNING->ENDED/CANCELED、P09 签到控台与纪要
const singleMeetingFixtures = [
  [802, '海上油田绿色解堵技术阶段总结会', 'STAGE', 'PLANNED', 102, 'B-205', '方案论证', [201, 202, 204], '2026-12-17', '陈工', ['PROJECT_MGR', 'TECH_LEAD']],
  [803, '耐高温钻井液配方研发立项评审会', 'REVIEW', 'PLANNED', 101, 'A-502', '立项评审', [201, 202, 203, 204, 205, 206], '2026-12-16', '李建国', []],
  [806, '高盐储层防膨剂中试阶段记录会', 'STAGE', 'ENDED', 103, 'C-401', '中试验证', [201, 203], '2026-12-13', '吴磊', ['PROJECT_MGR', 'QA_LEAD']],
  [808, '绿色解堵技术立项评审会', 'REVIEW', 'ENDED', 102, 'A-502', '立项评审', [201, 202, 203], '2026-12-11', '陈工', []],
  [810, '深水半潜平台井控系统方案评审会', 'REVIEW', 'PLANNED', 103, '研发大厦1208', '方案设计评审', [201, 202, 203, 204, 205], '2026-12-09', '李建国', []],
]

function buildCheckInSeed(rowId, type, state, attendeeIds, startAt, customSignedCount = null, customOpen = false) {
  if (rowId === 802) {
    // V1.5 阶段会示例：已开启海能 1021 签到（201 已签，202/204 待签）
    const members = attendeeIds.map((uid, idx) => {
      const signed = idx === 0
      return {
        userId: uid,
        userName: meetingPersonName(uid),
        deptName: meetingPersonDept(uid),
        inviteRole: 2,
        inviteResponse: null,
        signed,
        signedAt: signed ? startAt.slice(0, 11) + '09:04:12' : null,
        attendanceId: signed ? 300800000000012 : null,
        latestPushState: 'SUCCESS',
        latestPushAt: startAt.slice(0, 11) + '08:55:00',
      }
    })
    return {
      checkInState: 'OPEN',
      checkInOpenedAt: startAt.slice(0, 11) + '08:55:00',
      checkInClosedAt: null,
      checkInCloseReason: null,
      checkInRemindCount: 0,
      lastRemindedMs: 0,
      members,
      pushLogs: [
        { batchNo: 'BATCH-802-1', pushType: '发起签到（阶段会 · 海能模板 1021）', pushedAt: startAt.slice(0, 11) + '08:55:00', successCount: attendeeIds.length, failCount: 0, targetNames: attendeeIds.map(meetingPersonName).join('、') },
      ],
    }
  }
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
  // Custom open/signed seed for normal sub-sessions
  const closed = state === 'ENDED' || state === 'CANCELED'
  const signedNum = customSignedCount != null ? customSignedCount : state === 'ENDED' ? attendeeIds.length : 0
  const isOpen = customOpen && !closed
  const members = attendeeIds.map((uid, idx) => {
    const signed = idx < signedNum
    return {
      userId: uid,
      userName: meetingPersonName(uid),
      deptName: meetingPersonDept(uid),
      inviteRole: type === 'REVIEW' ? 1 : 2,
      inviteResponse: type === 'REVIEW' ? (idx < 4 ? 'ACCEPTED' : 'PENDING') : null,
      signed,
      signedAt: signed ? startAt.slice(0, 11) + `09:0${idx + 1}:18` : null,
      attendanceId: signed ? 300800000000030 + rowId * 10 + idx : null,
      latestPushState: isOpen || state === 'ENDED' ? 'SUCCESS' : null,
      latestPushAt: isOpen || state === 'ENDED' ? startAt.slice(0, 11) + '08:55:00' : null,
    }
  })
  return {
    checkInState: isOpen ? 'OPEN' : closed ? 'CLOSED' : 'NOT_STARTED',
    checkInOpenedAt: isOpen || state === 'ENDED' ? startAt.slice(0, 11) + '08:55:00' : null,
    checkInClosedAt: closed ? startAt.slice(0, 11) + '10:30:00' : null,
    checkInCloseReason: state === 'ENDED' ? 'MEETING_ENDED' : state === 'CANCELED' ? 'MEETING_CANCELED' : null,
    checkInRemindCount: 0,
    lastRemindedMs: 0,
    members,
    pushLogs: isOpen || state === 'ENDED'
      ? [
          {
            batchNo: `BATCH-${rowId}-1`,
            pushType: '发起签到（海能模板 1021）',
            pushedAt: startAt.slice(0, 11) + '08:55:00',
            successCount: attendeeIds.length,
            failCount: 0,
            targetNames: attendeeIds.map(meetingPersonName).join('、'),
          },
        ]
      : [],
  }
}

const initialP09 = () => ({ content: null, job: null, minutes: [], notice: null, scoring: null })

function seedData() {
  // 1. 普通会议主题（父级 sys_meeting_topic）：3 个贴近中海油服场景的典型样例
  const topics = [
    {
      id: 5001,
      title: '耐高温钻井液配方工艺讨论会',
      bizType: 'RESEARCH',
      bizId: 101,
      projectId: 101,
      bizTitle: projectName(101),
      projectName: projectName(101),
      description: '围绕 220℃ 超深井耐高温钻井液配方指标、流变性试验方案及中试准备分阶段组织多轮研讨。',
      plannedCount: 3,
      extraAppendCount: 0,
      organizerId: 201,
      organizerName: '李建国',
      state: 1, // 1-ACTIVE
      endedAt: null,
      cancelReason: null,
      version: 2,
      createDate: '2026-11-18T08:00:00.000Z',
    },
    {
      id: 5002,
      title: '油化产品中试生产周例会',
      bizType: 'RESEARCH',
      bizId: 103,
      projectId: 103,
      bizTitle: projectName(103),
      projectName: projectName(103),
      description: '已按计划完成 3 次中试跟踪周例会（3/3），证明达计划数不自动结束主题，可按需追加会议或手动结束主题。',
      plannedCount: 3,
      extraAppendCount: 0,
      organizerId: 201,
      organizerName: '李建国',
      state: 1, // 1-ACTIVE（已达 3/3 仍保持进行中）
      endedAt: null,
      cancelReason: null,
      version: 3,
      createDate: '2026-11-15T08:00:00.000Z',
    },
    {
      id: 5003,
      title: '科研材料内部协调会',
      bizType: 'RESEARCH',
      bizId: 102,
      projectId: 102,
      bizTitle: projectName(102),
      projectName: projectName(102),
      description: '单场普通会议示例（1/1）：完成后由组织人手动结束主题，结束后禁止继续添加或追加子会议。',
      plannedCount: 1,
      extraAppendCount: 0,
      organizerId: 202,
      organizerName: '陈工',
      state: 2, // 2-ENDED
      endedAt: '2026-12-10 11:30:00',
      cancelReason: null,
      version: 2,
      createDate: '2026-11-10T08:00:00.000Z',
    },
  ]

  // 2. 普通会子会议（sys_meeting, type='NORMAL', topicId != null）
  const normalSessions = [
    {
      id: 821,
      topicId: 5001,
      sessionNo: 1,
      isExtra: 0,
      title: '第1次工艺指标需求澄清会',
      type: 'NORMAL',
      state: 'ENDED',
      projectId: 101,
      projectName: projectName(101),
      startAt: '2026-12-12 09:00:00',
      endAt: '2026-12-12 11:00:00',
      roomNo: '研发楼302',
      stageName: null,
      attendeeIds: [201, 202, 203, 204],
      organizer: '李建国',
      createDate: '2026-11-18T08:10:00.000Z',
      version: 2,
      checkIn: buildCheckInSeed(821, 'NORMAL', 'ENDED', [201, 202, 203, 204], '2026-12-12 09:00:00', 4, false),
      p09: {
        content: { id: 91001, text: '1. 明确抗温 220℃ 滤失量控制指标 <= 8mL。\n2. 确定室内老化评价试验矩阵，由李研牵头一周内完成。' },
        job: { id: 92001, state: 'CONFIRMED', version: 1, text: '【会议纪要】第1次工艺指标需求澄清会\n结论：明确 220℃ 滤失量与流变指标基线。' },
        minutes: [
          {
            id: 93001,
            state: 'CONFIRMED',
            version: 1,
            title: '第1次工艺指标需求澄清会纪要 V1',
            uploader: '李建国',
            text: '【第1次工艺指标需求澄清会正式纪要】\n1. 抗温 220℃ 老化 16h 后 API 滤失量 <= 8mL。\n2. 下次会议重点评审流变性试验数据。',
            at: '2026-12-12 11:25:00',
          },
        ],
        notice: null,
        scoring: null,
      },
    },
    {
      id: 822,
      topicId: 5001,
      sessionNo: 2,
      isExtra: 0,
      title: '第2次流变性试验方案研讨',
      type: 'NORMAL',
      state: 'RUNNING',
      projectId: 101,
      projectName: projectName(101),
      startAt: '2026-12-15 14:00:00',
      endAt: '2026-12-15 16:00:00',
      roomNo: '研发楼305',
      stageName: null,
      attendeeIds: [201, 203, 205],
      organizer: '李建国',
      createDate: '2026-11-18T08:20:00.000Z',
      version: 2,
      checkIn: buildCheckInSeed(822, 'NORMAL', 'RUNNING', [201, 203, 205], '2026-12-15 14:00:00', 2, true),
      p09: initialP09(),
    },
    {
      id: 823,
      topicId: 5002,
      sessionNo: 1,
      isExtra: 0,
      title: '第1次中试原料备料协调会',
      type: 'NORMAL',
      state: 'ENDED',
      projectId: 103,
      projectName: projectName(103),
      startAt: '2026-12-08 09:30:00',
      endAt: '2026-12-08 11:00:00',
      roomNo: 'A-301',
      stageName: null,
      attendeeIds: [201, 202, 205],
      organizer: '李建国',
      createDate: '2026-11-15T08:10:00.000Z',
      version: 2,
      checkIn: buildCheckInSeed(823, 'NORMAL', 'ENDED', [201, 202, 205], '2026-12-08 09:30:00', 3, false),
      p09: initialP09(),
    },
    {
      id: 824,
      topicId: 5002,
      sessionNo: 2,
      isExtra: 0,
      title: '第2次中试批次质量复盘会',
      type: 'NORMAL',
      state: 'ENDED',
      projectId: 103,
      projectName: projectName(103),
      startAt: '2026-12-11 09:30:00',
      endAt: '2026-12-11 11:00:00',
      roomNo: 'A-303',
      stageName: null,
      attendeeIds: [201, 204, 206],
      organizer: '李建国',
      createDate: '2026-11-15T08:20:00.000Z',
      version: 2,
      checkIn: buildCheckInSeed(824, 'NORMAL', 'ENDED', [201, 204, 206], '2026-12-11 09:30:00', 3, false),
      p09: initialP09(),
    },
    {
      id: 825,
      topicId: 5002,
      sessionNo: 3,
      isExtra: 0,
      title: '第3次中试验收前总结会',
      type: 'NORMAL',
      state: 'ENDED',
      projectId: 103,
      projectName: projectName(103),
      startAt: '2026-12-14 14:00:00',
      endAt: '2026-12-14 16:00:00',
      roomNo: 'A-303',
      stageName: null,
      attendeeIds: [201, 202, 203, 205],
      organizer: '李建国',
      createDate: '2026-11-15T08:30:00.000Z',
      version: 2,
      checkIn: buildCheckInSeed(825, 'NORMAL', 'ENDED', [201, 202, 203, 205], '2026-12-14 14:00:00', 4, false),
      p09: initialP09(),
    },
    {
      id: 826,
      topicId: 5003,
      sessionNo: 1,
      isExtra: 0,
      title: '第1次科研材料内部协调会',
      type: 'NORMAL',
      state: 'ENDED',
      projectId: 102,
      projectName: projectName(102),
      startAt: '2026-12-10 09:00:00',
      endAt: '2026-12-10 10:30:00',
      roomNo: 'B-202',
      stageName: null,
      attendeeIds: [202, 204],
      organizer: '陈工',
      createDate: '2026-11-10T08:10:00.000Z',
      version: 2,
      checkIn: buildCheckInSeed(826, 'NORMAL', 'ENDED', [202, 204], '2026-12-10 09:00:00', 2, false),
      p09: initialP09(),
    },
  ]

  // 3. 阶段会 / 评审会单场记录（100% 保持原单场结构与 ID）
  const singleRows = singleMeetingFixtures.map(([id, title, type, state, projectId, roomNo, stageName, attendeeIds, day, organizer, roleCodes = []]) => {
    const startAt = day + ' 09:00:00'
    return {
      id,
      topicId: null,
      sessionNo: null,
      isExtra: 0,
      title,
      type,
      state,
      projectId,
      projectName: projectName(projectId),
      startAt,
      endAt: day + ' 10:30:00',
      roomNo,
      stageName,
      roleCodes,
      attendeeIds,
      organizer,
      createDate: day.replace('-12-', '-11-') + 'T08:00:00.000Z',
      version: id === 803 ? 5 : 1,
      checkIn: buildCheckInSeed(id, type, state, attendeeIds, startAt),
    }
  })

  return { topics, rows: [...normalSessions, ...singleRows] }
}

let store = seedData()
try {
  const saved = JSON.parse(localStorage.getItem(KEY))
  if (Array.isArray(saved?.topics) && Array.isArray(saved?.rows)) store = saved
} catch {}

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(store))
  } catch {}
}

export function resetMeetings() {
  store = seedData()
  persist()
}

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
  document.body.appendChild(a)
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
  if (row.type === 'NORMAL' || row.type === 'STAGE') return true
  if (row.type === 'REVIEW') return m.inviteResponse === 'ACCEPTED'
  return false
}

function getParentTopic(row) {
  if (!row || row.type !== 'NORMAL' || !row.topicId) return null
  return store.topics.find(t => t.id === Number(row.topicId)) || null
}

function computeTopicStats(topic) {
  const sessions = store.rows
    .filter(r => r.type === 'NORMAL' && Number(r.topicId) === Number(topic.id))
    .sort((a, b) => (a.sessionNo || 0) - (b.sessionNo || 0))
  // 硬规则：分子仅统计进行中(RUNNING) + 已结束(ENDED)，不含待开始(PLANNED)与已取消(CANCELED)
  const actualCount = sessions.filter(s => s.state === 'RUNNING' || s.state === 'ENDED').length
  const plannedSessionCount = sessions.filter(s => s.state === 'PLANNED').length
  const runningCount = sessions.filter(s => s.state === 'RUNNING').length
  const endedCount = sessions.filter(s => s.state === 'ENDED').length
  const canceledCount = sessions.filter(s => s.state === 'CANCELED').length
  const nonCanceledCount = sessions.filter(s => s.state !== 'CANCELED').length
  const openCheckInCount = sessions.filter(s => s.checkIn?.checkInState === 'OPEN').length
  const hasExtra = sessions.some(s => Number(s.isExtra) === 1) || (topic.extraAppendCount || 0) > 0
  const latestSession = sessions.at(-1) || null
  const progressText = `${topic.plannedCount}/${actualCount}`
  return {
    sessions,
    actualCount,
    plannedSessionCount,
    runningCount,
    endedCount,
    canceledCount,
    nonCanceledCount,
    openCheckInCount,
    hasExtra,
    latestSession,
    progressText,
  }
}

function buildSessionSummaryVo(s) {
  const ci = buildCheckInStatus(s)
  const rec = s.p09 || initialP09()
  return {
    id: s.id,
    topicId: s.topicId,
    sessionNo: s.sessionNo,
    isExtra: Number(s.isExtra) ? 1 : 0,
    title: s.title,
    startAt: s.startAt,
    endAt: s.endAt,
    roomNo: s.roomNo || '',
    state: s.state,
    stateCode: meetingStateCodes[s.state] || 1,
    checkInState: ci?.checkInState || 'NOT_STARTED',
    checkInStateCode: checkInStateCodes[ci?.checkInState || 'NOT_STARTED'] || 1,
    attendeeIds: [...(s.attendeeIds || [])],
    attendeeNames: (s.attendeeIds || []).map(meetingPersonName),
    attendeeCount: (s.attendeeIds || []).length,
    signedCount: ci?.summary?.signedCount || 0,
    minutesCount: (rec.minutes || []).length,
    version: s.version || 1,
  }
}

function buildTopicDetailVo(topic) {
  const st = computeTopicStats(topic)
  const isActive = Number(topic.state) === 1
  return clone({
    id: topic.id,
    title: topic.title,
    bizType: topic.bizType || null,
    bizId: topic.bizId || null,
    projectId: topic.projectId || topic.bizId || null,
    bizTitle: topic.bizTitle || topic.projectName || null,
    projectName: topic.projectName || topic.bizTitle || '',
    description: topic.description || '',
    plannedCount: topic.plannedCount,
    actualCount: st.actualCount,
    progressText: st.progressText,
    scheduledCount: st.sessions.length,
    nonCanceledCount: st.nonCanceledCount,
    plannedSessionCount: st.plannedSessionCount,
    runningCount: st.runningCount,
    endedCount: st.endedCount,
    canceledCount: st.canceledCount,
    openCheckInCount: st.openCheckInCount,
    hasExtra: st.hasExtra,
    organizerId: topic.organizerId || 201,
    organizerName: topic.organizerName || '李建国',
    state: Number(topic.state),
    stateKey: topicStateKeyByCode[topic.state] || 'ACTIVE',
    endedAt: topic.endedAt || null,
    cancelReason: topic.cancelReason || null,
    version: topic.version || 1,
    sessions: st.sessions.map(buildSessionSummaryVo),
    permissions: {
      canEditTopic: isActive,
      canAddSession: isActive,
      canAppendSession: isActive,
      canEndTopic: isActive,
      canCancelTopic: isActive,
    },
  })
}

function buildCheckInStatus(row, roundSummary) {
  const ci = row.checkIn
  if (!ci) return null
  const parentTopic = getParentTopic(row)
  const topicClosed = parentTopic && Number(parentTopic.state) !== 1
  const eligibleMembers = ci.members.filter(m => isMemberEligible(row, m))
  const signedMembers = eligibleMembers.filter(m => m.signed)
  const unsignedMembers = eligibleMembers.filter(m => !m.signed)
  const closedByScoring = ci.checkInCloseReason === 'SCORING_OPENED' || (roundSummary && roundSummary.state !== 'READY')
  const closedMeeting = ['ENDED', 'CANCELED'].includes(row.state) || topicClosed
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
    canOpen: !closedMeeting && !closedByScoring && ci.checkInState === 'NOT_STARTED',
    canReopen: !closedMeeting && !closedByScoring && ci.checkInState === 'CLOSED',
    canRemind: !closedMeeting && ci.checkInState === 'OPEN' && unsignedMembers.length > 0 && cooldown === 0,
    canClose: !closedMeeting && ci.checkInState === 'OPEN',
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
  const parentTopic = getParentTopic(row)
  const topicClosed = Boolean(parentTopic && Number(parentTopic.state) !== 1)
  const readOnly = row.state === 'CANCELED' || row.id === 808 || topicClosed
  const summary = review ? reviewSummary(row, record) : null
  const normalActive = row.type === 'NORMAL' && !topicClosed
  const stageActive = row.type === 'STAGE' && !['ENDED', 'CANCELED'].includes(row.state)
  return {
    notify: review && row.id !== 808 && row.state !== 'CANCELED',
    checkIn: !readOnly && (!summary || summary.state === 'READY'),
    minutes: row.state !== 'CANCELED' && row.id !== 808 && !topicClosed,
    text: !readOnly,
    openScoring: review && row.id !== 808 && row.state !== 'CANCELED',
    editSession: (normalActive || stageActive) && ['PLANNED', 'RUNNING'].includes(row.state),
    manageAttendees: (normalActive || stageActive) && ['PLANNED', 'RUNNING'].includes(row.state),
    startSession: (normalActive || stageActive) && row.state === 'PLANNED',
    endSession: (normalActive || stageActive) && row.state === 'RUNNING',
    cancelSession: (normalActive || stageActive) && row.state !== 'CANCELED',
  }
}

const requirePerm = (ok, msg = '当前状态或权限不允许此操作') => {
  if (!ok) throw new Error(msg)
}

export async function handleMeeting(path, method, d = {}) {
  // =========================================================================
  // 0. Ordinary Meeting Topic Endpoints (/meetingTopic...) - OpenAPI 3.0.3
  // =========================================================================
  if (path === '/meetingTopic' && method === 'POST') {
    const title = String(d.title || '').trim()
    const plannedCount = Number(d.plannedCount)
    if (!title || title.length > 120) throw new Error('主题名称不能为空且不超过 120 个字符')
    if (!Number.isInteger(plannedCount) || plannedCount < 1 || plannedCount > 99) {
      throw new Error('plannedCount 必须为 1–99 之间的整数')
    }
    if ('defaultAttendeeIds' in d || 'attendeeUserIds' in d) {
      throw new Error('创建普通会议主题阶段严禁设置默认参会人，请在添加子会议时独立维护')
    }
    const id = Math.max(5000, ...store.topics.map(t => t.id)) + 1
    const pid = d.bizId || d.projectId ? Number(d.bizId || d.projectId) : null
    const pName = d.bizTitle || (pid ? projectName(pid) : '')
    const topic = {
      id,
      title,
      bizType: pid ? (d.bizType || 'RESEARCH') : null,
      bizId: pid,
      projectId: pid,
      bizTitle: pName || null,
      projectName: pName || '',
      description: String(d.description || '').trim().slice(0, 500),
      plannedCount,
      extraAppendCount: 0,
      organizerId: 201,
      organizerName: '李建国',
      state: 1,
      endedAt: null,
      cancelReason: null,
      version: 1,
      createDate: new Date().toISOString(),
    }
    store.topics.unshift(topic)
    persist()
    return {
      id: topic.id,
      plannedCount: topic.plannedCount,
      actualCount: 0,
      progressText: `${topic.plannedCount}/0`,
      state: topic.state,
      version: topic.version,
    }
  }

  if (path === '/meetingTopic' && method === 'PUT') {
    const topic = store.topics.find(t => t.id === Number(d.id))
    if (!topic) throw new Error('未找到该普通会议主题')
    requirePerm(Number(topic.state) === 1, '仅进行中的普通会议主题可编辑')
    if (d.version != null && Number(d.version) !== Number(topic.version)) {
      throw new Error('主题信息已被更新，请刷新后重试')
    }
    const title = String(d.title || '').trim()
    if (!title || title.length > 120) throw new Error('主题名称不能为空且不超过 120 个字符')
    const pid = d.bizId || d.projectId ? Number(d.bizId || d.projectId) : null
    const pName = d.bizTitle || (pid ? projectName(pid) : '')
    Object.assign(topic, {
      title,
      bizType: pid ? (d.bizType || 'RESEARCH') : null,
      bizId: pid,
      projectId: pid,
      bizTitle: pName || null,
      projectName: pName || '',
      description: String(d.description ?? topic.description ?? '').trim().slice(0, 500),
    })
    topic.version += 1
    persist()
    return { id: topic.id, version: topic.version }
  }

  const topicDetailMatch = path.match(/^\/meetingTopic\/(\d+)$/)
  if (topicDetailMatch && method === 'GET') {
    const topic = store.topics.find(t => t.id === Number(topicDetailMatch[1]))
    if (!topic) throw new Error('未找到该普通会议主题')
    return buildTopicDetailVo(topic)
  }

  const topicSubMatch = path.match(/^\/meetingTopic\/(\d+)\/(sessions|append|state)$/)
  if (topicSubMatch && method === 'POST') {
    const topic = store.topics.find(t => t.id === Number(topicSubMatch[1]))
    if (!topic) throw new Error('未找到该普通会议主题')
    const subAction = topicSubMatch[2]

    if (subAction === 'append') {
      requirePerm(Number(topic.state) === 1, '主题已结束或已取消，不可追加会议')
      if (d.version != null && Number(d.version) !== Number(topic.version)) {
        throw new Error('主题版本已变更，请刷新后重试')
      }
      topic.plannedCount += 1
      topic.extraAppendCount = (topic.extraAppendCount || 0) + 1
      topic.version += 1
      const st = computeTopicStats(topic)
      persist()
      return {
        topicId: topic.id,
        plannedCount: topic.plannedCount,
        actualCount: st.actualCount,
        progressText: st.progressText,
        version: topic.version,
      }
    }

    if (subAction === 'sessions') {
      requirePerm(Number(topic.state) === 1, '主题已手动结束或已取消，禁止继续添加或追加子会议')
      if (d.topicVersion != null && Number(d.topicVersion) !== Number(topic.version)) {
        throw new Error('主题版本已变更，请刷新后再添加子会议')
      }
      const title = String(d.title || '').trim()
      if (!title || title.length > 120 || !d.startAt || !d.endAt || d.endAt <= d.startAt || String(d.roomNo || '').length > 30) {
        throw new Error('请检查子会议名称、时间顺序（结束须晚于开始）或房间号')
      }
      const appendExtra = Boolean(d.appendExtra)
      const beforeStats = computeTopicStats(topic)
      if (!appendExtra && beforeStats.nonCanceledCount >= topic.plannedCount) {
        throw new Error(`已排有效子会议已达计划次数（${topic.plannedCount} 次），请使用【追加一次会议】`)
      }
      if (appendExtra) {
        topic.plannedCount += 1
        topic.extraAppendCount = (topic.extraAppendCount || 0) + 1
      }
      const maxSessionNo = beforeStats.sessions.reduce((m, s) => Math.max(m, s.sessionNo || 0), 0)
      const sessionNo = maxSessionNo + 1
      const meetingId = Math.max(820, ...store.rows.map(r => r.id)) + 1
      const attendeeIds = [...new Set((d.attendeeUserIds || []).map(Number).filter(Boolean))]
      const newSession = {
        id: meetingId,
        topicId: topic.id,
        sessionNo,
        isExtra: appendExtra ? 1 : 0,
        title,
        type: 'NORMAL',
        state: 'PLANNED',
        projectId: topic.projectId || null,
        projectName: topic.projectName || '',
        startAt: d.startAt,
        endAt: d.endAt,
        roomNo: String(d.roomNo || '').trim(),
        stageName: null,
        attendeeIds,
        organizer: topic.organizerName || '李建国',
        createDate: new Date().toISOString(),
        version: 1,
        checkIn: buildCheckInSeed(meetingId, 'NORMAL', 'PLANNED', attendeeIds, d.startAt, 0, false),
        p09: initialP09(),
      }
      store.rows.push(newSession)
      topic.version += 1
      const afterStats = computeTopicStats(topic)
      persist()
      return {
        meetingId: newSession.id,
        sessionNo: newSession.sessionNo,
        isExtra: newSession.isExtra,
        plannedCount: topic.plannedCount,
        actualCount: afterStats.actualCount,
        progressText: afterStats.progressText,
        topicVersion: topic.version,
      }
    }

    if (subAction === 'state') {
      requirePerm(Number(topic.state) === 1, '该主题已结束或已取消，不可重复变更状态')
      if (d.version != null && Number(d.version) !== Number(topic.version)) {
        throw new Error('主题版本已变更，请刷新后重试')
      }
      const targetState = Number(d.targetState)
      requirePerm(targetState === 2 || targetState === 3, '目标状态仅支持 2-已结束 或 3-已取消')
      const st = computeTopicStats(topic)
      const unfinished = st.sessions.filter(s => s.state === 'PLANNED' || s.state === 'RUNNING' || s.checkIn?.checkInState === 'OPEN')
      if (unfinished.length > 0 && !d.forceCloseActiveSessions) {
        throw new Error(`存在 ${unfinished.length} 场未结束子会议，请先处理子会议或确认级联关闭`)
      }
      let closedSessionCount = 0
      const ts = nowTime()
      for (const s of unfinished) {
        if (targetState === 2) {
          // 结束主题级联：进行中 -> 已结束；待开始 -> 已取消
          if (s.state === 'RUNNING') {
            s.state = 'ENDED'
            if (s.checkIn && s.checkIn.checkInState !== 'CLOSED') {
              s.checkIn.checkInState = 'CLOSED'
              s.checkIn.checkInClosedAt = ts
              s.checkIn.checkInCloseReason = 'MEETING_ENDED'
            }
          } else if (s.state === 'PLANNED') {
            s.state = 'CANCELED'
            if (s.checkIn && s.checkIn.checkInState !== 'CLOSED') {
              s.checkIn.checkInState = 'CLOSED'
              s.checkIn.checkInClosedAt = ts
              s.checkIn.checkInCloseReason = 'MEETING_CANCELED'
            }
          }
        } else {
          // 取消主题级联：所有未结束子会议 -> 已取消并关闭签到
          s.state = 'CANCELED'
          if (s.checkIn && s.checkIn.checkInState !== 'CLOSED') {
            s.checkIn.checkInState = 'CLOSED'
            s.checkIn.checkInClosedAt = ts
            s.checkIn.checkInCloseReason = 'MEETING_CANCELED'
          }
        }
        s.version = (s.version || 1) + 1
        closedSessionCount += 1
      }
      topic.state = targetState
      if (targetState === 2) topic.endedAt = ts
      if (targetState === 3) topic.cancelReason = String(d.cancelReason || '').trim() || null
      topic.version += 1
      persist()
      return {
        topicId: topic.id,
        state: topic.state,
        endedAt: topic.endedAt,
        closedSessionCount,
        version: topic.version,
      }
    }
  }

  // =========================================================================
  // 1. P08 Unified Page Query (TOPIC rows for NORMAL + MEETING rows for STAGE/REVIEW)
  // =========================================================================
  const page = path.match(/^\/meeting\/(\d+)\/(\d+)$/)
  if (page && method === 'GET') {
    const [, p, s] = page.map(Number)
    const query = String(d.title || '').trim().toLowerCase()
    const [from, to] = String(d.dateRange || '').split(',')

    const topicRows = store.topics.map(t => {
      const st = computeTopicStats(t)
      const stateKey = topicStateKeyByCode[t.state] || 'ACTIVE'
      const firstOrLatest = st.latestSession
      return {
        id: t.id,
        rowKind: 'TOPIC',
        topicId: t.id,
        title: t.title,
        type: 'NORMAL',
        state: stateKey,
        topicState: Number(t.state),
        plannedCount: t.plannedCount,
        actualCount: st.actualCount,
        progressText: st.progressText,
        hasExtra: st.hasExtra,
        scheduledCount: st.sessions.length,
        canceledCount: st.canceledCount,
        projectId: t.projectId || null,
        projectName: t.projectName || '',
        bizTitle: t.bizTitle || null,
        stageName: null,
        startAt: firstOrLatest ? firstOrLatest.startAt : '待排期',
        endAt: firstOrLatest ? firstOrLatest.endAt : null,
        roomNo: firstOrLatest?.roomNo || '',
        organizer: t.organizerName || '李建国',
        createDate: t.createDate,
        version: t.version,
        checkInState: st.openCheckInCount > 0 ? 'OPEN' : null,
        checkInStateCode: st.openCheckInCount > 0 ? 2 : null,
        openCheckInCount: st.openCheckInCount,
        checkInProgressText: st.openCheckInCount > 0 ? `${st.openCheckInCount}场签到中` : '按子会议维护',
        _sessionTitles: st.sessions.map(x => x.title.toLowerCase()),
        _sessionCheckInStates: st.sessions.map(x => x.checkIn?.checkInState || 'NOT_STARTED'),
        _sessionDates: st.sessions.map(x => String(x.startAt || '').slice(0, 10)),
      }
    })

    const singleRows = store.rows
      .filter(r => r.type !== 'NORMAL')
      .map(r => {
        const st = buildCheckInStatus(r)
        return {
          ...clone(r),
          rowKind: 'MEETING',
          topicId: null,
          plannedCount: null,
          actualCount: null,
          progressText: null,
          topicState: null,
          hasExtra: false,
          checkInState: st ? st.checkInState : null,
          checkInStateCode: st ? (checkInStateCodes[st.checkInState] || 1) : null,
          checkInProgressText: st ? `${checkInStateLabels[st.checkInState]} (${st.summary.signedCount}/${st.summary.eligibleTargetCount})` : '—',
        }
      })

    const combined = [...topicRows, ...singleRows]

    const matchState = (r, filterState) => {
      if (!filterState) return true
      if (filterState === 'ACTIVE' || filterState === 'RUNNING') {
        return r.state === 'ACTIVE' || r.state === 'RUNNING'
      }
      if (filterState === 'CANCELED' || filterState === 'CANCELLED') {
        return r.state === 'CANCELED' || r.state === 'CANCELLED'
      }
      return r.state === filterState
    }

    const matchCheckIn = (r, filterCi) => {
      if (!filterCi) return true
      if (r.rowKind === 'TOPIC') {
        if (filterCi === 'OPEN') return r.openCheckInCount > 0
        if (filterCi === 'NOT_OPEN' || filterCi === 'NOT_STARTED') {
          return r._sessionCheckInStates.some(x => x === 'NOT_STARTED' || x === 'NOT_OPEN')
        }
        return r._sessionCheckInStates.includes(filterCi)
      }
      return r.checkInState === filterCi || (filterCi === 'NOT_OPEN' && r.checkInState === 'NOT_STARTED')
    }

    const matchDate = (r, f, t) => {
      if (!f && !t) return true
      const dates = r.rowKind === 'TOPIC'
        ? (r._sessionDates.length ? r._sessionDates : [String(r.createDate || '').slice(0, 10)])
        : [String(r.startAt || '').slice(0, 10)]
      return dates.some(dt => (!f || dt >= f) && (!t || dt <= t))
    }

    const filtered = combined.filter(
      r =>
        (!query || r.title.toLowerCase().includes(query) || (r._sessionTitles || []).some(st => st.includes(query))) &&
        (!d.type || r.type === d.type) &&
        matchState(r, d.state) &&
        matchCheckIn(r, d.checkInState) &&
        (!d.projectId || r.projectId === Number(d.projectId)) &&
        matchDate(r, from, to),
    )

    const [sort = 'createDate', direction = 'descending'] = String(d.orderBys || 'createDate descending').split(/\s+/)
    if (['createDate', 'title', 'startAt', 'endAt', 'state', 'type'].includes(sort)) {
      filtered.sort((a, b) => String(a[sort] ?? '').localeCompare(String(b[sort] ?? ''), 'zh-CN') * (direction === 'ascending' ? 1 : -1))
    }

    const results = filtered.slice((p - 1) * s, p * s).map(r => {
      const clean = clone(r)
      delete clean._sessionTitles
      delete clean._sessionCheckInStates
      delete clean._sessionDates
      return clean
    })
    return { pageNum: p, total: filtered.length, results }
  }

  // =========================================================================
  // 2. Single Normal Sub-Session Update (PUT /meeting) & legacy create compat
  // =========================================================================
  if (path === '/meeting' && (method === 'POST' || method === 'PUT')) {
    const title = String(d.title || '').trim()
    if (!title || title.length > 120 || !d.startAt || !d.endAt || d.endAt <= d.startAt || String(d.roomNo || '').length > 30) {
      throw new Error('请检查会议名称、时间顺序（结束须晚于开始）或房间号')
    }
    const previous = method === 'PUT' ? store.rows.find(r => r.id === Number(d.id)) : null
    if (method === 'PUT') {
      if (!editableMeeting(previous)) throw new Error('仅未开始或进行中的普通会议子场次可编辑')
      const parentTopic = getParentTopic(previous)
      requirePerm(!parentTopic || Number(parentTopic.state) === 1, '所属普通会议主题已结束或已取消，禁止编辑子会议')
    }
    const id = previous ? previous.id : Math.max(820, ...store.rows.map(r => r.id)) + 1
    const record = previous || {
      id,
      topicId: d.topicId ? Number(d.topicId) : null,
      sessionNo: d.sessionNo || 1,
      isExtra: 0,
      type: 'NORMAL',
      state: 'PLANNED',
      attendeeIds: [],
      organizer: '李建国',
      createDate: new Date().toISOString(),
      version: 1,
      checkIn: buildCheckInSeed(id, 'NORMAL', 'PLANNED', [], d.startAt),
      p09: initialP09(),
    }
    Object.assign(record, {
      title,
      projectId: d.projectId !== undefined ? (d.projectId ? Number(d.projectId) : null) : record.projectId,
      projectName: d.projectId !== undefined ? projectName(d.projectId) : record.projectName,
      startAt: d.startAt,
      endAt: d.endAt,
      roomNo: String(d.roomNo || '').trim(),
    })
    if (Array.isArray(d.attendeeUserIds)) {
      const nextIds = [...new Set(d.attendeeUserIds.map(Number).filter(Boolean))]
      record.attendeeIds = nextIds
      if (record.checkIn) {
        const existing = new Map(record.checkIn.members.map(x => [x.userId, x]))
        record.checkIn.members = nextIds.map(uid => existing.get(uid) || {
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
    }
    if (previous) record.version++
    else store.rows.unshift(record)
    persist()
    return clone(record)
  }

  // 2.5 Stage Meeting Create from Source Business (POST /meeting/stageRecord) - V1.5
  if (path === '/meeting/stageRecord' && method === 'POST') {
    const title = String(d.title || '').trim()
    if (!title || !d.startAt || !d.endAt || !d.bizType || !d.stageCode) {
      throw new Error('发起阶段会缺少必填参数（bizType/stageCode/title/startAt/endAt）')
    }
    const id = Math.max(820, ...store.rows.map(r => r.id)) + 1
    const roleMap = { PROJECT_MGR: [201], TECH_LEAD: [202, 203], QA_LEAD: [204] }
    const expanded = (d.roleCodes || []).flatMap(code => roleMap[code] || [])
    const attendeeIds = [...new Set([...expanded, ...(d.attendeeUserIds || []).map(Number)])].filter(Boolean)
    const finalAttendees = attendeeIds.length ? attendeeIds : [201, 202]
    const record = {
      id,
      topicId: null,
      sessionNo: null,
      isExtra: 0,
      title,
      type: 'STAGE',
      state: 'PLANNED',
      projectId: d.bizId ? Number(d.bizId) : 101,
      projectName: d.bizTitle || projectName(d.bizId) || '来源业务项目',
      stageName: d.stageName || d.stageCode,
      roleCodes: d.roleCodes || [],
      startAt: d.startAt,
      endAt: d.endAt,
      roomNo: d.roomNo || '',
      attendeeIds: finalAttendees,
      organizer: '李建国',
      createDate: new Date().toISOString(),
      version: 1,
      checkIn: buildCheckInSeed(id, 'STAGE', 'PLANNED', finalAttendees, d.startAt),
      p09: initialP09(),
    }
    store.rows.unshift(record)
    persist()
    return clone({ meetingId: id, state: 'PLANNED', attendeeCount: finalAttendees.length, version: 1 })
  }

  // =========================================================================
  // 3. P10 H5 Meeting Check-In endpoints (/meetingCheckIn/{meetingId}[/submit])
  // =========================================================================
  const h5Match = path.match(/^\/meetingCheckIn\/(\d+)(?:\/(submit))?$/)
  if (h5Match) {
    const row = store.rows.find(r => r.id === Number(h5Match[1]))
    if (!row) throw new Error('会议记录不存在')
    if (!row.checkIn) throw new Error('该会议未初始化签到通道')
    const uid = Number(d.userId || 204)
    const ci = row.checkIn
    const member = ci.members.find(m => m.userId === uid)
    const action = h5Match[2] || ''
    const parentTopic = getParentTopic(row)

    if (!action && method === 'GET') {
      if (!member) {
        return clone({
          meetingId: row.id,
          meetingType: row.type,
          topicTitle: parentTopic?.title || null,
          sessionNo: row.sessionNo || null,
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
        topicTitle: parentTopic?.title || null,
        sessionNo: row.sessionNo || null,
        title: row.title,
        bizTitle: row.projectName || (parentTopic ? parentTopic.title : '常规协同会议'),
        stageName: row.stageName || (parentTopic ? `第${row.sessionNo}次` : null),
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

  // =========================================================================
  // 4. Review round scoring preview, openScoring & P09 scoring remind
  // =========================================================================
  const scoringPreviewMatch = path.match(/^\/reviewRound\/(\d+)\/scoringPreview$/)
  const openScoringMatch = path.match(/^\/reviewRound\/(\d+)\/openScoring$/)
  const scoringRemindMatch = path.match(/^\/reviewRound\/(\d+)\/remind$/)
  if (scoringPreviewMatch || openScoringMatch || scoringRemindMatch) {
    const roundId = Number((scoringPreviewMatch || openScoringMatch || scoringRemindMatch)[1])
    const row = store.rows.find(r => r.type === 'REVIEW' && reviewMeta(r).roundId === roundId)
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

  // =========================================================================
  // 5. Meeting detail & sub-actions (Normal sub-session / Stage / Review)
  // =========================================================================
  const m = path.match(/^\/meeting\/(\d+)(?:\/([a-zA-Z0-9_/]+))?$/)
  if (!m) throw new Error('接口路径不存在')
  const row = store.rows.find(r => r.id === Number(m[1]))
  if (!row) throw new Error('未找到该会议')
  const suffix = m[2] || ''
  const record = row.p09 || (row.p09 = initialP09())
  const summary = row.type === 'REVIEW' ? reviewSummary(row, record) : null
  const perm = permissions(row, record)
  const parentTopic = getParentTopic(row)

  if (method === 'GET' && !suffix) {
    await new Promise(resolve => setTimeout(resolve, 0))
    const topicStats = parentTopic ? computeTopicStats(parentTopic) : null
    return clone({
      ...row,
      p09: undefined,
      checkIn: undefined,
      topicTitle: parentTopic?.title || null,
      topicState: parentTopic ? Number(parentTopic.state) : null,
      topicStateKey: parentTopic ? topicStateKeyByCode[parentTopic.state] : null,
      topicPlannedCount: parentTopic?.plannedCount || null,
      topicActualCount: topicStats?.actualCount ?? null,
      topicProgressText: topicStats?.progressText || null,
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
    requirePerm(editableMeeting(row), '仅未结束的普通会议子场次可维护参会人员')
    requirePerm(!parentTopic || Number(parentTopic.state) === 1, '所属主题已结束或已取消，不可修改参会人员')
    const nextIds = [...new Set((d.userIds || []).map(Number).filter(Boolean))]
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
    requirePerm(row.type === 'NORMAL' || row.type === 'STAGE', '评审会不支持在此手动变更状态')
    requirePerm(!parentTopic || Number(parentTopic.state) === 1, '所属普通会议主题已结束或已取消，禁止变更子会议状态')
    if (d.action === 'START' && row.state === 'PLANNED') {
      row.state = 'RUNNING'
    } else if (d.action === 'END' && row.state === 'RUNNING') {
      row.state = 'ENDED'
      if (row.checkIn && row.checkIn.checkInState !== 'CLOSED') {
        row.checkIn.checkInState = 'CLOSED'
        row.checkIn.checkInClosedAt = nowTime()
        row.checkIn.checkInCloseReason = 'MEETING_ENDED'
      }
    } else if (d.action === 'CANCEL' && row.state !== 'CANCELED') {
      // 允许取消 PLANNED / RUNNING / ENDED 场次；若原为 RUNNING 或 ENDED，主题实际开会数实时 -1
      row.state = 'CANCELED'
      if (row.checkIn && row.checkIn.checkInState !== 'CLOSED') {
        row.checkIn.checkInState = 'CLOSED'
        row.checkIn.checkInClosedAt = nowTime()
        row.checkIn.checkInCloseReason = 'MEETING_CANCELED'
      }
    } else {
      throw new Error('当前会议状态不允许此操作')
    }
    row.version++
    const topicStats = parentTopic ? computeTopicStats(parentTopic) : null
    persist()
    return {
      state: row.state,
      version: row.version,
      ...(topicStats ? { topicActualCount: topicStats.actualCount, topicProgressText: topicStats.progressText } : {}),
    }
  }

  if (suffix === 'checkIn/status' && method === 'GET') {
    return clone(buildCheckInStatus(row, summary))
  }

  if (suffix === 'checkIn/open' && method === 'POST') {
    requirePerm(!parentTopic || Number(parentTopic.state) === 1, '所属普通会议主题已结束或已取消，不可发起签到')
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
    requirePerm(eligible.length > 0, row.type === 'REVIEW' ? '当前评审会尚无已接受邀请的专家，暂不可发起签到' : '请先添加本场参会人员后再发起签到')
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
      pushType: d.reopen ? '重新开启补推（海能模板 1021）' : '发起签到（海能模板 1021）',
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
      pushType: `第 ${ci.checkInRemindCount} 次催签（海能模板 1021）`,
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
