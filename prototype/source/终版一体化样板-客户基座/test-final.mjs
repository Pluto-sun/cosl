import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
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
const htmlDir = path.resolve(root, '../../前端原型')
const deliveryDirCandidates = [
  process.env.COSL_DELIVERY_DIR,
  path.resolve(root, '../../../docs/终版技术评审设计'),
  '/Users/alexander/work/Projects/cosl/docs/终版技术评审设计',
].filter(Boolean)
const deliveryDir = deliveryDirCandidates.find(d => existsSync(path.join(d, 'openapi-3.0.json')))

// ---------------------------------------------------------------------------
// 1. OpenAPI 3.0.3 & SQL Schema Verification (Read-Only when available)
// ---------------------------------------------------------------------------
if (deliveryDir) {
  const openapi = JSON.parse(await readFile(path.join(deliveryDir, 'openapi-3.0.json'), 'utf8'))
  assert.equal(openapi.openapi, '3.0.3', 'OpenAPI version must be 3.0.3')
  assert.ok(Object.keys(openapi.paths).length >= 80, 'OpenAPI must cover M1-M5 endpoints (>=80)')
  assert.ok('code' in (openapi.components.schemas.RestErrorVo?.properties || {}), 'C-01: RestErrorVo must use code')
  assert.ok('pageNum' in (openapi.components.schemas.PageScoreSheet?.properties || {}), 'C-02: PageC must include pageNum')
  assert.ok('PageSignAuthRecord' in openapi.components.schemas, 'C-02: PageSignAuthRecord must exist')
  assert.ok('checkInState' in (openapi.components.schemas.MeetingPageVo?.properties || {}), 'C-04: MeetingPageVo must include checkInState')
  for (const reqPath of [
    '/lightApproval/template/{pageNum}/{pageSize}',
    '/lightApproval/template/available',
    '/lightApproval/instance/{pageNum}/{pageSize}',
    '/lightApproval/instance/{instanceId}/approve',
    '/lightApproval/instance/{instanceId}/reject',
    '/lightApproval/instance/{instanceId}/withdraw',
    '/lightApproval/instance/{instanceId}/copyDraft',
  ]) {
    assert.ok(reqPath in openapi.paths, 'Missing required M5 path: ' + reqPath)
  }
  console.log('[PASS] OpenAPI 3.0.3 contract check: paths =', Object.keys(openapi.paths).length)
} else {
  console.log('[SKIP] OpenAPI/SQL file check skipped (no deliveryDir found)')
}

// ---------------------------------------------------------------------------
// 2. Domain Logic & Contract Unit Tests (M1-M5 + C-01/C-02/C-04)
// ---------------------------------------------------------------------------
const { runTrial, seed } = await import('./src/rules.js')
const { cAxios, resetAllDemos } = await import('./src/mock-transport.js')
const { startReview, openLaunch, completeLaunchExpert, resetLaunch } = await import('./src/launch-demo.js')
const { emptyTask, freeze, advance } = await import('./src/p07-review.js')
const { store: laStore, compileToBpmnPreview } = await import('../轻审批流专题原型-客户基座/src/approval-store.js')

resetAllDemos()
const db = seed()
assert.equal(db.scoreSheet[0].scope, undefined, 'P03 scoreSheet must not have scope')

// C-02: Verify PageC { pageNum, total, results } across ALL paginated APIs
const p03Page = await cAxios('/scoreSheet/1/10', 'GET')
assert.equal(p03Page.pageNum, 1, 'C-02: P03 page must include pageNum')
assert.ok(Array.isArray(p03Page.results) && typeof p03Page.total === 'number')
const p06Page = await cAxios('/reviewRound/1/10', 'GET')
assert.equal(p06Page.pageNum, 1, 'C-02: P06 page must include pageNum')
const p08Page = await cAxios('/meeting/1/10', 'GET')
assert.equal(p08Page.pageNum, 1, 'C-02: P08 page must include pageNum')
// C-04: Verify MeetingPageVo.checkInState (STAGE must be null, NORMAL/REVIEW have state)
const stageRow = p08Page.results.find(r => r.type === 'STAGE')
const reviewRow = p08Page.results.find(r => r.id === 803)
assert.equal(stageRow.checkInState, null, 'C-04: STAGE meeting checkInState must be null')
assert.equal(reviewRow.checkInState, 'OPEN', 'C-04: REVIEW meeting 803 checkInState must be OPEN')
const p11Page = await cAxios('/signatureTask/1/10', 'GET')
assert.equal(p11Page.pageNum, 1, 'C-02: P11 page must include pageNum')
const p13Page = await cAxios('/signatureAuthRecord/1/10', 'GET')
assert.equal(p13Page.pageNum, 1, 'C-02: P13 PageSignAuthRecord must include pageNum')
const p14Page = await cAxios('/lightApproval/template/1/10', 'GET')
assert.equal(p14Page.pageNum, 1, 'C-02: P14 PageLightApprovalTemplate must include pageNum')
const p16Page = await cAxios('/lightApproval/instance/1/10', 'GET', { tab: 'TODO' })
assert.equal(p16Page.pageNum, 1, 'C-02: P16 PageLightApprovalInstance must include pageNum')

// C-01: Verify RestErrorVo { code, message, errors }
try {
  await cAxios('/scoreSheet/version/999999', 'GET')
  assert.fail('Should throw RestErrorVo')
} catch (err) {
  assert.equal(typeof err.response?.data?.code, 'number', 'C-01: error response must expose numeric code')
  assert.equal('status' in (err.response?.data || {}), false, 'C-01: error response must NOT contain legacy status field')
}

// Verify unrounded average & defer priority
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

const ruleDefer = db.reviewRule.find(r => r.id === 2006 && r.versionNo === 1)
const deferTrial = runTrial(ruleDefer, [
  { score: 95, decision: 'PASS', leader: true },
  { score: 92, decision: 'PASS', leader: false },
  { score: 90, decision: 'DEFER', leader: false },
])
assert.equal(deferTrial.conclusion, 'DEFER')

// Verify P06 pre-conclusion score hiding & P11 3-retry threshold
const scoringDetail = await cAxios('/reviewRound/3001', 'GET', { role: 'manager' })
assert.equal(scoringDetail.permissions.canSeeScores, false)
assert.equal(scoringDetail.people[0].score, undefined)
const sign2Fails = await cAxios('/signatureTask/1111', 'GET')
assert.equal(sign2Fails.permissions.archive, false)
const sign3Fails = await cAxios('/signatureTask/1110', 'GET')
assert.equal(sign3Fails.permissions.archive, true)

// Verify P05/P07 non-signed flow
resetLaunch()
const rnd = startReview({
  bizId: 80001, bizType: 'RESEARCH', stageCode: 'INIT',
  sheetVersionId: 100102, ruleVersionId: 200102, signatureRequired: false,
  expertIds: [201, 202, 203], materialAttachmentIds: [9001],
  meeting: { title: '免签演示评审会', startAt: '2026-12-20 09:00:00', endAt: '2026-12-20 10:30:00', roomNo: 'A-101' },
  requestId: 'req-nosign-1',
}, db)
const opened = openLaunch([201, 202, 203], null)
const t1 = freeze(opened.sheet, emptyTask('normal_nosign'), { scores: { VALUE: 25, TECH: 35, PLAN: 25, BUDGET: 15 }, opinion: '通过', decision: 'PASS' })
assert.equal(advance(t1, 'pdfReady', false).phase, 'NOSIGN_DONE')
completeLaunchExpert({ expertId: 201, score: 100, decision: 'PASS', opinion: 'ok', revision: 1 })
completeLaunchExpert({ expertId: 202, score: 90, decision: 'PASS', opinion: 'ok', revision: 1 })
assert.equal(completeLaunchExpert({ expertId: 203, score: 85, decision: 'PASS', opinion: 'ok', revision: 1 }).flowAdvanced, true)

// Verify P09/P10 Self-Built Check-In & openScoring Auto-Close
const openRes = await cAxios('/meeting/810/checkIn/open', 'POST', { requestId: 'tc-open-810', reopen: false })
assert.equal(openRes.checkInState, 'OPEN')
await assert.rejects(() => cAxios('/meetingCheckIn/810/submit', 'POST', { requestId: 'tc-sub-205', userId: 205 }), /已接受邀请/)
await cAxios('/meetingCheckIn/810/submit', 'POST', { requestId: 'tc-sub-201', userId: 201 })
await cAxios('/meetingCheckIn/810/submit', 'POST', { requestId: 'tc-sub-202', userId: 202 })
await cAxios('/meetingCheckIn/810/submit', 'POST', { requestId: 'tc-sub-203', userId: 203 })
const pv = await cAxios('/reviewRound/3009/scoringPreview', 'GET')
const openScoreRes = await cAxios('/reviewRound/3009/openScoring', 'POST', {
  roundVersion: pv.roundVersion, meetingVersion: pv.meetingVersion, leaderId: 201, requestId: 'tc-open-score-3009',
})
assert.equal(openScoreRes.checkInState, 'CLOSED')
assert.equal(openScoreRes.checkInCloseReason, 'SCORING_OPENED')

// Verify M5 REST API unit flow (no DEPT_HEAD + publish version isolation + previewPath + launch + withdraw)
assert.equal(JSON.stringify(laStore.templates).includes('DEPT_HEAD'), false, 'M5 templates must NOT contain DEPT_HEAD')
assert.equal(JSON.stringify(laStore.templates).includes('部门主管'), false, 'M5 templates must NOT contain 部门主管')
assert.equal(JSON.stringify(laStore.instances).includes('部门主管'), false, 'M5 instances must NOT contain 部门主管')
const compiledT1 = compileToBpmnPreview(laStore.templates[0])
assert.equal(JSON.stringify(compiledT1).includes('deptHeadResolver'), false, 'M5 BPMN compile preview must NOT reference deptHeadResolver')
const prevInst = await cAxios('/lightApproval/instance/AP-20261209-001', 'GET')
assert.equal(prevInst.templateVersion, 2)
assert.equal(prevInst.status, 'IN_PROGRESS')
assert.equal(prevInst.permissions.canApprove, true)
const pathHigh = await cAxios('/lightApproval/instance/previewPath', 'POST', { templateId: 'TPL-1001', formData: { amount: 8000 } })
assert.ok(pathHigh.steps.some(s => s.title.includes('会签')))
const pathLow = await cAxios('/lightApproval/instance/previewPath', 'POST', { templateId: 'TPL-1001', formData: { amount: 2000 } })
assert.equal(pathLow.steps.some(s => s.title.includes('会签')), false)
laStore.currentUserId = 'u_li'
const launched = await cAxios('/lightApproval/instance', 'POST', {
  templateId: 'TPL-1001',
  formData: { itemName: '测试备件', dept: '工程技术研究院', amount: 3200, urgency: '常规领用', needDate: '2026-12-20', reason: '单测撤回验证', files: [] },
})
assert.equal(launched.status, 'IN_PROGRESS')
const withdrawn = await cAxios(`/lightApproval/instance/${launched.id}/withdraw`, 'POST', {})
assert.equal(withdrawn.status, 'WITHDRAWN')
resetAllDemos()

console.log('[PASS] Domain logic & C-01/C-02/C-04/M5 unit tests passed')

// ---------------------------------------------------------------------------
// 3. Headless Chrome Offline E2E Tests on Final HTMLs (M1-M5 + P07 + P10)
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
    for (let i = 0; i < 60; i++) {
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

  // A. Test PC All-in-One HTML (M1-M5)
  const pcUrl = pathToFileURL(path.join(htmlDir, 'COSL-业务协同管理-PC端全模块-终版评审.html')).href
  await c('Page.navigate', { url: pcUrl })
  await waitFor('document.readyState==="complete" && !!document.querySelector(".el-table__body tr")', 'PC initial P03 render')
  await run(`
    window.clickTab = label => [...document.querySelectorAll('.admin-main-tabs .el-tabs__item')].find(x => x.textContent.includes(label))?.click();
    window.row = s => [...document.querySelectorAll('.el-table__body tr')].find(x => x.textContent.includes(s));
    window.btn = (label, rt = document) => [...rt.querySelectorAll('button')].find(x => x.offsetWidth && x.textContent.replace(/[\\ue000-\\uf8ff]/g, '').trim() === label);
  `)

  // Verify no custom .la-shell / .la-tab-pills exist
  const hasCustomLaShell = await run(`Boolean(document.querySelector('.la-shell') || document.querySelector('.la-tab-pills'))`)
  assert.equal(hasCustomLaShell, false, 'PC all-in-one must NOT contain custom .la-shell or .la-tab-pills')

  // M2: P04 + P06
  await run(`clickTab('评审规则管理')`)
  await waitFor(`!!row('过半通过且平均总分大于 80')`, 'P04 tab')
  await run(`clickTab('统一评审查询')`)
  await waitFor(`!!row('耐高温钻井液配方研发') && !!row('免签')`, 'P06 tab')
  await run(`btn('查看', row('耐高温钻井液配方研发')).click()`)
  await waitFor(`document.body.innerText.includes('结论出具前仅展示任务进度，不公开个人分数与评审意见')`, 'P06 pre-conclusion hides scores')
  await run(`btn('取消').click()`)
  await waitFor(`!document.querySelector('.p06-detail .el-descriptions')`, 'close P06 detail')

  // M3: P08 checkInState column + P09 openScoring + remind
  await run(`clickTab('会议管理')`)
  await waitFor(`!!row('耐高温钻井液配方研发立项评审会') && row('耐高温钻井液配方研发立项评审会').textContent.includes('签到中')`, 'P08 tab with checkInState tag')
  await run(`btn('查看', row('耐高温钻井液配方研发立项评审会')).click()`)
  await waitFor(`document.body.innerText.includes('参会与签到') && document.body.innerText.includes('催签未签人')`, 'P09 detail')
  await run(`[...document.querySelectorAll('.p09-detail button')].find(b => b.textContent.includes('发起打分')).click()`)
  await waitFor(`document.body.innerText.includes('评审组长（规则必填）')`, 'P09 leader required check')
  await run(`(() => { const dlg = document.querySelector('.p09-scoring-confirm'); (dlg.querySelector('.el-select__wrapper') || dlg.querySelector('.el-select')).click(); })()`)
  await waitFor(`[...document.querySelectorAll('.el-select-dropdown__item')].some(el => el.offsetParent !== null)`, 'P09 leader options')
  await run(`[...document.querySelectorAll('.el-select-dropdown__item')].find(el => el.offsetParent !== null).click()`)
  await waitFor(`!btn('确认发起').disabled`, 'P09 openScoring enabled')
  await run(`btn('确认发起').click()`)
  await waitFor(`!document.querySelector('.p09-scoring-confirm .el-descriptions') && document.body.innerText.includes('催办打分（未交 3 人）')`, 'P09 scoring remind')
  await run(`btn('取消').click()`)
  await waitFor(`!document.querySelector('.p09-detail .el-descriptions')`, 'close P09 detail')

  // M4: P13 + P11
  await run(`clickTab('认证记录')`)
  await waitFor(`!!row('AUTH-1301') && document.body.innerText.includes('110***********1234') && !btn('新增')`, 'P13 tab')
  await run(`clickTab('签署记录')`)
  await waitFor(`!!row('SIGN-1111') && !!row('SIGN-1110')`, 'P11 tab')
  await run(`btn('查看', row('SIGN-1111')).click()`)
  await waitFor(`document.body.innerText.includes('2 / 3 次') && !btn('手动补归档')`, 'P11 2/3 fail hides retryArchive')
  await run(`btn('取消').click()`)
  await waitFor(`!document.querySelector('.p11-detail .el-descriptions')`, 'close SIGN-1111')
  await run(`btn('查看', row('SIGN-1110')).click()`)
  await waitFor(`document.body.innerText.includes('3 / 3 次') && !!btn('手动补归档')`, 'P11 3/3 fail shows retryArchive')
  await run(`btn('取消').click()`)
  await waitFor(`!document.querySelector('.p11-detail .el-descriptions')`, 'close SIGN-1110')

  // M1 & P05
  await run(`clickTab('立项评审发起')`)
  await waitFor(`!!btn('发起评审会')`, 'P05 tab')
  await run(`clickTab('流程定义管理')`)
  await waitFor(`document.body.innerText.includes('owp_research_init_v1')`, 'P01/P02 flow tab')

  // M5 (Integrated in Total PC): P14 -> P15 -> P16
  await run(`clickTab('审批模板管理')`)
  await waitFor(`!!row('实验室物资领用申请') && !!btn('新建审批模板')`, 'M5 P14 template list')
  await run(`btn('设计编辑', row('实验室物资领用申请')).click()`)
  await waitFor(`document.body.innerText.includes('基础控件库') && document.body.innerText.includes('物资名称及规格')`, 'M5 P14 Step 2 form designer')
  await run(`[...document.querySelectorAll('.fd-pill')].find(p => p.textContent.includes('单行文本')).click()`)
  await waitFor(`document.body.innerText.includes('共 8 个字段')`, 'M5 P14 add field')
  await run(`[...document.querySelectorAll('.td-steps button')].find(b => b.textContent.includes('流程设计')).click()`)
  await waitFor(`document.body.innerText.includes('大额领用（≥ 5000 元）')`, 'M5 P14 Step 3 flow tree')
  // Verify P14 approver type options: ONLY 指定角色 & 指定人员, NO 部门主管
  await run(`document.querySelector('.ft-card.is-app').click()`)
  await waitFor(`document.body.innerText.includes('审批人类型') && document.body.innerText.includes('指定角色')`, 'M5 P14 approver drawer open')
  const p14ApproverOpts = await run(`[...document.querySelectorAll('.el-drawer .el-radio-button__inner')].map(el => el.textContent.trim())`)
  assert.deepEqual(p14ApproverOpts, ['指定角色', '指定人员'], 'M5 P14 approver options must ONLY contain 指定角色 and 指定人员')
  assert.equal(await run(`document.body.innerText.includes('部门主管')`), false, 'M5 P14 flow tree must NOT contain 部门主管')
  await run(`document.querySelector('.el-drawer__close-btn')?.click()`)
  await delay(200)
  await run(`btn('发布上线').click()`)
  await waitFor(`row('实验室物资领用申请')?.textContent.includes('V3')`, 'M5 P14 publish bumps V2 -> V3')

  // P15: Launch approval with live path preview
  await run(`clickTab('发起审批')`)
  await waitFor(`document.body.innerText.includes('实验室物资领用申请')`, 'M5 P15 launch cards')
  await run(`[...document.querySelectorAll('.launch-card')].find(c => c.textContent.includes('实验室物资领用申请')).click()`)
  await waitFor(`document.body.innerText.includes('实时匹配审批路径')`, 'M5 P15 dynamic form dialog')
  await run(`(() => { const inp = document.querySelector('.df-num input'); inp.value = '8000'; inp.dispatchEvent(new Event('input', {bubbles: true})); inp.dispatchEvent(new Event('change', {bubbles: true})); })()`)
  await waitFor(`document.body.innerText.includes('物资与分管领导会签')`, 'M5 P15 live condition path matched')
  await run(`btn('取消').click()`)
  await waitFor(`!document.querySelector('.df-flow-preview')`, 'close P15 dialog')

  // P16: Approval center approve & copy-relaunch
  await run(`clickTab('审批中心')`)
  await waitFor(`!!row('AP-20261209-001')`, 'M5 P16 approval center TODO list')
  await run(`btn('立即审批', row('AP-20261209-001')).click()`)
  await waitFor(`document.body.innerText.includes('审批单详情') && document.body.innerText.includes('高温高压流变仪转子组件')`, 'M5 P16 detail drawer')
  // Confirm frozen V2 snapshot was NOT mutated by P14 V3 publish
  const frozenV2 = await run(`document.querySelector('.ad-banner')?.innerText.includes('V2')`)
  assert.equal(frozenV2, true, 'M5 version isolation: in-flight instance must keep frozen V2 snapshot after V3 publish')
  await run(`btn('同意通过').click()`)
  await waitFor(`document.body.innerText.includes('已同意')`, 'M5 P16 approve action')
  await run(`btn('关闭').click()`)
  await delay(200)

  // Switch simulated user to 李建国 and verify rejected copy-relaunch
  await run(`(() => { const s = document.querySelector('.m5-role-switch .el-select'); (s.querySelector('.el-select__wrapper') || s).click(); })()`)
  await waitFor(`[...document.querySelectorAll('.el-select-dropdown__item')].some(i => i.offsetParent && i.textContent.includes('李建国'))`, 'M5 user dropdown')
  await run(`[...document.querySelectorAll('.el-select-dropdown__item')].find(i => i.offsetParent && i.textContent.includes('李建国')).click()`)
  await delay(200)
  await run(`[...document.querySelectorAll('.ac-tabs .el-tabs__item')].find(i => i.textContent.includes('我发起的')).click()`)
  await waitFor(`!!row('AP-20261208-003')`, 'M5 P16 applicant sees rejected instance')
  await run(`btn('查看详情', row('AP-20261208-003')).click()`)
  await waitFor(`!!btn('复制并重新发起')`, 'M5 P16 rejected detail shows copy-relaunch')
  await run(`btn('复制并重新发起').click()`)
  await waitFor(`document.querySelector('.df-form input')?.value.includes('塘沽作业基地')`, 'M5 P16 copy-relaunch prefills form')

  // B. Test Standalone Work H5 HTML (P07)
  const h5Url = pathToFileURL(path.join(htmlDir, 'COSL-海能Work专家评分H5-终版评审.html')).href
  await c('Page.navigate', { url: h5Url })
  await waitFor(`document.readyState==="complete" && document.body.innerText.includes('海能 Work') && document.body.innerText.includes('展开标准')`, 'H5 P07 render')
  await run(`(() => { const sel = document.querySelector('[aria-label="Work演示场景"]'); sel.value = 'unverified_sign'; sel.dispatchEvent(new Event('change', { bubbles: true })); })()`)
  await waitFor(`document.body.innerText.includes('去实名核验并签字')`, 'P07 unverified_sign')
  await waitFor(`document.documentElement.scrollWidth <= window.innerWidth`, 'P07 H5 no horizontal overflow')

  // C. Test Standalone Check-In H5 HTML (P10)
  const checkInUrl = pathToFileURL(path.join(htmlDir, 'COSL-海能Work会议签到H5-终版评审.html')).href
  await c('Page.navigate', { url: checkInUrl + '?state=ready' })
  await waitFor(`document.readyState==="complete" && document.body.innerText.includes('确认签到')`, 'P10 H5 ready render')
  await waitFor(`document.documentElement.scrollWidth <= window.innerWidth`, 'P10 H5 no horizontal overflow')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='确认签到').click()`)
  await waitFor(`document.body.innerText.includes('已完成签到')`, 'P10 H5 check-in submit')

  assert.deepEqual(network, [], 'Must make zero external HTTP requests')
  assert.deepEqual(errors, [], 'Must have zero runtime/console errors')
  console.log('[PASS] Headless Chrome offline E2E passed for all 3 final HTMLs (PC M1-M5 + P07 H5 + P10 H5, 0 network, 0 errors)')
} finally {
  socket?.close()
  child.kill()
  await delay(400)
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
