export const demoRound = {
  id: 'work-p07-3001',
  invitationId: 180000000009001,
  taskId: 180000000009501,
  title: '耐高温钻井液配方研发',
  bizType: '科研立项',
  stageName: '立项评审',
  roundNo: 1,
  signatureRequired: true,
  meeting: {
    id: 803,
    title: '耐高温钻井液配方研发立项评审会',
    startAt: '2026-12-16 09:00:00',
    endAt: '2026-12-16 10:30:00',
    roomNo: 'A-502',
    organizer: '李建国',
  },
  materials: [
    { id: 9001, name: '科研立项申请书.pdf', fileType: 'PDF', version: 'V2', summary: '阐述耐高温钻井液配方目标、指标及现场应用需求。' },
    { id: 9002, name: '技术可行性论证报告.docx', fileType: 'WORD', version: 'V1', summary: '包含高温流变性对比数据及室内配方试验数据。' },
  ],
  experts: [{ id: 203, name: '周宁' }],
  sheet: {
    name: '科研项目立项评分表',
    versionNo: 2,
    conclusionMode: 'PASS_FAIL',
    dimensions: [
      { code: 'VALUE', label: '立项必要性', maxScore: 30, description: '24–30分：紧密契合油气田现场急需、立项依据充分且目标明确；15–23分：需求较明确、预期效益合理；0–14分：需求不迫切或存在重复立项。' },
      { code: 'TECH', label: '技术可行性', maxScore: 40, description: '32–40分：技术路线清晰、关键性能指标量化且创新突出；20–31分：方案基本可行、风险可控；0–19分：存在未解决的核心技术瓶颈。' },
      { code: 'PLAN', label: '实施计划', maxScore: 30, description: '24–30分：里程碑节点清晰、经费预算与风控预案完备；15–23分：计划基本合理；0–14分：分工或进度安排缺失。' },
    ],
  },
}

// V1.5 P07 状态字典（彻底移除君子签相关态，改为内部手写签名嵌入 PDF 留档）
export const phases = {
  INVITE_PENDING: '待确认邀请',
  INVITE_DECLINED: '已拒绝参加',
  INVITE_EXPIRED: '邀请已过期',
  CHECKIN_WAIT: '待会议签到',
  WAITING_OPEN: '已签到·待开评',
  DRAFT: '待评分',
  PREPARING: 'PDF生成中',
  NOSIGN_DONE: '已完成（免签）',
  READY: '待手写签名',
  EMBEDDING: '已完成（签名合成留档中）',
  ARCHIVED: '已完成（已留档）',
}

export const sceneOptions = [
  { value: 'invite_pending', label: 'Step 1：待确认邀请' },
  { value: 'invite_rejected', label: 'Step 1：已拒绝邀请（收回预览权）' },
  { value: 'invite_expired', label: 'Step 1：邀请已过期（开签未接受）' },
  { value: 'checkin_ready', label: 'Step 2：已接受·待会议签到' },
  { value: 'scoring_sign', label: 'Step 3：评分与手写签名（必签）' },
  { value: 'scoring_nosign', label: 'Step 3：评分提交（免签直通）' },
  { value: 'defer_sign', label: 'Step 3：含暂缓结论评分（必签）' },
  { value: 'signed_done', label: 'Step 3：已手写签名留档' },
]

const asCent = n => Math.round(n * 100)

export function buildSceneTask(scene = 'invite_pending', round = demoRound) {
  const base = {
    inviteState: 'PENDING', // PENDING | ACCEPTED | DECLINED | EXPIRED
    declineReason: '',
    respondedAt: null,
    checkInWindow: 'OPEN', // NOT_STARTED | OPEN | CLOSED
    checkedIn: false,
    checkedInAt: null,
    attendanceId: null,
    scoringOpened: true,
    phase: 'INVITE_PENDING',
    form: { scores: {}, opinion: '', decision: '' },
    frozen: null,
    selectedSignature: null, // { id, signatureName, signatureData, attachmentId }
    signedAt: null,
    archivedAttachmentId: null,
    correction: null,
  }

  if (scene === 'invite_pending') {
    return base
  }
  if (scene === 'invite_rejected') {
    return {
      ...base,
      inviteState: 'DECLINED',
      declineReason: '会议时间与海上井队现场作业冲突，无法参会。',
      respondedAt: '2026-12-15 16:20:00',
      phase: 'INVITE_DECLINED',
    }
  }
  if (scene === 'invite_expired') {
    return {
      ...base,
      inviteState: 'EXPIRED',
      checkInWindow: 'OPEN',
      phase: 'INVITE_EXPIRED',
    }
  }
  if (scene === 'checkin_ready') {
    return {
      ...base,
      inviteState: 'ACCEPTED',
      respondedAt: '2026-12-15 17:05:00',
      checkInWindow: 'OPEN',
      checkedIn: false,
      phase: 'CHECKIN_WAIT',
    }
  }
  if (scene === 'scoring_sign' || scene === 'scoring_nosign' || scene === 'defer_sign') {
    return {
      ...base,
      inviteState: 'ACCEPTED',
      respondedAt: '2026-12-15 17:05:00',
      checkInWindow: 'CLOSED',
      checkedIn: true,
      checkedInAt: '2026-12-16 09:03:18',
      attendanceId: 300800000000003,
      scoringOpened: true,
      phase: 'DRAFT',
    }
  }
  if (scene === 'signed_done') {
    const d = round.sheet.dimensions
    const scores = Object.fromEntries(d.map(x => [x.code, Math.round(Number(x.maxScore) * 88) / 100]))
    const t = freeze(
      round.sheet,
      {
        ...base,
        inviteState: 'ACCEPTED',
        respondedAt: '2026-12-15 17:05:00',
        checkInWindow: 'CLOSED',
        checkedIn: true,
        checkedInAt: '2026-12-16 09:03:18',
        attendanceId: 300800000000003,
        scoringOpened: true,
        phase: 'DRAFT',
      },
      {
        scores,
        opinion: '配方抗温指标清晰，试验方案具备现场推广可行性，同意立项。',
        decision: 'PASS',
      },
      true,
    )
    return {
      ...t,
      phase: 'ARCHIVED',
      selectedSignature: {
        id: 160000000000001,
        signatureName: '周宁（常用正楷）',
        attachmentId: 190000000000088,
        signatureData: '',
      },
      signedAt: '2026-12-16 09:42:10',
      archivedAttachmentId: 190000000000901,
    }
  }
  return base
}

export function totals(sheet, scores) {
  let n = 0
  for (const d of sheet.dimensions) {
    const raw = scores[d.code]
    const value = Number(raw)
    if (raw !== '' && raw != null && Number.isFinite(value)) n += asCent(value)
  }
  return {
    total: n / 100,
    max: sheet.dimensions.reduce((t, d) => t + asCent(Number(d.maxScore)), 0) / 100,
  }
}

export function validate(sheet, f) {
  const errors = {}
  for (const d of sheet.dimensions) {
    const r = f.scores[d.code]
    const n = Number(r)
    if (r == null || String(r).trim() === '') errors[d.code] = '请填写此项分数'
    else if (!/^\d+(?:\.\d{1,2})?$/.test(String(r)) || !Number.isFinite(n) || n < 0 || n > Number(d.maxScore)) {
      errors[d.code] = '请输入 0–' + d.maxScore + ' 的有效分数，最多两位小数'
    }
  }
  if (!f.opinion?.trim()) errors.opinion = '请填写评审意见'
  else if (f.opinion.trim().length > 2000) errors.opinion = '评审意见最多 2000 字'
  const allowed = sheet.conclusionMode === 'PASS_FAIL_DEFER' ? ['PASS', 'FAIL', 'DEFER'] : ['PASS', 'FAIL']
  if (!allowed.includes(f.decision)) errors.decision = sheet.conclusionMode === 'PASS_FAIL_DEFER' ? '请选择通过、不通过或暂缓' : '请选择通过或不通过'
  return errors
}

export function freeze(sheet, t, f, immediateReady = false) {
  if (t.phase !== 'DRAFT') throw Error('本评分已提交')
  if (!sheet.dimensions.length || Object.keys(validate(sheet, f)).length) throw Error('评分信息不完整')
  const scores = Object.fromEntries(sheet.dimensions.map(d => [d.code, Number(f.scores[d.code])]))
  const { total, max } = totals(sheet, scores)
  return {
    ...t,
    phase: immediateReady ? 'READY' : 'PREPARING',
    form: { scores, opinion: f.opinion.trim(), decision: f.decision },
    frozen: {
      revision: 1,
      digest: 'sha256:' + Math.abs(Math.round(total * 100000 + Date.now() % 100000)).toString(16).padStart(12, '0'),
      scores,
      total,
      max,
      opinion: f.opinion.trim(),
      decision: f.decision,
      dimensions: sheet.dimensions.map(({ code, label, maxScore }) => ({ code, label, maxScore })),
      sheetName: sheet.name,
      sheetVersion: sheet.versionNo,
    },
  }
}

export function advance(t, op, payload) {
  const bad = () => {
    throw Error('当前状态不能执行此操作')
  }
  const nowStr = () => new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' })

  if (op === 'acceptInvite') {
    if (t.inviteState !== 'PENDING') return bad()
    return {
      ...t,
      inviteState: 'ACCEPTED',
      respondedAt: nowStr(),
      phase: 'CHECKIN_WAIT',
    }
  }
  if (op === 'declineInvite') {
    if (t.inviteState !== 'PENDING') return bad()
    const reason = String(payload || '').trim()
    if (!reason) throw Error('拒绝邀请必须填写拒绝原因')
    return {
      ...t,
      inviteState: 'DECLINED',
      declineReason: reason,
      respondedAt: nowStr(),
      phase: 'INVITE_DECLINED',
    }
  }
  if (op === 'checkIn') {
    if (t.inviteState !== 'ACCEPTED' || t.checkedIn || t.checkInWindow !== 'OPEN') return bad()
    return {
      ...t,
      checkedIn: true,
      checkedInAt: nowStr(),
      attendanceId: 300800000000000 + Math.floor(Math.random() * 900 + 100),
      phase: t.scoringOpened ? 'DRAFT' : 'WAITING_OPEN',
    }
  }
  if (t.correction) return bad()
  if (op === 'pdfReady') {
    if (t.phase !== 'PREPARING') return bad()
    return { ...t, phase: payload === false ? 'NOSIGN_DONE' : 'READY' }
  }
  if (op === 'submitHandSign') {
    if (t.phase !== 'READY' || !payload?.id || !payload?.signatureData) return bad()
    return {
      ...t,
      phase: 'EMBEDDING',
      selectedSignature: {
        id: payload.id,
        signatureName: payload.signatureName || '个人手写签名',
        signatureData: payload.signatureData,
        attachmentId: payload.attachmentId || 190000000000088,
      },
      signedAt: nowStr(),
    }
  }
  if (op === 'archiveReady') {
    if (t.phase !== 'EMBEDDING') return bad()
    return {
      ...t,
      phase: 'ARCHIVED',
      archivedAttachmentId: 190000000000900 + Math.floor(Math.random() * 90 + 10),
    }
  }
  if (op === 'correct') {
    if (!t.frozen || typeof payload !== 'string' || !payload.trim() || payload.trim().length > 2000) return bad()
    return { ...t, correction: { reason: payload.trim() } }
  }
  return bad()
}
