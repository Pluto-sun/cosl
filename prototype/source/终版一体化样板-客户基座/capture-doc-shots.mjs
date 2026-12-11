import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import path from 'node:path'
import os from 'node:os'

const root = path.dirname(fileURLToPath(import.meta.url))
const htmlDir = path.resolve(root, '../../前端原型')
const outDir = path.resolve(root, '../../../docs/终版技术评审设计/Apifox导入包/2-前端设计文档/images')
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const profile = await mkdtemp(path.join(os.tmpdir(), 'cosl-doc-shots-'))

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
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data)
    if (m.id) {
      const v = pending.get(m.id)
      if (v) {
        pending.delete(m.id)
        m.error ? v[1](new Error(JSON.stringify(m.error))) : v[0](m.result)
      }
    }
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
    throw Error(msg + '\n' + (await run('document.body.innerText.slice(0, 1500)')))
  }
  const shot = async name => {
    await delay(400)
    const ret = await c('Page.captureScreenshot', { format: 'png' })
    await writeFile(path.join(outDir, name + '.png'), Buffer.from(ret.data, 'base64'))
    console.log('Captured', name + '.png')
  }

  await c('Page.enable')
  await c('Network.enable')
  await c('Runtime.enable')
  await c('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 })
  await c('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })

  // 1. PC All-in-One HTML
  await c('Page.navigate', { url: pathToFileURL(path.join(htmlDir, 'COSL-业务协同管理-PC端全模块-终版评审.html')).href })
  await waitFor('document.readyState==="complete" && !!document.querySelector(".el-table__body tr")', 'PC load')
  await run(`
    window.clickTab = label => [...document.querySelectorAll('.admin-main-tabs .el-tabs__item')].find(x => x.textContent.includes(label))?.click();
    window.row = s => [...document.querySelectorAll('.el-table__body tr')].find(x => x.textContent.includes(s));
    window.btn = (label, rt = document) => [...rt.querySelectorAll('button')].find(x => x.offsetWidth && x.textContent.replace(/[\\ue000-\\uf8ff]/g, '').trim() === label);
    window.dialog = (title = '') => [...document.querySelectorAll('.el-dialog')].reverse().find(x => x.offsetWidth && x.querySelector('.el-dialog__title')?.textContent.includes(title));
  `)

  // P03 shots
  await shot('p03-list')
  await run(`btn('查看', row('科研项目立项评分表')).click()`)
  await waitFor(`!!dialog('查看评分表')`, 'P03 detail')
  await shot('p03-detail')
  await run(`btn('新建版本', dialog('查看评分表')).click()`)
  await waitFor(`!!dialog('新建评分表版本')`, 'P03 edit')
  await shot('p03-edit')
  await run(`btn('取消', dialog('新建评分表版本')).click()`)
  await waitFor(`!dialog('新建评分表版本')`, 'P03 close edit')

  // P01-P02 shots
  await run(`clickTab('流程定义管理')`)
  await waitFor(`document.body.innerText.includes('owp_research_init_v1')`, 'P01 flow')
  await shot('p01-flow-reuse')

  // P04 shots
  await run(`clickTab('评审规则管理')`)
  await waitFor(`!!row('过半通过且平均总分大于 80')`, 'P04 list')
  await shot('p04-list')
  await run(`btn('修改', row('全员通过或达到联合条件')).click()`)
  await waitFor(`!!dialog('修改评审规则')`, 'P04 edit')
  await shot('p04-edit')
  await run(`btn('取消', dialog('修改评审规则')).click()`)
  await waitFor(`!dialog('修改评审规则')`, 'P04 close edit')
  await run(`btn('试算', row('RR-006')).click()`)
  await waitFor(`!!dialog('评审规则试算')`, 'P04 trial open')
  await run(`btn('开始试算', dialog('评审规则试算')).click()`)
  await waitFor(`dialog('评审规则试算').innerText.includes('暂缓判定（优先校验）')`, 'P04 trial calc')
  await shot('p04-trial')
  await run(`btn('关闭', dialog('评审规则试算')).click()`)
  await waitFor(`!dialog('评审规则试算')`, 'P04 close trial')

  // P05/P12 shots
  await run(`clickTab('立项评审发起')`)
  await waitFor(`!!btn('发起评审会')`, 'P05 project')
  await shot('p05-project')
  await run(`btn('发起评审会').click()`)
  await waitFor(`!!dialog('发起评审会') && !!btn('填充示例', dialog('发起评审会'))`, 'P05 launch dialog')
  await run(`btn('填充示例', dialog('发起评审会')).click()`)
  await delay(200)
  await shot('p05-launch-dialog')
  await run(`btn('确认创建评审会', dialog('发起评审会')).click()`)
  await waitFor(`!dialog('发起评审会') && !!btn('查看评审会')`, 'P05 created')
  await run(`btn('查看评审会').click()`)
  await waitFor(`!!dialog('评审会详情')`, 'P05 meeting link')
  await run(`btn('发起签到并同步状态', dialog('评审会详情')).click()`)
  await delay(200)
  await shot('p05-meeting-link')
  await run(`btn('关闭', dialog('评审会详情')).click()`)
  await waitFor(`!dialog('评审会详情')`, 'P05 close link')

  // P06 shots
  await run(`clickTab('统一评审查询')`)
  await waitFor(`!!row('耐高温钻井液配方研发')`, 'P06 list')
  await shot('p06-list')
  await run(`btn('查看', row('耐高温钻井液配方研发')).click()`)
  await waitFor(`!!dialog('评审轮次详情') && dialog('评审轮次详情').innerText.includes('名单与评分进度')`, 'P06 detail scoring')
  await shot('p06-detail-scoring')
  await run(`btn('取消', dialog('评审轮次详情')).click()`)
  await waitFor(`!dialog('评审轮次详情')`, 'P06 close scoring')
  await run(`btn('查看', row('高盐储层防膨剂中试')).click()`)
  await waitFor(`!!dialog('评审轮次详情') && dialog('评审轮次详情').innerText.includes('批准')`, 'P06 correction')
  await shot('p06-detail-correction')
  await run(`btn('取消', dialog('评审轮次详情')).click()`)
  await waitFor(`!dialog('评审轮次详情')`, 'P06 close correction')
  await run(`btn('查看', row('海上油田绿色解堵技术')).click()`)
  await waitFor(`!!dialog('评审轮次详情') && dialog('评审轮次详情').innerText.includes('冻结规则条件命中明细')`, 'P06 closed')
  await shot('p06-detail-closed')
  await run(`btn('取消', dialog('评审轮次详情')).click()`)
  await waitFor(`!dialog('评审轮次详情')`, 'P06 close closed')

  // P08 / P09 shots (V1.3 Normal Meeting Topic + Sub-Session & REVIEW/STAGE)
  await run(`clickTab('会议管理')`)
  await waitFor(`!!row('耐高温钻井液配方工艺讨论会') && !!row('耐高温钻井液配方研发立项评审会')`, 'P08 list')
  await shot('p08-list')
  await run(`btn('新建普通会议主题').click()`)
  await waitFor(`!!dialog('新建普通会议主题')`, 'P08 insert topic')
  await shot('p08-insert')
  await run(`btn('取消', dialog('新建普通会议主题')).click()`)
  await waitFor(`!dialog('新建普通会议主题')`, 'P08 close insert')
  // P09 Normal Meeting Topic Detail + Sub-Session Workbench shots
  await run(`btn('查看详情', row('耐高温钻井液配方工艺讨论会')).click()`)
  await waitFor(`!!dialog('普通会议主题详情') && dialog('普通会议主题详情').innerText.includes('开会进度 3/2')`, 'P09 topic detail')
  await shot('p09-topic-detail')
  await run(`(() => {
    const r = [...document.querySelectorAll('.p09-topic-shell .el-table__body tr')].find(tr => tr.textContent.includes('第2次流变性试验方案研讨'));
    [...r.querySelectorAll('button')].find(b => b.textContent.trim() === '场次详情').click();
  })()`)
  await waitFor(`!!dialog('子会议单场工作台') && dialog('子会议单场工作台').innerText.includes('返回主题详情')`, 'P09 session workbench')
  await shot('p09-session-detail')
  await run(`btn('取消', dialog('子会议单场工作台')).click()`)
  await waitFor(`!dialog('子会议单场工作台')`, 'P09 close session workbench')
  // Existing REVIEW P09 shots
  await run(`btn('查看', row('深水半潜平台井控系统方案评审会')).click()`)
  await waitFor(`!!dialog('会议详情') && !!btn('发起签到', dialog('会议详情'))`, 'P09 not started')
  await shot('p09-not-started')
  await run(`btn('取消', dialog('会议详情')).click()`)
  await waitFor(`!dialog('会议详情')`, 'P09 close not started')
  await run(`btn('查看', row('耐高温钻井液配方研发立项评审会')).click()`)
  await waitFor(`!!dialog('会议详情') && dialog('会议详情').innerText.includes('催签未签人')`, 'P09 detail')
  await shot('p09-detail')
  await run(`[...dialog('会议详情').querySelectorAll('button')].find(b => b.textContent.includes('发起打分')).click()`)
  await waitFor(`!!dialog('确认发起打分') && dialog('确认发起打分').innerText.includes('评审组长（规则必填）')`, 'P09 open scoring')
  await shot('p09-open-scoring')
  // Select leader and confirm openScoring to capture P09 scoring remind button
  await run(`(() => {
    const dlg = dialog('确认发起打分');
    const trigger = dlg.querySelector('.el-select__wrapper') || dlg.querySelector('.el-select input') || dlg.querySelector('.el-select');
    trigger.click();
  })()`)
  await waitFor(`[...document.querySelectorAll('.el-select-dropdown__item')].some(el => el.offsetParent !== null)`, 'P09 leader dropdown open')
  await run(`(() => {
    const opt = [...document.querySelectorAll('.el-select-dropdown__item')].find(el => el.offsetParent !== null);
    opt.click();
  })()`)
  await waitFor(`!btn('确认发起', dialog('确认发起打分')).disabled`, 'P09 confirm button enabled')
  await run(`btn('确认发起', dialog('确认发起打分')).click()`)
  await waitFor(`!dialog('确认发起打分') && dialog('会议详情').innerText.includes('催办打分')`, 'P09 scoring remind visible')
  await run(`dialog('会议详情').querySelector('.p09-scoring-entry')?.scrollIntoView({ block: 'center' })`)
  await delay(150)
  await shot('p09-scoring-remind')
  await run(`btn('取消', dialog('会议详情')).click()`)
  await waitFor(`!dialog('会议详情')`, 'P09 close detail')

  // P13 auth record shots
  await run(`clickTab('认证记录')`)
  await waitFor(`!!row('AUTH-1301') && !!row('AUTH-1302')`, 'P13 list')
  await shot('p13-auth-list')
  await run(`btn('查看', row('AUTH-1302')).click()`)
  await waitFor(`!!dialog('实名认证记录详情') && dialog('实名认证记录详情').innerText.includes('JZQ-AUTH-20261216002')`, 'P13 detail')
  await shot('p13-auth-detail')
  await run(`btn('取消', dialog('实名认证记录详情')).click()`)
  await waitFor(`!dialog('实名认证记录详情')`, 'P13 close detail')

  // P11 shots
  await run(`clickTab('签署记录')`)
  await waitFor(`!!row('SIGN-1111') && !!row('SIGN-1110')`, 'P11 list')
  await shot('p11-list')
  await run(`btn('查看', row('SIGN-1111')).click()`)
  await waitFor(`!!dialog('签署记录详情') && dialog('签署记录详情').innerText.includes('2 / 3 次')`, 'P11 retry2')
  await shot('p11-detail-retry2')
  await run(`btn('取消', dialog('签署记录详情')).click()`)
  await waitFor(`!dialog('签署记录详情')`, 'P11 close retry2')
  await run(`btn('查看', row('SIGN-1110')).click()`)
  await waitFor(`!!dialog('签署记录详情') && dialog('签署记录详情').innerText.includes('3 / 3 次')`, 'P11 retry3')
  await shot('p11-detail-retry3')
  await run(`btn('取消', dialog('签署记录详情')).click()`)
  await waitFor(`!dialog('签署记录详情')`, 'P11 close retry3')

  // M5 V1.4 P14-P16 shots (inside unified PC all-in-one prototype)
  await run(`clickTab('审批模板管理')`)
  await waitFor(`!!row('实验室物资领用申请') && document.body.innerText.includes('LC_FORM_LAB_001')`, 'P14 list')
  await shot('p14-template-list')
  await run(`btn('设计编辑', row('实验室物资领用申请')).click()`)
  await waitFor(`document.body.innerText.includes('客户零代码平台 · 已发布表单') && document.body.innerText.includes('可用于条件分支（必填金额/单选）')`, 'P14 low-code form binder')
  await shot('p14-form-designer')
  await run(`[...document.querySelectorAll('.td-steps button')].find(b => b.textContent.includes('流程设计')).click()`)
  await waitFor(`document.body.innerText.includes('大额领用（≥ 5000 元）') && !!document.querySelector('.ft-del-route-btn')`, 'P14 flow tree with condition deletion')
  await shot('p14-flow-tree')
  await run(`[...document.querySelectorAll('.td-left button')].find(b => b.textContent.includes('返回列表')).click()`)
  await delay(200)

  await run(`clickTab('发起审批')`)
  await waitFor(`document.body.innerText.includes('实验室物资领用申请')`, 'P15 launch')
  await run(`[...document.querySelectorAll('.launch-card')].find(c => c.textContent.includes('实验室物资领用申请')).click()`)
  await waitFor(`document.body.innerText.includes('实时匹配审批路径') && document.body.innerText.includes('LC_FORM_LAB_001')`, 'P15 dynamic form')
  await run(`(() => { const inp = document.querySelector('.df-num input'); inp.value = '8000'; inp.dispatchEvent(new Event('input', {bubbles: true})); inp.dispatchEvent(new Event('change', {bubbles: true})); })()`)
  await waitFor(`document.body.innerText.includes('物资与分管领导会签')`, 'P15 live route')
  await shot('p15-launch-form')
  await run(`btn('取消').click()`)
  await delay(200)

  await run(`clickTab('审批中心')`)
  await waitFor(`!!row('AP-20261209-001')`, 'P16 center')
  await shot('p16-center-list')
  await run(`btn('立即审批', row('AP-20261209-001')).click()`)
  await waitFor(`document.body.innerText.includes('审批单详情') && document.body.innerText.includes('LC_DATA_20261209_0001')`, 'P16 detail drawer')
  await shot('p16-detail-drawer')
  await run(`btn('关闭').click()`)
  await delay(200)

  // 2. H5 Mobile Viewport for P07
  await c('Emulation.setDeviceMetricsOverride', { width: 430, height: 880, deviceScaleFactor: 2, mobile: true })
  await c('Page.navigate', { url: pathToFileURL(path.join(htmlDir, 'COSL-海能Work专家评分H5-终版评审.html')).href })
  await waitFor(`document.readyState==="complete" && document.body.innerText.includes('分项评分')`, 'P07 scoring load')
  await run(`
    window.setScenario = val => {
      const sel = document.querySelector('[aria-label="Work演示场景"]');
      sel.value = val;
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    };
  `)
  await shot('p07-scoring-sign')

  // Invitation scenario
  await run(`setScenario('invitation')`)
  await waitFor(`document.body.innerText.includes('接受邀请')`, 'P07 invite')
  await shot('p07-invite')

  // Non-sign complete flow
  await run(`setScenario('normal_nosign')`)
  await waitFor(`document.body.innerText.includes('免签模式')`, 'P07 nosign')
  await run(`
    const inputs = [...document.querySelectorAll('.p07-num input')];
    inputs[0].value = '28'; inputs[0].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[1].value = '36'; inputs[1].dispatchEvent(new Event('input', { bubbles: true }));
    inputs[2].value = '26'; inputs[2].dispatchEvent(new Event('input', { bubbles: true }));
    const ta = document.querySelector('#p07-opinion');
    ta.value = '技术路线清晰，实施计划合理。'; ta.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('.p07-options input[value="PASS"]').click();
  `)
  await delay(150)
  await run(`document.querySelector('button[type="submit"]').click()`)
  await waitFor(`document.body.innerText.includes('确认提交评分') && !!document.querySelector('.p07-dialog[open]')`, 'P07 confirm modal')
  await run(`[...document.querySelectorAll('.p07-dialog button')].find(b => b.textContent.trim()==='确认提交').click()`)
  await waitFor(`document.body.innerText.includes('刷新 PDF 生成状态')`, 'P07 preparing')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='刷新 PDF 生成状态').click()`)
  await waitFor(`document.body.innerText.includes('个人PDF已就绪(免签完成)')`, 'P07 nosign done')
  await shot('p07-nosign-done')

  // Failed sign preview dialog
  await run(`setScenario('failed')`)
  await waitFor(`document.body.innerText.includes('重新发起签署')`, 'P07 failed')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='重新发起签署').click()`)
  await waitFor(`!!document.querySelector('.p07-dialog[open]') && document.body.innerText.includes('发起签署')`, 'P07 pdf preview')
  await shot('p07-pdf-preview')
  await run(`[...document.querySelectorAll('.p07-dialog button')].find(b => b.textContent.trim()==='关闭').click()`)

  // Unverified expert 2-step Junziqian auth flow shots
  await run(`setScenario('unverified_sign')`)
  await waitFor(`document.body.innerText.includes('去实名核验并签字')`, 'P07 unverified')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='去实名核验并签字').click()`)
  await waitFor(`!!document.querySelector('.p07-dialog[open]') && document.body.innerText.includes('核验认证状态')`, 'P07 auth step1')
  await shot('p07-auth-step1')
  await run(`[...document.querySelectorAll('.p07-dialog button')].find(b => b.textContent.trim()==='核验认证状态').click()`)
  await waitFor(`document.body.innerText.includes('未检测到有效数字证书') && !!document.querySelector('#p07-auth-mobile')`, 'P07 auth step2')
  await run(`const m=document.querySelector('#p07-auth-mobile'); m.value='13911112222'; m.dispatchEvent(new Event('input', { bubbles: true }))`)
  await run(`[...document.querySelectorAll('.p07-dialog button')].find(b => b.textContent.trim()==='发起三要素认证').click()`)
  await waitFor(`document.body.innerText.includes('已生成君子签三要素认证链接')`, 'P07 auth link generated')
  await shot('p07-auth-step2')

  // 3. H5 Mobile Viewport for P10 Check-In
  const checkInBase = pathToFileURL(path.join(htmlDir, 'COSL-海能Work会议签到H5-终版评审.html')).href
  for (const [st, img] of [
    ['ready', 'p10-h5-ready'],
    ['signed', 'p10-h5-signed'],
    ['invite_blocked', 'p10-h5-invite-blocked'],
    ['closed', 'p10-h5-closed'],
    ['not_invited', 'p10-h5-not-invited'],
  ]) {
    await c('Page.navigate', { url: checkInBase + '?state=' + st })
    await waitFor(`document.readyState==="complete" && document.body.innerText.includes('会议签到')`, 'P10 ' + st)
    await shot(img)
  }

  // 4. H5 Mobile Viewport for P17 Light Approval
  await c('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
  const laH5Url = pathToFileURL(path.join(htmlDir, 'COSL-轻审批流-海能Work审批H5-演示原型.html')).href
  await c('Page.navigate', { url: laH5Url + '?state=pending' })
  await waitFor(`document.readyState==="complete" && document.body.innerText.includes('实验室物资领用申请')`, 'P17 pending')
  await shot('p17-h5-pending')
  await run(`[...document.querySelectorAll('.h5-footer button')].find(b => b.textContent.trim()==='同意').click()`)
  await waitFor(`document.body.innerText.includes('同意该审批申请')`, 'P17 sheet')
  await shot('p17-h5-sheet')
  await run(`[...document.querySelectorAll('.h5-sheet-head button')].find(b => b.textContent.trim()==='取消').click()`)
  await c('Page.navigate', { url: laH5Url + '?state=rejected' })
  await waitFor(`document.body.innerText.includes('本单已驳回终止')`, 'P17 rejected')
  await shot('p17-h5-rejected')

  console.log('All 47 frontend screenshots captured successfully!')
} finally {
  socket?.close()
  child.kill()
  await delay(400)
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
