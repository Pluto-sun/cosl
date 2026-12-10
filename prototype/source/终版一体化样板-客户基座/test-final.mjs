import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'
import os from 'node:os'

// Polyfill localStorage for Node unit tests
const memStore = new Map()
globalThis.localStorage = {
  getItem: k => (memStore.has(k) ? memStore.get(k) : null),
  setItem: (k, v) => memStore.set(k, String(v)),
  removeItem: k => memStore.delete(k),
}

const root = path.dirname(fileURLToPath(import.meta.url))
const deliveryDir = path.resolve(root, '../../终版技术评审设计')

// ---------------------------------------------------------------------------
// 1. OpenAPI 3.0.3 Schema Verification
// ---------------------------------------------------------------------------
const openapi = JSON.parse(await readFile(path.join(deliveryDir, 'openapi-3.0.json'), 'utf8'))
assert.equal(openapi.openapi, '3.0.3', 'OpenAPI version must be 3.0.3')
assert.ok(Object.keys(openapi.paths).length >= 68, 'OpenAPI must cover all module endpoints (>=68)')
assert.equal('/meeting/{meetingId}/refreshAttendance' in openapi.paths, false, 'Deprecated refreshAttendance must be removed')
assert.equal('/meeting/{meetingId}/attendance' in openapi.paths, false, 'Deprecated /attendance must be removed')
for (const reqPath of [
  '/meeting/{meetingId}/checkIn/open',
  '/meeting/{meetingId}/checkIn/remind',
  '/meeting/{meetingId}/checkIn/close',
  '/meeting/{meetingId}/checkIn/status',
  '/meetingCheckIn/{meetingId}',
  '/meetingCheckIn/{meetingId}/submit',
  '/reviewRound/expertDomains',
  '/reviewRound/experts',
  '/reviewWorkTask/{taskId}/authCheck',
  '/reviewWorkTask/{taskId}/authStart',
  '/reviewWorkTask/{taskId}/authQuery',
  '/signatureAuthRecord/{pageNum}/{pageSize}',
  '/signatureAuthRecord/{id}',
  '/signatureAuthRecord/{id}/syncStatus',
]) {
  assert.ok(reqPath in openapi.paths, 'Missing required path: ' + reqPath)
}

// Verify all $ref resolve
const checkRefs = obj => {
  if (!obj || typeof obj !== 'object') return
  if (obj.$ref) {
    const parts = obj.$ref.replace(/^#\//, '').split('/')
    let cur = openapi
    for (const p of parts) cur = cur?.[p]
    assert.ok(cur, `Broken $ref: ${obj.$ref}`)
  }
  for (const v of Object.values(obj)) checkRefs(v)
}
checkRefs(openapi)
console.log('[PASS] OpenAPI 3.0.3 validation: paths =', Object.keys(openapi.paths).length)

// ---------------------------------------------------------------------------
// 2. SQL DDL & Rollback Verification
// ---------------------------------------------------------------------------
const sql = await readFile(path.join(deliveryDir, '03-数据库建表与回滚脚本.sql'), 'utf8')
assert.ok(sql.includes('USE `cosl_oc_sys`;'), 'SQL target schema must be cosl_oc_sys')
assert.equal(sql.includes('cosl_oc_owp'), false, 'SQL must not reference cosl_oc_owp schema')
const createTables = [...sql.matchAll(/CREATE TABLE `([^`]+)`\s*\(([\s\S]*?)\)\s*ENGINE=InnoDB/g)]
const dropTables = [...sql.matchAll(/DROP TABLE IF EXISTS `([^`]+)`/g)].map(m => m[1])
assert.equal(createTables.length, 29, 'Must define all 29 sys_ tables')
assert.equal(dropTables.length, 29, 'Must provide all 29 rollback DROP TABLE statements')
const createdNameSet = new Set(createTables.map(([, t]) => t))
assert.deepEqual(new Set(dropTables), createdNameSet, 'Rollback DROP TABLE set must match CREATE TABLE set')
assert.equal(createTables.some(([, t]) => t.startsWith('owp_')), false, 'No table may start with owp_')
assert.ok(createTables.some(([, t]) => t === 'sys_meeting_checkin_push_log'), 'sys_meeting_checkin_push_log must exist')
assert.ok(createTables.some(([, t]) => t === 'sys_sign_auth_record'), 'sys_sign_auth_record must exist')
const authTblBody = createTables.find(([, t]) => t === 'sys_sign_auth_record')[2]
assert.ok(authTblBody.includes('`id_card_mask`') && authTblBody.includes('`mobile_mask`'), 'sys_sign_auth_record must store masked columns')
assert.equal(/`id_card`\s/.test(authTblBody) || /`mobile`\s/.test(authTblBody), false, 'sys_sign_auth_record must NOT store plaintext id_card or mobile')
assert.ok(sql.includes('`conclusion_mode` TINYINT(4)'), 'sys_score_sheet_version must define conclusion_mode')
assert.ok(sql.includes('`defer_enabled` TINYINT(4)') && sql.includes('`defer_operator` TINYINT(4)') && sql.includes('`defer_threshold` DECIMAL(5,2)'), 'sys_review_rule_version must define defer columns')
assert.ok(sql.includes('`defer_count` INT NOT NULL DEFAULT 0'), 'sys_review_result must define defer_count')
assert.ok(sql.includes('4-SCORE_OPEN_NOTIFY-开评自动打分通知'), 'sys_owp_notification_record must include scene 4')
assert.ok(sql.includes('uk_att_meeting_user'), 'sys_meeting_attendance must enforce uk_att_meeting_user')

const relationTables = new Set([
  'sys_review_invitee_rel',
  'sys_review_material_rel',
  'sys_meeting_attendee_rel',
  'sys_review_score_item_rel',
])

for (const relTbl of relationTables) {
  assert.ok(relTbl.endsWith('_rel'), `Relation table ${relTbl} must end with _rel`)
  assert.ok(createdNameSet.has(relTbl), `Missing relation table ${relTbl}`)
}

for (const [, tbl, body] of createTables) {
  assert.ok(tbl.startsWith('sys_'), `Table ${tbl} must use sys_ prefix`)
  assert.ok(body.includes('`id` BIGINT(20) NOT NULL'), `Table ${tbl} missing BIGINT id PK`)
  if (!relationTables.has(tbl)) {
    for (const col of ['org_ids', 'user_ids', 'spatial_ids', 'create_by', 'create_date', 'update_by', 'update_date']) {
      assert.ok(body.includes('`' + col + '`'), `Non-relation table ${tbl} missing ${col}`)
    }
  }
  const refs = [...body.matchAll(/REFERENCES `([^`]+)`/g)].map(m => m[1])
  for (const refTbl of refs) {
    assert.ok(createdNameSet.has(refTbl), `Foreign key target ${refTbl} in ${tbl} is missing from CREATE TABLE list`)
  }
  const tinyints = [...body.matchAll(/`([^`]+)`\s+TINYINT\(4\)[^\n]*COMMENT\s+'([^']+)'/g)]
  for (const [, colName, comment] of tinyints) {
    assert.match(comment, /^[^:]+:\d+-[A-Z0-9_]+-/, `Enum column ${tbl}.${colName} comment invalid: ${comment}`)
  }
}
console.log('[PASS] SQL DDL & Rollback validation: 29 sys_ tables (4 _rel + 25 full-audit), FKs, PKs, tinyint comments')

// ---------------------------------------------------------------------------
// 3. Domain Logic Unit Tests
// ---------------------------------------------------------------------------
const { runTrial, seed } = await import('./src/rules.js')
const { cAxios, resetAllDemos } = await import('./src/mock-transport.js')
const { startReview, openLaunch, completeLaunchExpert, resetLaunch } = await import('./src/launch-demo.js')
const { emptyTask, freeze, advance } = await import('./src/p07-review.js')

resetAllDemos()
const db = seed()
// Verify P03 has no scope
assert.equal(db.scoreSheet[0].scope, undefined, 'P03 scoreSheet must not have scope')
// Verify unrounded average cutoff (240.01 vs 239.99 for > 80)
const ruleGt80 = db.reviewRule.find(r => r.id === 2001 && r.versionNo === 2)
assert.equal(runTrial(ruleGt80, [
  { score: 90, decision: 'PASS', leader: false },
  { score: 85, decision: 'PASS', leader: false },
  { score: 65.01, decision: 'PASS', leader: true },
]).pass, true)
assert.equal(runTrial(ruleGt80, [
  { score: 90, decision: 'PASS', leader: false },
  { score: 85, decision: 'PASS', leader: false },
  { score: 64.99, decision: 'PASS', leader: true },
]).pass, false)

// Verify defer priority & unrounded cross-multiplication (> 30% overrides high average)
const ruleDefer = db.reviewRule.find(r => r.id === 2006 && r.versionNo === 1)
const deferTrial = runTrial(ruleDefer, [
  { score: 95, decision: 'PASS', leader: true },
  { score: 92, decision: 'PASS', leader: false },
  { score: 90, decision: 'DEFER', leader: false },
])
assert.equal(deferTrial.conclusion, 'DEFER', '1/3 (33.33%) > 30% must prioritize DEFER even when avg > 80 and pass rate > 50%')
assert.equal(deferTrial.pass, false)
assert.equal(deferTrial.deferEvaluation.matched, true)
assert.equal(deferTrial.statistics.defer, 1)

// Verify P05 bidirectional sheet/rule defer validation + secondary review after DEFER/FAIL
resetLaunch()
assert.throws(() => startReview({
  bizId: 80001, bizType: 'RESEARCH', stageCode: 'INIT',
  sheetVersionId: 100401, // PASS_FAIL_DEFER
  ruleVersionId: 200102,  // deferEnabled=false
  signatureRequired: false, expertIds: [201, 202, 203], materialAttachmentIds: [9001],
  meeting: { title: '校验不匹配评审会', startAt: '2026-12-20 09:00:00', endAt: '2026-12-20 10:30:00', roomNo: 'A-101' },
  requestId: 'req-mismatch-1',
}, db), /暂缓/)
assert.throws(() => startReview({
  bizId: 80001, bizType: 'RESEARCH', stageCode: 'INIT',
  sheetVersionId: 100102, // PASS_FAIL
  ruleVersionId: 200601,  // deferEnabled=true
  signatureRequired: false, expertIds: [201, 202, 203], materialAttachmentIds: [9001],
  meeting: { title: '反向校验不匹配评审会', startAt: '2026-12-20 09:00:00', endAt: '2026-12-20 10:30:00', roomNo: 'A-101' },
  requestId: 'req-mismatch-2',
}, db), /暂缓/)
const deferRnd = startReview({
  bizId: 80001, bizType: 'RESEARCH', stageCode: 'INIT',
  sheetVersionId: 100401, ruleVersionId: 200601,
  signatureRequired: false, expertIds: [201, 202, 203], materialAttachmentIds: [9001],
  meeting: { title: '暂缓首轮评审会', startAt: '2026-12-20 09:00:00', endAt: '2026-12-20 10:30:00', roomNo: 'A-101' },
  requestId: 'req-defer-1',
}, db)
openLaunch([201, 202, 203], null)
completeLaunchExpert({ expertId: 201, score: 85, decision: 'DEFER', opinion: '暂缓补充数据', revision: 1 })
completeLaunchExpert({ expertId: 202, score: 88, decision: 'PASS', opinion: 'ok', revision: 1 })
const deferClosed = completeLaunchExpert({ expertId: 203, score: 90, decision: 'PASS', opinion: 'ok', revision: 1 })
assert.equal(deferClosed.result.conclusion, 'DEFER')
assert.equal(deferClosed.flowAdvanced, false, 'DEFER must keep Flowable parked at wait node')
const secondRnd = startReview({
  bizId: 80001, bizType: 'RESEARCH', stageCode: 'INIT',
  sheetVersionId: 100401, ruleVersionId: 200601,
  signatureRequired: false, expertIds: [201, 202, 206], materialAttachmentIds: [9001],
  meeting: { title: '二次评审会', startAt: '2026-12-25 09:00:00', endAt: '2026-12-25 10:30:00', roomNo: 'A-102' },
  requestId: 'req-defer-2',
}, db)
assert.equal(secondRnd.roundNo, 2, 'Secondary review after DEFER must increment roundNo to 2')

// Verify expert domains & remote search endpoints
const domList = await cAxios('/reviewRound/expertDomains', 'GET')
assert.ok(domList.length >= 4, 'Must return expert domains')
const fluidExperts = await cAxios('/reviewRound/experts', 'GET', { domainCode: 'FLUID', keyword: '李' })
assert.equal(fluidExperts.length, 1)
assert.equal(fluidExperts[0].name, '李研')

// Verify P06 pre-conclusion score hiding even for manager
const scoringDetail = await cAxios('/reviewRound/3001', 'GET', { role: 'manager' })
assert.equal(scoringDetail.permissions.canSeeScores, false)
assert.equal(scoringDetail.people[0].score, undefined, 'Pre-conclusion must hide individual score even from manager')
const closedDetail = await cAxios('/reviewRound/3002', 'GET', { role: 'manager' })
assert.equal(closedDetail.permissions.canSeeScores, true)
assert.equal(closedDetail.people[0].score, 90, 'Post-conclusion manager can see score')

// Verify P11 3-retry threshold
const sign2Fails = await cAxios('/signatureTask/1111', 'GET')
assert.equal(sign2Fails.autoRetryFailCount, 2)
assert.equal(sign2Fails.permissions.archive, false, '2 auto-retries must NOT unlock manual retryArchive')
const sign3Fails = await cAxios('/signatureTask/1110', 'GET')
assert.equal(sign3Fails.autoRetryFailCount, 3)
assert.equal(sign3Fails.permissions.archive, true, '3 auto-retries must unlock manual retryArchive')

// Verify P05/P07 non-signed flow + optional leader
resetLaunch()
const rnd = startReview({
  bizId: 80001,
  bizType: 'RESEARCH',
  stageCode: 'INIT',
  sheetVersionId: 100102,
  ruleVersionId: 200102,
  signatureRequired: false,
  expertIds: [201, 202, 203],
  materialAttachmentIds: [9001],
  meeting: { title: '免签演示评审会', startAt: '2026-12-20 09:00:00', endAt: '2026-12-20 10:30:00', roomNo: 'A-101' },
  requestId: 'req-nosign-1',
}, db)
assert.equal(rnd.signatureRequired, false)
const opened = openLaunch([201, 202, 203], null) // ruleGt80 does not require leader -> null allowed
assert.equal(opened.state, 'SCORING')
const t0 = emptyTask('normal_nosign')
const t1 = freeze(opened.sheet, t0, { scores: { VALUE: 25, TECH: 35, PLAN: 25, BUDGET: 15 }, opinion: '通过', decision: 'PASS' })
assert.equal(t1.phase, 'PREPARING')
const t2 = advance(t1, 'pdfReady', false)
assert.equal(t2.phase, 'NOSIGN_DONE')
completeLaunchExpert({ expertId: 201, score: 100, decision: 'PASS', opinion: 'ok', revision: 1 })
completeLaunchExpert({ expertId: 202, score: 90, decision: 'PASS', opinion: 'ok', revision: 1 })
const finalRnd = completeLaunchExpert({ expertId: 203, score: 85, decision: 'PASS', opinion: 'ok', revision: 1 })
assert.equal(finalRnd.state, 'CLOSED')
assert.equal(finalRnd.meetingState, 'ENDED')
assert.equal(finalRnd.projectState, '待立项登记（Flowable 已推进）')
assert.equal(finalRnd.flowAdvanced, true)

// Verify P09/P10 Self-Built Check-In -> H5 Submit -> Idempotency -> openScoring Auto-Close
const openRes = await cAxios('/meeting/810/checkIn/open', 'POST', { requestId: 'tc-open-810', reopen: false })
assert.equal(openRes.checkInState, 'OPEN')
assert.equal(openRes.targetCount, 4) // 201..204 ACCEPTED (205 PENDING excluded)

// Pending invite expert 205 is blocked
await assert.rejects(() => cAxios('/meetingCheckIn/810/submit', 'POST', { requestId: 'tc-sub-205', userId: 205 }), /已接受邀请/)
// Sign 201..203
const s1 = await cAxios('/meetingCheckIn/810/submit', 'POST', { requestId: 'tc-sub-201', userId: 201 })
assert.equal(s1.alreadySigned, false)
const s1Dup = await cAxios('/meetingCheckIn/810/submit', 'POST', { requestId: 'tc-sub-201-dup', userId: 201 })
assert.equal(s1Dup.alreadySigned, true)
await cAxios('/meetingCheckIn/810/submit', 'POST', { requestId: 'tc-sub-202', userId: 202 })
await cAxios('/meetingCheckIn/810/submit', 'POST', { requestId: 'tc-sub-203', userId: 203 })

// Scoring preview & openScoring auto-closes check-in
const pv = await cAxios('/reviewRound/3009/scoringPreview', 'GET')
assert.equal(pv.signedCount, 3)
assert.equal(pv.leaderRequired, true)
const openScoreRes = await cAxios('/reviewRound/3009/openScoring', 'POST', {
  roundVersion: pv.roundVersion,
  meetingVersion: pv.meetingVersion,
  leaderId: 201,
  requestId: 'tc-open-score-3009',
})
assert.equal(openScoreRes.checkInState, 'CLOSED')
assert.equal(openScoreRes.checkInCloseReason, 'SCORING_OPENED')

// Unsigned accepted expert 204 can no longer sign after openScoring
await assert.rejects(() => cAxios('/meetingCheckIn/810/submit', 'POST', { requestId: 'tc-sub-204-late', userId: 204 }), /未开启或已结束/)
console.log('[PASS] Domain logic unit tests passed (including P09/P10 self check-in & auto-close)')

// ---------------------------------------------------------------------------
// 4. Headless Chrome Offline E2E Tests on Final HTMLs
// ---------------------------------------------------------------------------
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const profile = await mkdtemp(path.join(os.tmpdir(), 'cosl-owp-final-'))
const child = spawn(chrome, [
  '--headless=new',
  '--no-first-run',
  '--disable-background-networking',
  '--disable-component-update',
  '--remote-debugging-port=0',
  '--user-data-dir=' + profile,
  'about:blank',
], { stdio: 'ignore' })

let socket
try {
  let port
  for (let i = 0; i < 100 && !port; i++) {
    try {
      port = (await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8')).split('\n')[0]
    } catch {}
    if (!port) await delay(100)
  }
  assert.ok(port, 'Chrome debugging port')
  const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json()
  socket = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((res, rej) => {
    socket.onopen = res
    socket.onerror = rej
  })

  let serial = 0
  const pending = new Map()
  const network = []
  const errors = []
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (m.id) {
      const v = pending.get(m.id)
      if (v) {
        pending.delete(m.id)
        m.error ? v[1](new Error(JSON.stringify(m.error))) : v[0](m.result)
      }
    }
    if (m.method === 'Network.requestWillBeSent' && /^https?:/.test(m.params.request.url)) network.push(m.params.request.url)
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text)
    if (m.method === 'Console.messageAdded' && m.params.message.level === 'error') errors.push(m.params.message.text)
  }

  const c = (method, params = {}) => new Promise((res, rej) => {
    const id = ++serial
    pending.set(id, [res, rej])
    socket.send(JSON.stringify({ id, method, params }))
  })
  const run = async expr => {
    const r = await c('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })
    if (r.exceptionDetails) throw Error(r.result?.description || r.exceptionDetails.text)
    return r.result?.value
  }
  const waitFor = async (expr, msg) => {
    for (let i = 0; i < 50; i++) {
      if (await run(expr)) return
      await delay(100)
    }
    throw Error(msg + '\n' + (await run('document.body.innerText.slice(0, 2000)')))
  }

  await c('Page.enable')
  await c('Network.enable')
  await c('Runtime.enable')
  await c('Console.enable')
  await c('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
  await c('Emulation.setDeviceMetricsOverride', { width: 1680, height: 1050, deviceScaleFactor: 1, mobile: false })

  // A. Test PC All-in-One HTML
  const pcUrl = pathToFileURL(path.join(deliveryDir, '前端原型/COSL-业务协同管理-PC端全模块-终版评审.html')).href
  await c('Page.navigate', { url: pcUrl })
  await waitFor('document.readyState==="complete" && !!document.querySelector(".el-table__body tr")', 'PC initial P03 render')
  await run(`
    window.clickTab = label => [...document.querySelectorAll('.el-tabs__item')].find(x => x.textContent.includes(label))?.click();
    window.row = s => [...document.querySelectorAll('.el-table__body tr')].find(x => x.textContent.includes(s));
    window.btn = (label, rt = document) => [...rt.querySelectorAll('button')].find(x => x.offsetWidth && x.textContent.replace(/[\\ue000-\\uf8ff]/g, '').trim() === label);
  `)

  // P03 -> P04
  await run(`clickTab('评审规则管理')`)
  await waitFor(`!!row('过半通过且平均总分大于 80')`, 'P04 tab')

  // P06: verify pre-conclusion hides scores, closed shows dynamic rules
  await run(`clickTab('统一评审查询')`)
  await waitFor(`!!row('耐高温钻井液配方研发') && !!row('免签')`, 'P06 tab')
  await run(`btn('查看', row('耐高温钻井液配方研发')).click()`)
  await waitFor(`document.body.innerText.includes('结论出具前仅展示任务进度，不公开个人分数与评审意见')`, 'P06 pre-conclusion hides scores')
  await run(`btn('取消').click()`)
  await waitFor(`!document.querySelector('.p06-detail .el-descriptions')`, 'close P06 detail')

  // P08 / P09: open review meeting -> verify check-in KPI & remind/openScoring
  await run(`clickTab('会议管理')`)
  await waitFor(`!!row('耐高温钻井液配方研发立项评审会')`, 'P08 tab')
  await run(`btn('查看', row('耐高温钻井液配方研发立项评审会')).click()`)
  await waitFor(`document.body.innerText.includes('参会与签到') && document.body.innerText.includes('催签未签人')`, 'P09 detail')
  await run(`[...document.querySelectorAll('.p09-detail button')].find(b => b.textContent.includes('发起打分')).click()`)
  await waitFor(`document.body.innerText.includes('评审组长（规则必填）')`, 'P09 leader required check')
  await run(`(() => {
    const dlg = document.querySelector('.p09-scoring-confirm');
    (dlg.querySelector('.el-select__wrapper') || dlg.querySelector('.el-select')).click();
  })()`)
  await waitFor(`[...document.querySelectorAll('.el-select-dropdown__item')].some(el => el.offsetParent !== null)`, 'P09 leader options')
  await run(`[...document.querySelectorAll('.el-select-dropdown__item')].find(el => el.offsetParent !== null).click()`)
  await waitFor(`!btn('确认发起').disabled`, 'P09 openScoring enabled')
  await run(`btn('确认发起').click()`)
  await waitFor(`!document.querySelector('.p09-scoring-confirm .el-descriptions') && document.body.innerText.includes('催办打分（未交 3 人）')`, 'P09 scoring remind button visible after openScoring')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('催办打分')).click()`)
  await waitFor(`document.body.innerText.includes('催办打分 (')`, 'P09 scoring remind triggers 60s cooldown')
  await run(`btn('取消').click()`)
  await waitFor(`!document.querySelector('.p09-detail .el-descriptions')`, 'close P09 detail')

  // P13: Junziqian carrier 3-factor auth records (masked, zero create button, syncStatus)
  await run(`clickTab('认证记录')`)
  await waitFor(`!!row('AUTH-1301') && !!row('AUTH-1302')`, 'P13 tab')
  await waitFor(`document.body.innerText.includes('110***********1234') && !btn('新增')`, 'P13 masked id card and no create button')
  await run(`btn('查看', row('AUTH-1302')).click()`)
  await waitFor(`document.body.innerText.includes('JZQ-AUTH-20261216002') && !!btn('刷新认证状态')`, 'P13 detail modal')
  await run(`btn('刷新认证状态').click()`)
  await waitFor(`document.querySelector('.p13-detail').innerText.includes('认证通过')`, 'P13 syncStatus updates AUTH-1302 to 认证通过')
  await run(`btn('取消').click()`)
  await waitFor(`!document.querySelector('.p13-detail .el-descriptions')`, 'close P13 detail')

  // P11: verify 2/3 fail hides retryArchive, 3/3 fail shows it
  await run(`clickTab('签署记录')`)
  await waitFor(`!!row('SIGN-1111') && !!row('SIGN-1110')`, 'P11 tab')
  await run(`btn('查看', row('SIGN-1111')).click()`)
  await waitFor(`document.body.innerText.includes('2 / 3 次') && !btn('手动补归档')`, 'SIGN-1111 must not show retryArchive')
  await run(`btn('取消').click()`)
  await waitFor(`!document.querySelector('.p11-detail .el-descriptions')`, 'close SIGN-1111')
  await run(`btn('查看', row('SIGN-1110')).click()`)
  await waitFor(`document.body.innerText.includes('3 / 3 次') && !!btn('手动补归档')`, 'SIGN-1110 must show retryArchive')
  await run(`btn('取消').click()`)
  await waitFor(`!document.querySelector('.p11-detail .el-descriptions')`, 'close SIGN-1110')

  // P05 & P01/P02
  await run(`clickTab('立项评审发起')`)
  await waitFor(`!!btn('发起评审会')`, 'P05 tab')
  await run(`clickTab('流程定义管理')`)
  await waitFor(`document.body.innerText.includes('owp_research_init_v1')`, 'P01/P02 flow tab')

  // B. Test Standalone Work H5 HTML (P07)
  const h5Url = pathToFileURL(path.join(deliveryDir, '前端原型/COSL-海能Work专家评分H5-终版评审.html')).href
  await c('Page.navigate', { url: h5Url })
  await waitFor(`document.readyState==="complete" && document.body.innerText.includes('海能 Work') && document.body.innerText.includes('展开标准')`, 'H5 render with scoring criteria')
  await run(`(() => {
    const sel = document.querySelector('[aria-label="Work演示场景"]');
    sel.value = 'defer_sign';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  })()`)
  await waitFor(`document.body.innerText.includes('暂缓')`, 'P07 defer_sign shows 3rd conclusion radio option')
  await run(`(() => {
    const sel = document.querySelector('[aria-label="Work演示场景"]');
    sel.value = 'invitation';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  })()`)
  await waitFor(`document.body.innerText.includes('接受邀请')`, 'H5 invitation scenario')
  await run(`(() => {
    const sel = document.querySelector('[aria-label="Work演示场景"]');
    sel.value = 'normal_nosign';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  })()`)
  await waitFor(`document.body.innerText.includes('免签模式')`, 'H5 non-sign scenario')
  // P07 two-step Junziqian carrier 3-factor auth E2E
  await run(`(() => {
    const sel = document.querySelector('[aria-label="Work演示场景"]');
    sel.value = 'unverified_sign';
    sel.dispatchEvent(new Event('change', { bubbles: true }));
  })()`)
  await waitFor(`document.body.innerText.includes('去实名核验并签字')`, 'P07 unverified_sign scenario')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='去实名核验并签字').click()`)
  await waitFor(`document.body.innerText.includes('签字前身份核验（Step 1）')`, 'P07 auth step1 modal')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='核验认证状态').click()`)
  await waitFor(`document.body.innerText.includes('运营商三要素认证（Step 2）')`, 'P07 auth step2 modal')
  await run(`(() => {
    const inp = document.querySelector('#p07-auth-mobile');
    inp.value = '13911112222';
    inp.dispatchEvent(new Event('input', { bubbles: true }));
  })()`)
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='发起三要素认证').click()`)
  await waitFor(`document.body.innerText.includes('已生成君子签三要素认证链接')`, 'P07 authStart returns saasLink/serialNo')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='完成君子签认证').click()`)
  await waitFor(`document.body.innerText.includes('核验通过 · 发起电子签署')`, 'P07 auth unlocked Step 3 sign')
  await waitFor(`document.documentElement.scrollWidth <= window.innerWidth`, 'P07 H5 no horizontal overflow')

  // C. Test Standalone Check-In H5 HTML (P10)
  const checkInUrl = pathToFileURL(path.join(deliveryDir, '前端原型/COSL-海能Work会议签到H5-终版评审.html')).href
  await c('Page.navigate', { url: checkInUrl + '?state=ready' })
  await waitFor(`document.readyState==="complete" && document.body.innerText.includes('确认签到')`, 'P10 H5 ready render')
  await waitFor(`document.documentElement.scrollWidth <= window.innerWidth`, 'P10 H5 no horizontal overflow')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='确认签到').click()`)
  await waitFor(`document.body.innerText.includes('已完成签到')`, 'P10 H5 one-tap check-in submit')

  assert.deepEqual(network, [], 'Must make zero external HTTP requests')
  assert.deepEqual(errors, [], 'Must have zero runtime/console errors')
  console.log('[PASS] Headless Chrome offline E2E passed for all 3 final HTMLs (PC + P07 H5 + P10 H5)')
} finally {
  socket?.close()
  child.kill()
  await delay(400)
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
