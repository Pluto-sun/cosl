import assert from 'node:assert/strict'
import {readFile, mkdtemp, rm} from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {spawn} from 'node:child_process'
import {fileURLToPath, pathToFileURL} from 'node:url'
import {setTimeout as delay} from 'node:timers/promises'

const root = path.dirname(fileURLToPath(import.meta.url))
const outDir = path.resolve(root, '../../前端原型')

const pcHtmlPath = path.join(outDir, 'COSL-轻审批流-PC端演示原型.html')
const h5HtmlPath = path.join(outDir, 'COSL-轻审批流-海能Work审批H5-演示原型.html')

// 1. Static Self-Containment Check
for (const p of [pcHtmlPath, h5HtmlPath]) {
  const html = await readFile(p, 'utf8')
  const extLinks = [...html.matchAll(/<(?:script|link|img)[^>]+(?:src|href)=["'](https?:\/\/[^"']+)["']/gi)].map(m => m[1])
  assert.equal(extLinks.length, 0, `${path.basename(p)} must have 0 external links, found: ${extLinks.join(',')}`)
  assert.ok(html.includes('crypto.randomUUID'), `${path.basename(p)} must include randomUUID polyfill`)
  assert.ok(html.includes("connect-src 'none'"), `${path.basename(p)} must enforce offline CSP`)
}
console.log('[PASS] Static single-file self-containment & polyfill checks passed for both light-approval HTMLs')

// 2. Headless Chrome E2E
const chromeBin = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const profile = await mkdtemp(path.join(os.tmpdir(), 'cosl-la-e2e-'))
const child = spawn(chromeBin, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--remote-debugging-port=0',
  `--user-data-dir=${profile}`, 'about:blank',
], {stdio: ['ignore', 'pipe', 'pipe']})

let wsUrl = ''
const stderrBuf = []
child.stderr.on('data', chunk => {
  const s = chunk.toString()
  stderrBuf.push(s)
  const m = s.match(/DevTools listening on (ws:\/\/[^\s]+)/)
  if (m) wsUrl = m[1]
})
for (let i = 0; i < 60 && !wsUrl; i++) await delay(100)
assert.ok(wsUrl, 'Failed to start headless Chrome: ' + stderrBuf.join(''))

const listRes = await fetch(wsUrl.replace(/^ws:/, 'http:').replace(/\/devtools\/browser\/.*$/, '/json/list'))
const targets = await listRes.json()
const pageTarget = targets.find(t => t.type === 'page')
assert.ok(pageTarget?.webSocketDebuggerUrl, 'No page target found')

const socket = new WebSocket(pageTarget.webSocketDebuggerUrl)
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject })

let cid = 0
const pending = new Map()
const errors = []
const network = []

socket.onmessage = ev => {
  const msg = JSON.parse(ev.data)
  if (msg.id && pending.has(msg.id)) {
    const {resolve, reject} = pending.get(msg.id)
    pending.delete(msg.id)
    if (msg.error) reject(new Error(msg.error.message))
    else resolve(msg.result)
    return
  }
  if (msg.method === 'Runtime.exceptionThrown') {
    errors.push(msg.params.exceptionDetails?.text || JSON.stringify(msg.params))
  }
  if (msg.method === 'Console.messageAdded' && msg.params.message.level === 'error') {
    errors.push(msg.params.message.text)
  }
  if (msg.method === 'Network.requestWillBeSent') {
    const url = msg.params.request?.url || ''
    if (/^https?:\/\//i.test(url)) network.push(url)
  }
}

const c = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++cid
  pending.set(id, {resolve, reject})
  socket.send(JSON.stringify({id, method, params}))
})

const run = async expr => {
  const res = await c('Runtime.evaluate', {expression: expr, awaitPromise: true, returnByValue: true})
  if (res.exceptionDetails) throw new Error('Eval error: ' + JSON.stringify(res.exceptionDetails))
  return res.result?.value
}

const waitFor = async (cond, label, timeout = 8000) => {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    if (await run(`Boolean(${cond})`)) return
    await delay(120)
  }
  throw new Error(`Timeout waiting for ${label}\n` + (await run('document.body.innerText.slice(0, 1200)')))
}

try {
  await c('Page.enable')
  await c('Runtime.enable')
  await c('Console.enable')
  await c('Network.enable')
  await c('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0})

  // --- PC E2E (@lbtg/sys visual alignment + P14/P15/P16) ---
  await c('Emulation.setDeviceMetricsOverride', {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false})
  await c('Page.navigate', {url: pathToFileURL(pcHtmlPath).href})
  await waitFor(`document.readyState==="complete" && document.body.innerText.includes('AP-20261209-001')`, 'PC approval center render')

  // Verify C-07 visual alignment: no .la-shell / .la-tab-pills, uses .admin + .c-page-container
  const shellAudit = await run(`({
    hasLegacyShell: Boolean(document.querySelector('.la-shell') || document.querySelector('.la-tab-pills')),
    hasAdminShell: Boolean(document.querySelector('.admin.nav-pos-top') && document.querySelector('.cosl-admin-header')),
    hasCPage: Boolean(document.querySelector('.c-page-container')),
  })`)
  assert.equal(shellAudit.hasLegacyShell, false, 'C-07: must NOT use legacy .la-shell or .la-tab-pills')
  assert.equal(shellAudit.hasAdminShell, true, 'C-07: must use @lbtg/sys Admin.vue + coslBlue shell')
  assert.equal(shellAudit.hasCPage, true, 'C-07: must use CPage list container')

  await run(`
    window.clickMainTab = label => [...document.querySelectorAll('.admin-main-tabs .el-tabs__item')].find(x => x.textContent.includes(label))?.click();
    window.btn = (label, rt = document) => [...rt.querySelectorAll('button')].find(x => x.offsetWidth && x.textContent.replace(/[\\ue000-\\uf8ff]/g, '').trim() === label);
  `)

  // Open detail drawer & approve
  await run(`btn('立即审批').click()`)
  await waitFor(`document.body.innerText.includes('审批单详情') && document.body.innerText.includes('高温高压流变仪转子组件')`, 'PC detail drawer')
  await run(`btn('同意通过').click()`)
  await waitFor(`document.body.innerText.includes('已同意')`, 'PC approve task')
  await run(`btn('关闭').click()`)
  await delay(200)

  // Go to Template Management -> open designer
  await run(`clickMainTab('审批模板管理')`)
  await waitFor(`document.body.innerText.includes('实验室物资领用申请') && !!btn('新建审批模板')`, 'PC template list')
  await run(`btn('设计编辑').click()`)
  await waitFor(`document.body.innerText.includes('基础控件库') && document.body.innerText.includes('物资名称及规格')`, 'PC form designer')
  await run(`[...document.querySelectorAll('.fd-pill')].find(p => p.textContent.includes('单行文本')).click()`)
  await waitFor(`document.body.innerText.includes('共 8 个字段')`, 'PC form designer add field')

  // Switch to Step 3: DingTalk flow tree & Flowable preview
  await run(`[...document.querySelectorAll('.td-steps button')].find(b => b.textContent.includes('流程设计')).click()`)
  await waitFor(`document.body.innerText.includes('大额领用（≥ 5000 元）') && document.body.innerText.includes('流程结束')`, 'PC flow tree designer')
  // Verify P14 approver type options: ONLY 指定角色 & 指定人员, NO 部门主管
  await run(`document.querySelector('.ft-card.is-app').click()`)
  await waitFor(`document.body.innerText.includes('审批人类型') && document.body.innerText.includes('指定角色')`, 'P14 approver drawer open')
  const approverOptions = await run(`[...document.querySelectorAll('.el-drawer .el-radio-button__inner')].map(el => el.textContent.trim())`)
  assert.deepEqual(approverOptions, ['指定角色', '指定人员'], 'P14 approver options must ONLY contain 指定角色 and 指定人员 (no 部门主管)')
  assert.equal(await run(`document.body.innerText.includes('部门主管')`), false, 'P14 flow tree designer must NOT contain 部门主管')
  await run(`document.querySelector('.el-drawer__close-btn')?.click()`)
  await delay(200)
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('预览 Flowable 编译结构')).click()`)
  await waitFor(`document.body.innerText.includes('ExclusiveGateway') && document.body.innerText.includes('light_lab_material_v2')`, 'Flowable compile preview')
  assert.equal(await run(`document.body.innerText.includes('deptHeadResolver') || document.body.innerText.includes('部门主管')`), false, 'BPMN preview must NOT reference deptHeadResolver or 部门主管')
  assert.equal(await run(`document.body.innerText.includes('candidateGroups=["DEPT_MGR"]')`), true, 'BPMN preview must compile role node to candidateGroups=["DEPT_MGR"]')
  await run(`btn('我知道了').click()`)
  await delay(200)

  // Publish template (V2 -> V3)
  await run(`btn('发布上线').click()`)
  await waitFor(`document.body.innerText.includes('V3')`, 'Template published as V3')

  // Go to Launch Approval -> live condition preview
  await run(`clickMainTab('发起审批')`)
  await waitFor(`document.body.innerText.includes('实验室物资领用申请')`, 'Launch approval cards')
  await run(`[...document.querySelectorAll('.launch-card')].find(c => c.textContent.includes('实验室物资领用申请')).click()`)
  await waitFor(`document.body.innerText.includes('实时匹配审批路径')`, 'Dynamic form dialog')
  await run(`(() => { const inp = document.querySelector('.df-num input'); inp.value = '8000'; inp.dispatchEvent(new Event('input', {bubbles: true})); inp.dispatchEvent(new Event('change', {bubbles: true})); })()`)
  await waitFor(`document.body.innerText.includes('物资与分管领导会签')`, 'Dynamic condition branch >= 5000 matched live')
  await run(`btn('取消').click()`)

  // Verify rejected copy-relaunch as applicant 李建国
  await run(`clickMainTab('审批中心')`)
  await waitFor(`!!document.querySelector('.m5-role-switch .el-select')`, 'Approval center user selector')
  await run(`(() => { const s = document.querySelector('.m5-role-switch .el-select'); (s.querySelector('.el-select__wrapper') || s).click(); })()`)
  await waitFor(`[...document.querySelectorAll('.el-select-dropdown__item')].some(i => i.offsetParent && i.textContent.includes('李建国'))`, 'User dropdown open')
  await run(`[...document.querySelectorAll('.el-select-dropdown__item')].find(i => i.offsetParent && i.textContent.includes('李建国')).click()`)
  await delay(200)
  await run(`[...document.querySelectorAll('.ac-tabs .el-tabs__item')].find(i => i.textContent.includes('我发起的')).click()`)
  await waitFor(`document.body.innerText.includes('AP-20261208-003')`, 'Applicant sees rejected instance')
  await run(`(() => { const row = [...document.querySelectorAll('.el-table__row')].find(r => r.textContent.includes('AP-20261208-003')); row.querySelector('button').click(); })()`)
  await waitFor(`!!btn('复制并重新发起')`, 'Rejected detail shows copy-relaunch button')
  await run(`btn('复制并重新发起').click()`)
  await waitFor(`document.querySelector('.df-form input')?.value.includes('塘沽作业基地')`, 'Copy-relaunch pre-fills form values')

  // --- H5 E2E (P17 4 states + bottom opinion Sheet approve/reject) ---
  await c('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 2, mobile: true})
  await c('Page.navigate', {url: pathToFileURL(h5HtmlPath).href})
  await waitFor(`document.readyState==="complete" && document.body.innerText.includes('实验室物资领用申请')`, 'H5 pending render')
  await waitFor(`document.documentElement.scrollWidth <= window.innerWidth`, 'H5 no horizontal overflow')

  // State 1: Approve on H5 via bottom Sheet
  await run(`[...document.querySelectorAll('.h5-footer button')].find(b => b.textContent.trim()==='同意').click()`)
  await waitFor(`document.body.innerText.includes('同意该审批申请')`, 'H5 approve sheet open')
  await run(`[...document.querySelectorAll('.h5-sheet button')].find(b => b.textContent.trim()==='确认同意').click()`)
  await waitFor(`document.body.innerText.includes('已同意通过')`, 'H5 approve submitted')

  // State 2: Countersign pending -> Reject via bottom Sheet
  await run(`(() => { const sel = document.querySelector('[aria-label="H5审批场景"]'); sel.value = 'AP-20261209-002'; sel.dispatchEvent(new Event('change', {bubbles: true})); })()`)
  await waitFor(`document.body.innerText.includes('物资与分管领导会签')`, 'H5 countersign scenario')
  await run(`[...document.querySelectorAll('.h5-footer button')].find(b => b.textContent.trim()==='驳回').click()`)
  await waitFor(`document.body.innerText.includes('驳回该审批申请')`, 'H5 reject sheet open')
  await run(`(() => { const ta = document.querySelector('.h5-textarea'); ta.value = '请补充采购比价单'; ta.dispatchEvent(new Event('input', {bubbles: true})); })()`)
  await run(`[...document.querySelectorAll('.h5-sheet button')].find(b => b.textContent.trim()==='确认驳回').click()`)
  await waitFor(`document.body.innerText.includes('已驳回终止该申请')`, 'H5 reject submitted')

  // State 3: Approved / CC read-only
  await run(`(() => { const sel = document.querySelector('[aria-label="H5审批场景"]'); sel.value = 'AP-20261206-004'; sel.dispatchEvent(new Event('change', {bubbles: true})); })()`)
  await waitFor(`document.body.innerText.includes('该审批单已通过归档（只读）')`, 'H5 approved/CC readonly scenario')

  // State 4: Rejected
  await run(`(() => { const sel = document.querySelector('[aria-label="H5审批场景"]'); sel.value = 'AP-20261208-003'; sel.dispatchEvent(new Event('change', {bubbles: true})); })()`)
  await waitFor(`document.body.innerText.includes('本单已驳回终止')`, 'H5 rejected scenario')
  assert.equal(await run(`document.body.innerText.includes('部门主管')`), false, 'P17 H5 must NOT contain 部门主管')

  assert.deepEqual(network, [], 'Must make zero external HTTP requests')
  assert.deepEqual(errors, [], 'Must have zero runtime/console errors')
  console.log('[PASS] Headless Chrome E2E passed for PC + P17 H5 light approval prototypes (0 network, 0 errors)')
} finally {
  socket?.close()
  child.kill()
  await delay(300)
  await rm(profile, {recursive: true, force: true, maxRetries: 5, retryDelay: 200})
}
