<template>
 <div class="ft-designer">
  <div class="ft-toolbar">
   <span class="ft-tip">
    点击任意 <strong>+</strong> 号插入「审批人 / 抄送人 / 条件分支」；所有节点（含单个条件分支与整个条件分支路由节点）均支持删除且自动重连下游主干。
    <el-tag v-if="formId" size="small" type="primary" effect="plain" style="margin-left:6px">
     绑定表单：{{formName || formId}}（可用条件字段 {{conditionFields.length}} 个）
    </el-tag>
   </span>
   <div class="ft-zoom">
    <el-button size="small" @click="zoom = Math.max(70, zoom - 10)">-</el-button>
    <span>{{zoom}}%</span>
    <el-button size="small" @click="zoom = Math.min(120, zoom + 10)">+</el-button>
   </div>
  </div>

  <div v-if="!conditionFields.length" class="ft-no-cond-bar">
   当前绑定的零代码表单不含必填的「金额（数字）」或「单选」字段，条件分支添加已自动禁用；如需按条件分流，请返回步骤 2 绑定含必填金额/单选字段的零代码表单。
  </div>

  <div class="ft-canvas-wrap">
   <div class="ft-canvas" :style="{transform: `scale(${zoom / 100})`, transformOrigin: 'top center'}">
    <FlowTreeNode :node="modelValue" :selected-id="selected?.node?.id || ''" :form-fields="formFields"
     @select="onSelect" @insert="onInsert" @remove="onRemove" @add-branch="onAddBranch" @remove-branch="onRemoveBranch"/>
    <div class="ft-end-dot">流程结束</div>
   </div>
  </div>

  <!-- 右侧节点配置抽屉 -->
  <el-drawer v-model="drawerOpen" :title="drawerTitle" size="400px" :append-to-body="true">
   <el-form v-if="selected" label-position="top" size="small">
    <el-form-item label="节点名称">
     <el-input v-model="selected.node.title" maxlength="30"/>
    </el-form-item>

    <!-- 审批人配置（V1.2 定案：仅指定角色与指定人员，无部门主管） -->
    <template v-if="selected.node.type==='APPROVER'">
     <el-form-item label="审批人类型">
      <el-radio-group v-model="selected.node.approverType">
       <el-radio-button value="ROLE">指定角色</el-radio-button>
       <el-radio-button value="USER">指定人员</el-radio-button>
      </el-radio-group>
     </el-form-item>
     <el-form-item v-if="selected.node.approverType==='ROLE'" label="选择平台角色（自动编译为 candidateGroups）">
      <el-select v-model="selected.node.roleCode" style="width:100%">
       <el-option v-for="r in DEMO_ROLES" :key="r.code" :label="r.name + ' (' + r.code + ')'" :value="r.code"/>
      </el-select>
     </el-form-item>
     <el-form-item v-if="selected.node.approverType==='USER'" label="选择审批人员">
      <el-select v-model="selected.node.userIds" multiple style="width:100%" placeholder="请选择人员">
       <el-option v-for="u in DEMO_USERS" :key="u.id" :label="u.name + ' · ' + u.title" :value="u.id"/>
      </el-select>
     </el-form-item>
     <el-form-item label="多人审批方式">
      <el-radio-group v-model="selected.node.multiMode">
       <el-radio value="OR">或签（任一人同意即通过）</el-radio>
       <el-radio value="AND">会签（须全部审批人同意）</el-radio>
      </el-radio-group>
     </el-form-item>
    </template>

    <!-- 抄送人配置 -->
    <template v-else-if="selected.node.type==='CC'">
     <el-form-item label="抄送人员">
      <el-select v-model="selected.node.userIds" multiple style="width:100%" placeholder="请选择抄送人">
       <el-option v-for="u in DEMO_USERS" :key="u.id" :label="u.name + ' · ' + u.dept" :value="u.id"/>
      </el-select>
     </el-form-item>
     <el-alert type="info" :closable="false" title="审批流转到此节点时自动推送海能模板 1021 只读知会消息至抄送人，不阻塞审批进度。"/>
    </template>

    <!-- 条件分支配置（V1.4 硬性规则：仅限绑定零代码表单中必填的金额/单选字段） -->
    <template v-else-if="selected.isBranch">
     <el-alert v-if="selected.node.isDefault" type="info" :closable="false"
      title="当前为默认兜底分支：当其他同级条件均不满足时自动走此路径。"/>
     <template v-else>
      <el-alert v-if="!conditionFields.length" type="warning" :closable="false" style="margin-bottom:12px"
       title="当前绑定表单不含必填的金额（数字）或单选字段，请先返回步骤 2 切换绑定表单，或点击下方按钮删除此条件分支节点。"/>
      <template v-else>
       <el-form-item label="条件字段（仅限绑定零代码表单中必填的金额/单选字段）">
        <el-select v-model="selected.node.condition.fieldKey" style="width:100%" placeholder="选择必填金额或单选字段"
         @change="onConditionFieldChange">
         <el-option v-for="f in conditionFields" :key="f.key"
          :label="`${f.label}（${f.type === 'number' ? '必填金额/数字' : '必填单选'}）`" :value="f.key"/>
        </el-select>
       </el-form-item>
       <el-form-item label="判断运算符">
        <el-select v-model="selected.node.condition.operator" style="width:100%">
         <template v-if="activeCondField?.type === 'select'">
          <el-option label="等于 (=)" value="=="/>
          <el-option label="不等于 (≠)" value="!="/>
         </template>
         <template v-else>
          <el-option label="大于等于 (≥)" value=">="/>
          <el-option label="大于 (>)" value=">"/>
          <el-option label="等于 (=)" value="=="/>
          <el-option label="小于 (<)" value="<"/>
          <el-option label="小于等于 (≤)" value="<="/>
         </template>
        </el-select>
       </el-form-item>
       <el-form-item label="比较值">
        <el-select v-if="activeCondField?.type === 'select'" v-model="selected.node.condition.value" style="width:100%" placeholder="请选择选项值">
         <el-option v-for="opt in (activeCondField.options || [])" :key="opt" :label="opt" :value="opt"/>
        </el-select>
        <div v-else style="display:flex;align-items:center;gap:8px;width:100%">
         <el-input-number v-model="numericCondVal" :controls="false" style="flex:1" placeholder="请输入数值，如 5000"/>
         <span v-if="activeCondField?.unit" style="color:#606266">{{activeCondField.unit}}</span>
        </div>
       </el-form-item>
      </template>
     </template>

     <div class="ft-drawer-danger">
      <el-button v-if="!selected.node.isDefault" type="danger" plain size="small" @click="removeSelectedBranch">
       删除此条件分支
      </el-button>
      <el-button type="danger" size="small" @click="onRemove(selected.parentRoute.id)">
       删除整个条件分支节点
      </el-button>
     </div>
    </template>

    <!-- 发起人节点 -->
    <template v-else-if="selected.node.type==='START'">
     <el-alert type="info" :closable="false" title="发起权限请在「步骤 1 · 基础设置」的可见范围中配置（全员 / 指定部门 / 指定角色）。"/>
    </template>
   </el-form>
  </el-drawer>
 </div>
</template>
<script setup>
import {computed, ref} from 'vue'
import {ElMessage} from 'element-plus'
import FlowTreeNode from './FlowTreeNode.vue'
import {DEMO_ROLES, DEMO_USERS, isConditionEligibleField, uid} from '../approval-store'

const props = defineProps({
  modelValue: {type: Object, required: true},
  formFields: {type: Array, default: () => []},
  formId: {type: String, default: ''},
  formName: {type: String, default: ''},
})
const zoom = ref(100)
const selected = ref(null)
const drawerOpen = ref(false)

// 严格过滤：仅绑定零代码表单中必填（required === true）的金额（number）或单选（select）字段
const conditionFields = computed(() => props.formFields.filter(isConditionEligibleField))

const activeCondField = computed(() => {
  if (!selected.value?.isBranch || selected.value.node.isDefault) return null
  const fk = selected.value.node.condition?.fieldKey
  return conditionFields.value.find(f => f.key === fk) || null
})

const numericCondVal = computed({
  get() {
    const v = selected.value?.node?.condition?.value
    if (v === '' || v === null || v === undefined) return undefined
    const n = Number(v)
    return Number.isNaN(n) ? undefined : n
  },
  set(val) {
    if (selected.value?.node?.condition) {
      selected.value.node.condition.value = val ?? ''
    }
  },
})

const drawerTitle = computed(() => {
  if (!selected.value) return '节点配置'
  if (selected.value.isBranch) return '条件分支设置'
  const t = selected.value.node.type
  return t === 'START' ? '发起人设置' : t === 'APPROVER' ? '审批人设置' : '抄送人设置'
})

function defaultConditionFor(field) {
  if (!field) return {fieldKey: '', operator: '>=', value: ''}
  if (field.type === 'select') {
    return {fieldKey: field.key, operator: '==', value: field.options?.[0] || ''}
  }
  return {fieldKey: field.key, operator: '>=', value: 5000}
}

function onConditionFieldChange(newKey) {
  if (!selected.value?.node?.condition) return
  const f = conditionFields.value.find(x => x.key === newKey)
  if (!f) return
  if (f.type === 'select') {
    selected.value.node.condition.operator = '=='
    selected.value.node.condition.value = f.options?.[0] || ''
  } else {
    selected.value.node.condition.operator = '>='
    selected.value.node.condition.value = 5000
  }
}

function onSelect(payload) {
  selected.value = payload
  if (payload.isBranch && !payload.node.isDefault && !payload.node.condition) {
    payload.node.condition = defaultConditionFor(conditionFields.value[0])
  }
  drawerOpen.value = true
}

function onInsert({parent, kind}) {
  if (kind === 'ROUTE' && !conditionFields.value.length) {
    return ElMessage.warning('当前绑定的零代码表单不含必填的金额或单选字段，无法添加条件分支')
  }
  let newNode
  if (kind === 'APPROVER') {
    newNode = {id: uid('app'), type: 'APPROVER', title: '审批人', approverType: 'USER', userIds: ['u_zhao'], roleCode: 'DEPT_MGR', multiMode: 'OR', child: parent.child || null}
  } else if (kind === 'CC') {
    newNode = {id: uid('cc'), type: 'CC', title: '抄送人', ccTargetType: 'USER', userIds: ['u_wang'], roleCode: 'ADMIN_OFFICE', child: parent.child || null}
  } else {
    const firstCond = conditionFields.value[0]
    newNode = {
      id: uid('route'),
      type: 'ROUTE',
      title: '条件分支',
      branches: [
        {id: uid('br'), title: '条件 1', isDefault: false, condition: defaultConditionFor(firstCond), child: null},
        {id: uid('br'), title: '默认其他情况', isDefault: true, condition: null, child: null},
      ],
      // 下游原主干节点保留在 ROUTE 汇合后的 child 上，删除 ROUTE 时可 100% 无损重连
      child: parent.child || null,
    }
  }
  parent.child = newNode
  ElMessage.success(`已添加「${newNode.title}」节点`)
}

function containsId(curr, targetId) {
  if (!curr || !targetId) return false
  if (curr.id === targetId) return true
  if (curr.type === 'ROUTE' && Array.isArray(curr.branches)) {
    for (const br of curr.branches) {
      if (br.id === targetId || containsId(br.child, targetId)) return true
    }
  }
  return containsId(curr.child, targetId)
}

function removeById(curr, targetId) {
  if (!curr) return false
  if (curr.child && curr.child.id === targetId) {
    curr.child = curr.child.child || null
    return true
  }
  if (curr.type === 'ROUTE' && Array.isArray(curr.branches)) {
    for (const br of curr.branches) {
      if (br.child && br.child.id === targetId) {
        br.child = br.child.child || null
        return true
      }
      if (removeById(br.child, targetId)) return true
    }
  }
  return removeById(curr.child, targetId)
}

function closeDrawerIfDetached() {
  const sid = selected.value?.node?.id
  if (sid && !containsId(props.modelValue, sid)) {
    drawerOpen.value = false
    selected.value = null
  }
}

function onRemove(nodeId) {
  if (removeById(props.modelValue, nodeId)) {
    closeDrawerIfDetached()
    ElMessage.success('已删除节点并保留下游主干连接')
  }
}

function onAddBranch(routeNode) {
  if (!conditionFields.value.length) {
    return ElMessage.warning('当前绑定的零代码表单不含必填的金额或单选字段，无法添加条件')
  }
  const firstCond = conditionFields.value[0]
  const insertIdx = Math.max(0, routeNode.branches.length - 1)
  routeNode.branches.splice(insertIdx, 0, {
    id: uid('br'),
    title: `条件 ${routeNode.branches.length}`,
    isDefault: false,
    condition: defaultConditionFor(firstCond),
    child: null,
  })
}

function onRemoveBranch({route, branchIdx}) {
  if (!route || !Array.isArray(route.branches)) return
  const target = route.branches[branchIdx]
  if (!target || target.isDefault) return
  if (route.branches.length <= 2) {
    // 删除后剩余分支少于 2 支（仅剩默认兜底分支），安全拆除整个 ROUTE 节点并保留下游主干
    if (removeById(props.modelValue, route.id)) {
      closeDrawerIfDetached()
      ElMessage.info('剩余分支少于 2 支，已自动拆除整个条件分支节点并重连下游主干')
    }
    return
  }
  route.branches.splice(branchIdx, 1)
  closeDrawerIfDetached()
  ElMessage.success('已删除条件分支')
}

function removeSelectedBranch() {
  if (!selected.value?.isBranch || !selected.value.parentRoute) return
  const idx = selected.value.parentRoute.branches.findIndex(b => b.id === selected.value.node.id)
  if (idx >= 0) {
    onRemoveBranch({route: selected.value.parentRoute, branchIdx: idx})
  }
}
</script>
<style scoped>
.ft-designer{display:flex;flex-direction:column;height:100%;background:#f2f4f7;overflow:hidden}
.ft-toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:8px 18px;background:#fff;border-bottom:1px solid #e4e7ed;font-size:12px;color:#606266}
.ft-no-cond-bar{background:#fff8e6;color:#9a5b00;border-bottom:1px solid #f7d9a8;padding:8px 18px;font-size:12px}
.ft-zoom{display:flex;align-items:center;gap:8px;flex-shrink:0}
.ft-canvas-wrap{flex:1;overflow:auto;padding:28px 32px 60px}
.ft-canvas{display:flex;flex-direction:column;align-items:center;min-width:max-content;margin:0 auto}
.ft-end-dot{padding:7px 20px;border-radius:16px;background:#8c98a8;color:#fff;font-size:12px;font-weight:600}
.ft-drawer-danger{margin-top:20px;padding-top:14px;border-top:1px solid #ebeef5;display:flex;gap:8px;flex-wrap:wrap}
</style>
