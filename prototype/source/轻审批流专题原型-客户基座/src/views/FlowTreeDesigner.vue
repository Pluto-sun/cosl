<template>
 <div class="ft-designer">
  <div class="ft-toolbar">
   <span class="ft-tip">点击任意 <strong>+</strong> 号插入「审批人 / 抄送人 / 条件分支」，点击节点卡片在右侧配置属性，无需手动连线。</span>
   <div class="ft-zoom">
    <el-button size="small" @click="zoom = Math.max(70, zoom - 10)">-</el-button>
    <span>{{zoom}}%</span>
    <el-button size="small" @click="zoom = Math.min(120, zoom + 10)">+</el-button>
   </div>
  </div>

  <div class="ft-canvas-wrap">
   <div class="ft-canvas" :style="{transform: `scale(${zoom / 100})`, transformOrigin: 'top center'}">
    <FlowTreeNode :node="modelValue" :selected-id="selected?.node?.id || ''" :form-schema="formSchema"
     @select="onSelect" @insert="onInsert" @remove="onRemove" @add-branch="onAddBranch" @remove-branch="onRemoveBranch"/>
    <div class="ft-end-dot">流程结束</div>
   </div>
  </div>

  <!-- 右侧节点配置抽屉 -->
  <el-drawer v-model="drawerOpen" :title="drawerTitle" size="380px" :append-to-body="true">
   <el-form v-if="selected" label-position="top" size="small">
    <el-form-item label="节点名称">
     <el-input v-model="selected.node.title" maxlength="30"/>
    </el-form-item>

    <!-- 审批人配置 -->
    <template v-if="selected.node.type==='APPROVER'">
     <el-form-item label="审批人类型">
      <el-radio-group v-model="selected.node.approverType">
       <el-radio-button value="DEPT_HEAD">部门主管</el-radio-button>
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
     <el-form-item v-if="selected.node.approverType!=='DEPT_HEAD'" label="多人审批方式">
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
     <el-alert type="info" :closable="false" title="审批流转到此节点时自动推送只读知会消息至抄送人，不阻塞审批进度。"/>
    </template>

    <!-- 条件分支配置 -->
    <template v-else-if="selected.isBranch">
     <el-alert v-if="selected.node.isDefault" type="info" :closable="false" title="当前为默认兜底分支：当其他同级条件均不满足时自动走此路径。"/>
     <template v-else>
      <el-form-item label="条件依据（来自步骤 2 表单字段）">
       <el-select v-model="selected.node.condition.fieldKey" style="width:100%" placeholder="选择表单字段">
        <el-option v-for="f in conditionFields" :key="f.key" :label="f.label + ' (' + f.type + ')'" :value="f.key"/>
       </el-select>
      </el-form-item>
      <el-form-item label="判断运算符">
       <el-select v-model="selected.node.condition.operator" style="width:100%">
        <el-option label="大于等于 (≥)" value=">="/>
        <el-option label="大于 (>)" value=">"/>
        <el-option label="等于 (=)" value="=="/>
        <el-option label="小于 (<)" value="<"/>
        <el-option label="小于等于 (≤)" value="<="/>
       </el-select>
      </el-form-item>
      <el-form-item label="比较值">
       <el-input v-model="selected.node.condition.value" placeholder="如：5000 或 项目加急"/>
      </el-form-item>
     </template>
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
import {DEMO_ROLES, DEMO_USERS, uid} from '../approval-store'

const props = defineProps({
  modelValue: {type: Object, required: true},
  formSchema: {type: Array, default: () => []},
})
const zoom = ref(100)
const selected = ref(null)
const drawerOpen = ref(false)

const conditionFields = computed(() => props.formSchema.filter(f => f.conditionable || ['number', 'select', 'dept'].includes(f.type)))

const drawerTitle = computed(() => {
  if (!selected.value) return '节点配置'
  if (selected.value.isBranch) return '条件分支设置'
  const t = selected.value.node.type
  return t === 'START' ? '发起人设置' : t === 'APPROVER' ? '审批人设置' : '抄送人设置'
})

function onSelect(payload) {
  selected.value = payload
  if (payload.isBranch && !payload.node.isDefault && !payload.node.condition) {
    payload.node.condition = {fieldKey: conditionFields.value[0]?.key || '', operator: '>=', value: 5000}
  }
  drawerOpen.value = true
}

function onInsert({parent, kind}) {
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
        {id: uid('br'), title: '条件 1', isDefault: false, condition: {fieldKey: firstCond?.key || '', operator: '>=', value: 5000}, child: parent.child || null},
        {id: uid('br'), title: '默认其他情况', isDefault: true, condition: null, child: null},
      ],
      child: null,
    }
  }
  parent.child = newNode
  ElMessage.success(`已添加「${newNode.title}」节点`)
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

function onRemove(nodeId) {
  if (removeById(props.modelValue, nodeId)) {
    if (selected.value?.node?.id === nodeId) drawerOpen.value = false
    ElMessage.success('已删除节点')
  }
}

function onAddBranch(routeNode) {
  const firstCond = conditionFields.value[0]
  const insertIdx = Math.max(0, routeNode.branches.length - 1)
  routeNode.branches.splice(insertIdx, 0, {
    id: uid('br'),
    title: `条件 ${routeNode.branches.length}`,
    isDefault: false,
    condition: {fieldKey: firstCond?.key || '', operator: '>=', value: 1000},
    child: null,
  })
}

function onRemoveBranch({route, branchIdx}) {
  route.branches.splice(branchIdx, 1)
}
</script>
<style scoped>
.ft-designer{display:flex;flex-direction:column;height:100%;background:#f2f4f7;overflow:hidden}
.ft-toolbar{display:flex;justify-content:space-between;align-items:center;padding:8px 18px;background:#fff;border-bottom:1px solid #e4e7ed;font-size:12px;color:#606266}
.ft-zoom{display:flex;align-items:center;gap:8px}
.ft-canvas-wrap{flex:1;overflow:auto;padding:28px 32px 60px}
.ft-canvas{display:flex;flex-direction:column;align-items:center;min-width:max-content;margin:0 auto}
.ft-end-dot{padding:7px 20px;border-radius:16px;background:#8c98a8;color:#fff;font-size:12px;font-weight:600}
</style>
