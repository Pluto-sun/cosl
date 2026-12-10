import {reactive} from 'vue'

export const DEMO_USERS = [
  {id: 'u_chen', userId: 202, name: '陈静', dept: '工程技术研究院', title: '部门主管 / 模板管理员', roles: ['DEPT_MGR', 'MATERIAL_AUDITOR', 'LIGHT_TPL_ADMIN'], permissions: ['VIEW', 'INSERT', 'UPDATE', 'PUBLISH', 'DISABLE', 'LAUNCH', 'APPROVE']},
  {id: 'u_li', userId: 201, name: '李建国', dept: '工程技术研究院', title: '项目经理', roles: ['STAFF', 'PROJECT_MGR'], permissions: ['VIEW', 'LAUNCH', 'APPROVE']},
  {id: 'u_zhao', userId: 203, name: '赵明', dept: '财务与物资管理部', title: '分管领导 / 模板管理员', roles: ['FINANCE_VP', 'MATERIAL_AUDITOR', 'LIGHT_TPL_ADMIN'], permissions: ['VIEW', 'INSERT', 'UPDATE', 'PUBLISH', 'DISABLE', 'LAUNCH', 'APPROVE']},
  {id: 'u_wang', userId: 204, name: '王芳', dept: '综合管理部', title: '综合办文员', roles: ['ADMIN_OFFICE'], permissions: ['VIEW', 'LAUNCH', 'APPROVE']},
]

export const DEMO_ROLES = [
  {code: 'DEPT_MGR', name: '部门主管'},
  {code: 'MATERIAL_AUDITOR', name: '物资审核岗'},
  {code: 'FINANCE_VP', name: '分管财务领导'},
  {code: 'ADMIN_OFFICE', name: '综合办归档员'},
  {code: 'PROJECT_MGR', name: '项目经理'},
]

export const DEMO_DEPTS = ['工程技术研究院', '钻完井液作业部', '财务与物资管理部', '综合管理部']

export const TEMPLATE_CATEGORIES = ['物资与采购', '行政与用印', '费用与差旅', '综合请示']

export const CATEGORY_CODE_MAP = {
  '物资与采购': 1,
  '行政与用印': 2,
  '费用与差旅': 3,
  '综合请示': 4,
}

export const FIELD_PALETTE = [
  {type: 'text', label: '单行文本', icon: 'EditPen', defaultProps: {placeholder: '请输入内容', required: true}},
  {type: 'textarea', label: '多行文本', icon: 'Document', defaultProps: {placeholder: '请输入详细说明', required: false}},
  {type: 'number', label: '数字 / 金额', icon: 'Coin', defaultProps: {placeholder: '请输入数值', unit: '元', required: true, conditionable: true}},
  {type: 'date', label: '日期选择', icon: 'Calendar', defaultProps: {placeholder: '请选择日期', required: true}},
  {type: 'daterange', label: '日期区间', icon: 'Timer', defaultProps: {placeholder: '请选择起止日期', required: true}},
  {type: 'select', label: '下拉单选', icon: 'ArrowDown', defaultProps: {placeholder: '请选择', required: true, conditionable: true, options: ['选项一', '选项二', '选项三']}},
  {type: 'checkbox', label: '多选框', icon: 'Checked', defaultProps: {required: false, options: ['常规项', '加急项', '需归档']}},
  {type: 'user', label: '人员选择', icon: 'User', defaultProps: {placeholder: '请选择人员', required: false}},
  {type: 'dept', label: '部门选择', icon: 'OfficeBuilding', defaultProps: {placeholder: '请选择部门', required: true, conditionable: true}},
  {type: 'attachment', label: '附件上传', icon: 'Paperclip', defaultProps: {required: false, tip: '支持 PDF / Word / 图片（复用平台文件服务）'}},
]

// 对齐定稿 OpenAPI 与 DDL: 1-IN_PROGRESS / 2-APPROVED / 3-REJECTED / 4-WITHDRAWN
export const STATUS_META = {
  IN_PROGRESS: {code: 1, label: '审批中', tag: 'warning'},
  APPROVED: {code: 2, label: '已通过', tag: 'success'},
  REJECTED: {code: 3, label: '已驳回', tag: 'danger'},
  WITHDRAWN: {code: 4, label: '已撤回', tag: 'info'},
}

export const TPL_STATE_META = {
  DRAFT: {code: 1, label: '草稿', tag: 'warning'},
  PUBLISHED: {code: 2, label: '已发布', tag: 'success'},
  DISABLED: {code: 3, label: '已停用', tag: 'info'},
}

const STORAGE_KEY = 'cosl-owp-final-m5-v1'
const clone = x => JSON.parse(JSON.stringify(x))

// 对齐客户 RestErrorVo { code, message, errors }（C-01）
export function createRestError(code, message, errors = []) {
  const err = new Error(message)
  err.code = code
  err.errors = errors
  err.response = {
    status: code === 400 ? 400 : 500,
    data: {code, message, errors},
  }
  return err
}

let seq = 200
export function uid(prefix = 'n') {
  seq += 1
  return `${prefix}_${Date.now().toString(36)}_${seq}`
}

export function nowStr() {
  const d = new Date()
  const p = n => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

export function getUserById(id) {
  return DEMO_USERS.find(u => u.id === id) || DEMO_USERS[0]
}

export function currentUser() {
  return getUserById(store.currentUserId)
}

export function hasLightPermission(perm) {
  const u = currentUser()
  return Array.isArray(u.permissions) && u.permissions.includes(perm)
}

export function resolveNodeActors(node, applicant) {
  if (node.type === 'CC') {
    if (node.ccTargetType === 'ROLE') {
      return DEMO_USERS.filter(u => u.roles.includes(node.roleCode))
    }
    const list = (node.userIds || []).map(getUserById)
    return list.length ? list : [DEMO_USERS[3]]
  }
  if (node.approverType === 'DEPT_HEAD') {
    return [DEMO_USERS[0]] // 陈静（部门主管）
  }
  if (node.approverType === 'ROLE') {
    const matched = DEMO_USERS.filter(u => u.roles.includes(node.roleCode))
    return matched.length ? matched : [DEMO_USERS[2]]
  }
  const list = (node.userIds || []).map(getUserById)
  return list.length ? list : [DEMO_USERS[0]]
}

export function evalCondition(cond, formValues) {
  if (!cond || !cond.fieldKey) return true
  const raw = formValues?.[cond.fieldKey]
  const op = cond.operator || '>='
  const target = cond.value
  if (op === '==' || op === '=') return String(raw ?? '') === String(target ?? '')
  if (op === '!=') return String(raw ?? '') !== String(target ?? '')
  if (op === 'contains') return String(raw ?? '').includes(String(target ?? ''))
  const numVal = Number(raw)
  const numTarget = Number(target)
  if (Number.isNaN(numVal) || Number.isNaN(numTarget)) return false
  if (op === '>=') return numVal >= numTarget
  if (op === '>') return numVal > numTarget
  if (op === '<=') return numVal <= numTarget
  if (op === '<') return numVal < numTarget
  return false
}

export function resolveFlowSteps(rootNode, formValues, applicant) {
  const steps = []
  function walk(node) {
    if (!node) return
    if (node.type === 'APPROVER' || node.type === 'CC') {
      steps.push({
        nodeId: node.id,
        type: node.type,
        title: node.title,
        approverType: node.approverType,
        multiMode: node.multiMode || 'OR',
        actors: resolveNodeActors(node, applicant),
      })
    } else if (node.type === 'ROUTE' && Array.isArray(node.branches)) {
      let matched = node.branches.find(b => !b.isDefault && evalCondition(b.condition, formValues))
      if (!matched) matched = node.branches.find(b => b.isDefault) || node.branches[0]
      if (matched && matched.child) walk(matched.child)
    }
    if (node.child) walk(node.child)
  }
  walk(rootNode?.child)
  return steps
}

export function compileToBpmnPreview(tpl) {
  const elements = []
  const processKey = `light_${String(tpl.code || 'tpl').toLowerCase().replace(/[^a-z0-9]+/g, '_')}_v${tpl.version || 1}`
  elements.push({id: 'startEvent_1', bpmnType: 'StartEvent', name: '发起人提交', detail: `表单 Schema V${tpl.version || 1}（${(tpl.formSchema || []).length} 个字段）`})

  let idx = 1
  function walk(node, branchTag = '') {
    if (!node) return
    if (node.type === 'APPROVER') {
      idx += 1
      const assignDesc = node.approverType === 'DEPT_HEAD'
        ? 'assignee=${deptHeadResolver.resolve(starter)}'
        : node.approverType === 'ROLE'
          ? `candidateGroups=["${node.roleCode}"]`
          : `assignee/candidates=[${(node.userIds || []).map(id => getUserById(id).name).join(', ')}]`
      const multiDesc = node.multiMode === 'AND' ? '会签（全部通过 completionCondition=${nrOfCompletedInstances==nrOfInstances}）' : '或签（任一人通过）'
      elements.push({
        id: `userTask_${idx}`,
        bpmnType: 'UserTask',
        name: (branchTag ? `[${branchTag}] ` : '') + node.title,
        detail: `${assignDesc}；${multiDesc}`,
      })
    } else if (node.type === 'CC') {
      idx += 1
      const ccNames = resolveNodeActors(node).map(u => u.name).join('、')
      elements.push({
        id: `serviceTask_cc_${idx}`,
        bpmnType: 'ServiceTask (抄送)',
        name: (branchTag ? `[${branchTag}] ` : '') + node.title,
        detail: `异步写入抄送记录并推海能 Work 卡片（接收人：${ccNames}）`,
      })
    } else if (node.type === 'ROUTE' && Array.isArray(node.branches)) {
      idx += 1
      const gwId = `exclusiveGateway_${idx}`
      const condSummary = node.branches.map(b => {
        if (b.isDefault) return `${b.title}: defaultFlow`
        const c = b.condition || {}
        return `${b.title}: \${${c.fieldKey || 'var'} ${c.operator || '>='} ${typeof c.value === 'number' || /^\d+(\.\d+)?$/.test(String(c.value)) ? c.value : `'${c.value || ''}'`}}`
      }).join(' | ')
      elements.push({
        id: gwId,
        bpmnType: 'ExclusiveGateway',
        name: '条件分流网关',
        detail: condSummary,
      })
      for (const b of node.branches) {
        if (b.child) walk(b.child, b.title)
      }
      elements.push({
        id: `${gwId}_join`,
        bpmnType: 'ExclusiveGateway (汇合)',
        name: '分支汇合网关',
        detail: '汇聚各条件分支继续向下流转',
      })
    }
    if (node.child) walk(node.child, branchTag)
  }

  walk(tpl.flowTree?.child)
  elements.push({id: 'endEvent_1', bpmnType: 'EndEvent', name: '审批结束归档', detail: '自动更新审批单终态并触发结束通知'})
  return {processKey, version: tpl.version || 1, elements}
}

function buildSeedTemplates() {
  return [
    {
      id: 'TPL-1001',
      numId: 140100000000001,
      versionId: 140100000000102,
      code: 'LAB_MATERIAL',
      name: '实验室物资领用申请',
      category: '物资与采购',
      color: '#065798',
      description: '研发实验室日常试剂、耗材及小型器具领用审批，按金额自动分流。',
      visibility: {scope: 'ALL', depts: [], roles: []},
      status: 'PUBLISHED',
      version: 2,
      updatedAt: '2026-12-09 10:20',
      formSchema: [
        {key: 'itemName', type: 'text', label: '物资名称及规格', placeholder: '如：高温高压滤失仪配件', required: true},
        {key: 'dept', type: 'dept', label: '领用部门', placeholder: '请选择领用部门', required: true, conditionable: true},
        {key: 'amount', type: 'number', label: '预估金额', placeholder: '请输入预估金额', unit: '元', required: true, conditionable: true},
        {key: 'urgency', type: 'select', label: '紧急程度', placeholder: '请选择紧急程度', required: true, conditionable: true, options: ['常规领用', '项目加急', '现场应急']},
        {key: 'needDate', type: 'date', label: '期望领用日期', placeholder: '请选择日期', required: true},
        {key: 'reason', type: 'textarea', label: '用途说明', placeholder: '请简述试验项目及领用说明', required: true},
        {key: 'files', type: 'attachment', label: '清单附件', required: false, tip: '可附领用明细 PDF 或截图'},
      ],
      flowTree: {
        id: 'root_1001',
        type: 'START',
        title: '发起人',
        child: {
          id: 'route_1001',
          type: 'ROUTE',
          title: '条件分支',
          branches: [
            {
              id: 'br_1001_high',
              title: '大额领用（≥ 5000 元）',
              isDefault: false,
              condition: {fieldKey: 'amount', operator: '>=', value: 5000},
              child: {
                id: 'app_1001_1',
                type: 'APPROVER',
                title: '部门主管审批',
                approverType: 'DEPT_HEAD',
                userIds: ['u_chen'],
                roleCode: 'DEPT_MGR',
                multiMode: 'OR',
                child: {
                  id: 'app_1001_2',
                  type: 'APPROVER',
                  title: '物资与分管领导会签',
                  approverType: 'ROLE',
                  roleCode: 'MATERIAL_AUDITOR',
                  userIds: ['u_chen', 'u_zhao'],
                  multiMode: 'AND',
                  child: null,
                },
              },
            },
            {
              id: 'br_1001_low',
              title: '小额领用（默认其他情况）',
              isDefault: true,
              condition: null,
              child: {
                id: 'app_1001_3',
                type: 'APPROVER',
                title: '部门主管审批',
                approverType: 'DEPT_HEAD',
                userIds: ['u_chen'],
                roleCode: 'DEPT_MGR',
                multiMode: 'OR',
                child: null,
              },
            },
          ],
          child: {
            id: 'cc_1001',
            type: 'CC',
            title: '抄送综合办备案',
            ccTargetType: 'USER',
            userIds: ['u_wang'],
            roleCode: 'ADMIN_OFFICE',
            child: null,
          },
        },
      },
    },
    {
      id: 'TPL-1002',
      numId: 140100000000002,
      versionId: 140100000000201,
      code: 'TRAVEL_REIMBURSE',
      name: '项目差旅与费用报销',
      category: '费用与差旅',
      color: '#1D74C0',
      description: '油田现场服务、外协调研差旅与杂费报销审批。',
      visibility: {scope: 'ALL', depts: [], roles: []},
      status: 'PUBLISHED',
      version: 1,
      updatedAt: '2026-12-08 16:40',
      formSchema: [
        {key: 'tripTitle', type: 'text', label: '出差事由', placeholder: '如：渤海区块钻井液现场技术支持', required: true},
        {key: 'tripRange', type: 'daterange', label: '出差起止日期', placeholder: '请选择起止日期', required: true},
        {key: 'amount', type: 'number', label: '报销总金额', placeholder: '请输入报销金额', unit: '元', required: true, conditionable: true},
        {key: 'costItems', type: 'checkbox', label: '费用包含项', required: false, options: ['交通费', '住宿费', '补贴', '材料垫付']},
        {key: 'remark', type: 'textarea', label: '明细备注', placeholder: '请补充说明票据情况', required: false},
        {key: 'invoiceFiles', type: 'attachment', label: '电子发票与行程单', required: true, tip: '上传电子发票 PDF'},
      ],
      flowTree: {
        id: 'root_1002',
        type: 'START',
        title: '发起人',
        child: {
          id: 'app_1002_1',
          type: 'APPROVER',
          title: '部门主管审批',
          approverType: 'DEPT_HEAD',
          userIds: ['u_chen'],
          roleCode: 'DEPT_MGR',
          multiMode: 'OR',
          child: {
            id: 'app_1002_2',
            type: 'APPROVER',
            title: '分管财务复核',
            approverType: 'USER',
            userIds: ['u_zhao'],
            roleCode: 'FINANCE_VP',
            multiMode: 'OR',
            child: null,
          },
        },
      },
    },
    {
      id: 'TPL-1003',
      numId: 140100000000003,
      versionId: 140100000000301,
      code: 'SEAL_APPLY',
      name: '合同与文件用印申请',
      category: '行政与用印',
      color: '#0B7A75',
      description: '对外协议、技术确认函、资质证明盖章使用审批（仅工程技术研究院 / 综合管理部可见）。',
      visibility: {scope: 'DEPT', depts: ['工程技术研究院', '综合管理部'], roles: []},
      status: 'PUBLISHED',
      version: 1,
      updatedAt: '2026-12-08 11:15',
      formSchema: [
        {key: 'docTitle', type: 'text', label: '用印文件名称', placeholder: '请输入文件全称', required: true},
        {key: 'sealType', type: 'select', label: '印章类型', placeholder: '请选择印章类型', required: true, conditionable: true, options: ['公司公章', '合同专用章', '研究院技术章']},
        {key: 'dept', type: 'dept', label: '申请部门', placeholder: '请选择部门', required: true, conditionable: true},
        {key: 'copies', type: 'number', label: '用印份数', placeholder: '份数', unit: '份', required: true, conditionable: true},
        {key: 'keeper', type: 'user', label: '经办人', placeholder: '请选择经办人', required: false},
        {key: 'docFile', type: 'attachment', label: '待盖章文件正文', required: true, tip: '上传 PDF 定稿'},
      ],
      flowTree: {
        id: 'root_1003',
        type: 'START',
        title: '发起人',
        child: {
          id: 'app_1003_1',
          type: 'APPROVER',
          title: '部门主管或分管领导审批（或签）',
          approverType: 'USER',
          userIds: ['u_chen', 'u_zhao'],
          roleCode: 'DEPT_MGR',
          multiMode: 'OR',
          child: {
            id: 'cc_1003',
            type: 'CC',
            title: '抄送综合办登记用印',
            ccTargetType: 'USER',
            userIds: ['u_wang'],
            roleCode: 'ADMIN_OFFICE',
            child: null,
          },
        },
      },
    },
    {
      id: 'TPL-1004',
      numId: 140100000000004,
      versionId: 140100000000401,
      code: 'INTERNAL_MEMO',
      name: '部门内部请示签报',
      category: '综合请示',
      color: '#6C5CE7',
      description: '草稿状态示例：业务管理员可继续完善表单和节点后发布。',
      visibility: {scope: 'ROLE', depts: [], roles: ['PROJECT_MGR', 'DEPT_MGR']},
      status: 'DRAFT',
      version: 1,
      updatedAt: '2026-12-09 09:05',
      formSchema: [
        {key: 'subject', type: 'text', label: '请示主题', placeholder: '请输入主题', required: true},
        {key: 'content', type: 'textarea', label: '请示内容', placeholder: '请输入请示正文', required: true},
      ],
      flowTree: {
        id: 'root_1004',
        type: 'START',
        title: '发起人',
        child: {
          id: 'app_1004_1',
          type: 'APPROVER',
          title: '部门主管审批',
          approverType: 'DEPT_HEAD',
          userIds: ['u_chen'],
          roleCode: 'DEPT_MGR',
          multiMode: 'OR',
          child: null,
        },
      },
    },
  ]
}

function buildSeedInstances(templates) {
  const t1 = templates[0]
  const t2 = templates[1]
  const t3 = templates[2]
  return [
    {
      id: 'AP-20261209-001',
      numId: 150100000000001,
      templateId: t1.id,
      templateName: t1.name,
      templateVersion: t1.version,
      category: t1.category,
      applicantId: 'u_li',
      applicantName: '李建国',
      applicantDept: '工程技术研究院',
      createdAt: '2026-12-09 09:15',
      status: 'IN_PROGRESS',
      currentStepIndex: 0,
      version: 1,
      frozenFormSchema: clone(t1.formSchema),
      formValues: {
        itemName: '高温高压流变仪转子组件 × 2 套',
        dept: '工程技术研究院',
        amount: 8600,
        urgency: '项目加急',
        needDate: '2026-12-12',
        reason: '耐高温钻井液配方研发项目本周末开展 220℃ 稳定性复测，现有备件磨损需紧急领用替换。',
        files: ['高温高压流变仪领用清单.pdf'],
      },
      steps: [
        {
          nodeId: 'app_1001_1', type: 'APPROVER', title: '部门主管审批', multiMode: 'OR', status: 'PENDING',
          actors: [{userId: 'u_chen', userName: '陈静', decision: 'PENDING', comment: '', actedAt: ''}],
        },
        {
          nodeId: 'app_1001_2', type: 'APPROVER', title: '物资与分管领导会签', multiMode: 'AND', status: 'WAITING',
          actors: [
            {userId: 'u_chen', userName: '陈静', decision: 'PENDING', comment: '', actedAt: ''},
            {userId: 'u_zhao', userName: '赵明', decision: 'PENDING', comment: '', actedAt: ''},
          ],
        },
        {
          nodeId: 'cc_1001', type: 'CC', title: '抄送综合办备案', multiMode: 'OR', status: 'WAITING',
          actors: [{userId: 'u_wang', userName: '王芳', decision: 'CC', comment: '', actedAt: ''}],
        },
      ],
      ccUserIds: [],
    },
    {
      id: 'AP-20261209-002',
      numId: 150100000000002,
      templateId: t1.id,
      templateName: t1.name,
      templateVersion: t1.version,
      category: t1.category,
      applicantId: 'u_li',
      applicantName: '李建国',
      applicantDept: '工程技术研究院',
      createdAt: '2026-12-08 14:20',
      status: 'IN_PROGRESS',
      currentStepIndex: 1,
      version: 2,
      frozenFormSchema: clone(t1.formSchema),
      formValues: {
        itemName: '耐盐抗高温降滤失剂中试样品（50kg）',
        dept: '钻完井液作业部',
        amount: 12400,
        urgency: '常规领用',
        needDate: '2026-12-15',
        reason: '用于南海东部区块中试性能对标实验。',
        files: ['中试样品申领单.pdf'],
      },
      steps: [
        {
          nodeId: 'app_1001_1', type: 'APPROVER', title: '部门主管审批', multiMode: 'OR', status: 'APPROVED',
          actors: [{userId: 'u_chen', userName: '陈静', decision: 'APPROVED', comment: '同意领用，请按中试规范做好台账登记。', actedAt: '2026-12-08 15:02'}],
        },
        {
          nodeId: 'app_1001_2', type: 'APPROVER', title: '物资与分管领导会签', multiMode: 'AND', status: 'PENDING',
          actors: [
            {userId: 'u_chen', userName: '陈静', decision: 'APPROVED', comment: '库存核对充足，同意发放。', actedAt: '2026-12-08 16:10'},
            {userId: 'u_zhao', userName: '赵明', decision: 'PENDING', comment: '', actedAt: ''},
          ],
        },
        {
          nodeId: 'cc_1001', type: 'CC', title: '抄送综合办备案', multiMode: 'OR', status: 'WAITING',
          actors: [{userId: 'u_wang', userName: '王芳', decision: 'CC', comment: '', actedAt: ''}],
        },
      ],
      ccUserIds: [],
    },
    {
      id: 'AP-20261208-003',
      numId: 150100000000003,
      templateId: t2.id,
      templateName: t2.name,
      templateVersion: t2.version,
      category: t2.category,
      applicantId: 'u_li',
      applicantName: '李建国',
      applicantDept: '工程技术研究院',
      createdAt: '2026-12-07 10:00',
      status: 'REJECTED',
      currentStepIndex: 1,
      version: 2,
      frozenFormSchema: clone(t2.formSchema),
      formValues: {
        tripTitle: '塘沽作业基地钻井液配液站现场调试',
        tripRange: ['2026-12-01', '2026-12-04'],
        amount: 3480,
        costItems: ['交通费', '住宿费', '补贴'],
        remark: '含往返高铁票及 3 晚基地周边住宿。',
        invoiceFiles: ['高铁行程单_202612.pdf'],
      },
      steps: [
        {
          nodeId: 'app_1002_1', type: 'APPROVER', title: '部门主管审批', multiMode: 'OR', status: 'APPROVED',
          actors: [{userId: 'u_chen', userName: '陈静', decision: 'APPROVED', comment: '确认已现场出差，同意报销。', actedAt: '2026-12-07 11:30'}],
        },
        {
          nodeId: 'app_1002_2', type: 'APPROVER', title: '分管财务复核', multiMode: 'OR', status: 'REJECTED',
          actors: [{userId: 'u_zhao', userName: '赵明', decision: 'REJECTED', comment: '缺少住宿费电子发票附件，请补齐后复制重新发起。', actedAt: '2026-12-07 16:45'}],
        },
      ],
      ccUserIds: [],
    },
    {
      id: 'AP-20261206-004',
      numId: 150100000000004,
      templateId: t3.id,
      templateName: t3.name,
      templateVersion: t3.version,
      category: t3.category,
      applicantId: 'u_li',
      applicantName: '李建国',
      applicantDept: '工程技术研究院',
      createdAt: '2026-12-06 09:30',
      status: 'APPROVED',
      currentStepIndex: 2,
      version: 2,
      frozenFormSchema: clone(t3.formSchema),
      formValues: {
        docTitle: '2026 年度油化外协检测技术确认函',
        sealType: '研究院技术章',
        dept: '工程技术研究院',
        copies: 3,
        keeper: '李建国',
        docFile: ['技术确认函定稿_V3.pdf'],
      },
      steps: [
        {
          nodeId: 'app_1003_1', type: 'APPROVER', title: '部门主管或分管领导审批（或签）', multiMode: 'OR', status: 'APPROVED',
          actors: [
            {userId: 'u_chen', userName: '陈静', decision: 'APPROVED', comment: '内容核对无误，同意用印。', actedAt: '2026-12-06 10:15'},
            {userId: 'u_zhao', userName: '赵明', decision: 'SKIPPED', comment: '或签已由陈静通过', actedAt: ''},
          ],
        },
        {
          nodeId: 'cc_1003', type: 'CC', title: '抄送综合办登记用印', multiMode: 'OR', status: 'DONE',
          actors: [{userId: 'u_wang', userName: '王芳', decision: 'CC', comment: '已自动送达抄送人', actedAt: '2026-12-06 10:15'}],
        },
      ],
      ccUserIds: ['u_wang', 'u_li'],
    },
  ]
}

function loadInitial() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (Array.isArray(raw?.templates) && Array.isArray(raw?.instances)) {
      // 兼容过渡状态名自动迁移为定稿 OpenAPI 枚举
      raw.instances.forEach(i => {
        if (i.status === 'RUNNING') i.status = 'IN_PROGRESS'
        if (i.status === 'REVOKED') i.status = 'WITHDRAWN'
      })
      return raw
    }
  } catch {}
  const templates = buildSeedTemplates()
  return {currentUserId: 'u_chen', templates, instances: buildSeedInstances(templates)}
}

const init = loadInitial()
export const store = reactive({
  currentUserId: init.currentUserId || 'u_chen',
  templates: init.templates,
  instances: init.instances,
})

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      currentUserId: store.currentUserId,
      templates: store.templates,
      instances: store.instances,
    }))
  } catch {}
}

export function resetStore() {
  const tpls = buildSeedTemplates()
  store.templates.splice(0, store.templates.length, ...tpls)
  store.instances.splice(0, store.instances.length, ...buildSeedInstances(tpls))
  store.currentUserId = 'u_chen'
  persist()
}

export function isPendingForUser(inst, userId) {
  if (inst.status !== 'IN_PROGRESS') return false
  const step = inst.steps[inst.currentStepIndex]
  if (!step || step.type !== 'APPROVER') return false
  return step.actors.some(a => a.userId === userId && a.decision === 'PENDING')
}

export function isHandledByUser(inst, userId) {
  return inst.steps.some(s => s.type === 'APPROVER' && s.actors.some(a => a.userId === userId && (a.decision === 'APPROVED' || a.decision === 'REJECTED')))
}

export function canWithdraw(inst, userId) {
  if (inst.status !== 'IN_PROGRESS' || inst.applicantId !== userId) return false
  return !inst.steps.some(s => s.type === 'APPROVER' && s.actors.some(a => a.decision === 'APPROVED' || a.decision === 'REJECTED'))
}

export function getInstancePermissions(inst, userId = store.currentUserId) {
  const pending = isPendingForUser(inst, userId)
  return {
    canApprove: pending,
    canReject: pending,
    canWithdraw: canWithdraw(inst, userId),
    canCopyReinitiate: (inst.status === 'REJECTED' || inst.status === 'WITHDRAWN') && inst.applicantId === userId,
  }
}

export function isTemplateVisibleToUser(tpl, user = currentUser()) {
  if (tpl.status !== 'PUBLISHED') return false
  const vis = tpl.visibility || {scope: 'ALL'}
  if (vis.scope === 'DEPT' && vis.depts?.length && !vis.depts.includes(user.dept)) return false
  if (vis.scope === 'ROLE' && vis.roles?.length && !vis.roles.some(r => user.roles.includes(r))) return false
  return true
}

export function saveTemplate(tpl, publish = false) {
  const copy = clone(tpl)
  copy.updatedAt = nowStr()
  const idx = store.templates.findIndex(t => t.id === copy.id)
  if (publish) {
    copy.status = 'PUBLISHED'
    if (idx >= 0 && store.templates[idx].status === 'PUBLISHED') {
      copy.version = (store.templates[idx].version || 1) + 1
    } else if (idx >= 0 && !copy.version) {
      copy.version = 1
    }
    copy.versionId = (copy.versionId || 140100000000500) + 1
  }
  if (idx >= 0) {
    store.templates.splice(idx, 1, copy)
  } else {
    const num = 1000 + store.templates.length + 1
    copy.id = `TPL-${num}`
    copy.numId = 140100000000000 + store.templates.length + 1
    copy.versionId = 140100000000000 + (store.templates.length + 1) * 100 + (copy.version || 1)
    store.templates.unshift(copy)
  }
  persist()
  return copy
}

export function toggleTemplateStatus(tplId) {
  const t = store.templates.find(x => x.id === tplId)
  if (!t) throw createRestError(400, '审批模板不存在')
  t.status = t.status === 'PUBLISHED' ? 'DISABLED' : 'PUBLISHED'
  t.updatedAt = nowStr()
  persist()
  return t
}

export function duplicateTemplate(tplId) {
  const src = store.templates.find(x => x.id === tplId)
  if (!src) return null
  const copy = clone(src)
  copy.id = `TPL-${1000 + store.templates.length + 1}`
  copy.numId = 140100000000000 + store.templates.length + 1
  copy.versionId = 140100000000000 + (store.templates.length + 1) * 100 + 1
  copy.code = `${src.code}_COPY`
  copy.name = `${src.name}（副本）`
  copy.status = 'DRAFT'
  copy.version = 1
  copy.updatedAt = nowStr()
  store.templates.unshift(copy)
  persist()
  return copy
}

export function launchApproval(templateId, formValues, copiedFromInstanceId = null) {
  const tpl = store.templates.find(t => t.id === templateId || String(t.numId) === String(templateId))
  if (!tpl) throw createRestError(400, '审批模板不存在')
  if (tpl.status !== 'PUBLISHED') throw createRestError(400, '仅已发布状态的审批模板允许发起')
  const applicant = currentUser()
  const resolved = resolveFlowSteps(tpl.flowTree, formValues, applicant)
  const steps = resolved.map(s => ({
    nodeId: s.nodeId,
    type: s.type,
    title: s.title,
    multiMode: s.multiMode,
    status: 'WAITING',
    actors: s.actors.map(u => ({
      userId: u.id,
      userName: u.name,
      decision: s.type === 'CC' ? 'CC' : 'PENDING',
      comment: '',
      actedAt: '',
    })),
  }))

  const inst = {
    id: `AP-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${String(store.instances.length + 1).padStart(3, '0')}`,
    numId: 150100000000000 + store.instances.length + 1,
    templateId: tpl.id,
    templateName: tpl.name,
    templateVersion: tpl.version,
    category: tpl.category,
    applicantId: applicant.id,
    applicantName: applicant.name,
    applicantDept: applicant.dept,
    copiedFromInstanceId,
    createdAt: nowStr(),
    status: 'IN_PROGRESS',
    currentStepIndex: 0,
    version: 1,
    frozenFormSchema: clone(tpl.formSchema),
    formValues: clone(formValues),
    steps,
    ccUserIds: [],
  }

  advancePastCc(inst)
  store.instances.unshift(inst)
  persist()
  return inst
}

function advancePastCc(inst) {
  while (inst.currentStepIndex < inst.steps.length) {
    const step = inst.steps[inst.currentStepIndex]
    if (step.type === 'CC') {
      step.status = 'DONE'
      const ts = nowStr()
      for (const a of step.actors) {
        a.actedAt = ts
        a.comment = '已自动送达抄送人'
        if (!inst.ccUserIds.includes(a.userId)) inst.ccUserIds.push(a.userId)
      }
      inst.currentStepIndex += 1
    } else {
      step.status = 'PENDING'
      return
    }
  }
  inst.status = 'APPROVED'
}

export function approveTask(instanceId, comment, operatorId = store.currentUserId) {
  const inst = store.instances.find(i => i.id === instanceId || String(i.numId) === String(instanceId))
  if (!inst || inst.status !== 'IN_PROGRESS') throw createRestError(400, '当前审批单不可审批')
  const step = inst.steps[inst.currentStepIndex]
  if (!step || step.type !== 'APPROVER') throw createRestError(400, '当前无待审批节点')
  const actor = step.actors.find(a => a.userId === operatorId && a.decision === 'PENDING')
  if (!actor) throw createRestError(400, '当前账号不是本节点待办审批人')

  actor.decision = 'APPROVED'
  actor.comment = comment?.trim() || '同意'
  actor.actedAt = nowStr()

  const stepPassed = step.multiMode === 'AND'
    ? step.actors.every(a => a.decision === 'APPROVED')
    : true

  if (stepPassed) {
    if (step.multiMode !== 'AND') {
      for (const other of step.actors) {
        if (other.decision === 'PENDING') {
          other.decision = 'SKIPPED'
          other.comment = `或签已由${actor.userName}通过`
        }
      }
    }
    step.status = 'APPROVED'
    inst.currentStepIndex += 1
    advancePastCc(inst)
  }
  inst.version = (inst.version || 1) + 1
  persist()
  return inst
}

export function rejectTask(instanceId, comment, operatorId = store.currentUserId) {
  const inst = store.instances.find(i => i.id === instanceId || String(i.numId) === String(instanceId))
  if (!inst || inst.status !== 'IN_PROGRESS') throw createRestError(400, '当前审批单不可驳回')
  const step = inst.steps[inst.currentStepIndex]
  const actor = step?.actors.find(a => a.userId === operatorId && a.decision === 'PENDING')
  if (!actor) throw createRestError(400, '当前账号不是本节点待办审批人')
  if (!String(comment || '').trim()) throw createRestError(400, '请填写驳回原因', ['comment 不能为空'])

  actor.decision = 'REJECTED'
  actor.comment = comment.trim()
  actor.actedAt = nowStr()
  step.status = 'REJECTED'
  inst.status = 'REJECTED'
  inst.version = (inst.version || 1) + 1
  persist()
  return inst
}

export function withdrawInstance(instanceId, operatorId = store.currentUserId) {
  const inst = store.instances.find(i => i.id === instanceId || String(i.numId) === String(instanceId))
  if (!inst || !canWithdraw(inst, operatorId)) throw createRestError(400, '当前审批单已进入审批，不可撤回')
  inst.status = 'WITHDRAWN'
  inst.version = (inst.version || 1) + 1
  persist()
  return inst
}

// ============================================================================
// REST-aligned Mock Handler（对齐 openapi-3.0.json `/lightApproval/...` 与 PageC）
// ============================================================================
export async function handleLightApproval(path, method, d = {}) {
  // 1. P14 模板分页（返回 PageC: { pageNum, total, results }）
  const tplPage = path.match(/^\/lightApproval\/template\/(\d+)\/(\d+)$/)
  if (tplPage && method === 'GET') {
    const pageNum = Number(tplPage[1])
    const pageSize = Number(tplPage[2])
    const kw = String(d.keyword || '').trim().toLowerCase()
    const filtered = store.templates.filter(t => {
      if (kw && !t.name.toLowerCase().includes(kw) && !t.code.toLowerCase().includes(kw)) return false
      if (d.category && t.category !== d.category) return false
      if (d.state && t.status !== d.state) return false
      return true
    })
    const start = (pageNum - 1) * pageSize
    return clone({
      pageNum,
      total: filtered.length,
      results: filtered.slice(start, start + pageSize),
    })
  }

  // 2. P15 可发起模板
  if (path === '/lightApproval/template/available' && method === 'GET') {
    const kw = String(d.keyword || '').trim().toLowerCase()
    const me = currentUser()
    return clone(store.templates.filter(t => {
      if (!isTemplateVisibleToUser(t, me)) return false
      if (kw && !t.name.toLowerCase().includes(kw)) return false
      if (d.category && t.category !== d.category) return false
      return true
    }))
  }

  // 3. 模板草稿保存 / 更新
  if (path === '/lightApproval/template/draft' && (method === 'POST' || method === 'PUT')) {
    if (!d.name?.trim()) throw createRestError(400, '请填写审批模板名称', ['name 不能为空'])
    if (!Array.isArray(d.formSchema) || !d.formSchema.length) throw createRestError(400, '请至少添加一个表单字段', ['formSchema 不能为空'])
    return clone(saveTemplate(d, false))
  }

  // 4. 模板编译预览 / 发布 / 启停 / 详情
  const compileMatch = path.match(/^\/lightApproval\/template\/version\/([^/]+)\/compilePreview$/)
  if (compileMatch && method === 'POST') {
    const tpl = d.formSchema ? d : store.templates.find(t => String(t.versionId) === compileMatch[1] || t.id === compileMatch[1])
    if (!tpl) throw createRestError(400, '未找到对应模板版本')
    return clone(compileToBpmnPreview(tpl))
  }

  const pubMatch = path.match(/^\/lightApproval\/template\/version\/([^/]+)\/publish$/)
  if (pubMatch && method === 'POST') {
    const tpl = d.formSchema ? d : store.templates.find(t => String(t.versionId) === pubMatch[1] || t.id === pubMatch[1])
    if (!tpl) throw createRestError(400, '未找到待发布模板')
    return clone(saveTemplate(tpl, true))
  }

  const stateMatch = path.match(/^\/lightApproval\/template\/([^/]+)\/state$/)
  if (stateMatch && method === 'POST') {
    return clone(toggleTemplateStatus(stateMatch[1]))
  }

  const tplDetail = path.match(/^\/lightApproval\/template\/([^/]+)$/)
  if (tplDetail && method === 'GET') {
    const tpl = store.templates.find(t => t.id === tplDetail[1] || String(t.numId) === tplDetail[1])
    if (!tpl) throw createRestError(400, '审批模板不存在')
    return clone(tpl)
  }

  // 5. P15 实时路径预览 & 发起审批
  if (path === '/lightApproval/instance/previewPath' && method === 'POST') {
    const tpl = store.templates.find(t => t.id === d.templateId || String(t.numId) === String(d.templateId))
    if (!tpl) throw createRestError(400, '审批模板不存在')
    return clone({steps: resolveFlowSteps(tpl.flowTree, d.formData || {}, currentUser())})
  }

  if (path === '/lightApproval/instance' && method === 'POST') {
    return clone(launchApproval(d.templateId, d.formData || {}, d.copiedFromInstanceId || null))
  }

  // 6. P16 审批中心分页（返回 PageC: { pageNum, total, results }；tab=TODO|DONE|CC|INITIATED）
  const instPage = path.match(/^\/lightApproval\/instance\/(\d+)\/(\d+)$/)
  if (instPage && method === 'GET') {
    const pageNum = Number(instPage[1])
    const pageSize = Number(instPage[2])
    const tab = String(d.tab || 'TODO').toUpperCase()
    const uidCur = d.userId || store.currentUserId
    const kw = String(d.keyword || '').trim().toLowerCase()
    const base = store.instances.filter(i => {
      if (tab === 'TODO' || tab === 'PENDING') return isPendingForUser(i, uidCur)
      if (tab === 'DONE' || tab === 'HANDLED') return isHandledByUser(i, uidCur)
      if (tab === 'INITIATED' || tab === 'MINE') return i.applicantId === uidCur
      if (tab === 'CC') return i.ccUserIds?.includes(uidCur)
      return true
    })
    const filtered = base.filter(i => {
      if (d.state && i.status !== d.state) return false
      if (kw && !i.id.toLowerCase().includes(kw) && !i.templateName.toLowerCase().includes(kw) && !i.applicantName.toLowerCase().includes(kw)) return false
      return true
    })
    const start = (pageNum - 1) * pageSize
    return clone({
      pageNum,
      total: filtered.length,
      results: filtered.slice(start, start + pageSize),
    })
  }

  // 7. 审批单详情 / 同意 / 驳回 / 撤回 / 复制重提
  const instAct = path.match(/^\/lightApproval\/instance\/([^/]+)\/(approve|reject|withdraw|copyDraft)$/)
  if (instAct) {
    const [, instId, act] = instAct
    if (act === 'approve' && method === 'POST') return clone(approveTask(instId, d.comment, d.operatorId || store.currentUserId))
    if (act === 'reject' && method === 'POST') return clone(rejectTask(instId, d.comment, d.operatorId || store.currentUserId))
    if (act === 'withdraw' && method === 'POST') return clone(withdrawInstance(instId, d.operatorId || store.currentUserId))
    if (act === 'copyDraft' && method === 'GET') {
      const inst = store.instances.find(i => i.id === instId || String(i.numId) === instId)
      if (!inst) throw createRestError(400, '审批单不存在')
      const tpl = store.templates.find(t => t.id === inst.templateId)
      return clone({template: tpl, formData: inst.formValues, copiedFromInstanceId: inst.id})
    }
  }

  const instDetail = path.match(/^\/lightApproval\/instance\/([^/]+)$/)
  if (instDetail && method === 'GET') {
    const inst = store.instances.find(i => i.id === instDetail[1] || String(i.numId) === instDetail[1])
    if (!inst) throw createRestError(400, '审批单不存在')
    return clone({...inst, permissions: getInstancePermissions(inst, d.userId || store.currentUserId)})
  }

  throw createRestError(404, '未支持的轻审批离线接口：' + path)
}
