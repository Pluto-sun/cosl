import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(fileURLToPath(import.meta.url))
const srcPath = path.resolve(root, '../../终版技术评审设计/openapi-3.0.json')
const outDir = path.resolve(root, '../../终版技术评审设计/Apifox导入包/1-接口文档')

const raw = JSON.parse(await readFile(srcPath, 'utf8'))
const schemas = raw.components?.schemas || {}

function inlineRefs(node, seen = new Set()) {
  if (Array.isArray(node)) return node.map(item => inlineRefs(item, seen))
  if (!node || typeof node !== 'object') return node
  if (node.$ref) {
    const name = node.$ref.replace('#/components/schemas/', '')
    if (seen.has(name)) return { type: 'object', description: name }
    const nextSeen = new Set(seen)
    nextSeen.add(name)
    return inlineRefs(JSON.parse(JSON.stringify(schemas[name])), nextSeen)
  }
  const out = {}
  for (const [k, v] of Object.entries(node)) {
    out[k] = inlineRefs(v, seen)
  }
  return out
}

const folderByPath = (p, m) => {
  if (p.startsWith('/flowable/')) return 'P01-P02-流程管理(复用sys)'
  if (p.startsWith('/scoreSheet')) return 'P03-评分表管理'
  if (p.startsWith('/reviewRule')) return 'P04-评审规则管理'
  if (['/reviewRound/launchOptions', '/reviewRound/launch', '/reviewRound/expertDomains', '/reviewRound/experts'].includes(p)) return 'P05-发起评审会'
  if (p.startsWith('/reviewRound/') && (p.endsWith('/scoringPreview') || p.endsWith('/openScoring'))) return 'P08-P09-会议管理与详情'
  if (p.startsWith('/reviewRound') || p.startsWith('/reviewCorrection')) return 'P06-统一评审查询'
  if (p.startsWith('/reviewInvitation') || p.startsWith('/reviewWorkTask')) return 'P07-海能Work专家评分H5'
  if (p.startsWith('/meetingCheckIn')) return 'P10-海能Work会议签到H5'
  if (p.startsWith('/meeting')) return 'P08-P09-会议管理与详情'
  if (p.startsWith('/signatureAuthRecord')) return 'P13-实名认证记录'
  if (p.startsWith('/signatureTask') || p.startsWith('/signatureAttempt')) return 'P11-签章管理'
  if (p.startsWith('/qa/')) return 'P12-测试立项宿主(仅测试)'
  return '其他'
}

// Add P01-P02 sys reuse references & P12 QA endpoints
raw.paths['/flowable/processDefinition/page/{pageNum}/{pageSize}'] = {
  get: {
    summary: '【复用sys】分页查询流程定义',
    parameters: [
      { name: 'pageNum', in: 'path', required: true, schema: { type: 'integer', format: 'int64', example: 1 } },
      { name: 'pageSize', in: 'path', required: true, schema: { type: 'integer', format: 'int64', example: 10 } },
      { name: 'name', in: 'query', schema: { type: 'string' } },
      { name: 'key', in: 'query', schema: { type: 'string' } },
    ],
    responses: {
      '200': {
        description: '成功',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                total: { type: 'integer', format: 'int64' },
                results: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      key: { type: 'string' },
                      name: { type: 'string' },
                      version: { type: 'integer' },
                      suspended: { type: 'boolean' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
}

raw.paths['/flowable/processDefinition/{id}'] = {
  get: {
    summary: '【复用sys】查询流程定义详情与BPMN XML',
    parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', example: 'owp_research_init_v1:3:1001' } }],
    responses: {
      '200': {
        description: '成功',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: { id: { type: 'string' }, key: { type: 'string' }, name: { type: 'string' }, stringBPMN: { type: 'string' } },
            },
          },
        },
      },
    },
  },
}

raw.paths['/qa/researchProject'] = {
  post: {
    summary: '【仅测试】创建虚构测试立项项目',
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['title', 'requestId'],
            properties: {
              title: { type: 'string', example: '测试-耐高温钻井液配方科研立项' },
              requestId: { type: 'string', example: 'qa-req-001' },
            },
          },
        },
      },
    },
    responses: {
      '200': {
        description: '成功',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                id: { type: 'integer', format: 'int64', example: 800010000000001 },
                state: { type: 'string', example: 'DRAFT' },
              },
            },
          },
        },
      },
    },
  },
}

raw.paths['/qa/researchProject/{id}'] = {
  get: {
    summary: '【仅测试】查询虚构项目详情与模拟等待点',
    parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', format: 'int64', example: 800010000000001 } }],
    responses: {
      '200': {
        description: '成功',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                id: { type: 'integer', format: 'int64', example: 800010000000001 },
                title: { type: 'string' },
                state: { type: 'string', example: 'WAIT_REVIEW' },
                processInstanceRef: { type: 'string', example: 'MOCK-PROC-80001' },
                waitRef: { type: 'string', example: 'MOCK-WAIT-INIT' },
              },
            },
          },
        },
      },
    },
  },
}

raw.paths['/qa/researchProject/{id}/submit'] = {
  post: {
    summary: '【仅测试】提交或整改后重提至待评审节点',
    parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer', format: 'int64', example: 800010000000001 } }],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['version', 'requestId'],
            properties: {
              version: { type: 'integer', example: 1 },
              requestId: { type: 'string', example: 'qa-sub-001' },
            },
          },
        },
      },
    },
    responses: {
      '200': {
        description: '成功',
        content: {
          'application/json': {
            schema: {
              type: 'object',
              properties: {
                state: { type: 'string', example: 'WAIT_REVIEW' },
                processInstanceRef: { type: 'string', example: 'MOCK-PROC-80001' },
              },
            },
          },
        },
      },
    },
  },
}

const error400Schema = {
  type: 'object',
  properties: {
    status: { type: 'integer', example: 400 },
    message: { type: 'string', example: '参数校验失败' },
    errors: { type: 'array', items: { type: 'string' }, example: ['请求参数不能为空'] },
  },
}
const error500Schema = {
  type: 'object',
  properties: {
    status: { type: 'integer', example: 500 },
    message: { type: 'string', example: '业务校验未通过，请刷新后重试' },
    errors: { type: 'array', items: { type: 'string' }, example: [] },
  },
}

const customReqExamples = {
  'POST /scoreSheet/draft': {
    normal: {
      summary: '正向：新建100分制评分表草稿',
      value: {
        baseVersionId: null,
        code: 'SS-RD-INIT',
        name: '科研项目立项评分表',
        items: [
          { itemKey: 'VALUE', label: '立项必要性', description: '立项背景与战略契合度', maxPoints: 30, sortNo: 1 },
          { itemKey: 'TECH', label: '技术方案可行性', description: '实验路径与技术成熟度', maxPoints: 40, sortNo: 2 },
          { itemKey: 'PLAN', label: '实施计划与经费', description: '里程碑及预算合理性', maxPoints: 30, sortNo: 3 },
        ],
        requestId: 'req-ss-draft-001',
      },
    },
    invalid: {
      summary: '异常：重复编码或分项编码冲突',
      value: {
        baseVersionId: null,
        code: 'SS-RD-INIT',
        name: '重复编码评分表',
        items: [{ itemKey: 'VALUE', label: '项1', maxPoints: 50, sortNo: 1 }, { itemKey: 'VALUE', label: '项2', maxPoints: 50, sortNo: 2 }],
        requestId: 'req-ss-draft-002',
      },
    },
  },
  'POST /scoreSheet/version/{versionId}/publish': {
    normal: { summary: '正向：发布满分100分的草稿版本', value: { version: 1, requestId: 'req-ss-pub-001' } },
    invalid: { summary: '异常：总分不等于100或版本过期', value: { version: 0, requestId: 'req-ss-pub-002' } },
  },
  'POST /reviewRule/version/{versionId}/trial': {
    normal: {
      summary: '边界正向：3人总分240.01（均分80.0033 > 80）',
      value: {
        samples: [
          { score: 90, vote: 1, leader: false },
          { score: 85, vote: 1, leader: false },
          { score: 65.01, vote: 1, leader: true },
        ],
      },
    },
    invalid: {
      summary: '边界对照：3人总分239.99（展示80.00但未超80不通过）',
      value: {
        samples: [
          { score: 90, vote: 1, leader: false },
          { score: 85, vote: 1, leader: false },
          { score: 64.99, vote: 1, leader: true },
        ],
      },
    },
  },
  'POST /reviewRound/launch': {
    normal: {
      summary: '正向：发起必签评审会（含冻结配置与材料）',
      value: {
        bizType: 'RESEARCH',
        bizId: 800010000000001,
        stageCode: 'INIT',
        sheetVersionId: 100102000000001,
        ruleVersionId: 200102000000001,
        signatureRequired: true,
        expertIds: [201000000000001, 202000000000002, 203000000000003],
        materialAttachmentIds: [900100000000001, 900200000000002],
        meetingTitle: '耐高温钻井液配方研发立项评审会',
        startAt: '2026-12-16 09:00:00',
        endAt: '2026-12-16 10:30:00',
        roomNo: 'A-502',
        requestId: 'req-launch-001',
      },
    },
    invalid: {
      summary: '异常：免签发起但结束时间早于开始时间',
      value: {
        bizType: 'RESEARCH',
        bizId: 800010000000001,
        stageCode: 'INIT',
        sheetVersionId: 100102000000001,
        ruleVersionId: 200102000000001,
        signatureRequired: false,
        expertIds: [201000000000001],
        materialAttachmentIds: [900100000000001],
        meetingTitle: '异常时间测试会议',
        startAt: '2026-12-16 11:00:00',
        endAt: '2026-12-16 10:30:00',
        roomNo: 'A-502',
        requestId: 'req-launch-002',
      },
    },
  },
  'POST /meeting/{meetingId}/checkIn/open': {
    normal: { summary: '正向：首次发起签到并推送海能 Work 卡片', value: { requestId: 'req-checkin-open-001', reopen: false } },
    reopen: { summary: '正向：手动关闭后开评前重新开启签到', value: { requestId: 'req-checkin-reopen-002', reopen: true } },
    invalid: { summary: '异常：缺失幂等键 requestId', value: { requestId: '', reopen: false } },
  },
  'POST /meeting/{meetingId}/checkIn/remind': {
    normal: { summary: '正向：催签全部未签合格人员', value: { requestId: 'req-remind-001', userIds: [] } },
    specific: { summary: '正向：指定未签专家补推卡片', value: { requestId: 'req-remind-002', userIds: [204000000000004] } },
    invalid: { summary: '异常：缺失 requestId', value: { requestId: '', userIds: [] } },
  },
  'POST /meeting/{meetingId}/checkIn/close': {
    normal: { summary: '正向：组织人手动结束签到', value: { requestId: 'req-close-001' } },
    invalid: { summary: '异常：缺失 requestId', value: { requestId: '' } },
  },
  'POST /meetingCheckIn/{meetingId}/submit': {
    normal: { summary: '正向：H5 本人点击确认一键签到', value: { requestId: 'req-h5-sign-001' } },
    invalid: { summary: '异常：缺失 requestId', value: { requestId: '' } },
  },
  'POST /reviewRound/{roundId}/openScoring': {
    normal: {
      summary: '正向：锁名单、指定组长发起打分并自动结束签到',
      value: { roundVersion: 1, meetingVersion: 5, leaderId: 202000000000002, requestId: 'req-open-001' },
    },
    invalid: {
      summary: '异常：期间有新专家刚签到导致 meetingVersion 过期或未选组长',
      value: { roundVersion: 1, meetingVersion: 4, leaderId: null, requestId: 'req-open-002' },
    },
  },
  'POST /reviewWorkTask/{taskId}/submit': {
    normal: {
      summary: '正向：全部必填项及0分合法提交',
      value: {
        itemScores: [
          { sheetItemVersionId: 100102010000001, score: 25 },
          { sheetItemVersionId: 100102010000002, score: 35 },
          { sheetItemVersionId: 100102010000003, score: 0 },
        ],
        opinion: '立项必要性充分，实施计划需补充试验里程碑。',
        vote: 1,
        version: 1,
        requestId: 'req-sub-001',
      },
    },
    invalid: {
      summary: '异常：评审意见仅为空白字符',
      value: {
        itemScores: [{ sheetItemVersionId: 100102010000001, score: 25 }],
        opinion: '   ',
        vote: 1,
        version: 1,
        requestId: 'req-sub-002',
      },
    },
  },
  'POST /signatureAttempt/{attemptId}/retryArchive': {
    normal: { summary: '正向：连续3次自动重试失败后运维补归档', value: { version: 4, requestId: 'req-arch-001' } },
    invalid: { summary: '异常：自动失败仅2次未达3次门槛', value: { version: 2, requestId: 'req-arch-002' } },
  },
  'POST /reviewWorkTask/{taskId}/authCheck': {
    normal: { summary: '正向：输入本人真实姓名与身份证号查证', value: { realName: '周航', idCard: '110105198907152218', requestId: 'req-auth-chk-001' } },
    invalid: { summary: '异常：身份证号格式错误', value: { realName: '周航', idCard: '12345', requestId: 'req-auth-chk-002' } },
  },
  'POST /reviewWorkTask/{taskId}/authStart': {
    normal: { summary: '正向：Step2仅补输实名手机号发起三要素认证', value: { authSessionToken: 'sess-auth-001', mobile: '13911112222', requestId: 'req-auth-start-001' } },
    invalid: { summary: '异常：authSessionToken过期或手机号不合法', value: { authSessionToken: 'expired', mobile: '123', requestId: 'req-auth-start-002' } },
  },
  'POST /signatureAuthRecord/{id}/syncStatus': {
    normal: { summary: '正向：刷新同步认证记录最新状态与证书信息', value: { version: 1, requestId: 'req-auth-sync-001' } },
    invalid: { summary: '异常：版本号过期', value: { version: 0, requestId: 'req-auth-sync-002' } },
  },
}

const custom200Examples = {
  'GET /scoreSheet/{pageNum}/{pageSize}': {
    total: 2,
    results: [
      { sheetId: 100100000000001, versionId: 100102000000001, code: 'SS-RD-INIT', name: '科研项目立项评分表', itemCount: 4, totalPoints: 100, versionNo: 2, state: 2, hasDraft: false, publishedAt: '2026-12-04 09:15:00' },
      { sheetId: 100200000000001, versionId: 100201000000001, code: 'SS-RD-ACCEPT', name: '科研项目结题验收评分表', itemCount: 3, totalPoints: 100, versionNo: 1, state: 1, hasDraft: true, publishedAt: null },
    ],
  },
  'GET /reviewRound/{roundId}': {
    round: { id: 300100000000001, reviewGroupId: 500100000000001, roundNo: 1, state: 2, version: 2, signatureRequired: true },
    history: { total: 1, results: [{ roundId: 300100000000001, roundNo: 1, state: 2, scheduledAt: '2026-12-16 09:00:00' }] },
    progress: { isRosterLocked: true, lockedCount: 3, completedCount: 1, pendingCorrectionCount: 0, completionMode: 'SIGNED_ARCHIVE', note: '出结论前所有人隐藏个人分数与意见' },
    result: null,
    corrections: [],
    permissions: { canSeeScores: false, canSeeCorrectionReason: true, remind: true, cancel: true, correct: false, export: false },
  },
  'GET /meeting/{meetingId}/checkIn/status': {
    meetingId: 100500000000001,
    meetingType: 3,
    meetingState: 1,
    roundState: 1,
    checkInState: 2,
    checkInOpenedAt: '2026-12-09 09:00:00',
    checkInClosedAt: null,
    checkInCloseReason: null,
    canOpen: false,
    canReopen: false,
    canRemind: true,
    canClose: true,
    remindCooldownSeconds: 0,
    checkInRemindCount: 0,
    meetingVersion: 5,
    summary: { totalInvitedCount: 6, acceptedCount: 4, eligibleTargetCount: 4, signedCount: 3, unsignedCount: 1 },
    members: [
      { userId: 201000000000001, userName: '李研', deptName: '工程技术研究院', inviteRole: 1, inviteResponse: 2, eligibleForCheckIn: true, signed: true, signedAt: '2026-12-09 09:02:14', latestPushState: 1, latestPushAt: '2026-12-09 09:00:01' },
      { userId: 204000000000004, userName: '郑青', deptName: '安全环保部', inviteRole: 1, inviteResponse: 2, eligibleForCheckIn: true, signed: false, signedAt: null, latestPushState: 1, latestPushAt: '2026-12-09 09:00:02' },
    ],
  },
  'GET /meetingCheckIn/{meetingId}': {
    meetingId: 100500000000001,
    meetingType: 3,
    title: '耐高温钻井液配方研发立项评审会',
    bizTitle: '耐高温钻井液配方研发',
    stageName: '立项评审',
    startAt: '2026-12-16 09:00:00',
    endAt: '2026-12-16 10:30:00',
    roomNo: 'A-502',
    organizerName: '李建国',
    meetingState: 1,
    checkInState: 2,
    checkInOpenedAt: '2026-12-09 09:00:00',
    checkInClosedAt: null,
    checkInCloseReason: null,
    currentUser: { userId: 204000000000004, userName: '郑青', inviteRole: 1, inviteResponse: 2, invitationId: 400100000000004 },
    inRoster: true,
    eligible: true,
    ineligibleReason: 'NONE',
    signed: false,
    signedAt: null,
    attendanceId: null,
    nextStepHint: '请点击下方确认签到，发起打分后可在工作台查收个人评分任务。',
  },
  'GET /signatureTask/{pageNum}/{pageSize}': {
    total: 2,
    results: [
      { scoreFileId: 111100000000001, currentAttemptId: 111110000000001, recordNo: 'SIGN-1111', projectTitle: '耐高温钻井液配方研发', roundNo: 1, expertName: '郑青', revisionNo: 1, signatureState: 4, archiveState: 3, autoRetryFailCount: 2, signedAt: '2026-12-16 09:42:00', archivedAt: null },
      { scoreFileId: 111000000000001, currentAttemptId: 111010000000001, recordNo: 'SIGN-1110', projectTitle: '海底取样装置可靠性验证', roundNo: 1, expertName: '许晨', revisionNo: 1, signatureState: 4, archiveState: 4, autoRetryFailCount: 3, signedAt: '2026-12-15 09:42:00', archivedAt: null },
    ],
  },
  'GET /signatureAuthRecord/{pageNum}/{pageSize}': {
    total: 2,
    results: [
      { id: 130100000000001, recordNo: 'AUTH-1301', userId: 201000000000001, expertName: '李研', idCardMask: '110***********1234', mobileMask: '138****8001', authType: 3, authSerialNo: 'JZQ-AUTH-20261216001', authState: 3, certSn: 'BF74B397AE3CB1A9', certExpireTime: '2027-12-16 23:59:59', triggerProject: '耐高温钻井液配方研发', triggerRoundNo: 1, initiatedAt: '2026-12-16 09:30:10', authenticatedAt: '2026-12-16 09:31:05', lastSyncAt: '2026-12-16 09:31:10', version: 2 },
      { id: 130200000000001, recordNo: 'AUTH-1302', userId: 206000000000006, expertName: '周航', idCardMask: '110***********2218', mobileMask: '139****2222', authType: 3, authSerialNo: 'JZQ-AUTH-20261216002', authState: 2, certSn: null, certExpireTime: null, triggerProject: '耐高温钻井液配方研发', triggerRoundNo: 1, initiatedAt: '2026-12-16 09:35:00', authenticatedAt: null, lastSyncAt: '2026-12-16 09:35:02', version: 1 },
    ],
  },
}

function buildGenericExample(schema) {
  if (!schema || typeof schema !== 'object') return null
  if (schema.example !== undefined) return schema.example
  if (schema.default !== undefined) return schema.default
  if (schema.type === 'string') return schema.enum ? schema.enum[0] : '示例文本'
  if (schema.type === 'integer') return schema.format === 'int64' ? 100100000000001 : 1
  if (schema.type === 'number') return 85.5
  if (schema.type === 'boolean') return true
  if (schema.type === 'array') {
    const item = buildGenericExample(schema.items)
    return item !== null ? [item] : []
  }
  if (schema.type === 'object' && schema.properties) {
    const obj = {}
    for (const [k, v] of Object.entries(schema.properties)) {
      obj[k] = buildGenericExample(v)
    }
    return obj
  }
  return {}
}

const folderSet = new Set()
const newPaths = {}
const testCaseRows = []
let tcSeq = 1

for (const [p, pathItem] of Object.entries(raw.paths)) {
  newPaths[p] = {}
  for (const [method, op] of Object.entries(pathItem)) {
    const folder = folderByPath(p, method)
    folderSet.add(folder)
    const cloned = inlineRefs(JSON.parse(JSON.stringify(op)))
    cloned.tags = [folder]
    cloned['x-apifox-folder'] = folder

    const key = `${method.toUpperCase()} ${p}`
    const tcId = `API-TC-${String(tcSeq++).padStart(3, '0')}`
    cloned.description = [
      cloned.summary || '',
      '',
      '**测试用例要点：**',
      `- [${tcId}-正向] 携带合法鉴权头、资源头（\`resourceId/menuId\`）及合规入参，返回 HTTP 200 及业务预期结果。`,
      `- [${tcId}-校验] 缺失必填参数、越界数值或非法状态枚举，返回 HTTP 400 \`RestErrorVo\`。`,
      `- [${tcId}-业务/幂等] 违反状态机、版本乐观锁冲突、未达前置条件或重复 \`requestId\` 同键异参，返回 HTTP 500 \`RestErrorVo\`。`,
      `- [${tcId}-越权] 非授权角色或跨数据范围访问，服务端拦截拒绝。`,
    ].join('\n')

    if (cloned.requestBody?.content?.['application/json']) {
      const reqContent = cloned.requestBody.content['application/json']
      if (customReqExamples[key]) {
        reqContent.examples = customReqExamples[key]
      } else {
        const normalVal = buildGenericExample(reqContent.schema)
        const badVal = { ...normalVal }
        const firstReqKey = (reqContent.schema?.required || [])[0]
        if (firstReqKey) badVal[firstReqKey] = null
        reqContent.examples = {
          normal: { summary: '正向用例：标准合法入参', value: normalVal },
          invalid: { summary: '异常用例：缺必填或越界入参', value: badVal },
        }
      }
    }

    cloned.responses = cloned.responses || {}
    if (cloned.responses['200']?.content?.['application/json']) {
      const resContent = cloned.responses['200'].content['application/json']
      const ex200 = custom200Examples[key] || buildGenericExample(resContent.schema)
      resContent.examples = {
        success: { summary: '正向响应（200 OK）', value: ex200 },
      }
    }
    if (!cloned.responses['400']) {
      cloned.responses['400'] = {
        description: '参数校验失败（400 Bad Request）',
        content: {
          'application/json': {
            schema: error400Schema,
            examples: {
              validationError: {
                summary: '参数缺失或格式不合法',
                value: { status: 400, message: '参数校验失败', errors: ['必填参数不能为空或格式不符合要求'] },
              },
            },
          },
        },
      }
    }
    if (!cloned.responses['500']) {
      cloned.responses['500'] = {
        description: '业务规则异常（500 AppException）',
        content: {
          'application/json': {
            schema: error500Schema,
            examples: {
              bizException: {
                summary: '业务状态、权限或并发锁异常',
                value: { status: 500, message: '当前状态不允许此操作或数据已被其他人修改，请刷新后重试', errors: [] },
              },
            },
          },
        },
      }
    }

    newPaths[p][method] = cloned
    testCaseRows.push({ tcId, folder, method: method.toUpperCase(), path: p, summary: cloned.summary || '' })
  }
}

const pureOpenApi = {
  openapi: '3.0.3',
  info: {
    title: 'COSL 业务协同管理子模块 · 纯接口文档（含测试用例，无数据模型）',
    version: '1.0.0',
    description: '本文件已将全部请求/响应 Schema 完全内联，不含 components.schemas，导入 Apifox 时不会生成冗余数据模型；每个接口已附带正向、参数校验与业务异常多场景测试用例。',
  },
  servers: [{ url: '/api', description: '前端基座统一代理前缀' }],
  tags: [...folderSet].sort().map(name => ({ name })),
  paths: newPaths,
}

const jsonStr = JSON.stringify(pureOpenApi, null, 2)
await writeFile(path.join(outDir, 'COSL-业务协同管理-纯接口文档-带测试用例.openapi.json'), jsonStr, 'utf8')

const mdLines = [
  '# 接口测试用例总表（Apifox 联调断言参考）',
  '',
  '> 配套接口文件：`COSL-业务协同管理-纯接口文档-带测试用例.openapi.json`（共 ' + testCaseRows.length + ' 个接口，已全部内联无数据模型）。',
  '> 通用断言要求：所有接口均需验证未登录返回 `401`、无权限/越权返回 `403` 或业务拒绝、写操作同 `requestId` 重放幂等、并发 `version` 过期拒绝。',
  '',
  '| 用例编号 | 所属页面分组 | Method | 接口路径 | 接口名称 | 核心测试场景（正向 / 校验 / 业务与权限） |',
  '|---|---|---|---|---|---|',
  ...testCaseRows.map(
    r =>
      `| ${r.tcId} | ${r.folder} | \`${r.method}\` | \`${r.path}\` | ${r.summary} | 1. 正向 200 返回预期结构<br>2. 缺必填/格式错返 400<br>3. 越权/状态机/乐观锁冲突返 500 |`,
  ),
  '',
]
await writeFile(path.join(outDir, '接口测试用例总表.md'), mdLines.join('\n'), 'utf8')

console.log('Generated pure OpenAPI with', testCaseRows.length, 'operations and 0 schemas/refs.')
