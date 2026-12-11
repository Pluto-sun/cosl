import {reactive} from 'vue'

export const DEMO_USERS = [
  {id: 'u_chen', userId: 202, name: '陈静', dept: '工程技术研究院', title: '部门审核岗 / 模板管理员', roles: ['DEPT_MGR', 'MATERIAL_AUDITOR', 'LIGHT_TPL_ADMIN'], permissions: ['VIEW', 'INSERT', 'UPDATE', 'PUBLISH', 'DISABLE', 'LAUNCH', 'APPROVE']},
  {id: 'u_li', userId: 201, name: '李建国', dept: '工程技术研究院', title: '项目经理', roles: ['STAFF', 'PROJECT_MGR'], permissions: ['VIEW', 'LAUNCH', 'APPROVE']},
  {id: 'u_zhao', userId: 203, name: '赵明', dept: '财务与物资管理部', title: '分管领导 / 模板管理员', roles: ['FINANCE_VP', 'MATERIAL_AUDITOR', 'LIGHT_TPL_ADMIN'], permissions: ['VIEW', 'INSERT', 'UPDATE', 'PUBLISH', 'DISABLE', 'LAUNCH', 'APPROVE']},
  {id: 'u_wang', userId: 204, name: '王芳', dept: '综合管理部', title: '综合办文员', roles: ['ADMIN_OFFICE'], permissions: ['VIEW', 'LAUNCH', 'APPROVE']},
]

export const DEMO_ROLES = [
  {code: 'DEPT_MGR', name: '部门审核岗'},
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

export const FIELD_TYPE_META = {
  text: {label: '单行文本', tag: 'info'},
  textarea: {label: '多行文本', tag: 'info'},
  number: {label: '金额 / 数字', tag: 'primary'},
  date: {label: '日期选择', tag: 'info'},
  daterange: {label: '日期区间', tag: 'info'},
  select: {label: '下拉单选', tag: 'success'},
  checkbox: {label: '多选框', tag: 'info'},
  user: {label: '人员选择', tag: 'info'},
  dept: {label: '部门选择', tag: 'info'},
  attachment: {label: '附件上传', tag: 'warning'},
}

// V1.4 硬性规则：仅「金额（数字）」或「单选」且为表单必填项（required === true）方可用于条件分支
export function isConditionEligibleField(field) {
  return Boolean(field && field.required === true && (field.type === 'number' || field.type === 'select'))
}

function normalizeLowCodeFields(rawFields) {
  return rawFields.map(f => ({
    ...f,
    required: Boolean(f.required),
    conditionEligible: isConditionEligibleField(f),
  }))
}

// ============================================================================
// 客户零代码平台已发布表单样本库（只读元数据，关联流程后由零代码侧锁定不可修改）
// ============================================================================
const SEED_LOW_CODE_FORMS = [
  {
    formId: 'LC_FORM_LAB_001',
    formCode: 'LAB_MATERIAL_FORM',
    formName: '实验室物资领用申请表',
    formVersion: 'V2.1',
    category: '物资与采购',
    publishedAt: '2026-12-01 14:00:00',
    lockedByFlow: true,
    fields: normalizeLowCodeFields([
      {key: 'itemName', type: 'text', label: '物资名称及规格', placeholder: '如：高温高压滤失仪配件', required: true},
      {key: 'dept', type: 'dept', label: '领用部门', placeholder: '请选择领用部门', required: true},
      {key: 'amount', type: 'number', label: '预估金额', placeholder: '请输入预估金额', unit: '元', required: true},
      {key: 'urgency', type: 'select', label: '紧急程度', placeholder: '请选择紧急程度', required: true, options: ['常规领用', '项目加急', '现场应急']},
      {key: 'budgetRef', type: 'number', label: '参考预算金额', placeholder: '选填参考金额（非必填不可作条件）', unit: '元', required: false},
      {key: 'storageZone', type: 'select', label: '建议出库库区', placeholder: '选填出库库区（非必填不可作条件）', required: false, options: ['主库房', '危化品专库', '现场暂存区']},
      {key: 'needDate', type: 'date', label: '期望领用日期', placeholder: '请选择日期', required: true},
      {key: 'reason', type: 'textarea', label: '用途说明', placeholder: '请简述试验项目及领用说明', required: true},
      {key: 'files', type: 'attachment', label: '清单附件', required: false, tip: '可附领用明细 PDF 或截图（复用平台文件服务）'},
    ]),
  },
  {
    formId: 'LC_FORM_TRAVEL_002',
    formCode: 'TRAVEL_REIMBURSE_FORM',
    formName: '科研差旅费用报销单',
    formVersion: 'V1.4',
    category: '费用与差旅',
    publishedAt: '2026-12-03 09:30:00',
    lockedByFlow: true,
    fields: normalizeLowCodeFields([
      {key: 'tripTitle', type: 'text', label: '出差事由', placeholder: '如：渤海区块钻井液现场技术支持', required: true},
      {key: 'tripRange', type: 'daterange', label: '出差起止日期', placeholder: '请选择起止日期', required: true},
      {key: 'amount', type: 'number', label: '报销总金额', placeholder: '请输入报销金额', unit: '元', required: true},
      {key: 'travelType', type: 'select', label: '差旅类型', placeholder: '请选择差旅类型', required: true, options: ['海上平台现场', '国内基地外协', '学术会议调研']},
      {key: 'subsidyAmt', type: 'number', label: '补贴参考金额', placeholder: '选填补贴金额', unit: '元', required: false},
      {key: 'costItems', type: 'checkbox', label: '费用包含项', required: false, options: ['交通费', '住宿费', '补贴', '材料垫付']},
      {key: 'remark', type: 'textarea', label: '明细备注', placeholder: '请补充说明票据情况', required: false},
      {key: 'invoiceFiles', type: 'attachment', label: '电子发票与行程单', required: true, tip: '上传电子发票 PDF'},
    ]),
  },
  {
    formId: 'LC_FORM_SEAL_003',
    formCode: 'SEAL_APPLY_FORM',
    formName: '行政用印申请单',
    formVersion: 'V1.2',
    category: '行政与用印',
    publishedAt: '2026-12-04 16:15:00',
    lockedByFlow: true,
    fields: normalizeLowCodeFields([
      {key: 'docTitle', type: 'text', label: '用印文件名称', placeholder: '请输入文件全称', required: true},
      {key: 'sealType', type: 'select', label: '印章类型', placeholder: '请选择印章类型', required: true, options: ['公司公章', '合同专用章', '研究院技术章']},
      {key: 'copies', type: 'number', label: '用印份数', placeholder: '份数', unit: '份', required: true},
      {key: 'dept', type: 'dept', label: '申请部门', placeholder: '请选择部门', required: true},
      {key: 'dispatchType', type: 'select', label: '文件送达方式', placeholder: '选填送达方式', required: false, options: ['现场自取', '机要邮寄', '电子扫描归档']},
      {key: 'keeper', type: 'user', label: '经办人', placeholder: '请选择经办人', required: false},
      {key: 'docFile', type: 'attachment', label: '待盖章文件正文', required: true, tip: '上传 PDF 定稿'},
    ]),
  },
  {
    formId: 'LC_FORM_MEMO_004',
    formCode: 'GENERAL_MEMO_FORM',
    formName: '综合事务请示单',
    formVersion: 'V1.0',
    category: '综合请示',
    publishedAt: '2026-12-06 11:00:00',
    lockedByFlow: true,
    fields: normalizeLowCodeFields([
      {key: 'subject', type: 'text', label: '请示主题', placeholder: '请输入请示主题', required: true},
      {key: 'memoCategory', type: 'select', label: '请示类别', placeholder: '请选择请示类别', required: true, options: ['科研立项请示', '设备调拨请示', '外协事项请示']},
      {key: 'estimatedCost', type: 'number', label: '预计涉及金额', placeholder: '选填预计金额', unit: '元', required: false},
      {key: 'content', type: 'textarea', label: '请示内容', placeholder: '请输入请示正文', required: true},
      {key: 'refFiles', type: 'attachment', label: '支撑材料附件', required: false, tip: '支持上传说明材料'},
    ]),
  },
  {
    formId: 'LC_FORM_NOTICE_005',
    formCode: 'ROUTINE_NOTICE_FORM',
    formName: '部门常规事项报备单（无条件字段）',
    formVersion: 'V1.0',
    category: '综合请示',
    publishedAt: '2026-12-08 10:00:00',
    lockedByFlow: false,
    fields: normalizeLowCodeFields([
      {key: 'title', type: 'text', label: '报备事项名称', placeholder: '请输入报备事项', required: true},
      {key: 'reportDate', type: 'date', label: '报备日期', placeholder: '请选择日期', required: true},
      {key: 'dept', type: 'dept', label: '报备部门', placeholder: '请选择部门', required: true},
      {key: 'optionalBudget', type: 'number', label: '参考金额（非必填）', placeholder: '选填', unit: '元', required: false},
      {key: 'optionalType', type: 'select', label: '参考类型（非必填）', placeholder: '选填', required: false, options: ['日常报备', '专项说明']},
      {key: 'note', type: 'textarea', label: '报备说明', placeholder: '请填写报备内容', required: true},
    ]),
  },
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

const STORAGE_KEY = 'cosl-owp-final-m5-v14'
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

// ============================================================================
// 零代码平台模拟服务（表单列表、字段元数据 JSON、数据持久化与回显）
// ============================================================================
export function listPublishedLowCodeForms(query = {}) {
  const kw = String(query.keyword || '').trim().toLowerCase()
  const cat = String(query.category || '').trim()
  const boundIds = new Set(store.templates.map(t => t.formId).filter(Boolean))
  return SEED_LOW_CODE_FORMS
    .filter(f => {
      if (cat && f.category !== cat) return false
      if (kw && !f.formName.toLowerCase().includes(kw) && !f.formCode.toLowerCase().includes(kw) && !f.formId.toLowerCase().includes(kw)) return false
      return true
    })
    .map(f => ({
      formId: f.formId,
      formCode: f.formCode,
      formName: f.formName,
      formVersion: f.formVersion,
      category: f.category,
      publishedAt: f.publishedAt,
      boundByFlow: boundIds.has(f.formId) || Boolean(f.lockedByFlow),
      lockedByFlow: boundIds.has(f.formId) || Boolean(f.lockedByFlow),
      fieldCount: f.fields.length,
      conditionFieldCount: f.fields.filter(x => x.conditionEligible).length,
    }))
}

export function getLowCodeFormSchema(formId) {
  const hit = SEED_LOW_CODE_FORMS.find(f => f.formId === formId)
  if (!hit) return null
  const boundIds = new Set(store.templates.map(t => t.formId).filter(Boolean))
  return clone({
    formId: hit.formId,
    formCode: hit.formCode,
    formName: hit.formName,
    formVersion: hit.formVersion,
    category: hit.category,
    publishedAt: hit.publishedAt,
    boundByFlow: boundIds.has(hit.formId) || Boolean(hit.lockedByFlow),
    lockedByFlow: boundIds.has(hit.formId) || Boolean(hit.lockedByFlow),
    fields: hit.fields,
  })
}

export function getLowCodeFormFields(formId) {
  const schema = getLowCodeFormSchema(formId)
  return schema ? schema.fields : []
}

export function getConditionEligibleFields(formId) {
  return getLowCodeFormFields(formId).filter(isConditionEligibleField)
}

export function saveLowCodeFormData(formId, formValues, options = {}) {
  if (options.simulateFailure) {
    throw createRestError(500, '客户零代码平台表单数据保存失败（服务超时），已拦截流程发起，未生成孤立审批单', ['lowCodeFormSaveFailed'])
  }
  const schema = getLowCodeFormSchema(formId)
  if (!schema) {
    throw createRestError(400, `零代码表单 ${formId || '(空)'} 不存在或未发布`, ['formId 无效'])
  }
  for (const f of schema.fields) {
    if (!f.required) continue
    const v = formValues?.[f.key]
    const empty = v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0)
    if (empty) {
      throw createRestError(400, `请填写必填项「${f.label}」`, [`${f.key} 不能为空`])
    }
  }
  const day = new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const nextNo = String(Object.keys(store.lowCodeDataRecords).length + 1).padStart(4, '0')
  const formDataId = `LC_DATA_${day}_${nextNo}`
  const cleaned = {}
  for (const f of schema.fields) {
    if (formValues && formValues[f.key] !== undefined) {
      cleaned[f.key] = clone(formValues[f.key])
    }
  }
  store.lowCodeDataRecords[formDataId] = {
    formId,
    formDataId,
    savedAt: nowStr(),
    data: cleaned,
  }
  persist()
  return {formId, formDataId, savedAt: store.lowCodeDataRecords[formDataId].savedAt}
}

export function getLowCodeFormData(formId, formDataId) {
  const rec = store.lowCodeDataRecords?.[formDataId]
  if (!rec) return {}
  if (formId && rec.formId && rec.formId !== formId) return {}
  return clone(rec.data || {})
}

export function extractConditionValues(formId, formValues) {
  const out = {}
  for (const f of getConditionEligibleFields(formId)) {
    if (formValues && formValues[f.key] !== undefined && formValues[f.key] !== '') {
      out[f.key] = formValues[f.key]
    }
  }
  return out
}

export function resolveNodeActors(node, applicant) {
  if (node.type === 'CC') {
    if (node.ccTargetType === 'ROLE') {
      return DEMO_USERS.filter(u => u.roles.includes(node.roleCode))
    }
    const list = (node.userIds || []).map(getUserById)
    return list.length ? list : [DEMO_USERS[3]]
  }
  if (node.approverType === 'ROLE') {
    const matched = DEMO_USERS.filter(u => u.roles.includes(node.roleCode))
    return matched.length ? matched : [DEMO_USERS[0]]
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

// 校验流程树节点与条件分支字段合规性（仅允许必填的金额/单选字段）
export function validateFlowTree(flowTree, formId) {
  const errors = []
  const eligibleMap = new Map(getConditionEligibleFields(formId).map(f => [f.key, f]))
  function walk(node) {
    if (!node) return
    if (node.type === 'APPROVER') {
      if (node.approverType === 'ROLE' && !node.roleCode) {
        errors.push(`审批节点「${node.title || node.id}」未选择平台角色`)
      } else if (node.approverType === 'USER' && !(node.userIds && node.userIds.length)) {
        errors.push(`审批节点「${node.title || node.id}」未选择审批人员`)
      } else if (!['ROLE', 'USER'].includes(node.approverType)) {
        errors.push(`审批节点「${node.title || node.id}」审批人类型不合法（仅支持指定角色或指定人员）`)
      }
    } else if (node.type === 'ROUTE' && Array.isArray(node.branches)) {
      if (node.branches.length < 2) {
        errors.push(`条件分支节点「${node.title || node.id}」至少需要 2 条分支`)
      }
      for (const br of node.branches) {
        if (!br.isDefault) {
          const fk = br.condition?.fieldKey
          if (!fk || !eligibleMap.has(fk)) {
            errors.push(`条件分支「${br.title || br.id}」引用的字段不合法，仅允许所绑定零代码表单中必填的金额/单选字段`)
          } else if (br.condition?.value === undefined || br.condition?.value === null || String(br.condition.value).trim() === '') {
            errors.push(`条件分支「${br.title || br.id}」未填写比较值`)
          }
        }
        if (br.child) walk(br.child)
      }
    }
    if (node.child) walk(node.child)
  }
  walk(flowTree?.child)
  return errors
}

// 更换绑定零代码表单时清理失效条件字段
export function pruneInvalidConditionsForForm(flowTree, newFormId) {
  const eligibleKeys = new Set(getConditionEligibleFields(newFormId).map(f => f.key))
  const clearedBranches = []
  function walk(node) {
    if (!node) return
    if (node.type === 'ROUTE' && Array.isArray(node.branches)) {
      for (const br of node.branches) {
        if (!br.isDefault && br.condition?.fieldKey && !eligibleKeys.has(br.condition.fieldKey)) {
          clearedBranches.push(br.title || br.id)
          br.condition.fieldKey = ''
          br.condition.value = ''
        }
        if (br.child) walk(br.child)
      }
    }
    if (node.child) walk(node.child)
  }
  walk(flowTree?.child)
  return clearedBranches
}

export function compileToBpmnPreview(tpl) {
  const form = getLowCodeFormSchema(tpl.formId)
  const fieldCount = form ? form.fields.length : 0
  const elements = []
  const processKey = `light_${String(tpl.code || 'tpl').toLowerCase().replace(/[^a-z0-9]+/g, '_')}_v${tpl.version || 1}`
  elements.push({
    id: 'startEvent_1',
    bpmnType: 'StartEvent',
    name: '发起人提交',
    detail: `绑定零代码表单 ${tpl.formId || '未绑定'}（${form?.formName || tpl.formName || '—'}，${fieldCount} 个字段，零快照）`,
  })

  let idx = 1
  function walk(node, branchTag = '') {
    if (!node) return
    if (node.type === 'APPROVER') {
      idx += 1
      const assignDesc = node.approverType === 'ROLE'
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
        detail: `异步写入抄送记录并推海能模板 1021 卡片（接收人：${ccNames}）`,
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
  elements.push({id: 'endEvent_1', bpmnType: 'EndEvent', name: '审批结束归档', detail: '自动更新审批单终态并回写流程实例状态（仅绑定 formId + formDataId）'})
  return {processKey, version: tpl.version || 1, formId: tpl.formId, formName: form?.formName || tpl.formName || '', elements}
}

// ============================================================================
// 预置轻审批模板（V1.4：仅存 formId + formName，不存 formSchema 快照）
// ============================================================================
function buildSeedTemplates() {
  return [
    {
      id: 'TPL-1001',
      numId: 180000000001001,
      versionId: 180000000002002,
      code: 'LAB_MATERIAL',
      name: '实验室物资领用申请',
      category: '物资与采购',
      color: '#065798',
      description: '研发实验室日常试剂、耗材及小型器具领用审批，绑定零代码表单并按金额自动分流。',
      visibility: {scope: 'ALL', depts: [], roles: []},
      status: 'PUBLISHED',
      version: 2,
      updatedAt: '2026-12-11 10:20',
      formId: 'LC_FORM_LAB_001',
      formName: '实验室物资领用申请表',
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
                title: '部门审核岗审批',
                approverType: 'ROLE',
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
                title: '部门审核岗审批',
                approverType: 'ROLE',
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
      numId: 180000000001002,
      versionId: 180000000002201,
      code: 'TRAVEL_REIMBURSE',
      name: '项目差旅与费用报销',
      category: '费用与差旅',
      color: '#1D74C0',
      description: '油田现场服务、外协调研差旅与杂费报销审批。',
      visibility: {scope: 'ALL', depts: [], roles: []},
      status: 'PUBLISHED',
      version: 1,
      updatedAt: '2026-12-08 16:40',
      formId: 'LC_FORM_TRAVEL_002',
      formName: '科研差旅费用报销单',
      flowTree: {
        id: 'root_1002',
        type: 'START',
        title: '发起人',
        child: {
          id: 'app_1002_1',
          type: 'APPROVER',
          title: '部门审核岗审批',
          approverType: 'ROLE',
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
      numId: 180000000001003,
      versionId: 180000000002301,
      code: 'SEAL_APPLY',
      name: '合同与文件用印申请',
      category: '行政与用印',
      color: '#0B7A75',
      description: '对外协议、技术确认函、资质证明盖章使用审批（仅工程技术研究院 / 综合管理部可见）。',
      visibility: {scope: 'DEPT', depts: ['工程技术研究院', '综合管理部'], roles: []},
      status: 'PUBLISHED',
      version: 1,
      updatedAt: '2026-12-08 11:15',
      formId: 'LC_FORM_SEAL_003',
      formName: '行政用印申请单',
      flowTree: {
        id: 'root_1003',
        type: 'START',
        title: '发起人',
        child: {
          id: 'app_1003_1',
          type: 'APPROVER',
          title: '部门审核岗或分管领导审批（或签）',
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
      numId: 180000000001004,
      versionId: 180000000002401,
      code: 'INTERNAL_MEMO',
      name: '部门内部请示签报',
      category: '综合请示',
      color: '#6C5CE7',
      description: '草稿状态示例：已绑定零代码「综合事务请示单」，可继续调整流程节点后发布。',
      visibility: {scope: 'ROLE', depts: [], roles: ['PROJECT_MGR', 'DEPT_MGR']},
      status: 'DRAFT',
      version: 1,
      updatedAt: '2026-12-09 09:05',
      formId: 'LC_FORM_MEMO_004',
      formName: '综合事务请示单',
      flowTree: {
        id: 'root_1004',
        type: 'START',
        title: '发起人',
        child: {
          id: 'app_1004_1',
          type: 'APPROVER',
          title: '部门审核岗审批',
          approverType: 'ROLE',
          userIds: ['u_chen'],
          roleCode: 'DEPT_MGR',
          multiMode: 'OR',
          child: null,
        },
      },
    },
  ]
}

// ============================================================================
// 客户零代码平台表单数据存储（由零代码平台持久化，轻审批仅存 formId + formDataId）
// ============================================================================
function buildSeedLowCodeDataRecords() {
  return {
    LC_DATA_20261209_0001: {
      formId: 'LC_FORM_LAB_001',
      formDataId: 'LC_DATA_20261209_0001',
      savedAt: '2026-12-09 09:15',
      data: {
        itemName: '高温高压流变仪转子组件 × 2 套',
        dept: '工程技术研究院',
        amount: 8600,
        urgency: '项目加急',
        budgetRef: 9000,
        storageZone: '主库房',
        needDate: '2026-12-12',
        reason: '耐高温钻井液配方研发项目本周末开展 220℃ 稳定性复测，现有备件磨损需紧急领用替换。',
        files: ['高温高压流变仪领用清单.pdf'],
      },
    },
    LC_DATA_20261208_0002: {
      formId: 'LC_FORM_LAB_001',
      formDataId: 'LC_DATA_20261208_0002',
      savedAt: '2026-12-08 14:20',
      data: {
        itemName: '耐盐抗高温降滤失剂中试样品（50kg）',
        dept: '钻完井液作业部',
        amount: 12400,
        urgency: '常规领用',
        budgetRef: 13000,
        storageZone: '危化品专库',
        needDate: '2026-12-15',
        reason: '用于南海东部区块中试性能对标实验。',
        files: ['中试样品申领单.pdf'],
      },
    },
    LC_DATA_20261207_0003: {
      formId: 'LC_FORM_TRAVEL_002',
      formDataId: 'LC_DATA_20261207_0003',
      savedAt: '2026-12-07 10:00',
      data: {
        tripTitle: '塘沽作业基地钻井液配液站现场调试',
        tripRange: ['2026-12-01', '2026-12-04'],
        amount: 3480,
        travelType: '国内基地外协',
        subsidyAmt: 480,
        costItems: ['交通费', '住宿费', '补贴'],
        remark: '含往返高铁票及 3 晚基地周边住宿。',
        invoiceFiles: ['高铁行程单_202612.pdf'],
      },
    },
    LC_DATA_20261206_0004: {
      formId: 'LC_FORM_SEAL_003',
      formDataId: 'LC_DATA_20261206_0004',
      savedAt: '2026-12-06 09:30',
      data: {
        docTitle: '2026 年度油化外协检测技术确认函',
        sealType: '研究院技术章',
        copies: 3,
        dept: '工程技术研究院',
        dispatchType: '现场自取',
        keeper: '李建国',
        docFile: ['技术确认函定稿_V3.pdf'],
      },
    },
  }
}

// ============================================================================
// 预置轻审批实例（V1.4 零快照：仅存流程状态 + formId + formDataId）
// ============================================================================
function buildSeedInstances(templates) {
  const t1 = templates[0]
  const t2 = templates[1]
  const t3 = templates[2]
  return [
    {
      id: 'AP-20261209-001',
      numId: 180000000003001,
      templateId: t1.id,
      templateVersionId: t1.versionId,
      templateName: t1.name,
      templateVersion: t1.version,
      category: t1.category,
      formId: 'LC_FORM_LAB_001',
      formDataId: 'LC_DATA_20261209_0001',
      applicantId: 'u_li',
      applicantName: '李建国',
      applicantDept: '工程技术研究院',
      createdAt: '2026-12-09 09:15',
      status: 'IN_PROGRESS',
      currentStepIndex: 0,
      version: 1,
      steps: [
        {
          nodeId: 'app_1001_1', type: 'APPROVER', title: '部门审核岗审批', multiMode: 'OR', status: 'PENDING',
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
      numId: 180000000003002,
      templateId: t1.id,
      templateVersionId: t1.versionId,
      templateName: t1.name,
      templateVersion: t1.version,
      category: t1.category,
      formId: 'LC_FORM_LAB_001',
      formDataId: 'LC_DATA_20261208_0002',
      applicantId: 'u_li',
      applicantName: '李建国',
      applicantDept: '工程技术研究院',
      createdAt: '2026-12-08 14:20',
      status: 'IN_PROGRESS',
      currentStepIndex: 1,
      version: 2,
      steps: [
        {
          nodeId: 'app_1001_1', type: 'APPROVER', title: '部门审核岗审批', multiMode: 'OR', status: 'APPROVED',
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
      numId: 180000000003003,
      templateId: t2.id,
      templateVersionId: t2.versionId,
      templateName: t2.name,
      templateVersion: t2.version,
      category: t2.category,
      formId: 'LC_FORM_TRAVEL_002',
      formDataId: 'LC_DATA_20261207_0003',
      applicantId: 'u_li',
      applicantName: '李建国',
      applicantDept: '工程技术研究院',
      createdAt: '2026-12-07 10:00',
      status: 'REJECTED',
      currentStepIndex: 1,
      version: 2,
      steps: [
        {
          nodeId: 'app_1002_1', type: 'APPROVER', title: '部门审核岗审批', multiMode: 'OR', status: 'APPROVED',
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
      numId: 180000000003004,
      templateId: t3.id,
      templateVersionId: t3.versionId,
      templateName: t3.name,
      templateVersion: t3.version,
      category: t3.category,
      formId: 'LC_FORM_SEAL_003',
      formDataId: 'LC_DATA_20261206_0004',
      applicantId: 'u_li',
      applicantName: '李建国',
      applicantDept: '工程技术研究院',
      createdAt: '2026-12-06 09:30',
      status: 'APPROVED',
      currentStepIndex: 2,
      version: 2,
      steps: [
        {
          nodeId: 'app_1003_1', type: 'APPROVER', title: '部门审核岗或分管领导审批（或签）', multiMode: 'OR', status: 'APPROVED',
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
    if (Array.isArray(raw?.templates) && Array.isArray(raw?.instances) && raw?.lowCodeDataRecords) {
      raw.instances.forEach(i => {
        if (i.status === 'RUNNING') i.status = 'IN_PROGRESS'
        if (i.status === 'REVOKED') i.status = 'WITHDRAWN'
      })
      return raw
    }
  } catch {}
  const templates = buildSeedTemplates()
  return {
    currentUserId: 'u_chen',
    templates,
    instances: buildSeedInstances(templates),
    lowCodeDataRecords: buildSeedLowCodeDataRecords(),
  }
}

const init = loadInitial()
export const store = reactive({
  currentUserId: init.currentUserId || 'u_chen',
  templates: init.templates,
  instances: init.instances,
  lowCodeDataRecords: init.lowCodeDataRecords,
})

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      currentUserId: store.currentUserId,
      templates: store.templates,
      instances: store.instances,
      lowCodeDataRecords: store.lowCodeDataRecords,
    }))
  } catch {}
}

export function resetStore() {
  const tpls = buildSeedTemplates()
  store.templates.splice(0, store.templates.length, ...tpls)
  store.instances.splice(0, store.instances.length, ...buildSeedInstances(tpls))
  const nextRecs = buildSeedLowCodeDataRecords()
  for (const k of Object.keys(store.lowCodeDataRecords)) delete store.lowCodeDataRecords[k]
  Object.assign(store.lowCodeDataRecords, nextRecs)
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
  delete copy.formSchema
  if (!copy.name?.trim()) throw createRestError(400, '请填写审批模板名称', ['name 不能为空'])
  if (!copy.formId) throw createRestError(400, '请先绑定客户零代码平台已发布表单', ['formId 不能为空'])
  const form = getLowCodeFormSchema(copy.formId)
  if (!form) throw createRestError(400, `零代码表单 ${copy.formId} 不存在`, ['formId 无效'])
  copy.formName = form.formName

  if (publish) {
    const flowErrors = validateFlowTree(copy.flowTree, copy.formId)
    if (flowErrors.length) {
      throw createRestError(400, flowErrors[0], flowErrors)
    }
  }

  copy.updatedAt = nowStr()
  const idx = store.templates.findIndex(t => t.id === copy.id)
  if (publish) {
    copy.status = 'PUBLISHED'
    if (idx >= 0 && store.templates[idx].status === 'PUBLISHED') {
      copy.version = (store.templates[idx].version || 1) + 1
    } else if (idx >= 0 && !copy.version) {
      copy.version = 1
    }
    copy.versionId = (copy.versionId || 180000000002500) + 1
  }
  if (idx >= 0) {
    store.templates.splice(idx, 1, copy)
  } else {
    const num = 1000 + store.templates.length + 1
    copy.id = `TPL-${num}`
    copy.numId = 180000000001000 + store.templates.length + 1
    copy.versionId = 180000000002000 + (store.templates.length + 1) * 100 + (copy.version || 1)
    store.templates.unshift(copy)
  }
  persist()
  return copy
}

export function toggleTemplateStatus(tplId) {
  const t = store.templates.find(x => x.id === tplId || String(x.numId) === String(tplId))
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
  delete copy.formSchema
  copy.id = `TPL-${1000 + store.templates.length + 1}`
  copy.numId = 180000000001000 + store.templates.length + 1
  copy.versionId = 180000000002000 + (store.templates.length + 1) * 100 + 1
  copy.code = `${src.code}_COPY`
  copy.name = `${src.name}（副本）`
  copy.status = 'DRAFT'
  copy.version = 1
  copy.updatedAt = nowStr()
  store.templates.unshift(copy)
  persist()
  return copy
}

// V1.4 两步提交：先由零代码平台保存表单数据生成 formDataId，再调用本函数创建轻审批实例（零快照）
export function launchApprovalWithFormDataId({
  templateId,
  templateVersionId,
  formId,
  formDataId,
  conditionValues = null,
  copiedFromInstanceId = null,
}) {
  const tpl = store.templates.find(
    t => t.id === templateId || String(t.numId) === String(templateId) || (templateVersionId && String(t.versionId) === String(templateVersionId)),
  )
  if (!tpl) throw createRestError(400, '审批模板不存在')
  if (tpl.status !== 'PUBLISHED') throw createRestError(400, '仅已发布状态的审批模板允许发起')
  const boundFormId = formId || tpl.formId
  if (!boundFormId || boundFormId !== tpl.formId) {
    throw createRestError(400, '提交表单 ID 与模板绑定的零代码表单不一致', ['formId 不匹配'])
  }
  if (!formDataId || !store.lowCodeDataRecords[formDataId]) {
    throw createRestError(400, '缺少有效的零代码表单数据记录 ID（formDataId），已阻断孤立流程实例创建', ['formDataId 不能为空或未持久化'])
  }

  const applicant = currentUser()
  // 后端同时回查零代码数据用于条件分支路由校验
  const persistedData = getLowCodeFormData(boundFormId, formDataId)
  const routingValues = {...persistedData, ...(conditionValues || {})}
  const resolved = resolveFlowSteps(tpl.flowTree, routingValues, applicant)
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
    numId: 180000000003000 + store.instances.length + 1,
    templateId: tpl.id,
    templateVersionId: tpl.versionId,
    templateName: tpl.name,
    templateVersion: tpl.version,
    category: tpl.category,
    formId: boundFormId,
    formDataId,
    applicantId: applicant.id,
    applicantName: applicant.name,
    applicantDept: applicant.dept,
    copiedFromInstanceId,
    createdAt: nowStr(),
    status: 'IN_PROGRESS',
    currentStepIndex: 0,
    version: 1,
    steps,
    ccUserIds: [],
  }

  advancePastCc(inst)
  store.instances.unshift(inst)
  persist()
  return inst
}

// 便捷两步组合方法（仅供 UI 调用：1. 调零代码平台保存得 formDataId → 2. 发起轻审批实例）
export function launchApprovalTwoStep(templateId, formValues, copiedFromInstanceId = null, options = {}) {
  const tpl = store.templates.find(t => t.id === templateId || String(t.numId) === String(templateId))
  if (!tpl) throw createRestError(400, '审批模板不存在')
  const saved = saveLowCodeFormData(tpl.formId, formValues, options)
  const conditionValues = extractConditionValues(tpl.formId, formValues)
  return launchApprovalWithFormDataId({
    templateId: tpl.id,
    templateVersionId: tpl.versionId,
    formId: tpl.formId,
    formDataId: saved.formDataId,
    conditionValues,
    copiedFromInstanceId,
  })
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

export function getHydratedInstanceDetail(inst, userId = store.currentUserId) {
  if (!inst) return null
  const formFields = getLowCodeFormFields(inst.formId)
  const formData = getLowCodeFormData(inst.formId, inst.formDataId)
  return {
    ...clone(inst),
    formFields,
    formData,
    permissions: getInstancePermissions(inst, userId),
  }
}

export function getCopyDraftPayload(instanceId) {
  const inst = store.instances.find(i => i.id === instanceId || String(i.numId) === String(instanceId))
  if (!inst) throw createRestError(400, '审批单不存在')
  const tpl = store.templates.find(t => t.id === inst.templateId)
  if (!tpl) throw createRestError(400, '原审批模板不存在')
  const targetFields = getLowCodeFormFields(tpl.formId)
  const sourceData = getLowCodeFormData(inst.formId, inst.formDataId)
  const prefillFormData = {}
  const targetKeySet = new Set(targetFields.map(f => f.key))
  for (const [k, v] of Object.entries(sourceData)) {
    if (targetKeySet.has(k)) prefillFormData[k] = v
  }
  const sourceFields = getLowCodeFormFields(inst.formId)
  const droppedFieldLabels = sourceFields
    .filter(f => sourceData[f.key] !== undefined && !targetKeySet.has(f.key))
    .map(f => f.label)
  return clone({
    copiedFromInstanceId: inst.id,
    templateId: tpl.id,
    activeVersionId: tpl.versionId,
    activeVersionNo: tpl.version,
    formId: tpl.formId,
    sourceFormDataId: inst.formDataId,
    formFields: targetFields,
    prefillFormData,
    droppedFieldLabels,
  })
}

// ============================================================================
// REST-aligned Mock Handler（对齐 openapi-3.0.json V1.4 90 paths `/lightApproval/...`）
// ============================================================================
export async function handleLightApproval(path, method, d = {}) {
  // 0. V1.4 新增：零代码平台表单列表与字段元数据 JSON 接口
  if (path === '/lightApproval/lowCodeForms' && method === 'GET') {
    return clone(listPublishedLowCodeForms(d))
  }

  const lcFieldsMatch = path.match(/^\/lightApproval\/lowCodeForms\/([^/]+)\/fields$/)
  if (lcFieldsMatch && method === 'GET') {
    const schema = getLowCodeFormSchema(lcFieldsMatch[1])
    if (!schema) throw createRestError(400, `未找到已发布的零代码表单：${lcFieldsMatch[1]}`)
    return clone({formId: schema.formId, formName: schema.formName, fields: schema.fields})
  }

  // 模拟客户零代码平台表单数据保存/查询接口（仅离线原型演示外部零代码持久化链路）
  const lcSaveMatch = path.match(/^\/lowCode\/formData\/([^/]+)$/)
  if (lcSaveMatch && method === 'POST') {
    return clone(saveLowCodeFormData(lcSaveMatch[1], d.formData || d, {simulateFailure: Boolean(d.simulateFailure)}))
  }
  const lcGetMatch = path.match(/^\/lowCode\/formData\/([^/]+)\/([^/]+)$/)
  if (lcGetMatch && method === 'GET') {
    return clone({formId: lcGetMatch[1], formDataId: lcGetMatch[2], formData: getLowCodeFormData(lcGetMatch[1], lcGetMatch[2])})
  }

  // 1. P14 模板分页（返回 PageC: { pageNum, total, results }）
  const tplPage = path.match(/^\/lightApproval\/template\/(\d+)\/(\d+)$/)
  if (tplPage && method === 'GET') {
    const pageNum = Number(tplPage[1])
    const pageSize = Number(tplPage[2])
    const kw = String(d.keyword || '').trim().toLowerCase()
    const filtered = store.templates.filter(t => {
      if (kw && !t.name.toLowerCase().includes(kw) && !t.code.toLowerCase().includes(kw) && !(t.formName || '').toLowerCase().includes(kw)) return false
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

  // 3. 模板草稿保存 / 更新（V1.4：必填 formId，严禁依赖 formSchema）
  if (path === '/lightApproval/template/draft' && (method === 'POST' || method === 'PUT')) {
    if (!d.name?.trim()) throw createRestError(400, '请填写审批模板名称', ['name 不能为空'])
    if (!d.formId) throw createRestError(400, '请绑定客户零代码平台已发布表单', ['formId 不能为空'])
    return clone(saveTemplate(d, false))
  }

  // 4. 模板编译预览 / 发布 / 启停 / 详情
  const compileMatch = path.match(/^\/lightApproval\/template\/version\/([^/]+)\/compilePreview$/)
  if (compileMatch && method === 'POST') {
    const tpl = d.flowTree ? d : store.templates.find(t => String(t.versionId) === compileMatch[1] || t.id === compileMatch[1])
    if (!tpl) throw createRestError(400, '未找到对应模板版本')
    const errs = validateFlowTree(tpl.flowTree, tpl.formId)
    if (errs.length) throw createRestError(400, errs[0], errs)
    return clone(compileToBpmnPreview(tpl))
  }

  const pubMatch = path.match(/^\/lightApproval\/template\/version\/([^/]+)\/publish$/)
  if (pubMatch && method === 'POST') {
    const tpl = d.flowTree ? d : store.templates.find(t => String(t.versionId) === pubMatch[1] || t.id === pubMatch[1])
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

  // 5. P15 实时路径预览 & 发起审批（V1.4：严格要求 formId + formDataId）
  if (path === '/lightApproval/instance/previewPath' && method === 'POST') {
    const tpl = store.templates.find(
      t => t.id === d.templateId || String(t.numId) === String(d.templateId) || (d.templateVersionId && String(t.versionId) === String(d.templateVersionId)),
    )
    if (!tpl) throw createRestError(400, '审批模板不存在')
    return clone({steps: resolveFlowSteps(tpl.flowTree, d.formData || d.conditionValues || {}, currentUser())})
  }

  if (path === '/lightApproval/instance' && method === 'POST') {
    return clone(launchApprovalWithFormDataId({
      templateId: d.templateId,
      templateVersionId: d.templateVersionId,
      formId: d.formId,
      formDataId: d.formDataId,
      conditionValues: d.conditionValues || null,
      copiedFromInstanceId: d.copiedFromInstanceId || null,
    }))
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
    if (act === 'copyDraft' && method === 'GET') return getCopyDraftPayload(instId)
  }

  const instDetail = path.match(/^\/lightApproval\/instance\/([^/]+)$/)
  if (instDetail && method === 'GET') {
    const inst = store.instances.find(i => i.id === instDetail[1] || String(i.numId) === instDetail[1])
    if (!inst) throw createRestError(400, '审批单不存在')
    return clone(getHydratedInstanceDetail(inst, d.userId || store.currentUserId))
  }

  throw createRestError(404, '未支持的轻审批离线接口：' + path)
}
