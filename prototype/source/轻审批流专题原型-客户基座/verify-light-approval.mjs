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
  throw new Error(`Timeout waiting for ${label}\n` + (await run('document.body.innerText.slice(0, 1500)')))
}

try {
  await c('Page.enable')
  await c('Runtime.enable')
  await c('Console.enable')
  await c('Network.enable')
  await c('Network.emulateNetworkConditions', {offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0})

  // --- PC E2E (@lbtg/sys visual alignment + V1.4 P14/P15/P16) ---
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

  // P16: Open detail drawer -> verify formId + formDataId dynamic rendering & approve
  await run(`btn('立即审批').click()`)
  await waitFor(`document.body.innerText.includes('审批单详情') && document.body.innerText.includes('LC_FORM_LAB_001') && document.body.innerText.includes('LC_DATA_20261209_0001') && document.body.innerText.includes('高温高压流变仪转子组件')`, 'PC detail drawer with formId + formDataId')
  await run(`btn('同意通过').click()`)
  await waitFor(`document.body.innerText.includes('已同意')`, 'PC approve task')
  await run(`btn('关闭').click()`)
  await delay(200)

  // P14 Step 2: Template Management -> Zero-Code Form Binder (NO drag-and-drop designer, NO form render preview)
  await run(`clickMainTab('审批模板管理')`)
  await waitFor(`document.body.innerText.includes('实验室物资领用申请') && document.body.innerText.includes('LC_FORM_LAB_001') && !!btn('新建审批模板')`, 'PC template list shows bound formId')
  await run(`btn('设计编辑').click()`)
  await waitFor(`document.body.innerText.includes('客户零代码平台 · 已发布表单') && document.body.innerText.includes('不存储表单结构快照') && document.body.innerText.includes('表单字段清单') && document.body.innerText.includes('可用于条件分支（必填金额/单选）')`, 'P14 Step 2 low-code form binder')
  const hasDragDesigner = await run(`Boolean(document.querySelector('.fd-pill') || document.body.innerText.includes('基础控件库'))`)
  assert.equal(hasDragDesigner, false, 'V1.4: P14 Step 2 must NOT have self-built drag-and-drop form designer')
  const hasRenderPreview = await run(`Boolean(document.querySelector('.lcb-visual-preview') || document.body.innerText.includes('零代码表单渲染预览'))`)
  assert.equal(hasRenderPreview, false, 'P14 Step 2 must NOT render 零代码表单渲染预览 block')
  const labFieldRows = await run(`document.querySelectorAll('.lcb-field-table tbody tr').length`)
  assert.ok(labFieldRows >= 5, `P14 Step 2 must show bound form field list rows, got ${labFieldRows}`)
  assert.equal(await run(`document.querySelector('.lcb-field-table')?.innerText.includes('预估金额') && document.querySelector('.lcb-field-table')?.innerText.includes('紧急程度')`), true, 'P14 Step 2 field list must show form fields')

  // Verify switching to no-condition form clears invalid condition and displays disabled reason in Step 3, then switch back
  await run(`[...document.querySelectorAll('.lcb-form-item')].find(el => el.textContent.includes('部门常规事项报备单')).click()`)
  await waitFor(`document.body.innerText.includes('LC_FORM_NOTICE_005') && document.body.innerText.includes('不含「必填金额（数字）」或「必填单选」字段') && document.querySelectorAll('.lcb-field-table tbody tr').length >= 3`, 'Switch to no-condition form shows only field list')
  assert.equal(await run(`Boolean(document.querySelector('.lcb-visual-preview') || document.body.innerText.includes('零代码表单渲染预览'))`), false, 'P14 Step 2 after switching form must STILL NOT render 零代码表单渲染预览 block')
  await run(`[...document.querySelectorAll('.td-steps button')].find(b => b.textContent.includes('流程设计')).click()`)
  await waitFor(`document.body.innerText.includes('条件分支添加已自动禁用')`, 'Step 3 shows disabled reason when 0 condition fields')
  await run(`[...document.querySelectorAll('.td-steps button')].find(b => b.textContent.includes('绑定零代码表单')).click()`)
  await waitFor(`document.body.innerText.includes('客户零代码平台 · 已发布表单')`, 'Back to Step 2')
  await run(`[...document.querySelectorAll('.lcb-form-item')].find(el => el.textContent.includes('实验室物资领用申请表')).click()`)
  await waitFor(`document.body.innerText.includes('LC_FORM_LAB_001')`, 'Re-bind LC_FORM_LAB_001')

  // P14 Step 3: Strict Condition Field Filtering & Condition Branch Deletion
  await run(`[...document.querySelectorAll('.td-steps button')].find(b => b.textContent.includes('流程设计')).click()`)
  await waitFor(`document.body.innerText.includes('大额领用（≥ 5000 元）') && document.body.innerText.includes('流程结束')`, 'PC flow tree designer')

  // Open condition branch drawer -> verify dropdown strictly ONLY has required number/select fields
  await run(`document.querySelector('.ft-card-cond').click()`)
  await waitFor(`document.body.innerText.includes('条件分支设置') && document.body.innerText.includes('仅限绑定零代码表单中必填的金额/单选字段')`, 'Condition drawer open')
  await run(`(() => { const sel = document.querySelector('.el-drawer .el-select'); (sel.querySelector('.el-select__wrapper') || sel).click(); })()`)
  await waitFor(`[...document.querySelectorAll('.el-select-dropdown__item')].some(i => i.offsetParent && i.textContent.includes('预估金额'))`, 'Condition field dropdown open')
  const condOptions = await run(`[...document.querySelectorAll('.el-select-dropdown__item')].filter(i => i.offsetParent).map(i => i.textContent.trim())`)
  assert.deepEqual(condOptions, ['预估金额（必填金额/数字）', '紧急程度（必填单选）'], 'V1.4: condition field dropdown must STRICTLY only include required number/select fields')
  // Select 预估金额 to restore valid condition after the earlier form-switch test
  await run(`[...document.querySelectorAll('.el-select-dropdown__item')].find(i => i.offsetParent && i.textContent.includes('预估金额')).click()`)
  await delay(150)
  await run(`document.querySelector('.el-drawer__close-btn')?.click()`)
  await delay(200)

  // Verify P14 approver type options: ONLY 指定角色 & 指定人员, NO 部门主管
  await run(`document.querySelector('.ft-card.is-app').click()`)
  await waitFor(`document.body.innerText.includes('审批人类型') && document.body.innerText.includes('指定角色')`, 'P14 approver drawer open')
  const approverOptions = await run(`[...document.querySelectorAll('.el-drawer .el-radio-button__inner')].map(el => el.textContent.trim())`)
  assert.deepEqual(approverOptions, ['指定角色', '指定人员'], 'P14 approver options must ONLY contain 指定角色 and 指定人员 (no 部门主管)')
  assert.equal(await run(`document.body.innerText.includes('部门主管')`), false, 'P14 flow tree designer must NOT contain 部门主管')
  await run(`document.querySelector('.el-drawer__close-btn')?.click()`)
  await delay(200)

  // V1.4 Critical Fix Verification: Condition Branch Deletion (Single branch + Whole ROUTE + Auto-teardown < 2 branches)
  // Test A: Add 3rd branch -> delete single branch -> back to 2 branches, downstream CC intact
  assert.equal(await run(`document.querySelectorAll('.ft-branch-col').length`), 2, 'Initial ROUTE has 2 branches')
  await run(`document.querySelector('.ft-add-branch-btn').click()`)
  await waitFor(`document.querySelectorAll('.ft-branch-col').length === 3`, 'Add 3rd condition branch')
  await run(`document.querySelectorAll('.ft-del-branch')[1].click()`)
  await waitFor(`document.querySelectorAll('.ft-branch-col').length === 2 && document.body.innerText.includes('抄送综合办备案')`, 'Delete single branch keeps 2 branches and downstream CC')

  // Test B: Insert new ROUTE after START -> delete whole ROUTE node -> original ROUTE + downstream CC remain intact!
  await run(`document.querySelector('[aria-label="在发起人后添加节点"]').click()`)
  await waitFor(`[...document.querySelectorAll('.ft-add-menu button')].some(b => b.offsetParent && b.textContent.includes('条件分支'))`, 'Add menu open after START')
  await run(`[...document.querySelectorAll('.ft-add-menu button')].find(b => b.offsetParent && b.textContent.includes('条件分支')).click()`)
  await waitFor(`document.querySelectorAll('.ft-branch-box').length === 2`, 'Inserted new ROUTE node')
  await run(`document.querySelector('.ft-del-route-btn').click()`)
  await waitFor(`document.querySelectorAll('.ft-branch-box').length === 1 && document.body.innerText.includes('大额领用（≥ 5000 元）') && document.body.innerText.includes('抄送综合办备案')`, 'Delete whole ROUTE reattaches downstream trunk intact')

  // Test C: Insert new ROUTE after START -> delete its sole non-default branch -> auto-teardown whole ROUTE & keep downstream trunk intact!
  await run(`document.querySelector('[aria-label="在发起人后添加节点"]').click()`)
  await waitFor(`[...document.querySelectorAll('.ft-add-menu button')].some(b => b.offsetParent && b.textContent.includes('条件分支'))`, 'Add menu open 2nd time')
  await run(`[...document.querySelectorAll('.ft-add-menu button')].find(b => b.offsetParent && b.textContent.includes('条件分支')).click()`)
  await waitFor(`document.querySelectorAll('.ft-branch-box').length === 2`, 'Inserted 2nd test ROUTE node')
  await run(`document.querySelector('.ft-del-branch').click()`)
  await waitFor(`document.querySelectorAll('.ft-branch-box').length === 1 && document.body.innerText.includes('大额领用（≥ 5000 元）') && document.body.innerText.includes('抄送综合办备案')`, 'Deleting branch when <2 remain auto-tears down ROUTE and preserves downstream trunk')

  // Flowable compile preview check
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('预览 Flowable 编译结构')).click()`)
  await waitFor(`document.body.innerText.includes('ExclusiveGateway') && document.body.innerText.includes('light_lab_material_v2') && document.body.innerText.includes('LC_FORM_LAB_001')`, 'Flowable compile preview')
  assert.equal(await run(`document.body.innerText.includes('deptHeadResolver') || document.body.innerText.includes('部门主管')`), false, 'BPMN preview must NOT reference deptHeadResolver or 部门主管')
  assert.equal(await run(`document.body.innerText.includes('candidateGroups=["DEPT_MGR"]')`), true, 'BPMN preview must compile role node to candidateGroups=["DEPT_MGR"]')
  await run(`btn('我知道了').click()`)
  await delay(200)

  // Publish template (V2 -> V3)
  await run(`btn('发布上线').click()`)
  await waitFor(`document.body.innerText.includes('V3')`, 'Template published as V3')

  // P15: Launch Approval -> live condition preview + two-step submit generating formDataId
  await run(`clickMainTab('发起审批')`)
  await waitFor(`document.body.innerText.includes('实验室物资领用申请')`, 'Launch approval cards')
  await run(`[...document.querySelectorAll('.launch-card')].find(c => c.textContent.includes('实验室物资领用申请')).click()`)
  await waitFor(`document.body.innerText.includes('实时匹配审批路径') && document.body.innerText.includes('LC_FORM_LAB_001')`, 'Dynamic form dialog')
  await run(`(() => { const inp = document.querySelector('.df-num input'); inp.value = '8000'; inp.dispatchEvent(new Event('input', {bubbles: true})); inp.dispatchEvent(new Event('change', {bubbles: true})); })()`)
  await waitFor(`document.body.innerText.includes('物资与分管领导会签')`, 'Dynamic condition branch >= 5000 matched live')
  await run(`btn('取消').click()`)

  // P16: Verify rejected copy-relaunch by formDataId + new formDataId submission + withdraw as applicant 李建国
  await run(`clickMainTab('审批中心')`)
  await waitFor(`!!document.querySelector('.m5-role-switch .el-select')`, 'Approval center user selector')
  await run(`(() => { const s = document.querySelector('.m5-role-switch .el-select'); (s.querySelector('.el-select__wrapper') || s).click(); })()`)
  await waitFor(`[...document.querySelectorAll('.el-select-dropdown__item')].some(i => i.offsetParent && i.textContent.includes('李建国'))`, 'User dropdown open')
  await run(`[...document.querySelectorAll('.el-select-dropdown__item')].find(i => i.offsetParent && i.textContent.includes('李建国')).click()`)
  await delay(200)
  await run(`[...document.querySelectorAll('.ac-tabs .el-tabs__item')].find(i => i.textContent.includes('我发起的')).click()`)
  await waitFor(`document.body.innerText.includes('AP-20261208-003')`, 'Applicant sees rejected instance')
  await run(`(() => { const row = [...document.querySelectorAll('.el-table__row')].find(r => r.textContent.includes('AP-20261208-003')); row.querySelector('button').click(); })()`)
  await waitFor(`!!btn('复制并重新发起') && document.body.innerText.includes('LC_DATA_20261207_0003')`, 'Rejected detail shows copy-relaunch button & formDataId')
  await run(`btn('复制并重新发起').click()`)
  await waitFor(`document.querySelector('.df-form input')?.value.includes('塘沽作业基地') && document.body.innerText.includes('回填来源: LC_DATA_20261207_0003')`, 'Copy-relaunch pre-fills form values by formDataId')
  await run(`btn('提交审批').click()`)
  await waitFor(`document.body.innerText.includes('审批单详情') && document.body.innerText.includes('数据凭证 formDataId: LC_DATA_') && !document.body.innerText.includes('数据凭证 formDataId: LC_DATA_20261207_0003')`, 'Re-submitted copy generates new formDataId')
  await run(`btn('撤回申请').click()`)
  await waitFor(`document.body.innerText.includes('已撤回')`, 'Applicant withdraws newly launched instance before first approval')

  // Verify zero snapshot persisted in localStorage
  const lsAudit = await run(`(() => {
    const raw = JSON.parse(localStorage.getItem('cosl-owp-final-m5-v14') || '{}');
    const tplHasSchema = (raw.templates || []).some(t => 'formSchema' in t);
    const instHasSnap = (raw.instances || []).some(i => 'frozenFormSchema' in i || 'formSchemaSnapshot' in i || 'formValues' in i || 'formData' in i);
    const instAllBound = (raw.instances || []).every(i => Boolean(i.formId && i.formDataId));
    return {tplHasSchema, instHasSnap, instAllBound, instCount: (raw.instances || []).length};
  })()`)
  assert.equal(lsAudit.tplHasSchema, false, 'V1.4 zero-snapshot: templates must NOT store formSchema')
  assert.equal(lsAudit.instHasSnap, false, 'V1.4 zero-snapshot: instances must NOT store schema/data snapshots')
  assert.equal(lsAudit.instAllBound, true, 'V1.4: all instances must bind formId + formDataId')

  // --- H5 E2E (P17 4 states + formId/formDataId dynamic render + bottom opinion Sheet approve/reject) ---
  await c('Emulation.setDeviceMetricsOverride', {width: 390, height: 844, deviceScaleFactor: 2, mobile: true})
  await c('Page.navigate', {url: pathToFileURL(h5HtmlPath).href})
  await waitFor(`document.readyState==="complete" && document.body.innerText.includes('实验室物资领用申请') && document.body.innerText.includes('LC_FORM_LAB_001') && document.body.innerText.includes('LC_DATA_20261209_0001')`, 'H5 pending render with formId + formDataId')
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
  console.log('[PASS] Headless Chrome E2E passed for V1.4 PC + P17 H5 light approval prototypes (0 network, 0 errors)')
} finally {
  socket?.close()
  child.kill()
  await delay(300)
  await rm(profile, {recursive: true, force: true, maxRetries: 5, retryDelay: 200})
}
