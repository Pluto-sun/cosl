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
  '/Users/alexander/work/Projects/cosl/docs/终版技术评审设计',
  path.resolve(root, '../../../docs/终版技术评审设计'),
].filter(Boolean)
const deliveryDir = deliveryDirCandidates.find(d => existsSync(path.join(d, 'openapi-3.0.json')))

// ---------------------------------------------------------------------------
// 1. OpenAPI 3.0.3 & SQL Schema Verification (V1.5 Read-Only when available)
// ---------------------------------------------------------------------------
if (deliveryDir) {
  const openapi = JSON.parse(await readFile(path.join(deliveryDir, 'openapi-3.0.json'), 'utf8'))
  const paths = Object.keys(openapi.paths)
  const opsCount = paths.reduce((n, p) => n + Object.keys(openapi.paths[p]).filter(k => ['get', 'post', 'put', 'delete', 'patch'].includes(k)).length, 0)
  assert.equal(openapi.openapi, '3.0.3', 'OpenAPI version must be 3.0.3')
  assert.equal(paths.length, 79, 'OpenAPI V1.5 must have exactly 79 paths (M4 P11/P13 removed)')
  assert.equal(opsCount, 84, 'OpenAPI V1.5 must have exactly 84 operations')
  assert.ok('code' in (openapi.components.schemas.RestErrorVo?.properties || {}), 'C-01: RestErrorVo must use code')
  assert.ok('pageNum' in (openapi.components.schemas.PageScoreSheet?.properties || {}), 'C-02: PageC must include pageNum')
  assert.equal('PageSignAuthRecord' in openapi.components.schemas, false, 'V1.5: PageSignAuthRecord must be removed')
  assert.equal(paths.some(p => /signatureTask|signatureAttempt|signatureAuthRecord|authCheck|authStart|authQuery|retrySign/.test(p)), false, 'V1.5: M4 Junziqian/P11/P13 paths must be removed')
  assert.ok('checkInState' in (openapi.components.schemas.MeetingPageVo?.properties || {}), 'C-04: MeetingPageVo must include checkInState')
  for (const field of ['rowKind', 'topicId', 'plannedCount', 'actualCount', 'progressText', 'topicState']) {
    assert.ok(field in (openapi.components.schemas.MeetingPageVo?.properties || {}), 'V1.3: MeetingPageVo must include ' + field)
  }
  for (const reqPath of [
    '/reviewInvitation/{invitationId}',
    '/reviewInvitation/{invitationId}/respond',
    '/reviewInvitation/{invitationId}/materials/{materialId}/preview',
    '/reviewWorkTask/{taskId}/sign',
    '/meeting/stageRecord',
    '/meetingCheckIn/{meetingId}',
    '/meetingCheckIn/{meetingId}/submit',
    '/meetingTopic',
    '/meetingTopic/{topicId}',
    '/meetingTopic/{topicId}/sessions',
    '/meetingTopic/{topicId}/append',
    '/meetingTopic/{topicId}/state',
    '/lightApproval/lowCodeForms',
    '/lightApproval/lowCodeForms/{formId}/fields',
    '/lightApproval/template/{pageNum}/{pageSize}',
    '/lightApproval/template/available',
    '/lightApproval/instance/{pageNum}/{pageSize}',
    '/lightApproval/instance/{instanceId}/approve',
    '/lightApproval/instance/{instanceId}/reject',
    '/lightApproval/instance/{instanceId}/withdraw',
    '/lightApproval/instance/{instanceId}/copyDraft',
  ]) {
    assert.ok(reqPath in openapi.paths, 'Missing required V1.5 path: ' + reqPath)
  }
  const signReqProps = openapi.paths['/reviewWorkTask/{taskId}/sign']?.post?.requestBody?.content?.['application/json']?.schema?.properties || {}
  for (const f of ['userSignatureId', 'signatureImageAttachmentId', 'confirmedDigest', 'version', 'requestId']) {
    assert.ok(f in signReqProps, 'V1.5: /reviewWorkTask/{taskId}/sign must include ' + f)
  }
  assert.ok('LowCodeFormSummaryVo' in openapi.components.schemas, 'V1.4: LowCodeFormSummaryVo must exist')
  assert.ok('LowCodeFormFieldVo' in openapi.components.schemas, 'V1.4: LowCodeFormFieldVo must exist')
  assert.ok('conditionEligible' in (openapi.components.schemas.LowCodeFormFieldVo?.properties || {}), 'V1.4: LowCodeFormFieldVo must include conditionEligible')
  assert.equal('formSchema' in (openapi.components.schemas.LightApprovalTemplateDraftDto?.properties || {}), false, 'V1.4: LightApprovalTemplateDraftDto must NOT contain formSchema')
  assert.ok('formId' in (openapi.components.schemas.LightApprovalTemplateDraftDto?.properties || {}), 'V1.4: LightApprovalTemplateDraftDto must include formId')
  assert.equal('formSchemaSnapshot' in (openapi.components.schemas.LightApprovalInstanceDetailVo?.properties || {}), false, 'V1.4: LightApprovalInstanceDetailVo must NOT contain formSchemaSnapshot')
  assert.ok('formDataId' in (openapi.components.schemas.LightApprovalInstanceDetailVo?.properties || {}), 'V1.4: LightApprovalInstanceDetailVo must include formDataId')
  const sqlText = await readFile(path.join(deliveryDir, '03-数据库建表与回滚脚本.sql'), 'utf8')
  assert.ok(sqlText.includes('CREATE TABLE `sys_meeting_topic`'), 'DDL must define sys_meeting_topic')
  assert.ok(sqlText.includes("'owp_meeting_topic_state'"), 'DDL must include owp_meeting_topic_state')
  assert.ok(sqlText.includes("'owp_score_file_sign_state'"), 'DDL V1.5 must include owp_score_file_sign_state')
  assert.equal(sqlText.includes("'owp_signature_state'") || sqlText.includes("'owp_archive_state'") || sqlText.includes("'owp_sign_auth_state'"), false, 'DDL V1.5 must remove legacy Junziqian dicts')
  assert.ok(sqlText.includes('`form_data_id`'), 'DDL V1.4 must include form_data_id')
  assert.ok(sqlText.includes('uk_la_inst_form_data'), 'DDL V1.4 must include uk_la_inst_form_data')
  console.log('[PASS] OpenAPI 3.0.3 & DDL V1.5 contract check: paths =', paths.length, 'ops =', opsCount)
} else {
  console.log('[SKIP] OpenAPI/SQL file check skipped (no deliveryDir found)')
}

// 1.5 Built HTML Zero-CDN & Zero-Junziqian/P11/P13 Residue Static Audit
for (const fname of [
  'COSL-业务协同管理-PC端全模块-终版评审.html',
  'COSL-海能Work专家评分H5-终版评审.html',
  'COSL-海能Work会议签到H5-终版评审.html',
]) {
  const html = await readFile(path.join(htmlDir, fname), 'utf8')
  assert.equal(/https?:\/\/(?:cdn|unpkg|jsdelivr|cdnjs|fonts\.googleapis)/i.test(html), false, fname + ' must have zero external CDN')
  assert.ok(html.includes("connect-src 'none'"), fname + " must enforce CSP connect-src 'none'")
  for (const forbidden of ['君子签', '运营商三要素', 'signatureAuthRecord', 'signatureTask', '实名认证记录']) {
    assert.equal(html.includes(forbidden), false, `${fname} must NOT contain legacy token: ${forbidden}`)
  }
}
console.log('[PASS] Built offline HTML static audit passed (0 CDN, 0 Junziqian/P11/P13 residue)')

// ---------------------------------------------------------------------------
// 2. Domain Logic & Contract Unit Tests (M1-M5 + C-01/C-02/C-04)
// ---------------------------------------------------------------------------
const { runTrial, seed } = await import('./src/rules.js')
const { cAxios, resetAllDemos } = await import('./src/mock-transport.js')
const { startReview, openLaunch, completeLaunchExpert, resetLaunch } = await import('./src/launch-demo.js')
const { buildSceneTask, freeze, advance } = await import('./src/p07-review.js')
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
// C-04 & V1.5: Verify MeetingPageVo rowKind / progressText / checkInState (STAGE OPEN, REVIEW OPEN, NORMAL TOPIC)
const stageRow = p08Page.results.find(r => r.id === 802 && r.type === 'STAGE')
const reviewRow = p08Page.results.find(r => r.id === 803)
const topicRow = p08Page.results.find(r => r.rowKind === 'TOPIC' && r.id === 5001)
assert.equal(stageRow.rowKind, 'MEETING', 'V1.5: STAGE row must be single MEETING')
assert.equal(stageRow.checkInState, 'OPEN', 'V1.5: active STAGE meeting 802 checkInState must be OPEN (not null)')
assert.equal(reviewRow.rowKind, 'MEETING', 'V1.3: REVIEW row must be single MEETING')
assert.equal(reviewRow.checkInState, 'OPEN', 'C-04: REVIEW meeting 803 checkInState must be OPEN')
// V1.5 STAGE meeting create via POST /meeting/stageRecord
const createdStage = await cAxios('/meeting/stageRecord', 'POST', {
  bizType: 'RESEARCH',
  bizId: 101,
  bizTitle: '耐高温钻井液配方研发',
  stageCode: 'MID_CHECK',
  stageName: '中期检查阶段',
  title: '耐高温钻井液项目中期阶段会',
  startAt: '2026-12-20 09:30:00',
  endAt: '2026-12-20 11:30:00',
  roomNo: '研发楼401会议室',
  roleCodes: ['PROJECT_MGR', 'TECH_LEAD'],
  attendeeUserIds: [204],
  requestId: 'v15-stage-1',
})
assert.equal(createdStage.state, 'PLANNED', 'V1.5: POST /meeting/stageRecord must create PLANNED stage meeting')
assert.ok(createdStage.attendeeCount >= 3, 'V1.5: stageRecord must expand roleCodes + attendeeUserIds')
assert.equal(topicRow.progressText, '3/2', 'V1.3: seeded topic 5001 must have progressText 3/2')
assert.equal(topicRow.topicState, 1, 'V1.3: seeded topic 5001 must be ACTIVE (1)')
const fullPlanTopic = p08Page.results.find(r => r.rowKind === 'TOPIC' && r.id === 5002)
assert.equal(fullPlanTopic.progressText, '3/3', 'V1.3: seeded topic 5002 must have progressText 3/3')
assert.equal(fullPlanTopic.topicState, 1, 'V1.3: reaching plannedCount 3/3 must NOT auto-end topic')

// AC-13 Unit Tests: Normal Meeting Topic + Sub-Sessions lifecycle, rollback, append, isolation & manual end
await assert.rejects(
  () => cAxios('/meetingTopic', 'POST', { title: '违规含默认人主题', plannedCount: 2, attendeeUserIds: [201], requestId: 'ac13-bad-1' }),
  /严禁设置默认参会人/,
  'AC-13: topic creation must reject default attendees',
)
const createdTopic = await cAxios('/meetingTopic', 'POST', {
  title: 'AC13单测普通会主题',
  plannedCount: 3,
  bizType: 'RESEARCH',
  bizId: 101,
  bizTitle: '耐高温钻井液配方研发',
  requestId: 'ac13-create-1',
})
assert.equal(createdTopic.progressText, '3/0')
assert.equal(createdTopic.state, 1)
const s1 = await cAxios(`/meetingTopic/${createdTopic.id}/sessions`, 'POST', {
  title: '第1次子会议',
  startAt: '2026-12-20 09:00:00',
  endAt: '2026-12-20 11:00:00',
  roomNo: '研发楼301',
  attendeeUserIds: [201, 202],
  appendExtra: false,
  topicVersion: createdTopic.version,
  requestId: 'ac13-s1',
})
assert.equal(s1.sessionNo, 1)
assert.equal(s1.progressText, '3/0', 'AC-13: PLANNED sub-session must NOT count in actualCount')
const s2 = await cAxios(`/meetingTopic/${createdTopic.id}/sessions`, 'POST', {
  title: '第2次子会议',
  startAt: '2026-12-21 09:00:00',
  endAt: '2026-12-21 11:00:00',
  roomNo: '研发楼302',
  attendeeUserIds: [203, 204],
  appendExtra: false,
  topicVersion: s1.topicVersion,
  requestId: 'ac13-s2',
})
assert.equal(s2.sessionNo, 2)
// Start s1 -> 3/1, End s1 -> 3/1, Start s2 -> 3/2
const st1Start = await cAxios(`/meeting/${s1.meetingId}/state`, 'POST', { action: 'START', version: 1, requestId: 'ac13-st1-start' })
assert.equal(st1Start.topicProgressText, '3/1')
const st2Start = await cAxios(`/meeting/${s2.meetingId}/state`, 'POST', { action: 'START', version: 1, requestId: 'ac13-st2-start' })
assert.equal(st2Start.topicProgressText, '3/2')
// Independent check-in & minutes isolation between s1 and s2
await cAxios(`/meeting/${s1.meetingId}/content`, 'POST', { sourceType: 1, text: '第1次会议纪要正文', requestId: 'ac13-min-c1' })
const g1 = await cAxios(`/meeting/${s1.meetingId}/minutes/generate`, 'POST', { contentId: 1, requestId: 'ac13-min-g1' })
await cAxios(`/meeting/${s1.meetingId}/minutes/confirm`, 'POST', { jobId: g1.id, confirmedText: '第1次确认纪要', version: g1.version, requestId: 'ac13-min-ok1' })
await cAxios(`/meeting/${s2.meetingId}/checkIn/open`, 'POST', { requestId: 'ac13-ci-open-s2', reopen: false })
await cAxios(`/meetingCheckIn/${s2.meetingId}/submit`, 'POST', { requestId: 'ac13-ci-sub-203', userId: 203 })
const s1Detail = await cAxios(`/meeting/${s1.meetingId}`, 'GET')
const s2Detail = await cAxios(`/meeting/${s2.meetingId}`, 'GET')
assert.deepEqual(s1Detail.attendeeIds, [201, 202], 'AC-13: s1 attendees isolated')
assert.deepEqual(s2Detail.attendeeIds, [203, 204], 'AC-13: s2 attendees isolated')
assert.equal(s1Detail.minutes.length, 1, 'AC-13: s1 has 1 minutes')
assert.equal(s2Detail.minutes.length, 0, 'AC-13: s2 minutes isolated from s1')
assert.equal(s1Detail.checkInStatus.checkInState, 'NOT_STARTED', 'AC-13: s1 check-in isolated from s2')
assert.equal(s2Detail.checkInStatus.summary.signedCount, 1, 'AC-13: s2 check-in has 1 signed')
// Cancel s2 -> check-in auto-closed & actualCount drops 3/2 -> 3/1
const st2Cancel = await cAxios(`/meeting/${s2.meetingId}/state`, 'POST', { action: 'CANCEL', version: s2Detail.version, requestId: 'ac13-st2-cancel' })
assert.equal(st2Cancel.topicProgressText, '3/1', 'AC-13: cancelling RUNNING session must decrement actualCount 3/2 -> 3/1')
const s2AfterCancel = await cAxios(`/meeting/${s2.meetingId}`, 'GET')
assert.equal(s2AfterCancel.checkInStatus.checkInState, 'CLOSED', 'AC-13: cancelling session auto-closes check-in')
// Standalone append (no reason) -> plannedCount 3 -> 4; appendExtra session -> plannedCount 4 -> 5
const appPlan = await cAxios(`/meetingTopic/${createdTopic.id}/append`, 'POST', { version: s2.topicVersion, requestId: 'ac13-app-1' })
assert.equal(appPlan.plannedCount, 4)
assert.equal(appPlan.progressText, '4/1')
const s3Extra = await cAxios(`/meetingTopic/${createdTopic.id}/sessions`, 'POST', {
  title: '第3次追加会议',
  startAt: '2026-12-22 09:00:00',
  endAt: '2026-12-22 11:00:00',
  roomNo: '研发楼306',
  attendeeUserIds: [205],
  appendExtra: true,
  topicVersion: appPlan.version,
  requestId: 'ac13-s3-extra',
})
assert.equal(s3Extra.isExtra, 1)
assert.equal(s3Extra.plannedCount, 5)
assert.equal(s3Extra.progressText, '5/1')
// Manual end topic (even when actualCount < plannedCount) with forceCloseActiveSessions
const endedTopic = await cAxios(`/meetingTopic/${createdTopic.id}/state`, 'POST', {
  targetState: 2,
  forceCloseActiveSessions: true,
  version: s3Extra.topicVersion,
  requestId: 'ac13-end-topic',
})
assert.equal(endedTopic.state, 2)
await assert.rejects(
  () => cAxios(`/meetingTopic/${createdTopic.id}/sessions`, 'POST', {
    title: '结束后禁止新增',
    startAt: '2026-12-23 09:00:00',
    endAt: '2026-12-23 11:00:00',
    appendExtra: true,
    topicVersion: endedTopic.version,
    requestId: 'ac13-after-end',
  }),
  /禁止继续添加或追加子会议/,
  'AC-13: ended topic must forbid adding or appending sessions',
)
console.log('[PASS] AC-13 unit tests passed (create topic, add/start/end/cancel rollback, append, isolation, manual end)')
// V1.5: verify /sys/userSignature & material preview mock endpoints
const sigList = await cAxios('/sys/userSignature', 'GET', { userId: 203 })
assert.ok(Array.isArray(sigList) && sigList.length >= 2, 'V1.5: GET /sys/userSignature must return saved user signatures')
const matPrev = await cAxios('/reviewInvitation/180000000009001/materials/9001/preview', 'GET')
assert.equal(matPrev.mockPreview, true, 'V1.5: material preview test API must return mockPreview=true')
assert.ok(matPrev.previewUrl.includes('9001'), 'V1.5: material preview test API must return previewUrl')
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

// Verify P06 pre-conclusion score hiding & V1.5 P07 3-step state machine
const scoringDetail = await cAxios('/reviewRound/3001', 'GET', { role: 'manager' })
assert.equal(scoringDetail.permissions.canSeeScores, false)
assert.equal(scoringDetail.people[0].score, undefined)
assert.throws(() => advance(buildSceneTask('invite_pending'), 'declineInvite', '   '), /拒绝原因/, 'AC-06: decline must require non-empty reason')
const decTask = advance(buildSceneTask('invite_pending'), 'declineInvite', '与现场作业冲突')
assert.equal(decTask.inviteState, 'DECLINED')
const accTask = advance(buildSceneTask('invite_pending'), 'acceptInvite')
assert.equal(accTask.inviteState, 'ACCEPTED')
const checkedTask = advance(accTask, 'checkIn')
assert.equal(checkedTask.checkedIn, true)
assert.equal(checkedTask.phase, 'DRAFT')

// Verify P05/P07 non-signed flow & internal handwritten sign flow
resetLaunch()
const rnd = startReview({
  bizId: 80001, bizType: 'RESEARCH', stageCode: 'INIT',
  sheetVersionId: 100102, ruleVersionId: 200102, signatureRequired: false,
  expertIds: [201, 202, 203], materialAttachmentIds: [9001],
  meeting: { title: '免签演示评审会', startAt: '2026-12-20 09:00:00', endAt: '2026-12-20 10:30:00', roomNo: 'A-101' },
  requestId: 'req-nosign-1',
}, db)
const opened = openLaunch([201, 202, 203], null)
const t1 = freeze(opened.sheet, buildSceneTask('scoring_nosign', opened), { scores: { VALUE: 25, TECH: 35, PLAN: 25, BUDGET: 15 }, opinion: '通过', decision: 'PASS' })
assert.equal(advance(t1, 'pdfReady', false).phase, 'NOSIGN_DONE')
const tSign = advance(freeze(opened.sheet, buildSceneTask('scoring_sign', opened), { scores: { VALUE: 0, TECH: 35, PLAN: 25, BUDGET: 15 }, opinion: '0分合法校验通过', decision: 'PASS' }), 'pdfReady', true)
assert.equal(tSign.phase, 'READY')
const tEmbed = advance(tSign, 'submitHandSign', { id: 160000000000001, signatureName: '周宁', signatureData: 'data:image/png;base64,AAA', attachmentId: 190000000000088 })
assert.equal(tEmbed.phase, 'EMBEDDING')
assert.equal(advance(tEmbed, 'archiveReady').phase, 'ARCHIVED')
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

// Verify M5 V1.4 REST API unit flow (lowCodeForms + strict conditionEligible + zero-snapshot + two-step formDataId + withdraw)
assert.equal(JSON.stringify(laStore.templates).includes('DEPT_HEAD'), false, 'M5 templates must NOT contain DEPT_HEAD')
assert.equal(JSON.stringify(laStore.templates).includes('部门主管'), false, 'M5 templates must NOT contain 部门主管')
assert.equal(JSON.stringify(laStore.instances).includes('部门主管'), false, 'M5 instances must NOT contain 部门主管')
assert.equal(laStore.templates.some(t => 'formSchema' in t), false, 'V1.4: templates must NOT store formSchema')
assert.equal(laStore.instances.some(i => 'frozenFormSchema' in i || 'formSchemaSnapshot' in i || 'formValues' in i || 'formData' in i), false, 'V1.4: instances must NOT store schema/data snapshots')
const lowCodeList = await cAxios('/lightApproval/lowCodeForms', 'GET')
assert.ok(lowCodeList.length >= 4 && lowCodeList.some(f => f.formId === 'LC_FORM_LAB_001' && 'boundByFlow' in f), 'V1.4: GET /lightApproval/lowCodeForms returns published forms')
const labFieldsRes = await cAxios('/lightApproval/lowCodeForms/LC_FORM_LAB_001/fields', 'GET')
const eligibleKeys = labFieldsRes.fields.filter(f => f.conditionEligible).map(f => f.key)
assert.deepEqual(eligibleKeys, ['amount', 'urgency'], 'V1.4: conditionEligible must ONLY be true for required number/select fields')
const compiledT1 = compileToBpmnPreview(laStore.templates[0])
assert.equal(JSON.stringify(compiledT1).includes('deptHeadResolver'), false, 'M5 BPMN compile preview must NOT reference deptHeadResolver')
assert.equal(compiledT1.formId, 'LC_FORM_LAB_001')
const prevInst = await cAxios('/lightApproval/instance/AP-20261209-001', 'GET')
assert.equal(prevInst.templateVersion, 2)
assert.equal(prevInst.formId, 'LC_FORM_LAB_001')
assert.equal(prevInst.formDataId, 'LC_DATA_20261209_0001')
assert.ok(Array.isArray(prevInst.formFields) && prevInst.formFields.length > 0 && prevInst.formData.amount === 8600)
assert.equal(prevInst.status, 'IN_PROGRESS')
assert.equal(prevInst.permissions.canApprove, true)
const pathHigh = await cAxios('/lightApproval/instance/previewPath', 'POST', { templateId: 'TPL-1001', formData: { amount: 8000 } })
assert.ok(pathHigh.steps.some(s => s.title.includes('会签')))
const pathLow = await cAxios('/lightApproval/instance/previewPath', 'POST', { templateId: 'TPL-1001', formData: { amount: 2000 } })
assert.equal(pathLow.steps.some(s => s.title.includes('会签')), false)
laStore.currentUserId = 'u_li'
const beforeCount = laStore.instances.length
await assert.rejects(
  () => cAxios('/lowCode/formData/LC_FORM_LAB_001', 'POST', { simulateFailure: true, formData: { amount: 3200 } }),
  /保存失败/,
  'V1.4: zero-code form save failure must block flow launch',
)
await assert.rejects(
  () => cAxios('/lightApproval/instance', 'POST', { templateId: 'TPL-1001', formId: 'LC_FORM_LAB_001' }),
  /formDataId/,
  'V1.4: cannot launch light approval without valid formDataId',
)
assert.equal(laStore.instances.length, beforeCount, 'V1.4: no orphan instance created on failed zero-code save')
const savedForm = await cAxios('/lowCode/formData/LC_FORM_LAB_001', 'POST', {
  formData: { itemName: '测试备件', dept: '工程技术研究院', amount: 3200, urgency: '常规领用', needDate: '2026-12-20', reason: '单测撤回验证', files: [] },
})
assert.ok(savedForm.formDataId.startsWith('LC_DATA_'))
const launched = await cAxios('/lightApproval/instance', 'POST', {
  templateId: 'TPL-1001',
  formId: 'LC_FORM_LAB_001',
  formDataId: savedForm.formDataId,
  conditionValues: { amount: 3200, urgency: '常规领用' },
})
assert.equal(launched.status, 'IN_PROGRESS')
assert.equal(launched.formId, 'LC_FORM_LAB_001')
assert.equal(launched.formDataId, savedForm.formDataId)
assert.equal('formData' in launched, false, 'V1.4: instance record must not store formData snapshot')
const copyDraft = await cAxios('/lightApproval/instance/AP-20261208-003/copyDraft', 'GET')
assert.equal(copyDraft.sourceFormDataId, 'LC_DATA_20261207_0003')
assert.equal(copyDraft.prefillFormData.amount, 3480)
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

  // Verify no custom .la-shell / .la-tab-pills and NO P11/P13/签章管理 menus exist
  const hasCustomLaShell = await run(`Boolean(document.querySelector('.la-shell') || document.querySelector('.la-tab-pills'))`)
  assert.equal(hasCustomLaShell, false, 'PC all-in-one must NOT contain custom .la-shell or .la-tab-pills')
  const sidebarText = await run(`document.querySelector('.p08-side')?.innerText || ''`)
  assert.equal(sidebarText.includes('签章管理') || sidebarText.includes('认证记录') || sidebarText.includes('签署记录'), false, 'V1.5: PC sidebar must NOT contain 签章管理/认证记录/签署记录')

  // M2: P04 + P06
  await run(`clickTab('评审规则管理')`)
  await waitFor(`!!row('过半通过且平均总分大于 80')`, 'P04 tab')
  await run(`clickTab('统一评审查询')`)
  await waitFor(`!!row('耐高温钻井液配方研发') && !!row('免签')`, 'P06 tab')
  await run(`btn('查看', row('耐高温钻井液配方研发')).click()`)
  await waitFor(`document.body.innerText.includes('结论出具前仅展示任务进度，不公开个人分数与评审意见')`, 'P06 pre-conclusion hides scores')
  await run(`btn('取消').click()`)
  await waitFor(`!document.querySelector('.p06-detail .el-descriptions')`, 'close P06 detail')

  // M3: P08 Topic/Sub-Session AC-13 E2E + REVIEW/STAGE zero-regression check
  await run(`clickTab('会议管理')`)
  await waitFor(`!!row('耐高温钻井液配方工艺讨论会') && row('耐高温钻井液配方工艺讨论会').textContent.includes('3/2') && !!row('耐高温钻井液配方研发立项评审会')`, 'P08 tab with topic progress and review checkInState')
  // Check 1440px horizontal overflow = 0 on P08 table
  await c('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })
  await delay(150)
  const p08NoOverflow = await run(`(() => { const bw = document.querySelector('.p08-sheet .el-table__body-wrapper .el-scrollbar__wrap'); return !bw || bw.scrollWidth <= bw.clientWidth + 2; })()`)
  assert.equal(p08NoOverflow, true, 'P08 table must have no horizontal scrollbar at 1440px')
  await c('Emulation.setDeviceMetricsOverride', { width: 1680, height: 1050, deviceScaleFactor: 1, mobile: false })

  // AC-13 E2E Step 1: Create new normal meeting topic (plannedCount=3, NO default attendees)
  await run(`btn('新建普通会议主题').click()`)
  await waitFor(`!![...document.querySelectorAll('.el-dialog')].find(d => d.offsetWidth && d.innerText.includes('新建普通会议主题'))`, 'P08 create topic modal open')
  const hasDefaultAttendeeField = await run(`(() => { const d = [...document.querySelectorAll('.el-dialog')].reverse().find(x => x.offsetWidth && x.innerText.includes('新建普通会议主题')); return d.innerText.includes('默认参会人') && !!d.querySelector('[placeholder*="默认参会人"]'); })()`)
  assert.equal(hasDefaultAttendeeField, false, 'AC-13 E2E: Create Topic modal must NOT have default attendee field')
  await run(`(() => {
    const d = [...document.querySelectorAll('.el-dialog')].reverse().find(x => x.offsetWidth && x.innerText.includes('新建普通会议主题'));
    const titleInp = d.querySelector('input[placeholder*="主题名称"]');
    titleInp.value = 'AC13压裂液协同研讨主题';
    titleInp.dispatchEvent(new Event('input', { bubbles: true }));
    titleInp.dispatchEvent(new Event('blur', { bubbles: true }));
    const numInp = d.querySelector('.el-input-number input');
    numInp.value = '3';
    numInp.dispatchEvent(new Event('input', { bubbles: true }));
    numInp.dispatchEvent(new Event('change', { bubbles: true }));
  })()`)
  await delay(150)
  await run(`(() => { const d = [...document.querySelectorAll('.el-dialog')].reverse().find(x => x.offsetWidth && x.innerText.includes('新建普通会议主题')); btn('保存', d).click(); })()`)
  await waitFor(`!!row('AC13压裂液协同研讨主题') && row('AC13压裂液协同研讨主题').textContent.includes('3/0')`, 'AC-13 E2E: new topic appears with 3/0 progress')

  // AC-13 E2E Step 2: Open topic detail -> add 2 sub-sessions -> start/end/cancel verify 3/1 -> 3/2 -> 3/1
  await run(`btn('查看详情', row('AC13压裂液协同研讨主题')).click()`)
  await waitFor(`document.body.innerText.includes('普通会议主题详情') && document.body.innerText.includes('开会进度 3/0')`, 'AC-13 E2E: topic detail open')

  const addSessionViaUi = async (btnText, modalTitle, sessTitle, attendeeName) => {
    await run(`btn('${btnText}', document.querySelector('.p09-topic-shell')).click()`)
    await waitFor(`!![...document.querySelectorAll('.el-dialog')].reverse().find(x => x.offsetWidth && x.querySelector('.el-dialog__title')?.textContent.includes('${modalTitle}'))`, 'open ' + modalTitle)
    await run(`(() => {
      const d = [...document.querySelectorAll('.el-dialog')].reverse().find(x => x.offsetWidth && x.querySelector('.el-dialog__title')?.textContent.includes('${modalTitle}'));
      const inp = d.querySelector('input[placeholder*="子会议名称"]');
      inp.value = '${sessTitle}';
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      const sel = d.querySelector('.el-select__wrapper') || d.querySelector('.el-select');
      sel.click();
    })()`)
    await waitFor(`[...document.querySelectorAll('.el-select-dropdown__item')].some(i => i.offsetParent && i.textContent.includes('${attendeeName}'))`, 'attendee dropdown ' + attendeeName)
    await run(`[...document.querySelectorAll('.el-select-dropdown__item')].find(i => i.offsetParent && i.textContent.includes('${attendeeName}')).click()`)
    await delay(100)
    await run(`(() => {
      const d = [...document.querySelectorAll('.el-dialog')].reverse().find(x => x.offsetWidth && x.querySelector('.el-dialog__title')?.textContent.includes('${modalTitle}'));
      [...d.querySelectorAll('button')].find(b => b.textContent.includes('确认添加') || b.textContent.includes('确认追加')).click();
    })()`)
    await waitFor(`document.body.innerText.includes('${sessTitle}')`, 'session created ' + sessTitle)
  }

  await addSessionViaUi('添加子会议', '添加子会议', '第1次压裂液指标会', '李研')
  await addSessionViaUi('添加子会议', '添加子会议', '第2次压裂液试验会', '陈工')

  // Start session 1 -> 3/1, End session 1 -> 3/1, Start session 2 -> 3/2
  const clickSessionAction = async (sessName, actLabel) => {
    await run(`(() => {
      const r = [...document.querySelectorAll('.p09-topic-shell .el-table__body tr')].find(tr => tr.textContent.includes('${sessName}'));
      [...r.querySelectorAll('button')].find(b => b.textContent.trim() === '${actLabel}').click();
    })()`)
    await waitFor(`!!document.querySelector('.el-message-box__btns .el-button--primary')`, 'confirm box for ' + actLabel)
    await run(`document.querySelector('.el-message-box__btns .el-button--primary').click()`)
    await delay(250)
  }

  await clickSessionAction('第1次压裂液指标会', '开始会议')
  await waitFor(`document.body.innerText.includes('开会进度 3/1')`, 'AC-13 E2E: progress 3/1 after start s1')
  await clickSessionAction('第1次压裂液指标会', '结束会议')
  await waitFor(`document.body.innerText.includes('开会进度 3/1')`, 'AC-13 E2E: progress stays 3/1 after end s1')
  await clickSessionAction('第2次压裂液试验会', '开始会议')
  await waitFor(`document.body.innerText.includes('开会进度 3/2')`, 'AC-13 E2E: progress 3/2 after start s2')
  await clickSessionAction('第2次压裂液试验会', '取消场次')
  await waitFor(`document.body.innerText.includes('开会进度 3/1')`, 'AC-13 E2E: progress rolls back 3/2 -> 3/1 after cancel s2')

  // AC-13 E2E Step 3: Append extra meeting (no reason) -> plannedCount 3 -> 4 (4/1)
  await addSessionViaUi('追加一次会议', '追加一次会议', '第3次追加复盘会', '周宁')
  await waitFor(`document.body.innerText.includes('开会进度 4/1') && document.body.innerText.includes('含追加会议')`, 'AC-13 E2E: append increments plannedCount 3 -> 4')

  // AC-13 E2E Step 4: Drill down into sub-session 1 & sub-session 3 to verify breadcrumb & isolation (attendees, check-in, minutes)
  await run(`(() => {
    const r = [...document.querySelectorAll('.p09-topic-shell .el-table__body tr')].find(tr => tr.textContent.includes('第1次压裂液指标会'));
    [...r.querySelectorAll('button')].find(b => b.textContent.trim() === '场次详情').click();
  })()`)
  await waitFor(`document.body.innerText.includes('AC13压裂液协同研讨主题') && document.body.innerText.includes('第 1 次：第1次压裂液指标会') && document.body.innerText.includes('李研')`, 'AC-13 E2E: s1 workbench & breadcrumb')
  await run(`(() => {
    const ta = document.querySelector('.p09-detail textarea[aria-label="会议文本"]');
    ta.value = '第1次压裂液指标会独立纪要内容';
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  })()`)
  await delay(100)
  await run(`btn('生成纪要').click()`)
  await waitFor(`!!btn('确认生成正式纪要')`, 'AC-13 E2E: s1 draft generated')
  await run(`btn('确认生成正式纪要').click()`)
  await waitFor(`document.body.innerText.includes('第1次压裂液指标会纪要 V1')`, 'AC-13 E2E: s1 minutes confirmed')
  await run(`btn('← 返回主题详情').click()`)
  await waitFor(`document.body.innerText.includes('子会议清单') && document.body.innerText.includes('纪要 1')`, 'AC-13 E2E: back to topic detail shows s1 minutes=1')

  await run(`(() => {
    const r = [...document.querySelectorAll('.p09-topic-shell .el-table__body tr')].find(tr => tr.textContent.includes('第3次追加复盘会'));
    [...r.querySelectorAll('button')].find(b => b.textContent.trim() === '场次详情').click();
  })()`)
  await waitFor(`document.body.innerText.includes('第 3 次：第3次追加复盘会') && document.body.innerText.includes('周宁') && document.body.innerText.includes('暂无本场纪要版本')`, 'AC-13 E2E: s3 completely isolated from s1')
  await run(`btn('发起签到').click()`)
  await waitFor(`document.body.innerText.includes('催签未签人（1）')`, 'AC-13 E2E: s3 independent check-in opened')
  await run(`btn('← 返回主题详情').click()`)
  await waitFor(`document.body.innerText.includes('子会议清单')`, 'AC-13 E2E: back to topic detail')

  // AC-13 E2E Step 5: Manually end topic -> hides Add/Append buttons
  await run(`btn('结束主题', document.querySelector('.p09-topic-shell')).click()`)
  await waitFor(`!!document.querySelector('.el-message-box__btns .el-button--primary')`, 'confirm end topic')
  await run(`document.querySelector('.el-message-box__btns .el-button--primary').click()`)
  await waitFor(`document.body.innerText.includes('已禁止继续添加或追加子会议') && !btn('添加子会议', document.querySelector('.p09-topic-shell')) && !btn('追加一次会议', document.querySelector('.p09-topic-shell'))`, 'AC-13 E2E: manual end disables add/append')
  await run(`btn('关闭', document.querySelector('.p09-topic-shell')).click()`)
  await waitFor(`!document.querySelector('.p09-topic-shell')`, 'close topic detail')

  // Verify pre-seeded 3/3 topic (油化产品中试生产周例会) is still ACTIVE (NOT auto-ended)
  await waitFor(`!!row('油化产品中试生产周例会') && row('油化产品中试生产周例会').textContent.includes('3/3') && row('油化产品中试生产周例会').textContent.includes('进行中')`, 'AC-13 E2E: 3/3 topic stays ACTIVE')

  // Regression check: REVIEW meeting (803) checkIn + openScoring + remind
  await run(`btn('查看', row('耐高温钻井液配方研发立项评审会')).click()`)
  await waitFor(`document.body.innerText.includes('参会与签到') && document.body.innerText.includes('催签未签人')`, 'P09 review detail')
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

  // V1.5 STAGE meeting check: P08 shows checkInState (签到中) and P09 opens check-in console & text/imported minutes
  await waitFor(`!!row('海上油田绿色解堵技术阶段总结会') && row('海上油田绿色解堵技术阶段总结会').textContent.includes('签到中')`, 'V1.5: P08 STAGE meeting must display checkInState 签到中')
  await run(`btn('查看', row('海上油田绿色解堵技术阶段总结会')).click()`)
  await waitFor(`document.body.innerText.includes('参会与签到') && document.body.innerText.includes('催签未签人') && document.body.innerText.includes('模拟 P10 H5 签到') && document.body.innerText.includes('文本纪要')`, 'V1.5: P09 STAGE meeting detail must show check-in console & text/imported minutes')
  await run(`btn('取消').click()`)
  await waitFor(`!document.querySelector('.p09-detail .el-descriptions')`, 'close P09 stage detail')

  // M1 & P05
  await run(`clickTab('立项评审发起')`)
  await waitFor(`!!btn('发起评审会')`, 'P05 tab')
  await run(`clickTab('流程定义管理')`)
  await waitFor(`document.body.innerText.includes('owp_research_init_v1')`, 'P01/P02 flow tab')

  // M5 V1.4 (Integrated in Total PC): P14 -> P15 -> P16
  await run(`clickTab('审批模板管理')`)
  await waitFor(`!!row('实验室物资领用申请') && document.body.innerText.includes('LC_FORM_LAB_001') && !!btn('新建审批模板')`, 'M5 P14 template list')
  // Verify create flow Step 2: clicking a form shows only its field list and NO render preview block
  await run(`btn('新建审批模板').click()`)
  await waitFor(`document.body.innerText.includes('基础设置') && document.body.innerText.includes('绑定零代码表单')`, 'M5 P14 create designer open')
  await run(`[...document.querySelectorAll('.td-steps button')].find(b => b.textContent.includes('绑定零代码表单')).click()`)
  await waitFor(`document.body.innerText.includes('客户零代码平台 · 已发布表单')`, 'M5 P14 create Step 2')
  await run(`[...document.querySelectorAll('.lcb-form-item')].find(el => el.textContent.includes('部门常规事项报备单')).click()`)
  await waitFor(`document.body.innerText.includes('LC_FORM_NOTICE_005') && document.body.innerText.includes('表单字段清单') && document.querySelectorAll('.lcb-field-table tbody tr').length >= 3`, 'M5 P14 create Step 2 field list shown on click')
  assert.equal(await run(`Boolean(document.querySelector('.lcb-visual-preview') || document.body.innerText.includes('零代码表单渲染预览'))`), false, 'M5 P14 create Step 2 must NOT render 零代码表单渲染预览')
  await run(`[...document.querySelectorAll('.td-left button')].find(b => b.textContent.includes('返回列表')).click()`)
  await waitFor(`!!row('实验室物资领用申请')`, 'M5 P14 back to template list')
  // Edit existing template: Step 2 field list only (no drag-and-drop designer, no render preview)
  await run(`btn('设计编辑', row('实验室物资领用申请')).click()`)
  await waitFor(`document.body.innerText.includes('客户零代码平台 · 已发布表单') && document.body.innerText.includes('不存储表单结构快照') && document.body.innerText.includes('表单字段清单') && document.body.innerText.includes('可用于条件分支（必填金额/单选）')`, 'M5 P14 Step 2 low-code form binder')
  assert.equal(await run(`Boolean(document.querySelector('.fd-pill') || document.body.innerText.includes('基础控件库'))`), false, 'M5 P14 Step 2 must NOT have drag-and-drop designer')
  assert.equal(await run(`Boolean(document.querySelector('.lcb-visual-preview') || document.body.innerText.includes('零代码表单渲染预览'))`), false, 'M5 P14 Step 2 must NOT render 零代码表单渲染预览')
  assert.ok(await run(`document.querySelectorAll('.lcb-field-table tbody tr').length >= 5 && document.querySelector('.lcb-field-table').innerText.includes('预估金额')`), 'M5 P14 Step 2 must display selected form field list')
  await run(`[...document.querySelectorAll('.td-steps button')].find(b => b.textContent.includes('流程设计')).click()`)
  await waitFor(`document.body.innerText.includes('大额领用（≥ 5000 元）')`, 'M5 P14 Step 3 flow tree')
  // Verify condition branch dropdown strictly filters required number/select fields
  await run(`document.querySelector('.ft-card-cond').click()`)
  await waitFor(`document.body.innerText.includes('条件分支设置')`, 'M5 P14 condition drawer open')
  await run(`(() => { const sel = document.querySelector('.el-drawer .el-select'); (sel.querySelector('.el-select__wrapper') || sel).click(); })()`)
  await waitFor(`[...document.querySelectorAll('.el-select-dropdown__item')].some(i => i.offsetParent && i.textContent.includes('预估金额'))`, 'M5 P14 cond options open')
  const m5CondOpts = await run(`[...document.querySelectorAll('.el-select-dropdown__item')].filter(i => i.offsetParent).map(i => i.textContent.trim())`)
  assert.deepEqual(m5CondOpts, ['预估金额（必填金额/数字）', '紧急程度（必填单选）'], 'M5 P14 condition fields must STRICTLY be required number/select only')
  await run(`document.querySelector('.el-drawer__close-btn')?.click()`)
  await delay(200)
  // Verify condition branch deletion (add 3rd branch -> delete single branch; insert ROUTE -> delete whole ROUTE preserves downstream CC)
  await run(`document.querySelector('.ft-add-branch-btn').click()`)
  await waitFor(`document.querySelectorAll('.ft-branch-col').length === 3`, 'M5 P14 add 3rd branch')
  await run(`document.querySelectorAll('.ft-del-branch')[1].click()`)
  await waitFor(`document.querySelectorAll('.ft-branch-col').length === 2`, 'M5 P14 delete single branch')
  await run(`document.querySelector('[aria-label="在发起人后添加节点"]').click()`)
  await waitFor(`[...document.querySelectorAll('.ft-add-menu button')].some(b => b.offsetParent && b.textContent.includes('条件分支'))`, 'M5 P14 add ROUTE menu')
  await run(`[...document.querySelectorAll('.ft-add-menu button')].find(b => b.offsetParent && b.textContent.includes('条件分支')).click()`)
  await waitFor(`document.querySelectorAll('.ft-branch-box').length === 2`, 'M5 P14 insert ROUTE node')
  await run(`document.querySelector('.ft-del-route-btn').click()`)
  await waitFor(`document.querySelectorAll('.ft-branch-box').length === 1 && document.body.innerText.includes('抄送综合办备案')`, 'M5 P14 delete whole ROUTE preserves downstream trunk')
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
  await waitFor(`document.body.innerText.includes('实时匹配审批路径') && document.body.innerText.includes('LC_FORM_LAB_001')`, 'M5 P15 dynamic form dialog')
  await run(`(() => { const inp = document.querySelector('.df-num input'); inp.value = '8000'; inp.dispatchEvent(new Event('input', {bubbles: true})); inp.dispatchEvent(new Event('change', {bubbles: true})); })()`)
  await waitFor(`document.body.innerText.includes('物资与分管领导会签')`, 'M5 P15 live condition path matched')
  await run(`btn('取消').click()`)
  await waitFor(`!document.querySelector('.df-flow-preview')`, 'close P15 dialog')

  // P16: Approval center approve & copy-relaunch
  await run(`clickTab('审批中心')`)
  await waitFor(`!!row('AP-20261209-001')`, 'M5 P16 approval center TODO list')
  await run(`btn('立即审批', row('AP-20261209-001')).click()`)
  await waitFor(`document.body.innerText.includes('审批单详情') && document.body.innerText.includes('LC_FORM_LAB_001') && document.body.innerText.includes('LC_DATA_20261209_0001') && document.body.innerText.includes('高温高压流变仪转子组件')`, 'M5 P16 detail drawer')
  // Confirm V2 workflow version was NOT mutated by P14 V3 publish
  const frozenV2 = await run(`document.querySelector('.ad-banner')?.innerText.includes('V2')`)
  assert.equal(frozenV2, true, 'M5 version isolation: in-flight instance must keep V2 flow version after V3 publish')
  await run(`btn('同意通过').click()`)
  await waitFor(`document.body.innerText.includes('已同意')`, 'M5 P16 approve action')
  await run(`btn('关闭').click()`)
  await delay(200)

  // Switch simulated user to 李建国 and verify rejected copy-relaunch by formDataId
  await run(`(() => { const s = document.querySelector('.m5-role-switch .el-select'); (s.querySelector('.el-select__wrapper') || s).click(); })()`)
  await waitFor(`[...document.querySelectorAll('.el-select-dropdown__item')].some(i => i.offsetParent && i.textContent.includes('李建国'))`, 'M5 user dropdown')
  await run(`[...document.querySelectorAll('.el-select-dropdown__item')].find(i => i.offsetParent && i.textContent.includes('李建国')).click()`)
  await delay(200)
  await run(`[...document.querySelectorAll('.ac-tabs .el-tabs__item')].find(i => i.textContent.includes('我发起的')).click()`)
  await waitFor(`!!row('AP-20261208-003')`, 'M5 P16 applicant sees rejected instance')
  await run(`btn('查看详情', row('AP-20261208-003')).click()`)
  await waitFor(`!!btn('复制并重新发起')`, 'M5 P16 rejected detail shows copy-relaunch')
  await run(`btn('复制并重新发起').click()`)
  await waitFor(`document.querySelector('.df-form input')?.value.includes('塘沽作业基地') && document.body.innerText.includes('回填来源: LC_DATA_20261207_0003')`, 'M5 P16 copy-relaunch prefills form by formDataId')

  // B. Test Standalone Work H5 HTML (P07 V1.5 Scheme A 3-Step + CUserSignSingle)
  await c('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true })
  const h5Url = pathToFileURL(path.join(htmlDir, 'COSL-海能Work专家评分H5-终版评审.html')).href

  // B1: Step 1 material preview + decline required reason + preview revocation + 您已拒绝参加
  await c('Page.navigate', { url: h5Url + '?scene=invite_pending' })
  await waitFor(`document.readyState==="complete" && document.body.innerText.includes('1. 确认邀请') && document.body.innerText.includes('2. 会议签到') && document.body.innerText.includes('3. 评分签名')`, 'P07 3-step van-steps render')
  await waitFor(`document.documentElement.scrollWidth <= window.innerWidth`, 'P07 H5 no horizontal overflow')
  // Preview material in PENDING state
  await run(`[...document.querySelectorAll('.p07-materials button')].find(b => b.textContent.trim()==='预览').click()`)
  await waitFor(`document.body.innerText.includes('预览测试态') && document.body.innerText.includes('/api/fileServer/mockPreview/9001')`, 'P07 Step 1 material preview modal')
  await run(`[...document.querySelectorAll('dialog button')].find(b => b.textContent.trim()==='关闭预览').click()`)
  await delay(120)
  // Decline requires reason
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='拒绝邀请').click()`)
  await waitFor(`document.body.innerText.includes('拒绝评审邀请')`, 'P07 decline modal open')
  await run(`[...document.querySelectorAll('dialog button')].find(b => b.textContent.trim()==='确认拒绝邀请').click()`)
  await waitFor(`document.body.innerText.includes('请填写拒绝原因')`, 'P07 decline required reason validation')
  await run(`(() => { const ta = document.querySelector('#p07-decline-reason'); ta.value = '与海上井队作业冲突'; ta.dispatchEvent(new Event('input', {bubbles:true})); })()`)
  await run(`[...document.querySelectorAll('dialog button')].find(b => b.textContent.trim()==='确认拒绝邀请').click()`)
  await waitFor(`document.body.innerText.includes('您已拒绝参加') && document.body.innerText.includes('无预览权限') && document.querySelectorAll('.p07-materials button').length === 0`, 'P07 after decline revokes preview & shows 您已拒绝参加')

  // B2: Expired invitation state
  await c('Page.navigate', { url: h5Url + '?scene=invite_expired' })
  await waitFor(`document.readyState==="complete" && document.body.innerText.includes('邀请已过期') && ![...document.querySelectorAll('button')].some(b => b.textContent.trim()==='接受邀请')`, 'P07 invite_expired state')

  // B3: Full 3-step happy path (Accept -> Check-In -> Back-Nav Step 1 -> Score -> PDF -> CUserSignSingle Canvas -> Submit -> Archived)
  await run(`localStorage.clear()`)
  await c('Page.navigate', { url: h5Url + '?scene=invite_pending' })
  await waitFor(`document.readyState==="complete" && document.body.innerText.includes('接受邀请')`, 'P07 clean invite_pending')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='接受邀请').click()`)
  await waitFor(`document.body.innerText.includes('一键签到')`, 'P07 Step 1 accept unlocks Step 2')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='一键签到').click()`)
  await waitFor(`document.body.innerText.includes('分项评分') && document.body.innerText.includes('展开标准')`, 'P07 Step 2 check-in unlocks Step 3')
  // Back-navigation to Step 1 while in Step 3
  await run(`document.querySelector('.p07-van-step[data-step="1"]').click()`)
  await waitFor(`document.body.innerText.includes('已接受评审邀请') && document.querySelectorAll('.p07-materials button').length >= 2`, 'P07 Step 3 -> Step 1 back-navigation retains material preview')
  await run(`document.querySelector('.p07-van-step[data-step="3"]').click()`)
  await waitFor(`document.body.innerText.includes('分项评分')`, 'P07 return to Step 3')
  // Fill scores (0 valid!) + opinion + conclusion -> submit -> PDF ready
  await run(`(() => {
    const inputs = [...document.querySelectorAll('.p07-num input')];
    ['0', '36', '28'].forEach((v, i) => { inputs[i].value = v; inputs[i].dispatchEvent(new Event('input', {bubbles:true})); });
    const ta = document.querySelector('#p07-opinion');
    ta.value = '技术路线可行，建议立项推进试验验证。';
    ta.dispatchEvent(new Event('input', {bubbles:true}));
    document.querySelector('.p07-options input[value="PASS"]').click();
  })()`)
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='确认提交评分').click()`)
  await waitFor(`document.body.innerText.includes('本表总分')`, 'P07 submit confirm modal')
  await run(`[...document.querySelectorAll('dialog button')].find(b => b.textContent.trim()==='确认提交').click()`)
  await waitFor(`document.body.innerText.includes('刷新 PDF 生成状态')`, 'P07 PDF preparing')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='刷新 PDF 生成状态').click()`)
  await waitFor(`document.body.innerText.includes('选择手写签名并提交')`, 'P07 PDF ready for handwritten signature')
  // Open CUserSignSingle sheet, test Canvas draw + save + auto-select + submit
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='选择手写签名并提交').click()`)
  await waitFor(`document.body.innerText.includes('选择个人手写签名（CUserSignSingle）') && document.querySelectorAll('.p07-sig-card').length >= 2`, 'P07 CUserSignSingle sheet with saved signatures')
  await run(`[...document.querySelectorAll('dialog button')].find(b => b.textContent.includes('新增签名')).click()`)
  await waitFor(`!!document.querySelector('.p07-canvas')`, 'P07 Canvas pad open')
  await run(`(() => {
    const c = document.querySelector('.p07-canvas');
    const r = c.getBoundingClientRect();
    c.dispatchEvent(new PointerEvent('pointerdown', { clientX: r.left + 30, clientY: r.top + 40, bubbles: true }));
    c.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + 120, clientY: r.top + 80, bubbles: true }));
    c.dispatchEvent(new PointerEvent('pointerup', { clientX: r.left + 120, clientY: r.top + 80, bubbles: true }));
  })()`)
  await run(`[...document.querySelectorAll('dialog button')].find(b => b.textContent.trim()==='保存至签名库').click()`)
  await waitFor(`document.querySelectorAll('.p07-sig-card').length >= 3 && document.body.innerText.includes('现场手写')`, 'P07 new canvas signature saved & selected')
  await run(`[...document.querySelectorAll('dialog button')].find(b => b.textContent.trim()==='确认提交').click()`)
  await waitFor(`document.body.innerText.includes('已完成（签名合成留档中）') && document.body.innerText.includes('刷新留档状态')`, 'P07 submitted handwritten signature -> EMBEDDING')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='刷新留档状态').click()`)
  await waitFor(`document.body.innerText.includes('已完成（已留档）') && document.body.innerText.includes('下载签后 PDF')`, 'P07 archived state')

  // B4: No-sign mode direct completion
  await c('Page.navigate', { url: h5Url + '?scene=scoring_nosign' })
  await waitFor(`document.readyState==="complete" && document.body.innerText.includes('免签模式') && document.body.innerText.includes('分项评分')`, 'P07 scoring_nosign render')
  await run(`(() => {
    const inputs = [...document.querySelectorAll('.p07-num input')];
    ['26', '35', '25'].forEach((v, i) => { inputs[i].value = v; inputs[i].dispatchEvent(new Event('input', {bubbles:true})); });
    const ta = document.querySelector('#p07-opinion');
    ta.value = '免签模式评议通过。';
    ta.dispatchEvent(new Event('input', {bubbles:true}));
    document.querySelector('.p07-options input[value="PASS"]').click();
  })()`)
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='确认提交评分').click()`)
  await waitFor(`document.body.innerText.includes('本表总分')`, 'P07 nosign submit confirm')
  await run(`[...document.querySelectorAll('dialog button')].find(b => b.textContent.trim()==='确认提交').click()`)
  await waitFor(`document.body.innerText.includes('刷新 PDF 生成状态')`, 'P07 nosign PDF preparing')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='刷新 PDF 生成状态').click()`)
  await waitFor(`document.body.innerText.includes('已完成（免签）') && !document.body.innerText.includes('选择手写签名并提交')`, 'P07 nosign direct completion without signature')

  // C. Test Standalone Check-In H5 HTML (P10 V1.5 Scheme A 2-Step: Normal + Stage + Interceptions)
  const checkInUrl = pathToFileURL(path.join(htmlDir, 'COSL-海能Work会议签到H5-终版评审.html')).href
  await c('Page.navigate', { url: checkInUrl + '?type=normal&state=info' })
  await waitFor(`document.readyState==="complete" && document.body.innerText.includes('1. 会议信息') && document.body.innerText.includes('2. 会议签到') && document.body.innerText.includes('前往签到')`, 'P10 H5 2-step Step 1 info render')
  assert.equal(await run(`document.body.innerText.includes('接受邀请') || document.body.innerText.includes('分项评分')`), false, 'P10 H5 must have NO invitation confirm and NO scoring')
  await waitFor(`document.documentElement.scrollWidth <= window.innerWidth`, 'P10 H5 no horizontal overflow')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='前往签到').click()`)
  await waitFor(`document.body.innerText.includes('一键签到')`, 'P10 H5 Step 2 ready')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='一键签到').click()`)
  await waitFor(`document.body.innerText.includes('已完成签到')`, 'P10 H5 Step 2 check-in submit')
  // Back-nav to Step 1
  await run(`document.querySelector('.p10-van-step[data-step="1"]').click()`)
  await waitFor(`document.body.innerText.includes('会议材料文档')`, 'P10 H5 Step 2 -> Step 1 back-nav')
  // Stage meeting 2-step check-in
  await c('Page.navigate', { url: checkInUrl + '?type=stage&state=ready' })
  await waitFor(`document.readyState==="complete" && document.body.innerText.includes('阶段会') && document.body.innerText.includes('一键签到')`, 'P10 H5 STAGE ready render')
  await run(`[...document.querySelectorAll('button')].find(b => b.textContent.trim()==='一键签到').click()`)
  await waitFor(`document.body.innerText.includes('已完成签到')`, 'P10 H5 STAGE check-in submit')
  // Closed & Not-invited interception states
  await c('Page.navigate', { url: checkInUrl + '?state=closed' })
  await waitFor(`document.body.innerText.includes('签到已结束')`, 'P10 H5 closed interception')
  await c('Page.navigate', { url: checkInUrl + '?state=not_invited' })
  await waitFor(`document.body.innerText.includes('暂无本场会议签到权限') && document.body.innerText.includes('不在参会名单内')`, 'P10 H5 not_invited desensitized interception')

  assert.deepEqual(network, [], 'Must make zero external HTTP requests')
  assert.deepEqual(errors, [], 'Must have zero runtime/console errors')
  console.log('[PASS] Headless Chrome offline E2E passed for all 3 final HTMLs (PC M1/M2/M3/M5 + P07 3-step H5 + P10 2-step H5, 0 network, 0 errors)')
} finally {
  socket?.close()
  child.kill()
  await delay(400)
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 })
}
