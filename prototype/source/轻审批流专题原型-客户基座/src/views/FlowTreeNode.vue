<template>
 <div v-if="node" class="ft-node-wrap">
  <!-- 条件路由节点（多列分支） -->
  <template v-if="node.type==='ROUTE'">
   <div class="ft-branch-box">
    <button type="button" class="ft-add-branch-btn" @click="$emit('add-branch', node)">+ 添加条件</button>
    <div class="ft-branches-row">
     <div v-for="(br, bIdx) in node.branches" :key="br.id" class="ft-branch-col"
      :class="{'is-first': bIdx===0, 'is-last': bIdx===node.branches.length-1}">
      <div class="ft-top-cover-left" v-if="bIdx===0"></div>
      <div class="ft-top-cover-right" v-if="bIdx===node.branches.length-1"></div>
      <div class="ft-branch-inner">
       <div class="ft-card ft-card-cond" :class="{'is-active': selectedId===br.id}" @click="$emit('select', {node: br, parentRoute: node, isBranch: true})">
        <div class="ft-card-head is-cond">
         <span>{{br.title}}</span>
         <span class="ft-cond-pri">优先级 {{bIdx+1}}</span>
         <button v-if="!br.isDefault && node.branches.length>2" type="button" class="ft-del" @click.stop="$emit('remove-branch', {route: node, branchIdx: bIdx})">×</button>
        </div>
        <div class="ft-card-body">{{formatCondition(br)}}</div>
       </div>
       <div class="ft-add-slot">
        <el-popover placement="right" :width="210" trigger="click">
         <template #reference>
          <button type="button" class="ft-plus" title="在此分支下添加节点">+</button>
         </template>
         <div class="ft-add-menu">
          <button type="button" @click="$emit('insert', {parent: br, kind: 'APPROVER'})"><span class="dot is-app"></span>审批人</button>
          <button type="button" @click="$emit('insert', {parent: br, kind: 'CC'})"><span class="dot is-cc"></span>抄送人</button>
          <button type="button" @click="$emit('insert', {parent: br, kind: 'ROUTE'})"><span class="dot is-cond"></span>条件分支</button>
         </div>
        </el-popover>
       </div>
       <FlowTreeNode v-if="br.child" :node="br.child" :selected-id="selectedId" :form-schema="formSchema"
        @select="$emit('select', $event)" @insert="$emit('insert', $event)" @remove="$emit('remove', $event)"
        @add-branch="$emit('add-branch', $event)" @remove-branch="$emit('remove-branch', $event)"/>
      </div>
      <div class="ft-bot-cover-left" v-if="bIdx===0"></div>
      <div class="ft-bot-cover-right" v-if="bIdx===node.branches.length-1"></div>
     </div>
    </div>
   </div>
   <div class="ft-add-slot">
    <el-popover placement="right" :width="210" trigger="click">
     <template #reference>
      <button type="button" class="ft-plus" title="在分支汇合后添加节点">+</button>
     </template>
     <div class="ft-add-menu">
      <button type="button" @click="$emit('insert', {parent: node, kind: 'APPROVER'})"><span class="dot is-app"></span>审批人</button>
      <button type="button" @click="$emit('insert', {parent: node, kind: 'CC'})"><span class="dot is-cc"></span>抄送人</button>
      <button type="button" @click="$emit('insert', {parent: node, kind: 'ROUTE'})"><span class="dot is-cond"></span>条件分支</button>
     </div>
    </el-popover>
   </div>
  </template>

  <!-- 普通节点（发起人 / 审批人 / 抄送人） -->
  <template v-else>
   <div class="ft-card" :class="[nodeClass, {'is-active': selectedId===node.id}]"
    @click="$emit('select', {node, isBranch: false})">
    <div class="ft-card-head" :class="nodeClass">
     <span>{{node.title}}</span>
     <button v-if="node.type!=='START'" type="button" class="ft-del" title="删除节点" @click.stop="$emit('remove', node.id)">×</button>
    </div>
    <div class="ft-card-body">{{nodeSummary}}</div>
   </div>
   <div class="ft-add-slot">
    <el-popover placement="right" :width="210" trigger="click">
     <template #reference>
      <button type="button" class="ft-plus" :aria-label="'在' + node.title + '后添加节点'" title="添加下游节点">+</button>
     </template>
     <div class="ft-add-menu">
      <button type="button" @click="$emit('insert', {parent: node, kind: 'APPROVER'})"><span class="dot is-app"></span>审批人</button>
      <button type="button" @click="$emit('insert', {parent: node, kind: 'CC'})"><span class="dot is-cc"></span>抄送人</button>
      <button type="button" @click="$emit('insert', {parent: node, kind: 'ROUTE'})"><span class="dot is-cond"></span>条件分支</button>
     </div>
    </el-popover>
   </div>
  </template>

  <!-- 递归子节点 -->
  <FlowTreeNode v-if="node.child" :node="node.child" :selected-id="selectedId" :form-schema="formSchema"
   @select="$emit('select', $event)" @insert="$emit('insert', $event)" @remove="$emit('remove', $event)"
   @add-branch="$emit('add-branch', $event)" @remove-branch="$emit('remove-branch', $event)"/>
 </div>
</template>
<script setup>
import {computed} from 'vue'
import {DEMO_ROLES, getUserById} from '../approval-store'

defineOptions({name: 'FlowTreeNode'})
const props = defineProps({
  node: Object,
  selectedId: String,
  formSchema: {type: Array, default: () => []},
})
defineEmits(['select', 'insert', 'remove', 'add-branch', 'remove-branch'])

const nodeClass = computed(() => {
  if (props.node.type === 'START') return 'is-start'
  if (props.node.type === 'APPROVER') return 'is-app'
  return 'is-cc'
})

const nodeSummary = computed(() => {
  const n = props.node
  if (n.type === 'START') return '可见范围内的员工填写表单后发起'
  if (n.type === 'CC') {
    const names = (n.userIds || []).map(id => getUserById(id).name).join('、')
    return names ? `抄送：${names}` : '点击配置抄送人'
  }
  const mode = n.multiMode === 'AND' ? '会签' : '或签'
  if (n.approverType === 'DEPT_HEAD') return `发起人直属部门主管（单签）`
  if (n.approverType === 'ROLE') {
    const role = DEMO_ROLES.find(r => r.code === n.roleCode)?.name || n.roleCode
    return `角色：${role}（${mode}）`
  }
  const names = (n.userIds || []).map(id => getUserById(id).name).join('、')
  return names ? `指定人员：${names}（${mode}）` : '点击配置审批人'
})

function formatCondition(br) {
  if (br.isDefault) return '其他未命中以上条件的情况走此分支'
  const c = br.condition
  if (!c || !c.fieldKey) return '点击设置条件（基于表单字段）'
  const f = props.formSchema.find(x => x.key === c.fieldKey)
  const label = f ? f.label : c.fieldKey
  const unit = f?.unit || ''
  return `${label} ${c.operator || '>='} ${c.value ?? ''}${unit}`
}
</script>
<style scoped>
.ft-node-wrap{display:flex;flex-direction:column;align-items:center}
.ft-card{width:226px;background:#fff;border-radius:8px;box-shadow:0 2px 8px rgba(15,35,66,.08);border:1.5px solid transparent;cursor:pointer;overflow:hidden;transition:all .15s}
.ft-card:hover{box-shadow:0 4px 12px rgba(6,87,152,.16)}
.ft-card.is-active{border-color:#065798;box-shadow:0 0 0 3px rgba(6,87,152,.16)}
.ft-card-head{display:flex;align-items:center;justify-content:space-between;padding:7px 12px;color:#fff;font-size:13px;font-weight:600}
.ft-card-head.is-start{background:#065798}
.ft-card-head.is-app{background:#e67e22}
.ft-card-head.is-cc{background:#2e86de}
.ft-card-head.is-cond{background:#eef7f4;color:#0b7a75;border-bottom:1px solid #d5ece5;font-size:12px}
.ft-cond-pri{font-size:11px;font-weight:400;color:#5f8b85;margin-left:auto;margin-right:4px}
.ft-del{background:transparent;border:0;color:inherit;font-size:16px;line-height:1;cursor:pointer;opacity:.8;padding:0 2px}
.ft-del:hover{opacity:1}
.ft-card-body{padding:11px 12px;font-size:12px;color:#4a5568;line-height:1.5;min-height:38px;background:#fff}

.ft-add-slot{position:relative;height:52px;display:flex;align-items:center;justify-content:center}
.ft-add-slot::before{content:'';position:absolute;top:0;bottom:0;left:50%;width:2px;background:#c4cdd9;transform:translateX(-50%)}
.ft-plus{position:relative;z-index:2;width:28px;height:28px;border-radius:50%;border:0;background:#065798;color:#fff;font-size:18px;line-height:1;cursor:pointer;box-shadow:0 2px 6px rgba(6,87,152,.3);transition:transform .15s}
.ft-plus:hover{transform:scale(1.12);background:#086bbd}

.ft-add-menu{display:flex;flex-direction:column;gap:4px}
.ft-add-menu button{display:flex;align-items:center;gap:8px;padding:7px 10px;border:0;background:#fff;border-radius:5px;cursor:pointer;font-size:13px;color:#303133;text-align:left}
.ft-add-menu button:hover{background:#f0f6fc;color:#065798}
.dot{width:10px;height:10px;border-radius:50%;display:inline-block}
.dot.is-app{background:#e67e22}
.dot.is-cc{background:#2e86de}
.dot.is-cond{background:#0b7a75}

/* 条件分支多列连线布局 */
.ft-branch-box{position:relative;display:flex;flex-direction:column;align-items:center;padding-top:16px}
.ft-add-branch-btn{position:relative;z-index:3;margin-bottom:-13px;padding:4px 12px;border-radius:14px;border:1px solid #065798;background:#fff;color:#065798;font-size:12px;font-weight:600;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.06)}
.ft-add-branch-btn:hover{background:#eef5fc}
.ft-branches-row{display:flex;align-items:stretch;border-top:2px solid #c4cdd9;border-bottom:2px solid #c4cdd9}
.ft-branch-col{position:relative;display:flex;flex-direction:column;align-items:center;padding:28px 24px 0}
.ft-branch-col::before{content:'';position:absolute;top:0;bottom:0;left:50%;width:2px;background:#c4cdd9;transform:translateX(-50%)}
.ft-branch-inner{position:relative;z-index:2;display:flex;flex-direction:column;align-items:center}
.ft-top-cover-left,.ft-bot-cover-left{position:absolute;left:-1px;width:calc(50% + 1px);height:4px;background:#f2f4f7;z-index:1}
.ft-top-cover-left{top:-3px}
.ft-bot-cover-left{bottom:-3px}
.ft-top-cover-right,.ft-bot-cover-right{position:absolute;right:-1px;width:calc(50% + 1px);height:4px;background:#f2f4f7;z-index:1}
.ft-top-cover-right{top:-3px}
.ft-bot-cover-right{bottom:-3px}
</style>
