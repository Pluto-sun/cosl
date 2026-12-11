export const signStateLabels = {
  PENDING: '待签署',
  UNKNOWN: '待确认(UNKNOWN)',
  FAILED: '签署失败',
  SIGNED: '已核验签署',
  VOID: '已失效',
}

export const archiveStateLabels = {
  NOT_READY: '待签署',
  QUEUED: '等待归档',
  RETRYING: '自动重试中',
  NEED_SUPPORT: '待后台补归档',
  ARCHIVED: '已归档',
  VOID: '已作废',
}

const names = ['李研', '陈工', '周宁', '郑青', '许晨']
export const projects = {
  301: '耐高温钻井液配方研发',
  302: '海上油田绿色解堵技术',
  303: '高盐储层防膨剂中试',
  306: '海底取样装置可靠性验证',
}
export const experts = Object.fromEntries(names.map((n, i) => [201 + i, n]))
export const rounds = {
  3001: { projectId: 301, no: 1 },
  3000: { projectId: 302, no: 1 },
  3002: { projectId: 302, no: 2 },
  3003: { projectId: 303, no: 1 },
  3006: { projectId: 306, no: 1 },
}

const time = r => {
  const t = Date.parse(r.updatedAt.replace(' ', 'T') + (r.updatedAt.length === 16 ? ':00' : '') + '+08:00')
  return new Date(Math.max(Date.now(), t + 1000)).toLocaleString('sv-SE', { timeZone: 'Asia/Shanghai' })
}
const KEY = 'cosl-owp-final-p11-v1'
const clone = x => JSON.parse(JSON.stringify(x))
const fail = s => {
  throw Error(s)
}
const attempt = (attemptId, no, status, at, note) => ({ attemptId, no, status, at, note })

function mk(id, roundId, expertId, signatureState, archiveState, autoRetryFailCount, opts = {}) {
  const rnd = rounds[roundId]
  const p = rnd.projectId
  const date = { 3000: '2026-11-27', 3001: '2026-12-16', 3002: '2026-12-10', 3003: '2026-12-12', 3006: '2026-12-15' }[roundId]
  const doc = (roundId === 3003 ? '结题验收' : '立项') + '个人评分表'
  const verified = signatureState === 'SIGNED'
  const signedAt = verified ? date + ' 09:42' : null
  const archivedAt = archiveState === 'ARCHIVED' ? date + ' 09:48' : null
  const updatedAt = archivedAt || date + ' 09:43'
  const currentAttemptId = signatureState === 'PENDING' ? null : id * 10 + 1
  const candidate = {
    scoreFileId: id,
    currentAttemptId,
    recordNo: 'SIGN-' + id,
    roundId,
    roundNo: rnd.no,
    projectId: p,
    project: projects[p],
    expertId,
    expert: names[expertId - 201],
    revision: 1,
    document: doc,
    signatureState,
    archiveState,
    autoRetryFailCount,
    signedAt,
    archivedAt,
    updatedAt,
    date,
    verified,
    rowVersion: 1,
    providerRef: 'DEMO-' + id,
    reason:
      {
        UNKNOWN: '暂未收到确定的签署结果，请先向第三方查原单。',
        FAILED: '第三方确认本次签署未完成，需专家本人在海能 Work 对同一版重新发起。',
      }[signatureState] ||
      (archiveState === 'RETRYING'
        ? '已签署核验；第 2 次自动归档取件超时，后台正等待第 3 次自动重试，尚不可人工补归档。'
        : archiveState === 'NEED_SUPPORT'
        ? '已签署核验；连续 3 次自动归档失败，已向独立运维角色开放手动补归档。'
        : ''),
    attempts:
      signatureState === 'PENDING'
        ? []
        : [
            attempt(
              currentAttemptId,
              1,
              verified ? 'VERIFIED' : signatureState,
              date + ' 09:41',
              verified ? '签署人及当前文件已核验' : signatureState === 'UNKNOWN' ? '等待第三方确认' : '第三方返回失败',
            ),
          ],
    history: [],
    events: [],
    ...opts,
  }
  candidate.events = [{ at: updatedAt, description: '初始演示状态：' + signStateLabels[signatureState] + ' / ' + archiveStateLabels[archiveState] }]
  return candidate
}

function seed() {
  return [
    mk(1101, 3001, 201, 'SIGNED', 'ARCHIVED', 0),
    mk(1102, 3001, 202, 'SIGNED', 'QUEUED', 0),
    mk(1103, 3001, 203, 'FAILED', 'NOT_READY', 0),
    mk(1104, 3002, 201, 'SIGNED', 'ARCHIVED', 0),
    mk(1105, 3006, 202, 'SIGNED', 'ARCHIVED', 0, {
      revision: 2,
      currentAttemptId: 11052,
      attempts: [
        attempt(11051, 1, 'FAILED', '2026-12-15 09:11', '此前一次签署未完成'),
        attempt(11052, 2, 'VERIFIED', '2026-12-15 09:41', '专家本人重试并完成签署'),
      ],
      history: [{ revision: 1, status: 'VOID', at: '2026-12-10 09:05', reason: '更正获准，旧版已失效，只留审计记录。' }],
    }),
    mk(1108, 3003, 203, 'PENDING', 'NOT_READY', 0),
    mk(1109, 3006, 204, 'UNKNOWN', 'NOT_READY', 0),
    // 关键对照 1：连续重试 2 次失败（未达 3 次门槛），绝不开放补归档
    mk(1111, 3001, 204, 'SIGNED', 'RETRYING', 2),
    // 关键对照 2：连续重试 3 次失败，仅运维角色开放手动补归档
    mk(1110, 3006, 205, 'SIGNED', 'NEED_SUPPORT', 3),
  ]
}

let db = seed()
let role = 'ops'
try {
  const stored = JSON.parse(localStorage.getItem(KEY))
  if (Array.isArray(stored)) db = stored
} catch {}
function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db))
  } catch {}
}
export const setSignRole = v => {
  role = v === 'ops' ? 'ops' : 'reader'
}
export function resetSignatures() {
  db = seed()
  setSignRole('ops')
  persist()
}

const can = r => ({
  refresh: role === 'ops' && r.signatureState === 'UNKNOWN',
  // 严格校验连续 3 次自动重试失败且为已核验未归档状态
  archive: role === 'ops' && r.signatureState === 'SIGNED' && r.archiveState === 'NEED_SUPPORT' && r.autoRetryFailCount >= 3 && r.verified,
  download: role === 'ops' && r.archiveState === 'ARCHIVED' && r.verified && !!r.archivedAt,
})

function row(r) {
  const { scoreFileId, currentAttemptId, recordNo, projectId, project, roundId, roundNo, expertId, expert, revision, document, signatureState, archiveState, autoRetryFailCount, signedAt, archivedAt, updatedAt } = r
  return {
    scoreFileId,
    currentAttemptId,
    recordNo,
    projectId,
    project,
    roundId,
    roundNo,
    expertId,
    expert,
    revision,
    document,
    signatureState,
    archiveState,
    autoRetryFailCount,
    signedAt,
    archivedAt,
    updatedAt,
    permissions: can(r),
  }
}

function demoPdf(r) {
  const escaped = s => String(s).replace(/[\\()]/g, '\\$&')
  const content = [
    '0.08 0.23 0.39 rg',
    'BT /F1 24 Tf 54 780 Td (Individual Review Score Sheet) Tj ET',
    '0.50 0.18 0.07 rg',
    'BT /F1 13 Tf 54 748 Td (OFFLINE DEMO ONLY - NOT A SIGNED DOCUMENT) Tj ET',
    '0.12 0.16 0.22 rg',
    ...[
      'Archive reference: ' + r.recordNo,
      'Project reference: DEMO-PROJ-' + r.projectId,
      'Panel round: ' + r.roundNo,
      'Expert reference: DEMO-EXPERT-' + r.expertId,
      'Individual score sheet revision: V' + r.revision,
      'Mock signed at: ' + r.signedAt,
      'Mock archived at: ' + r.archivedAt,
    ].map((line, i) => 'BT /F1 12 Tf 54 ' + (700 - i * 25) + ' Td (' + escaped(line) + ') Tj ET'),
  ].join('\n') + '\n'
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    '<< /Length ' + content.length + ' >>\nstream\n' + content + 'endstream',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]
  let data = '%PDF-1.4\n'
  const offsets = [0]
  for (const [i, o] of objects.entries()) {
    offsets.push(data.length)
    data += i + 1 + ' 0 obj\n' + o + '\nendobj\n'
  }
  const x = data.length
  data += 'xref\n0 ' + offsets.length + '\n0000000000 65535 f \n' + offsets.slice(1).map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')
  data += 'trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF\n'
  return { filename: r.recordNo + '-个人评分表-V' + r.revision + '-离线演示.pdf', bytes: data }
}

export async function handleSignature(path, method, d = {}) {
  const page = path.match(/^\/signatureTask\/(\d+)\/(\d+)$/)
  if (page && method === 'GET') {
    const q = db.filter(
      r =>
        (!d.projectId || r.projectId === Number(d.projectId)) &&
        (!d.roundId || r.roundId === Number(d.roundId)) &&
        (!d.expertId || r.expertId === Number(d.expertId)) &&
        (!d.signatureState || r.signatureState === d.signatureState) &&
        (!d.archiveState || r.archiveState === d.archiveState) &&
        (!d.date || r.date === d.date),
    )
    const p = Number(page[1])
    const s = Number(page[2])
    return { pageNum: p, total: q.length, results: q.slice((p - 1) * s, p * s).map(row) }
  }

  const fileMatch = path.match(/^\/signatureTask\/(\d+)(?:\/(signedFile))?$/)
  if (fileMatch && method === 'GET') {
    const r = db.find(x => x.scoreFileId === Number(fileMatch[1]))
    if (!r) fail('未找到该签署记录。')
    const p = can(r)
    if (fileMatch[2] === 'signedFile') {
      if (!p.download) fail('仅授权角色可下载当前已归档文件。')
      r.events.unshift({ at: time(r), description: '下载演示归档文件' })
      persist()
      return demoPdf(r)
    }
    return clone({
      ...row(r),
      rowVersion: r.rowVersion,
      reason: r.reason,
      providerRef: r.providerRef,
      verified: r.verified,
      attempts: r.attempts,
      history: r.history,
      events: r.events.map(({ at, description }) => ({ at, description })),
    })
  }

  const attemptMatch = path.match(/^\/signatureAttempt\/(\d+)\/(queryResult|retryArchive)$/)
  if (!attemptMatch || method !== 'POST') fail('该操作不在 Web 签署记录中开放。')
  if (role !== 'ops') fail('当前角色没有操作权限。')
  const attemptId = Number(attemptMatch[1])
  const r = db.find(x => x.currentAttemptId === attemptId)
  if (!r) fail('未找到该签署尝试记录，请确认传入的是 attemptId。')
  const p = can(r)
  if (d.requestId && r.events.some(e => e.requestId === d.requestId)) {
    return { signatureState: r.signatureState, archiveState: r.archiveState, deduplicated: true }
  }
  if (d.rowVersion != null && r.rowVersion !== d.rowVersion) fail('签署记录已更新，请刷新后再试。')

  const at = time(r)
  let message
  if (attemptMatch[2] === 'queryResult' && p.refresh) {
    r.signatureState = 'SIGNED'
    r.archiveState = 'QUEUED'
    r.signedAt = at
    r.verified = true
    r.reason = '已核验签署成功；后台排队归档中，暂不可下载。'
    Object.assign(r.attempts.at(-1), { status: 'VERIFIED', note: '模拟查单确认签署成功；等待后台归档。' })
    message = '模拟查单：已核验签署，等待自动归档。'
  } else if (attemptMatch[2] === 'retryArchive' && p.archive) {
    r.archiveState = 'ARCHIVED'
    r.archivedAt = at
    r.reason = ''
    message = '模拟补归档已完成，沿用原签署尝试 attemptId=' + attemptId + '，未重新签字。'
  } else {
    fail('当前状态或重试门槛（需连续3次自动失败）不允许此操作。')
  }

  r.updatedAt = at
  r.rowVersion++
  r.events.unshift({ at: r.updatedAt, description: message, requestId: d.requestId })
  persist()
  return { signatureState: r.signatureState, archiveState: r.archiveState, message }
}
