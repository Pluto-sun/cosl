<template>
 <!-- 独立海能 Work H5 入口 -->
 <WorkApprovalH5 v-if="h5Only"/>

 <!-- PC 端全模块外壳（对齐 cosl-oc-ui-sys-develop 双层海油蓝导航） -->
 <div v-else class="la-shell">
  <header class="la-top">
   <div class="la-brand">
    <img :src="logo" alt="中海油服" class="la-logo">
    <span class="la-area">业务运营 ▾</span>
   </div>
   <div class="la-sys-title">智慧油服 - 油化业务运营与决策支持平台</div>
   <div class="la-user-box">
    <span class="la-role-label">当前演示身份：</span>
    <el-select v-model="store.currentUserId" size="small" style="width:168px" aria-label="切换演示账号">
     <el-option v-for="u in DEMO_USERS" :key="u.id" :label="u.name + '（' + u.title + '）'" :value="u.id"/>
    </el-select>
   </div>
  </header>

  <nav class="la-top-nav" aria-label="一级导航">
   <span v-for="n in topNav" :key="n.label" class="la-nav-item" :class="{'is-active': n.active}">{{n.label}}</span>
  </nav>

  <div class="la-workspace">
   <aside class="la-side">
    <el-menu :default-active="activeMenu" :default-openeds="['light']" @select="activeMenu = $event" class="la-menu">
     <el-sub-menu index="light">
      <template #title><el-icon><IconChecked/></el-icon><span>轻审批管理</span></template>
      <el-menu-item index="center">审批中心</el-menu-item>
      <el-menu-item index="launch">发起审批</el-menu-item>
      <el-menu-item index="templates">审批模板管理</el-menu-item>
     </el-sub-menu>
     <el-menu-item index="bpmnInfo"><el-icon><IconConnection/></el-icon><span>专业流程管理 (BPMN)</span></el-menu-item>
    </el-menu>
   </aside>

   <section class="la-main">
    <div class="la-tabs-bar">
     <div class="la-tab-pills">
      <button type="button" :class="{active: activeMenu==='center'}" @click="activeMenu='center'">审批中心</button>
      <button type="button" :class="{active: activeMenu==='launch'}" @click="activeMenu='launch'">发起审批</button>
      <button type="button" :class="{active: activeMenu==='templates'}" @click="activeMenu='templates'">审批模板管理</button>
      <button type="button" :class="{active: activeMenu==='bpmnInfo'}" @click="activeMenu='bpmnInfo'">专业流程管理 (BPMN)</button>
     </div>
     <el-button link size="small" @click="doReset">重置演示数据</el-button>
    </div>

    <div class="la-content">
     <ApprovalCenter v-if="activeMenu==='center'" ref="centerRef" @go-launch="activeMenu='launch'" @preview-h5="h5PreviewInst = $event"/>
     <LaunchApproval v-else-if="activeMenu==='launch'" @launched="onLaunched"/>
     <TemplateManage v-else-if="activeMenu==='templates'" @edit="editingTemplate = $event"/>
     <div v-else class="la-bpmn-note">
      <el-card shadow="never" style="max-width:720px;margin:28px auto">
       <template #header><strong>与既有专业流程管理（P01 / P02）的双轨分工</strong></template>
       <p style="font-size:13px;color:#4a5568;line-height:1.8;margin:0">
        1. <strong>专业 BPMN 流程（原 P01/P02）</strong>：面向研发与运维人员，绑定已有业务表（如科研立项、评审会等待节点），继续使用既有 <code>bpmn-js</code> 专业设计器。<br>
        2. <strong>轻审批流（本专题）</strong>：面向普通业务管理员，3 步零代码拖拽表单与仿钉钉节点树，发布时自动编译为标准 Flowable <code>BpmnModel</code>，与专业流程共用同一底层引擎与待办通道。
       </p>
      </el-card>
     </div>
    </div>
   </section>
  </div>

  <!-- 全屏 3 步式模板设计器 -->
  <TemplateDesigner v-if="editingTemplate" :template="editingTemplate" @close="editingTemplate=null" @saved="onTemplateSaved"/>

  <!-- PC 端内嵌手机 H5 审批预览弹层 -->
  <el-dialog v-if="h5PreviewInst" :model-value="true" title="海能 Work 手机 H5 审批效果预览" width="460px" @close="h5PreviewInst=null">
   <div style="max-height:74vh;overflow:auto;border:1px solid #e4e7ed;border-radius:12px">
    <WorkApprovalH5 :instance-id="h5PreviewInst.id" embedded @close="h5PreviewInst=null"/>
   </div>
  </el-dialog>
 </div>
</template>
<script setup>
import {nextTick, ref} from 'vue'
import {ElMessage} from 'element-plus'
import logo from '@/assets/imgs/cosl-logo.png'
import ApprovalCenter from './views/ApprovalCenter.vue'
import LaunchApproval from './views/LaunchApproval.vue'
import TemplateManage from './views/TemplateManage.vue'
import TemplateDesigner from './views/TemplateDesigner.vue'
import WorkApprovalH5 from './views/WorkApprovalH5.vue'
import {DEMO_USERS, store, resetStore} from './approval-store'

const h5Only = document.body.dataset.entry === 'h5'
const activeMenu = ref('center')
const editingTemplate = ref(null)
const h5PreviewInst = ref(null)
const centerRef = ref(null)

const topNav = [
  {label: '首页'}, {label: '钻完井液作业管理'}, {label: '固井作业管理'},
  {label: '实验分析管理'}, {label: '协同科技研发'}, {label: '业务协同管理', active: true}, {label: '知识库管理'},
]

async function onLaunched(inst) {
  activeMenu.value = 'center'
  await nextTick()
  centerRef.value?.openInstance(inst.id)
}

function onTemplateSaved() {
  editingTemplate.value = null
}

function doReset() {
  resetStore()
  editingTemplate.value = null
  h5PreviewInst.value = null
  ElMessage.success('已重置演示数据')
}
</script>
<style>
html,body,#app{height:100%;margin:0;padding:0;font-family:"PingFang SC","Microsoft YaHei",sans-serif}
.la-shell{display:flex;flex-direction:column;height:100vh;overflow:hidden;background:#f2f4f7}
.la-top{height:48px;background:linear-gradient(90deg,#033a6b,#065798 55%,#0b6db8);color:#fff;display:flex;align-items:center;justify-content:space-between;padding:0 16px;flex-shrink:0}
.la-brand{display:flex;align-items:center;gap:12px}
.la-logo{height:24px}
.la-area{font-size:13px;opacity:.9}
.la-sys-title{font-size:17px;font-weight:700;letter-spacing:1px}
.la-user-box{display:flex;align-items:center;gap:6px}
.la-role-label{font-size:12px;opacity:.9}
.la-top-nav{height:38px;background:#054b84;color:rgba(255,255,255,.86);display:flex;align-items:center;padding:0 14px;gap:4px;flex-shrink:0}
.la-nav-item{padding:0 14px;height:38px;line-height:38px;font-size:13px;cursor:default}
.la-nav-item.is-active{background:#033863;color:#fff;font-weight:600}
.la-workspace{flex:1;min-height:0;display:flex}
.la-side{width:206px;background:#f7f9fc;border-right:1px solid #dcdfe6;flex-shrink:0;overflow:auto}
.la-menu{border-right:0;background:transparent}
.la-main{flex:1;min-width:0;display:flex;flex-direction:column;overflow:hidden}
.la-tabs-bar{height:38px;background:#fff;border-bottom:1px solid #dcdfe6;display:flex;align-items:center;justify-content:space-between;padding:0 14px;flex-shrink:0}
.la-tab-pills{display:flex;gap:6px}
.la-tab-pills button{border:1px solid #dcdfe6;background:#f5f7fa;color:#606266;border-radius:4px 4px 0 0;padding:5px 14px;font-size:12px;cursor:pointer}
.la-tab-pills button.active{background:#065798;border-color:#065798;color:#fff;font-weight:600}
.la-content{flex:1;min-height:0;overflow:hidden}
.la-bpmn-note{padding:16px}
</style>
