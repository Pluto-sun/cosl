export const labels = {
  UNANIMOUS: '全员通过',
  PASS_COUNT: '通过人数',
  PASS_RATE: '通过比例',
  AVERAGE: '平均总分',
  LEADER: '组长通过',
}
export const operators = { GTE: '≥', GT: '>', EQ: '=', LT: '<', LTE: '≤' }
export const deferOperators = { GT: '>', GTE: '≥' }
export const conclusionModes = { PASS_FAIL: '通过 / 不通过', PASS_FAIL_DEFER: '通过 / 不通过 / 暂缓' }
export const conclusionLabels = { PASS: '通过', FAIL: '不通过', DEFER: '暂缓' }
export const modeLabels = { AND: '全部满足（AND）', OR: '任一满足（OR）' }
export const scopeLabels = { RESEARCH: '科研项目', TECH_SUPPORT: '技术支持' }
export const stages = {
  RESEARCH: { INIT: '立项评审', ACCEPT: '结题验收' },
  TECH_SUPPORT: { PLAN: '方案评审' },
}
export const withThreshold = t => ['PASS_COUNT', 'PASS_RATE', 'AVERAGE'].includes(t)

export function units(v) {
  if ((typeof v !== 'string' && typeof v !== 'number') || !/^\d+(?:\.\d{1,2})?$/.test(String(v))) return NaN
  return Math.round(Number(v) * 100)
}

export const conditionText = c =>
  labels[c.type] +
  (withThreshold(c.type)
    ? ' ' + operators[c.operator] + ' ' + c.threshold + ({ PASS_RATE: '%', PASS_COUNT: ' 人', AVERAGE: ' 分' }[c.type])
    : '')

export const ruleRequiresLeader = r =>
  !!r?.expression?.groups?.some(g => g.conditions.some(c => c.type === 'LEADER'))

export const deferRuleText = d =>
  d?.enabled ? '暂缓比例 ' + (deferOperators[d.operator] || '>') + ' ' + d.threshold + '% → 暂缓' : '未启用暂缓判定'

export function validateRule(r) {
  if (!scopeLabels[r.scope?.bizType] || !stages[r.scope.bizType]?.[r.scope.stageCode]) {
    throw Error('请选择适用业务和阶段。')
  }
  if (!Number.isInteger(r.minExpertCount) || r.minExpertCount < 1 || r.minExpertCount > 30) {
    throw Error('最少专家数须为 1–30 的整数。')
  }
  if (r.deferRule?.enabled) {
    const val = units(r.deferRule.threshold)
    if (!Object.hasOwn(deferOperators, r.deferRule.operator) || !Number.isFinite(val) || val < 0 || val > 10000) {
      throw Error('请检查暂缓比例的运算符（> 或 ≥）和阈值（0–100%，最多两位小数）。')
    }
  }
  const { mode, groups } = r.expression || {}
  if (!modeLabels[mode] || !Array.isArray(groups) || groups.length < 1 || groups.length > 5) {
    throw Error('请保留 1–5 个有效条件组。')
  }
  for (const [i, g] of groups.entries()) {
    if (!modeLabels[g.mode] || !Array.isArray(g.conditions) || g.conditions.length < 1 || g.conditions.length > 6) {
      throw Error('条件组 ' + (i + 1) + ' 须包含 1–6 个条件。')
    }
    for (const [j, c] of g.conditions.entries()) {
      if (!Object.hasOwn(labels, c.type)) throw Error('请选择有效条件类型。')
      if (withThreshold(c.type)) {
        const val = units(c.threshold)
        const max = c.type === 'PASS_COUNT' ? 30 : 100
        if (
          !Object.hasOwn(operators, c.operator) ||
          !Number.isFinite(val) ||
          val < 0 ||
          val > max * 100 ||
          (c.type === 'PASS_COUNT' && val % 100)
        ) {
          throw Error('请检查第 ' + (i + 1) + ' 组第 ' + (j + 1) + ' 条的运算符和阈值。')
        }
      }
    }
  }
}

export function validateSheet(v) {
  const mode = v.conclusionMode || 'PASS_FAIL'
  if (!Object.hasOwn(conclusionModes, mode)) {
    throw Error('请选择有效的个人结论方案。')
  }
  if (!Array.isArray(v.dimensions) || !v.dimensions.length || v.dimensions.length > 30) {
    throw Error('请设置 1–30 项评分项。')
  }
  const codes = new Set()
  let total = 0
  v.dimensions.forEach((d, i) => {
    const code = String(d.code || '').trim().toUpperCase()
    if (!/^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(code) || codes.has(code) || !String(d.label || '').trim() || d.label.length > 120) {
      throw Error('第 ' + (i + 1) + ' 项请填写有效且不重复的编码、名称。')
    }
    if (d.description != null && String(d.description).length > 500) {
      throw Error('第 ' + (i + 1) + ' 项评分标准最多 500 字。')
    }
    const score = units(d.maxScore)
    if (!Number.isFinite(score) || score <= 0 || score > 10000) {
      throw Error('第 ' + (i + 1) + ' 项分值须大于 0 且不超过 100，最多两位小数。')
    }
    total += score
    codes.add(code)
  })
  if (total !== 10000) throw Error('统一采用 100 分制，评分项合计必须精确为 100 分。')
  return total / 100
}

const combine = (mode, values) => (mode === 'AND' ? values.every(Boolean) : values.some(Boolean))
const compare = (a, op, b) => ({ GTE: a >= b, GT: a > b, EQ: a === b, LT: a < b, LTE: a <= b }[op])

export function runTrial(r, samples) {
  validateRule(r)
  const n = samples.length
  if (n < r.minExpertCount) throw Error('样本人数不足，至少需要 ' + r.minExpertCount + ' 位专家。')
  if (n > 30) throw Error('试算最多支持 30 位样本专家。')
  const requireLeader = ruleRequiresLeader(r)
  const leaders = samples.filter(s => s.leader)
  if (leaders.length > 1 || (requireLeader && leaders.length !== 1)) {
    throw Error('本规则需要且仅能指定一位组长。')
  }
  let points = 0
  let yes = 0
  let defer = 0
  samples.forEach((s, i) => {
    const score = units(s.score)
    if (!Number.isFinite(score) || score < 0 || score > 10000 || !['PASS', 'FAIL', 'DEFER'].includes(s.decision)) {
      throw Error('请填写专家 ' + (i + 1) + ' 的有效总分（0–100，最多两位小数）及个人结论。')
    }
    points += score
    if (s.decision === 'PASS') yes++
    if (s.decision === 'DEFER') defer++
  })
  const pct = (yes * 100) / n
  const deferPct = (defer * 100) / n
  const avg = points / n / 100
  const brief = x => Number(x.toFixed(2))
  const deferRule = r.deferRule?.enabled ? r.deferRule : null
  const deferMatched = deferRule ? compare(defer * 10000, deferRule.operator, units(deferRule.threshold) * n) : false
  const deferEvaluation = deferRule
    ? {
        enabled: true,
        rule: '暂缓比例 ' + operators[deferRule.operator] + ' ' + deferRule.threshold + '%',
        actual: defer + ' / ' + n + '（' + brief(deferPct) + '%）',
        matched: deferMatched,
      }
    : { enabled: false, rule: '未启用暂缓判定', actual: defer + ' / ' + n + '（' + brief(deferPct) + '%）', matched: false }
  const groups = r.expression.groups.map(g => {
    const conditions = g.conditions.map(c => {
      const t = units(c.threshold)
      const [pass, actual] = ({
        UNANIMOUS: [yes === n, yes + ' / ' + n + ' 人通过'],
        PASS_COUNT: [compare(yes * 100, c.operator, t), yes + ' 人'],
        PASS_RATE: [compare(yes * 10000, c.operator, t * n), yes + ' / ' + n + '（' + brief(pct) + '%）'],
        AVERAGE: [compare(points, c.operator, t * n), points / 100 + ' ÷ ' + n + '（' + brief(avg) + ' 分）'],
        LEADER: [
          leaders[0]?.decision === 'PASS',
          leaders[0] ? (leaders[0].decision === 'PASS' ? '组长通过' : leaders[0].decision === 'DEFER' ? '组长暂缓' : '组长不通过') : '未指定组长',
        ],
      })[c.type]
      return { rule: conditionText(c), actual, pass }
    })
    return { mode: g.mode, conditions, pass: combine(g.mode, conditions.map(c => c.pass)) }
  })
  const groupPass = combine(r.expression.mode, groups.map(g => g.pass))
  const conclusion = deferMatched ? 'DEFER' : groupPass ? 'PASS' : 'FAIL'
  return {
    conclusion,
    pass: conclusion === 'PASS',
    deferEvaluation,
    statistics: { count: n, agree: yes, defer, rate: brief(pct), deferRate: brief(deferPct), average: brief(avg), total: points / 100 },
    groups,
  }
}

const cond = (type, operator = 'GT', threshold = 50) => ({ type, ...(withThreshold(type) ? { operator, threshold } : {}) })
const expr = (...conditions) => ({ mode: 'AND', groups: [{ mode: 'AND', conditions }] })

export const sampleCases = {
  baseline: { label: '默认：3 人，均分约 83.33', samples: [[90, 'PASS', false], [85, 'PASS', false], [75, 'FAIL', true]] },
  defer: { label: '暂缓：3 人，2 人暂缓（66.67%）', samples: [[86, 'DEFER', false], [84, 'DEFER', false], [92, 'PASS', true]] },
  half: { label: '边界：4 人，2 人通过', samples: [[90, 'PASS', false], [90, 'PASS', false], [85, 'FAIL', false], [75, 'FAIL', true]] },
  equal: { label: '边界：3 人，均分恰好 80', samples: [[90, 'PASS', false], [85, 'PASS', false], [65, 'FAIL', true]] },
  leader: { label: '对照：组长不通过，多数通过', samples: [[95, 'PASS', false], [90, 'PASS', false], [85, 'FAIL', true]] },
}
export const loadCase = key =>
  sampleCases[key].samples.map(([score, decision, leader]) => ({
    score,
    decision: typeof decision === 'boolean' ? (decision ? 'PASS' : 'FAIL') : decision,
    leader,
  }))

const dim = (code, label, maxScore, description = '') => ({ code, label, maxScore, description, required: true })
const at = '2026-12-04 09:15'

export function seed() {
  const a = [
    dim('VALUE', '立项必要性', 25, '20–25分：紧密契合油气田现场急需，立项依据充分；12–19分：需求较明确；0–11分：需求不迫切或重复立项。'),
    dim('TECH', '技术方案可行性', 35, '28–35分：技术路线清晰、关键指标量化且创新突出；18–27分：方案基本可行；0–17分：关键技术瓶颈未解决。'),
    dim('PLAN', '实施计划与风险', 25, '20–25分：进度里程碑明确、风控预案完备；12–19分：计划基本合理；0–11分：节点缺失或不可控。'),
    dim('BUDGET', '经费合理性', 15, '12–15分：预算测算依据详实、结构合理；8–11分：基本合理；0–7分：存在明显虚高或漏项。'),
  ]
  const b = [
    dim('GOAL', '任务指标达成', 40, '32–40分：全面达成或超额完成考核指标；20–31分：基本完成核心指标；0–19分：主要指标未达标。'),
    dim('QUALITY', '成果质量', 35, '28–35分：试验数据完备、报告规范且具知识产权；18–27分：质量合格；0–17分：数据不足。'),
    dim('PROMOTE', '应用推广价值', 25, '20–25分：现场应用前景广阔、降本增效显著；12–19分：具备一定推广价值；0–11分：难以落地。'),
  ]
  const mk = (id, code, name, state, props, versionNo = 1) => ({
    id, code, name, state, versionNo, versionId: id * 100 + versionNo, publishedAt: state === 'DRAFT' ? null : at, ...props,
  })
  // 评分表不含适用业务/阶段字段；含个人结论方案与各分项评分标准
  const s = (id, code, name, state, ds, ver, conclusionMode = 'PASS_FAIL') =>
    mk(id, code, name, state, { dimensions: ds.map((d, i) => ({ ...d, sort: i + 1 })), fullScore: 100, conclusionMode, opinionRequired: true, decisionRequired: true }, ver)
  const r = (id, code, name, state, expression, ver = 1, stageCode = 'INIT', bizType = 'RESEARCH', deferRule = { enabled: false, operator: 'GT', threshold: 30 }) =>
    mk(id, code, name, state, { scope: { bizType, stageCode }, minExpertCount: 3, expression, deferRule }, ver)

  return {
    scoreSheet: [
      s(1001, 'SS-RD-INIT', '科研项目立项评分表', 'PUBLISHED', a, 2, 'PASS_FAIL'),
      s(1001, 'SS-RD-INIT', '科研项目立项评分表', 'SUPERSEDED', [dim('VALUE', '立项必要性', 30, '24–30分：依据充分；15–23分：较明确；0–14分：不足。'), dim('TECH', '技术可行性', 40, '32–40分：可行性高；20–31分：基本可行；0–19分：风险高。'), dim('PLAN', '实施计划', 30, '24–30分：计划清晰；15–23分：基本合理；0–14分：不完整。')], 1, 'PASS_FAIL'),
      s(1004, 'SS-RD-DEFER', '重大科研立项评分表（含暂缓）', 'PUBLISHED', a, 1, 'PASS_FAIL_DEFER'),
      s(1002, 'SS-RD-ACCEPT', '科研项目结题验收评分表', 'DRAFT', b, 1, 'PASS_FAIL_DEFER'),
      s(1003, 'SS-SUPPORT', '技术支持方案评分表', 'DISABLED', [dim('METHOD', '方案可行性', 60, '48–60分：方案成熟可靠；30–47分：基本可行；0–29分：存在缺陷。'), dim('RISK', '风险控制', 40, '32–40分：风控到位；20–31分：措施一般；0–19分：预案不足。')], 1, 'PASS_FAIL'),
    ],
    reviewRule: [
      r(2001, 'RR-001', '过半通过且平均总分大于 80', 'PUBLISHED', expr(cond('PASS_RATE'), cond('AVERAGE', 'GT', 80)), 2),
      r(2001, 'RR-001', '过半通过且平均总分大于 80', 'SUPERSEDED', expr(cond('PASS_RATE'), cond('AVERAGE', 'GTE', 80)), 1),
      r(2006, 'RR-006', '过半通过且均分大于80（含暂缓规则）', 'PUBLISHED', expr(cond('PASS_RATE'), cond('AVERAGE', 'GT', 80)), 1, 'INIT', 'RESEARCH', { enabled: true, operator: 'GT', threshold: 30 }),
      r(2002, 'RR-002', '组长通过且超过半数通过', 'PUBLISHED', expr(cond('LEADER'), cond('PASS_RATE')), 1),
      r(2003, 'RR-003', '至少半数通过', 'DRAFT', expr(cond('PASS_RATE', 'GTE')), 1),
      r(2004, 'RR-004', '全员通过', 'DISABLED', expr(cond('UNANIMOUS')), 1, 'ACCEPT'),
      r(2005, 'RR-005', '全员通过或达到联合条件', 'DRAFT', { mode: 'OR', groups: [{ mode: 'AND', conditions: [cond('UNANIMOUS')] }, { mode: 'AND', conditions: [cond('PASS_RATE'), cond('AVERAGE', 'GT', 80)] }] }, 1, 'PLAN', 'TECH_SUPPORT'),
    ],
  }
}
