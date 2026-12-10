import { ruleRequiresLeader, runTrial, validateRule, validateSheet } from './rules.js'

export const project = {
  id: 80001,
  code: 'RD-DEMO-001',
  title: '试验型耐高温钻井液配方科研立项',
  applicant: '赵工',
  bizType: 'RESEARCH',
  stageCode: 'INIT',
}

export const expertDomains = [
  { domainCode: 'FLUID', domainName: '钻井液与油化' },
  { domainCode: 'DRILLING', domainName: '钻完井工程' },
  { domainCode: 'TESTING', domainName: '现场试验与工艺' },
  { domainCode: 'MGMT', domainName: '项目管理与风控' },
]

const experts = [
  [201, '李研', 'FLUID', '钻井液与油化', '配方研究', '油化技术研究所'],
  [202, '陈工', 'TESTING', '现场试验与工艺', '现场试验', '工程作业中心'],
  [203, '周宁', 'DRILLING', '钻完井工程', '技术评估', '钻完井研究院'],
  [204, '郑青', 'TESTING', '现场试验与工艺', '工艺验证', '工程技术中心'],
  [205, '许晨', 'MGMT', '项目管理与风控', '项目管理', '科技管理部'],
  [206, '孙涛', 'FLUID', '钻井液与油化', '高温聚合物', '油化技术研究所'],
  [207, '吴强', 'DRILLING', '钻完井工程', '井筒完整性', '钻完井研究院'],
  [208, '林岚', 'MGMT', '项目管理与风控', '预算与合规', '财务与风控部'],
].map(([id, name, domainCode, domainName, specialty, deptName]) => ({ id, name, domainCode, domainName, specialty, deptName }))

export function listExpertDomains() {
  return expertDomains.map(d => ({
    ...d,
    expertCount: experts.filter(e => e.domainCode === d.domainCode).length,
  }))
}

export function searchExperts({ domainCode = '', keyword = '' } = {}) {
  const kw = String(keyword || '').trim().toLowerCase()
  return copy(
    experts.filter(
      e =>
        (!domainCode || e.domainCode === domainCode) &&
        (!kw || [e.name, e.specialty, e.domainName, e.deptName].some(s => s.toLowerCase().includes(kw))),
    ),
  )
}

const materials = [
  { id: 9001, name: '科研立项申请书', version: 'V2', summary: '阐述耐高温钻井液配方目标、指标及现场应用需求。' },
  { id: 9002, name: '技术可行性论证', version: 'V1', summary: '包含高温流变性对比数据及室内配方试验数据。' },
  { id: 9003, name: '试验与风险控制计划', version: 'V1', summary: '明确安全试验条件、进度节点与风控预案。' },
]

const copy = x => JSON.parse(JSON.stringify(x))
let current = null
let last = null
let seq = 0

export function resetLaunch() {
  current = null
  last = null
  seq = 0
}
export function getLaunch() {
  return copy(current)
}

export function startOptions(d, db) {
  if (Number(d.bizId) !== project.id || d.bizType !== project.bizType || d.stageCode !== project.stageCode) {
    throw Error('只能从当前待评审的演示项目发起。')
  }
  return copy({
    sheets: db.scoreSheet.filter(s => s.state === 'PUBLISHED' && s.fullScore === 100),
    rules: db.reviewRule.filter(r => r.state === 'PUBLISHED' && r.scope.bizType === project.bizType && r.scope.stageCode === project.stageCode),
    domains: listExpertDomains(),
    experts,
    materials,
  })
}

function checkMeeting(m) {
  const parse = s => (typeof s === 'string' && /^\d{4}-\d\d-\d\d \d\d:\d\d:\d\d$/.test(s) ? Date.parse(s.replace(' ', 'T') + '+08:00') : NaN)
  if (!m || typeof m.title !== 'string' || !m.title.trim() || m.title.length > 120) throw Error('请填写会议名称（1–120 字）。')
  if (!Number.isFinite(parse(m.startAt)) || !Number.isFinite(parse(m.endAt)) || parse(m.endAt) <= parse(m.startAt)) {
    throw Error('请填写会议时间，结束时间须晚于开始时间。')
  }
  if (typeof m.roomNo !== 'string' || m.roomNo.length > 30) throw Error('会议室房间号最多 30 字。')
}

function select(ids, list, min, label) {
  if (!Array.isArray(ids) || ids.length < min || new Set(ids).size !== ids.length || ids.some(id => !list.some(x => x.id === id))) {
    throw Error('请选择有效' + label + '（至少 ' + min + ' 项）。')
  }
  return ids.map(id => list.find(x => x.id === id))
}

export function startReview(d, db) {
  const opts = startOptions(d, db)
  const fingerprint = JSON.stringify({ ...d, requestId: undefined })
  if (current && last === d.requestId && d.requestId) {
    if (fingerprint !== current.fingerprint) throw Error('同一请求不能创建不同评审会。')
    return copy(current)
  }
  const canRelaunch = current && current.state === 'CLOSED' && ['FAIL', 'DEFER'].includes(current.result?.conclusion)
  if (current && !canRelaunch) {
    throw Error(current.result?.conclusion === 'PASS' ? '当前项目已评审通过并推进流程，不可重复发起。' : '当前项目已有活动评审轮次，不重复创建会议。')
  }
  if (!d.requestId) throw Error('缺少请求标识 requestId。')
  if (typeof d.signatureRequired !== 'boolean') throw Error('请指定是否必签（signatureRequired）。')
  checkMeeting(d.meeting)
  const sheet = opts.sheets.find(x => x.versionId === Number(d.sheetVersionId))
  const rule = opts.rules.find(x => x.versionId === Number(d.ruleVersionId))
  if (!sheet || !rule) throw Error('请选择仍已发布且适用的评分表和规则。')
  validateSheet(sheet)
  validateRule(rule)
  const sheetHasDefer = sheet.conclusionMode === 'PASS_FAIL_DEFER'
  const ruleHasDefer = !!rule.deferRule?.enabled
  if (sheetHasDefer && !ruleHasDefer) {
    throw Error('当前所选评分表包含「暂缓」个人结论，必须搭配已启用暂缓判定规则的评审规则版本。')
  }
  if (!sheetHasDefer && ruleHasDefer) {
    throw Error('当前所选评分表仅含「通过/不通过」，请选用未启用暂缓判定的评审规则，或更换含「暂缓」的评分表。')
  }
  const invites = select(d.expertIds.map(Number), opts.experts, rule.minExpertCount, '受邀专家')
  const files = select(d.materialAttachmentIds.map(Number), opts.materials, 1, '材料版本')
  const n = ++seq
  current = copy({
    reviewGroupId: 5001,
    roundId: 3100 + n,
    meetingId: 900 + n,
    roundNo: n,
    title: project.title,
    signatureRequired: d.signatureRequired,
    meeting: { ...d.meeting, title: d.meeting.title.trim(), roomNo: (d.meeting.roomNo || '').trim() },
    rule,
    sheet,
    invites,
    materials: files,
    experts: [],
    completed: {},
    corrections: {},
    result: null,
    state: 'READY',
    meetingState: 'PLANNED',
    projectState: '待评审',
    fingerprint,
  })
  last = d.requestId
  return copy(current)
}

export const needsLeader = round => ruleRequiresLeader(round?.rule)

export function openLaunch(ids, leaderId = null) {
  if (!current || current.state !== 'READY') throw Error('本轮未准备好，或已发起打分。')
  const numIds = ids.map(Number)
  const locked = select(numIds, current.invites, current.rule.minExpertCount, '已签到专家')
  const lid = leaderId == null || leaderId === '' ? null : Number(leaderId)
  if (needsLeader(current) && !numIds.includes(lid)) {
    throw Error('当前规则包含「组长通过」条件，必须从已签到专家中指定一位组长。')
  }
  if (lid != null && !numIds.includes(lid)) {
    throw Error('指定的组长必须在已签到锁定名单内。')
  }
  current.experts = copy(locked)
  current.leaderId = lid
  current.state = 'SCORING'
  current.meetingState = 'RUNNING'
  return copy(current)
}

export function completeLaunchExpert(payload) {
  if (!current || !['SCORING', 'CLOSED'].includes(current.state) || !current.experts.some(x => x.id === Number(payload.expertId))) {
    throw Error('不属于本轮锁定名单。')
  }
  const eid = Number(payload.expertId)
  if (current.completed[eid]) return copy(current)
  if (current.state === 'CLOSED') throw Error('本轮已形成结论。')
  const MAX = current.sheet.fullScore
  const allowedDecisions = current.sheet.conclusionMode === 'PASS_FAIL_DEFER' ? ['PASS', 'FAIL', 'DEFER'] : ['PASS', 'FAIL']
  if (!Number.isFinite(payload.score) || payload.score < 0 || payload.score > MAX || !allowedDecisions.includes(payload.decision) || !String(payload.opinion || '').trim() || !Number.isInteger(payload.revision) || payload.revision < 1) {
    throw Error('提交快照无效。')
  }
  const completed = { ...current.completed, [eid]: copy(payload) }
  let update = { completed }
  if (Object.keys(completed).length === current.experts.length && !Object.keys(current.corrections).length) {
    const result = runTrial(current.rule, current.experts.map(e => ({ ...completed[e.id], leader: current.leaderId === e.id })))
    const projectState =
      result.conclusion === 'PASS'
        ? '待立项登记（Flowable 已推进）'
        : result.conclusion === 'DEFER'
          ? '评审暂缓（停留等待节点，可二次评审）'
          : '评审不通过（停留等待节点，可二次评审）'
    update = {
      completed,
      result,
      state: 'CLOSED',
      meetingState: 'ENDED',
      flowAdvanced: result.conclusion === 'PASS',
      projectState,
    }
  }
  current = { ...current, ...update }
  return copy(current)
}

export function requestLaunchCorrection(payload) {
  const eid = Number(payload.expertId)
  if (!current || current.state !== 'SCORING' || !current.experts.some(x => x.id === eid)) {
    throw Error('只有本轮有效专家可在结论前申请更正。')
  }
  if (!String(payload.reason || '').trim() || !Number.isInteger(payload.revision) || payload.revision < 1) {
    throw Error('请填写更正原因。')
  }
  if (current.corrections[eid]) return copy(current)
  current = { ...current, corrections: { ...current.corrections, [eid]: copy(payload) } }
  return copy(current)
}
