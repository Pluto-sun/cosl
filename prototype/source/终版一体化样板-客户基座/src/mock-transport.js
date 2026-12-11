import { listExpertDomains, searchExperts, startOptions, startReview } from './launch-demo.js'
import { handleMeeting, resetMeetings } from './meeting-mock.js'
import { handleRound, resetRounds } from './round-mock.js'
import { runTrial, seed, units, validateRule, validateSheet, withThreshold } from './rules.js'
import { handleSignature, resetSignatures } from './signature-mock.js'
import { handleAuthRecord, resetAuthRecords } from './auth-record-mock.js'
import { handleLightApproval, resetStore as resetLightApproval } from '../../轻审批流专题原型-客户基座/src/approval-store.js'

const KEY = 'cosl-owp-final-config-v2'
const clone = x => JSON.parse(JSON.stringify(x))
let db = seed()
try {
  const parsed = JSON.parse(localStorage.getItem(KEY))
  if (Array.isArray(parsed?.scoreSheet) && Array.isArray(parsed?.reviewRule)) db = parsed
} catch {}
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {}
}

export function resetAllDemos() {
  db = seed()
  persist()
  resetRounds()
  resetSignatures()
  resetAuthRecords()
  resetMeetings()
  resetLightApproval()
}

export const stateLabels = {
  DRAFT: '草稿',
  PUBLISHED: '已发布',
  DISABLED: '已停用',
  SUPERSEDED: '历史版本',
}

export function versionRows(kind, id) {
  return clone(db[kind].filter(v => v.id === Number(id)).sort((a, b) => b.versionNo - a.versionNo))
}

const fail = (msg, code = 400, errors = []) => {
  const err = new Error(msg)
  err.code = code
  err.errors = errors
  err.response = { status: code === 400 ? 400 : 500, data: { code, message: msg, errors } }
  throw err
}

export async function cAxios(path, method, d = {}) {
  d = d || {}
  if (path.startsWith('/lightApproval/') || path.startsWith('/lowCode/')) {
    return handleLightApproval(path, method, d)
  }
  if (path.startsWith('/signatureAuthRecord/')) {
    return handleAuthRecord(path, method, d)
  }
  if (path.startsWith('/signatureTask/') || path.startsWith('/signatureAttempt/')) {
    return handleSignature(path, method, d)
  }
  if (path === '/reviewRound/launchOptions' && method === 'GET') return startOptions(d, db)
  if (path === '/reviewRound/expertDomains' && method === 'GET') return listExpertDomains()
  if (path === '/reviewRound/experts' && method === 'GET') return searchExperts(d)
  if (path === '/reviewRound/launch' && method === 'POST') return startReview(d, db)
  if (/^\/reviewRound\/\d+\/(scoringPreview|openScoring)$/.test(path) || (/^\/reviewRound\/\d+\/remind$/.test(path) && d.source === 'p09') || path.startsWith('/meetingTopic') || path.startsWith('/meetingCheckIn/') || path.startsWith('/meeting')) {
    return handleMeeting(path, method, d)
  }
  if (/^\/(reviewRound|reviewCorrection)\//.test(path)) {
    return handleRound(path, method, d)
  }

  // P03 / P04 标准 REST 路径路由
  const cfgPage = path.match(/^\/(scoreSheet|reviewRule)\/(\d+)\/(\d+)$/)
  const cfgVersions = path.match(/^\/(scoreSheet|reviewRule)\/(\d+)\/versions$/)
  const cfgVerDetail = path.match(/^\/(scoreSheet|reviewRule)\/version\/(\d+)$/)
  const cfgDraft = path.match(/^\/(scoreSheet|reviewRule)\/draft$/)
  const cfgVerAction = path.match(/^\/(scoreSheet|reviewRule)\/version\/(\d+)\/(publish|disable|trial)$/)

  const match = cfgPage || cfgVersions || cfgVerDetail || cfgDraft || cfgVerAction
  if (!match) fail('离线样板未提供此接口：' + path)

  const kind = match[1]
  const rows = db[kind]
  const isSheet = kind === 'scoreSheet'

  if (cfgPage && method === 'GET') {
    const key = String(d.keyword || '').trim().toLowerCase()
    const results = []
    for (const id of new Set(rows.map(v => v.id))) {
      const matches = rows
        .filter(
          v =>
            v.id === id &&
            (!key || [v.name, v.code].some(s => s.toLowerCase().includes(key))) &&
            (!d.state || v.state === d.state) &&
            (isSheet || !d.bizType || v.scope?.bizType === d.bizType) &&
            (isSheet || !d.stageCode || v.scope?.stageCode === d.stageCode),
        )
        .sort((a, b) => b.versionNo - a.versionNo)
      const current = d.state || key || (!isSheet && (d.bizType || d.stageCode)) ? matches[0] : matches.find(v => v.state === 'PUBLISHED') || matches[0]
      if (current) {
        results.push({
          ...current,
          hasDraft: versionRows(kind, id).some(v => v.state === 'DRAFT' && v.versionId !== current.versionId),
        })
      }
    }
    const page = Number(cfgPage[2])
    const size = Number(cfgPage[3])
    const start = (page - 1) * size
    return clone({ pageNum: page, total: results.length, results: results.slice(start, start + size) })
  }

  if (cfgVersions && method === 'GET') {
    return versionRows(kind, cfgVersions[2])
  }

  if (cfgVerDetail && method === 'GET') {
    const v = rows.find(v => v.versionId === Number(cfgVerDetail[2]))
    if (!v) fail('找不到该版本。')
    return clone(v)
  }

  if (cfgDraft && (method === 'POST' || method === 'PUT')) {
    if (method === 'PUT') {
      const target = rows.find(v => v.versionId === Number(d.versionId) && v.state === 'DRAFT')
      if (!target) fail('未找到可修改的草稿版本。')
      const name = String(d.name || '').trim()
      if (!name || name.length > 120) fail('请填写有效名称（1–120 字）。')
      let patch
      if (isSheet) {
        const fullScore = validateSheet(d)
        patch = {
          fullScore,
          conclusionMode: d.conclusionMode || 'PASS_FAIL',
          opinionRequired: true,
          decisionRequired: true,
          dimensions: d.dimensions.map((x, i) => ({
            code: x.code.trim().toUpperCase(),
            label: x.label.trim(),
            description: String(x.description || '').trim(),
            maxScore: units(x.maxScore) / 100,
            sort: i + 1,
            required: true,
          })),
        }
      } else {
        validateRule(d)
        const expression = {
          mode: d.expression.mode,
          groups: d.expression.groups.map(g => ({
            mode: g.mode,
            conditions: g.conditions.map(c => ({
              type: c.type,
              ...(withThreshold(c.type) ? { operator: c.operator, threshold: units(c.threshold) / 100 } : {}),
            })),
          })),
        }
        const deferRule = d.deferRule?.enabled
          ? { enabled: true, operator: d.deferRule.operator, threshold: units(d.deferRule.threshold) / 100 }
          : { enabled: false, operator: 'GT', threshold: 30 }
        patch = { scope: clone(d.scope), expression, minExpertCount: d.minExpertCount, deferRule }
      }
      Object.assign(target, { name, ...patch })
      persist()
      return { draftVersionId: target.versionId, masterId: target.id }
    }

    // POST /draft：新建主档或从已发布/历史版本派生新草稿
    const base = d.baseVersionId == null ? null : rows.find(v => v.versionId === Number(d.baseVersionId))
    if (d.baseVersionId != null && !base) fail('基准版本不存在，请关闭弹窗后重试。')
    if (base && rows.some(v => v.id === base.id && v.state === 'DRAFT')) fail('已有草稿，请在版本记录中打开继续编辑。')
    const id = base?.id ?? Math.max(isSheet ? 1000 : 2000, ...rows.map(v => v.id)) + 1
    const name = String(d.name || '').trim()
    const code = base?.code ?? (isSheet ? String(d.code || '').trim().toUpperCase() : 'RR-' + String(id - 2000).padStart(3, '0'))
    if (!name || name.length > 120) fail('请填写有效名称（1–120 字）。')
    if (!/^[A-Z0-9][A-Z0-9_-]{0,63}$/.test(code) || rows.some(x => x.id !== id && x.code === code)) fail('请填写有效且不重复的编码。')
    let patch
    if (isSheet) {
      const fullScore = validateSheet(d)
      patch = {
        fullScore,
        conclusionMode: d.conclusionMode || 'PASS_FAIL',
        opinionRequired: true,
        decisionRequired: true,
        dimensions: d.dimensions.map((x, i) => ({
          code: x.code.trim().toUpperCase(),
          label: x.label.trim(),
          description: String(x.description || '').trim(),
          maxScore: units(x.maxScore) / 100,
          sort: i + 1,
          required: true,
        })),
      }
    } else {
      validateRule(d)
      const expression = {
        mode: d.expression.mode,
        groups: d.expression.groups.map(g => ({
          mode: g.mode,
          conditions: g.conditions.map(c => ({
            type: c.type,
            ...(withThreshold(c.type) ? { operator: c.operator, threshold: units(c.threshold) / 100 } : {}),
          })),
        })),
      }
      const deferRule = d.deferRule?.enabled
        ? { enabled: true, operator: d.deferRule.operator, threshold: units(d.deferRule.threshold) / 100 }
        : { enabled: false, operator: 'GT', threshold: 30 }
      patch = { scope: clone(d.scope), expression, minExpertCount: d.minExpertCount, deferRule }
    }
    const versionNo = Math.max(0, ...rows.filter(v => v.id === id).map(v => v.versionNo)) + 1
    const versionId = Math.max(0, ...rows.map(v => v.versionId)) + 1
    rows.unshift({ id, code, name, versionId, versionNo, state: 'DRAFT', publishedAt: null, ...patch })
    persist()
    return { draftVersionId: versionId, masterId: id }
  }

  if (cfgVerAction && method === 'POST') {
    const v = rows.find(x => x.versionId === Number(cfgVerAction[2]))
    if (!v) fail('找不到该版本。')
    const act = cfgVerAction[3]
    if (act === 'trial' && !isSheet) return runTrial(v, d.samples || [])
    if (act === 'publish' && v.state === 'DRAFT') {
      if (isSheet) validateSheet(v)
      else validateRule(v)
      rows.filter(x => x.id === v.id && x.state === 'PUBLISHED').forEach(x => (x.state = 'SUPERSEDED'))
      v.state = 'PUBLISHED'
      v.publishedAt = new Date().toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' })
      persist()
      return { versionId: v.versionId, state: v.state }
    }
    if (act === 'disable' && v.state === 'PUBLISHED') {
      v.state = 'DISABLED'
      persist()
      return { versionId: v.versionId, state: v.state }
    }
    fail('当前版本状态不允许此操作。')
  }

  fail('未支持的离线操作。')
}

export const cAxiosForm = cAxios
export const cAxiosDownload = cAxios
