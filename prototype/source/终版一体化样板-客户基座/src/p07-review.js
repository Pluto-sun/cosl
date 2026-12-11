export const demoRound = {
  id: 'work-p07-3001',
  title: '耐高温钻井液配方研发',
  roundNo: 1,
  signatureRequired: true,
  meeting: { title: '耐高温钻井液配方研发立项评审会', startAt: '2026-12-16 09:00:00', roomNo: 'A-502' },
  materials: [
    { id: 9001, name: '科研立项申请书', version: 'V2', summary: '阐述耐高温钻井液配方目标、指标及现场应用需求。' },
    { id: 9002, name: '技术可行性论证', version: 'V1', summary: '包含高温流变性对比数据及室内配方试验数据。' },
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

export const phases = {
  INVITE: '待答复邀请',
  DRAFT: '待评分',
  PREPARING: 'PDF后台生成中',
  NOSIGN_DONE: '个人PDF已就绪(免签完成)',
  READY: '待签署',
  UNKNOWN: '签署结果待确认',
  FAILED: '签署失败',
  SIGNED: '已签待归档',
  ARCHIVED: '已归档',
}

const asCent = n => Math.round(n * 100)

export function emptyTask(scenario = 'normal_sign') {
  return {
    phase: scenario === 'invitation' ? 'INVITE' : 'DRAFT',
    inviteResponse: null,
    form: { scores: {}, opinion: '', decision: '' },
    frozen: null,
    confirmed: false,
    attempts: 0,
  }
}

export function failedTask(round) {
  const d = round.sheet.dimensions
  const scores = Object.fromEntries(d.map(x => [x.code, Math.round(Number(x.maxScore) * 75) / 100]))
  const task = freeze(round.sheet, emptyTask('normal_sign'), {
    scores,
    opinion: '需补充耐高温条件下的对比数据。',
    decision: 'FAIL',
  }, true)
  return advance(advance(task, 'confirm'), 'sign', 'fail')
}

export function unverifiedReadyTask(round) {
  const d = round.sheet.dimensions
  const scores = Object.fromEntries(d.map(x => [x.code, Math.round(Number(x.maxScore) * 85) / 100]))
  const task = freeze(round.sheet, emptyTask('normal_sign'), {
    scores,
    opinion: '技术指标清晰，建议核验关键参数后立项。',
    decision: 'PASS',
  }, true)
  return advance(task, 'confirm')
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
    confirmed: false,
    frozen: {
      revision: 1,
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

export function advance(t, op, outcome) {
  const bad = () => {
    throw Error('当前状态不能执行此操作')
  }
  if (op === 'respond') {
    if (t.phase !== 'INVITE' || !['ACCEPTED', 'DECLINED'].includes(outcome)) return bad()
    return { ...t, inviteResponse: outcome }
  }
  if (t.correction) return bad()
  if (op === 'pdfReady') {
    if (t.phase !== 'PREPARING') return bad()
    return { ...t, phase: outcome === false ? 'NOSIGN_DONE' : 'READY' }
  }
  if (op === 'correct') {
    if (!t.frozen || typeof outcome !== 'string' || !outcome.trim() || outcome.trim().length > 2000) return bad()
    return { ...t, correction: { reason: outcome.trim() } }
  }
  if (op === 'confirm') {
    if (t.phase !== 'READY') return bad()
    return { ...t, confirmed: true }
  }
  if (op === 'sign') {
    if (!((t.phase === 'READY' && t.confirmed) || t.phase === 'FAILED')) return bad()
    if (!['success', 'fail', 'unknown'].includes(outcome)) return bad()
    return { ...t, phase: { success: 'SIGNED', fail: 'FAILED', unknown: 'UNKNOWN' }[outcome], attempts: t.attempts + 1 }
  }
  if (op === 'query') {
    if (t.phase !== 'UNKNOWN') return bad()
    return { ...t, phase: outcome === 'fail' ? 'FAILED' : outcome === 'success' ? 'SIGNED' : 'UNKNOWN' }
  }
  if (op === 'archive') {
    if (t.phase !== 'SIGNED') return bad()
    return { ...t, phase: 'ARCHIVED' }
  }
  return bad()
}
