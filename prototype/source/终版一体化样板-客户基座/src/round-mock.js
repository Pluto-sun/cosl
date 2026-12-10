import { runTrial } from './rules.js'

export const roundState = {
  READY: '准备中',
  SCORING: '评分中',
  CORRECTION: '更正待处理',
  CLOSED: '已出结论',
  CANCELLED: '已取消',
}

export const fileState = {
  NONE: '尚无评分表',
  PREPARING: 'PDF后台生成中',
  READY: '个人PDF已就绪(免签完成)',
  WAIT_SIGN: '待本人签字',
  SIGN_FAILED: '签署失败',
  SIGNED: '已签待归档',
  ARCHIVE_FAILED: '归档失败',
  ARCHIVED: '已归档',
  VOID: '已失效',
}

export const submitState = {
  TODO: '未提交',
  DRAFT: '草稿',
  SUBMITTED: '已提交',
  RETURNED: '已退回',
  VOID: '已作废',
}

export const bizLabels = { RESEARCH: '科研项目', TECH_SUPPORT: '技术支持' }
export const stageLabels = { INIT: '立项评审', ACCEPT: '结题验收', PLAN: '方案评审' }
export const correctionState = { PENDING: '待处理', APPROVE: '已批准', REJECT: '已驳回', VOID: '已作废' }

const KEY = 'cosl-owp-final-p06-v2'
const clone = x => JSON.parse(JSON.stringify(x))
const names = ['李研', '陈工', '周宁', '郑青', '许晨']

const defaultRuleDef = {
  scope: { bizType: 'RESEARCH', stageCode: 'INIT' },
  minExpertCount: 3,
  expression: {
    mode: 'AND',
    groups: [
      {
        mode: 'AND',
        conditions: [
          { type: 'PASS_RATE', operator: 'GT', threshold: 50 },
          { type: 'AVERAGE', operator: 'GT', threshold: 80 },
        ],
      },
    ],
  },
}

function makeRound(id, no, opts = {}) {
  const base = {
    roundId: id,
    roundNo: no,
    state: 'SCORING',
    signatureRequired: true,
    organizer: '刘敏',
    initiator: '张帆',
    date: '2026-12-16',
    meeting: '科研项目立项评审会',
    meetingState: '进行中',
    room: 'A-502',
    sheet: '科研项目立项评分表 V2',
    rule: '过半通过且平均总分大于 80 · V2',
    ruleDef: clone(defaultRuleDef),
    materials: [
      { name: '科研项目立项申请书', version: 'V2' },
      { name: '技术论证材料', version: 'V1' },
    ],
    openedAt: '2026-12-16 09:05',
    lockedAt: '2026-12-16 09:05',
    checkInState: '已结束（开评自动关闭）',
    invitations: names.map((name, i) => ({
      id: 201 + i,
      name,
      reply: i === 4 ? '未回复' : '已接受',
      signedAt: i < 4 ? '2026-12-16 09:0' + i : null,
    })),
    people: [
      { id: 201, state: 'SUBMITTED', file: 'ARCHIVED', score: 90, decision: 'PASS', opinion: '技术路线明确，建议开展现场验证。' },
      { id: 202, state: 'SUBMITTED', file: 'SIGNED', score: 85, decision: 'PASS', opinion: '补充风险应对与阶段里程碑。', leader: true },
      { id: 203, state: 'SUBMITTED', file: 'SIGN_FAILED', score: 75, decision: 'FAIL', opinion: '建议补足高温条件下的预实验数据。' },
      { id: 204, state: 'DRAFT', file: 'NONE' },
    ],
    corrections: [],
    result: null,
    rowVersion: 1,
    actions: [],
  }
  const r = { ...base, ...opts }
  r.invitations = r.invitations.map(i => ({ ...i, signedAt: i.signedAt ? r.date + i.signedAt.slice(10) : null }))
  for (const k of ['openedAt', 'lockedAt']) if (r[k]) r[k] = r.date + r[k].slice(10)
  if (r.people.length === 3 && r.invitations[3]) r.invitations[3].signedAt = r.date + ' 09:12'
  r.people = r.people.map(p => ({
    ...p,
    name: names[p.id - 201] || p.name,
    fileId: id * 100 + (p.id - 200),
    revision: p.file === 'NONE' ? null : 1,
    archivedAt: p.file === 'ARCHIVED' ? r.date + ' 09:48' : null,
  }))
  return r
}

const cat = (id, reference, title, bizType, stageCode, rounds) => ({ id, reference, title, bizType, stageCode, rounds })
const scoreThree = (file = 'ARCHIVED', last = 75) => [
  { id: 201, state: 'SUBMITTED', file: 'ARCHIVED', score: 90, decision: 'PASS', opinion: '技术路线明确。' },
  { id: 202, state: 'SUBMITTED', file: 'ARCHIVED', score: 85, decision: 'PASS', opinion: '分阶段开展验证。', leader: true },
  { id: 203, state: 'SUBMITTED', file, score: last, decision: 'FAIL', opinion: '需补充对比数据。' },
]

function buildResult(id, ruleDef, people, formedAt) {
  const trial = runTrial(ruleDef, people.map(p => ({ score: p.score, decision: p.decision, leader: !!p.leader })))
  return {
    code: 'RESULT-' + id,
    conclusion: trial.conclusion,
    pass: trial.pass,
    deferEvaluation: trial.deferEvaluation,
    denominator: trial.statistics.count,
    agree: trial.statistics.agree,
    deferCount: trial.statistics.defer,
    deferRate: trial.statistics.deferRate,
    total: trial.statistics.total,
    average: trial.statistics.average,
    rate: trial.statistics.rate,
    formedAt,
    groups: trial.groups,
  }
}

function initial() {
  const r3002People = scoreThree('ARCHIVED', 75)
  const r3000Rule = { ...clone(defaultRuleDef), deferRule: { enabled: true, operator: 'GT', threshold: 30 } }
  const r3000People = [
    { id: 201, state: 'SUBMITTED', file: 'ARCHIVED', score: 86, decision: 'DEFER', opinion: '需补充海水环境下长周期稳定性测试数据，建议暂缓。' },
    { id: 202, state: 'SUBMITTED', file: 'ARCHIVED', score: 84, decision: 'DEFER', opinion: '环保指标待第三方复核，建议暂缓后二次评审。', leader: true },
    { id: 203, state: 'SUBMITTED', file: 'ARCHIVED', score: 90, decision: 'PASS', opinion: '配方路线清晰，建议通过。' },
  ]
  const r3006Rule = {
    scope: { bizType: 'TECH_SUPPORT', stageCode: 'PLAN' },
    minExpertCount: 3,
    expression: { mode: 'AND', groups: [{ mode: 'AND', conditions: [{ type: 'LEADER' }, { type: 'PASS_RATE', operator: 'GT', threshold: 50 }] }] },
  }
  const r3006People = [
    { id: 201, state: 'SUBMITTED', file: 'READY', score: 92, decision: 'PASS', opinion: '方案可行。' },
    { id: 202, state: 'SUBMITTED', file: 'READY', score: 88, decision: 'PASS', opinion: '建议进入实施。', leader: true },
    { id: 203, state: 'SUBMITTED', file: 'PREPARING', score: 80, decision: 'PASS', opinion: '指标合理。' },
  ]

  return [
    cat(301, 'DEMO-REVIEW-01', '耐高温钻井液配方研发', 'RESEARCH', 'INIT', [
      makeRound(3001, 1, { meeting: '耐高温钻井液配方研发立项评审会' }),
    ]),
    cat(302, 'DEMO-REVIEW-02', '海上油田绿色解堵技术', 'RESEARCH', 'INIT', [
      makeRound(3002, 2, {
        date: '2026-12-10',
        meeting: '绿色解堵技术立项评审会',
        meetingState: '已结束',
        state: 'CLOSED',
        people: r3002People,
        result: buildResult(3002, defaultRuleDef, r3002People, '2026-12-10 11:45'),
        openedAt: '2026-12-10 09:05',
        lockedAt: '2026-12-10 09:05',
        checkInState: '已结束（开评自动关闭）',
      }),
      makeRound(3000, 1, {
        date: '2026-11-27',
        meeting: '绿色解堵技术立项评审会（首轮）',
        meetingState: '已结束',
        state: 'CLOSED',
        sheet: '重大科研立项评分表（含暂缓） V1',
        rule: '过半通过且均分大于80（含暂缓规则） · V1',
        ruleDef: r3000Rule,
        people: r3000People,
        result: buildResult(3000, r3000Rule, r3000People, '2026-11-27 11:45'),
        openedAt: '2026-11-27 09:05',
        lockedAt: '2026-11-27 09:05',
        checkInState: '已结束（开评自动关闭）',
      }),
    ]),
    cat(303, 'DEMO-REVIEW-03', '高盐储层防膨剂中试', 'RESEARCH', 'ACCEPT', [
      makeRound(3003, 1, {
        date: '2026-12-12',
        state: 'CORRECTION',
        meeting: '高盐储层防膨剂中试结题验收会',
        people: scoreThree('WAIT_SIGN'),
        corrections: [
          {
            id: 931,
            expertId: 203,
            state: 'PENDING',
            reason: '本人将试验编号抄错，需核对材料后更正本人评分表。',
            at: '2026-12-12 10:17',
          },
        ],
      }),
    ]),
    cat(306, 'DEMO-REVIEW-06', '海上平台注采管柱优化方案（免签）', 'TECH_SUPPORT', 'PLAN', [
      makeRound(3006, 1, {
        date: '2026-12-17',
        bizType: 'TECH_SUPPORT',
        stageCode: 'PLAN',
        signatureRequired: false,
        meeting: '注采管柱优化方案评审会（免签模式）',
        rule: '组长通过且超过半数通过 · V1',
        ruleDef: r3006Rule,
        people: r3006People,
      }),
    ]),
    cat(304, 'DEMO-REVIEW-04', '深水固井方案技术支持', 'TECH_SUPPORT', 'PLAN', [
      makeRound(3004, 1, {
        date: '2026-12-18',
        state: 'READY',
        meeting: '深水固井方案评审会',
        meetingState: '未开始',
        room: 'B-201',
        sheet: '技术支持方案评分表 V1',
        rule: '技术方案联合判定 · V1',
        people: [],
        openedAt: null,
        lockedAt: null,
        checkInState: '签到进行中',
        invitations: names.slice(0, 3).map((name, i) => ({ id: 201 + i, name, reply: i ? '未回复' : '已接受', signedAt: null })),
      }),
    ]),
    cat(305, 'DEMO-REVIEW-05', '海上取样工艺优化', 'RESEARCH', 'INIT', [
      makeRound(3005, 1, {
        date: '2026-12-02',
        state: 'CANCELLED',
        meeting: '海上取样工艺优化评审会',
        meetingState: '已取消',
        people: [],
        openedAt: null,
        lockedAt: null,
        checkInState: '已结束（轮次取消）',
        cancelReason: '立项材料调整，本轮评审已取消。',
      }),
    ]),
  ]
}

let db = initial()
try {
  const x = JSON.parse(localStorage.getItem(KEY))
  if (Array.isArray(x)) db = x
} catch {}
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {}
}
export function resetRounds() {
  db = initial()
  persist()
}

const fail = msg => {
  throw Error(msg)
}
const locked = r => r.people.length
const completedCount = r =>
  r.signatureRequired
    ? r.people.filter(p => p.file === 'ARCHIVED' && !r.corrections.some(c => c.state === 'PENDING' && c.expertId === p.id)).length
    : r.people.filter(p => p.file === 'READY' && !r.corrections.some(c => c.state === 'PENDING' && c.expertId === p.id)).length
const pendingCount = r => r.corrections.some(c => c.state === 'PENDING')
const time = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' })

const toGroupRow = (c, r) => ({
  reviewGroupId: c.id,
  reference: c.reference,
  title: c.title,
  bizType: c.bizType,
  stageCode: c.stageCode,
  roundId: r.roundId,
  roundNo: r.roundNo,
  state: r.state,
  date: r.date,
  meeting: r.meeting,
  organizer: r.organizer,
  signatureRequired: r.signatureRequired,
  locked: locked(r),
  completed: completedCount(r),
  result: r.result ? { pass: r.result.pass } : null,
  roundCount: c.rounds.length,
})

const allowed = (r, role) => ({
  // 结论形成前所有人（含组织人）仅看进度，隐藏逐人分数、个人结论与意见；结论形成后仅授权组织人可见明细
  canSeeScores: role === 'manager' && r.state === 'CLOSED',
  canSeeCorrectionReason: role === 'manager',
  remind: role === 'manager' && r.state === 'SCORING',
  cancel: role === 'manager' && ['READY', 'SCORING', 'CORRECTION'].includes(r.state),
  correct: role === 'manager' && r.state === 'CORRECTION',
  export: r.state === 'CLOSED' && !!r.result,
})

const quote = s => '"' + String(s ?? '').replaceAll('"', '""') + '"'

function txtExport(c, r, can) {
  const a = r.result
  const rows = [
    ['评审编号', '业务', '轮次', '签署模式', '结论编号', '正式结论', '锁定专家人数', '通过票', '平均总分', '结论时间'],
    [c.reference, c.title, r.roundNo, r.signatureRequired ? '必签' : '免签', a.code, a.pass ? '通过' : '不通过', a.denominator, a.agree, a.average, a.formedAt],
  ]
  if (can.canSeeScores) {
    rows.push([], ['专家', '个人总分', '个人结论', '本人评分表状态'])
    r.people.forEach(p => rows.push([p.name, p.score, p.decision === 'PASS' ? '通过' : '不通过', fileState[p.file]]))
  }
  return {
    filename: c.reference + '-R' + r.roundNo + '-评审结论-演示.csv',
    csv: '\uFEFF' + rows.map(l => l.map(quote).join(',')).join('\r\n'),
  }
}

export async function handleRound(path, method, d = {}) {
  const role = d.role === 'manager' ? 'manager' : 'viewer'
  const page = path.match(/^\/reviewRound\/(\d+)\/(\d+)$/)
  if (page && method === 'GET') {
    const q = String(d.keyword || '').trim().toLowerCase()
    const matches = db
      .map(c => toGroupRow(c, c.rounds[0]))
      .filter(
        x =>
          (!q || [x.title, x.reference, x.meeting].some(a => a.toLowerCase().includes(q))) &&
          (!d.bizType || x.bizType === d.bizType) &&
          (!d.stageCode || x.stageCode === d.stageCode) &&
          (!d.state || x.state === d.state) &&
          (!d.from || x.date >= d.from) &&
          (!d.to || x.date <= d.to),
      )
    const p = Number(page[1])
    const s = Number(page[2])
    return { pageNum: p, total: matches.length, results: clone(matches.slice((p - 1) * s, p * s)) }
  }

  const detail = path.match(/^\/reviewRound\/(\d+)$/)
  const action = path.match(/^\/reviewRound\/(\d+)\/(remind|cancel|export)$/)
  const decide = path.match(/^\/reviewCorrection\/(\d+)\/decide$/)
  if (!detail && !action && !decide) fail('未提供此离线接口。')

  let c, r
  if (decide) {
    const corrId = Number(decide[1])
    c = db.find(grp => grp.rounds.some(rnd => rnd.corrections.some(x => x.id === corrId)))
    r = c?.rounds.find(rnd => rnd.corrections.some(x => x.id === corrId))
  } else {
    const id = Number(detail?.[1] || action[1])
    c = db.find(grp => grp.rounds.some(rnd => rnd.roundId === id))
    r = c?.rounds.find(rnd => rnd.roundId === id)
  }
  if (!r) fail('未找到该评审轮次或更正记录。')
  const can = allowed(r, role)

  if (detail && method === 'GET') {
    const clean = clone({
      ...r,
      ...toGroupRow(c, r),
      result: r.result,
      rounds: c.rounds.map(v => ({ roundId: v.roundId, roundNo: v.roundNo, date: v.date, state: v.state })),
      permissions: can,
    })
    if (!can.canSeeScores) {
      clean.people.forEach(p => {
        delete p.score
        delete p.decision
        delete p.opinion
      })
    }
    if (!can.canSeeCorrectionReason) {
      clean.corrections.forEach(x => {
        delete x.reason
        delete x.comment
      })
      clean.actions = []
    }
    return clean
  }

  if (action?.[2] === 'export' && method === 'GET' && can.export) {
    return txtExport(c, r, can)
  }

  if (method !== 'POST' || role !== 'manager') fail('当前角色或轮次不允许此操作。')
  if (d.requestId && r.actions.some(x => x.requestId === d.requestId)) {
    return { state: r.state, deduplicated: true }
  }
  if (d.rowVersion !== r.rowVersion) fail('轮次状态已变化，请刷新后重试。')
  const reason = String(d.reason || '').trim()
  const record = { at: time(), requestId: d.requestId }
  let message = ''
  let targetCount

  if (action?.[2] === 'remind' && can.remind && ['submission', 'signature'].includes(d.category)) {
    if (d.category === 'signature' && !r.signatureRequired) fail('免签轮次不支持催办签字。')
    const recipients = r.people.filter(p =>
      d.category === 'submission'
        ? ['TODO', 'DRAFT', 'RETURNED'].includes(p.state)
        : ['WAIT_SIGN', 'SIGN_FAILED'].includes(p.file) && !r.corrections.some(x => x.expertId === p.id && x.state === 'PENDING'),
    )
    if (!recipients.length) fail('没有符合催办条件的专家。')
    targetCount = recipients.length
    message = '已发送' + (d.category === 'submission' ? '催办评分' : '催办签字') + '通知：' + targetCount + ' 人。'
  } else if (action?.[2] === 'cancel' && can.cancel && reason) {
    r.state = 'CANCELLED'
    r.meetingState = '已取消'
    r.checkInState = '已结束（轮次取消）'
    r.cancelReason = reason
    r.people
      .filter(p => p.file !== 'ARCHIVED')
      .forEach(p => {
        p.state = 'VOID'
        if (p.file !== 'NONE') p.file = 'VOID'
      })
    // 取消轮次时同步将待审批更正置为 VOID
    r.corrections.filter(x => x.state === 'PENDING').forEach(x => (x.state = 'VOID'))
    message = '轮次与关联评审会已取消，进行中签到与待审更正已关闭作废。'
  } else if (decide && can.correct && reason) {
    const x = r.corrections.find(item => item.id === Number(decide[1]) && item.state === 'PENDING')
    const person = r.people.find(p => p.id === x?.expertId)
    if (!x || !person) fail('待处理更正记录不存在。')
    x.state = d.approve ? 'APPROVE' : 'REJECT'
    x.comment = reason
    x.decidedAt = time()
    if (d.approve) {
      person.previousFile = { revision: person.revision, state: 'VOID' }
      person.state = 'RETURNED'
      person.file = 'VOID'
      person.revision = null
      person.archivedAt = null
      message = '已批准更正并退回 ' + person.name + ' 的评分，其他专家已归档文件不受影响。'
    } else {
      message = '已驳回更正申请，该专家保持原版有效状态。'
    }
    if (!pendingCount(r)) r.state = 'SCORING'
  } else {
    fail('当前状态不允许此操作，或尚未填写处理原因。')
  }

  r.actions.unshift({ ...record, message })
  r.rowVersion++
  persist()
  return { state: r.state, message, targetCount }
}
