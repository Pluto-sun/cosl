<template>
 <!-- 独立海能 Work H5 入口（P17，对齐 @lbtg-h5/sys 视觉与 Vant 4 规范） -->
 <WorkApprovalH5 v-if="h5Only"/>

 <!-- PC 端全模块外壳：严格对齐 @lbtg/sys Admin.vue + coslBlue.css 双层海油蓝导航与 CPage 基线 -->
 <div v-else class="admin nav-pos-top p08-shell" :class="{'p08-side-folded': folded}">
  <header class="cosl-admin-header p08-top">
   <div class="p08-brand">
    <img :src="logo" alt="中海油服" class="p08-logo">
    <span class="p08-area">业务运营 <el-icon><IconArrowDown/></el-icon></span>
   </div>
   <div class="title p08-system-name">智慧油服 - 油化业务运营与决策支持平台</div>
   <div class="header-right p08-user">
    <el-avatar :size="30">{{currentUserObj.name.slice(0,1)}}</el-avatar>
    <div class="m5-header-identity">
     <el-select v-model="store.currentUserId" size="small" style="width:178px" aria-label="切换顶部演示账号">
      <el-option v-for="u in DEMO_USERS" :key="u.id" :label="u.name + '（' + u.title + '）'" :value="u.id"/>
     </el-select>
    </div>
   </div>
  </header>

  <nav class="aside-leader-menu p08-top-nav" aria-label="平台业务导航">
   <div class="p08-nav-items">
    <div v-for="item in topNav" :key="item.label" :class="['p08-nav-item', {'is-active': item.active}]">
     <el-icon><component :is="'Icon' + item.icon"/></el-icon>{{item.label}}
    </div>
   </div>
  </nav>

  <div class="p08-workspace">
   <aside class="submenu-left p08-side" aria-label="业务协同管理菜单">
    <el-menu class="left-menu" :default-active="activeMenu" :default-openeds="['lightApproval']"
     @select="activeMenu = $event" :collapse="folded" :collapse-transition="false">
     <el-sub-menu index="lightApproval">
      <template #title><el-icon><IconChecked/></el-icon><span>轻审批流管理</span></template>
      <el-menu-item index="center">审批中心</el-menu-item>
      <el-menu-item index="launch">发起审批</el-menu-item>
      <el-menu-item index="templates">审批模板管理</el-menu-item>
     </el-sub-menu>
     <el-menu-item index="bpmnInfo"><el-icon><IconConnection/></el-icon><template #title>专业流程管理 (BPMN)</template></el-menu-item>
    </el-menu>
    <button type="button" class="p08-side-divider" :aria-label="folded ? '展开侧栏' : '折叠侧栏'" @click="folded = !folded">
     <el-icon><component :is="folded ? 'IconCaretRight' : 'IconCaretLeft'"/></el-icon>
    </button>
   </aside>

   <section class="admin-main-content p08-content">
    <div class="p08-tabs-line">
     <el-button class="p08-side-toggle" :icon="folded ? 'IconExpand' : 'IconFold'" :aria-label="folded ? '展开菜单' : '收起菜单'" @click="folded = !folded"/>
     <el-tabs class="admin-main-tabs" type="card" v-model="activeMenu">
      <el-tab-pane v-for="t in tabDefs" :key="t.name" :label="t.label" :name="t.name">
       <template #label><el-icon><component :is="'Icon' + t.icon"/></el-icon>{{t.label}}</template>
      </el-tab-pane>
     </el-tabs>
     <el-button class="p08-reset" link @click="doReset">重置数据</el-button>
    </div>

    <ApprovalCenter v-if="activeMenu==='center'" ref="centerRef" :key="'center'+refreshKey"
     @go-launch="activeMenu='launch'" @preview-h5="h5PreviewInst = $event"/>
    <LaunchApproval v-else-if="activeMenu==='launch'" :key="'launch'+refreshKey" @launched="onLaunched"/>
    <TemplateManage v-else-if="activeMenu==='templates'" :key="'templates'+refreshKey" @edit="editingTemplate = $event"/>
    <div v-else class="m5-bpmn-note">
     <el-card shadow="never" style="max-width:760px;margin:24px auto">
      <template #header><strong>与既有专业流程管理（P01 / P02）的双轨分工</strong></template>
      <p style="font-size:13px;color:#4a5568;line-height:1.8;margin:0">
       1. <strong>专业 BPMN 流程（原 P01/P02）</strong>：直接嵌入客户既有流程管理页面（不纳入本期定制开发填报范围），面向研发与运维人员，绑定已有业务表，继续复用既有 <code>@lbtg/sys</code> <code>FlowablePage</code> 与 <code>bpmn-js</code> 设计器。<br>
       2. <strong>轻审批流管理（M5：P14–P17）</strong>：面向普通业务管理员，3 步配置（基础设置 → 拉取绑定客户零代码平台已发布表单 <code>formId</code> → 仿钉钉节点树，条件分支仅限必填金额/单选且支持删除），发布时后端自动编译为标准 Flowable <code>BpmnModel</code> 并部署至既有 <code>cosl-oc-sys</code> 流程引擎；提交时由零代码平台保存表单数据返回 <code>formDataId</code>，本模块仅存流程状态与 <code>formId + formDataId</code>（零表单快照）。
      </p>
     </el-card>
    </div>
   </section>
  </div>

  <!-- 全屏 3 步式模板设计器 -->
  <TemplateDesigner v-if="editingTemplate" :template="editingTemplate" @close="editingTemplate=null" @saved="onTemplateSaved"/>

  <!-- PC 端内嵌手机 H5 审批预览弹层 -->
  <el-dialog v-if="h5PreviewInst" :model-value="true" title="海能 Work 手机 H5 审批效果预览（P17）" width="460px" draggable @close="h5PreviewInst=null">
   <div style="max-height:74vh;overflow:auto;border:1px solid #e4e7ed;border-radius:10px">
    <WorkApprovalH5 :instance-id="h5PreviewInst.id" embedded @close="h5PreviewInst=null"/>
   </div>
  </el-dialog>
 </div>
</template>
<script setup>
import {computed, nextTick, ref} from 'vue'
import {ElMessage} from 'element-plus'
import logo from '@/assets/imgs/cosl-logo.png?inline'
import ApprovalCenter from './views/ApprovalCenter.vue'
import LaunchApproval from './views/LaunchApproval.vue'
import TemplateManage from './views/TemplateManage.vue'
import TemplateDesigner from './views/TemplateDesigner.vue'
import WorkApprovalH5 from './views/WorkApprovalH5.vue'
import {DEMO_USERS, currentUser, resetStore, store} from './approval-store'

const h5Only = document.body.dataset.entry === 'h5'
const activeMenu = ref('center')
const folded = ref(false)
const refreshKey = ref(0)
const editingTemplate = ref(null)
const h5PreviewInst = ref(null)
const centerRef = ref(null)

const currentUserObj = computed(() => currentUser())

const topNav = [
  ['首页', 'House'], ['钻完井液作业管理', 'Tickets'], ['固井作业管理', 'Tickets'],
  ['EPS作业管理', 'Tickets'], ['实验分析管理', 'DataAnalysis'], ['岸基服务支持管理', 'OfficeBuilding'],
  ['远程技术支持', 'Monitor'], ['协同科技研发', 'Connection'], ['业务协同管理', 'Calendar', true],
  ['知识库管理', 'Reading'], ['智能决策支持', 'TrendCharts'], ['平台通用功能', 'Box'], ['系统管理', 'Setting'],
].map(([label, icon, active]) => ({label, icon, active}))

const tabDefs = [
  {name: 'center', label: '审批中心', icon: 'Checked'},
  {name: 'launch', label: '发起审批', icon: 'Promotion'},
  {name: 'templates', label: '审批模板管理', icon: 'Setting'},
  {name: 'bpmnInfo', label: '专业流程管理 (BPMN)', icon: 'Connection'},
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
  refreshKey.value++
  ElMessage.success('已重置演示数据')
}
</script>
<style>
html,body,#app,.p08-shell{height:100%;margin:0;overflow:hidden}
.p08-shell{display:flex;flex-direction:column;background:var(--bg-color);color:var(--el-text-color-primary);font:var(--el-font-size-base) var(--el-font-family)}
.p08-top{height:62px;flex:none;display:grid;grid-template-columns:minmax(305px,1fr) minmax(0,2.1fr) minmax(220px,1fr);gap:14px}
.p08-brand,.p08-user{display:flex;align-items:center;gap:17px;min-width:0}
.p08-logo{width:min(70%,293px);max-height:30px;object-fit:contain;object-position:left center}
html.coslBlue .p08-area{color:white;margin:0;gap:6px;display:inline-flex;align-items:center;white-space:nowrap}
.p08-system-name{text-align:center;overflow:hidden;white-space:nowrap}
.p08-user{justify-content:flex-end;color:#ecf6fa;font-size:13px;line-height:19px;gap:9px;white-space:nowrap}
.p08-user .el-avatar{background:#279b76;color:white;font-size:11px;flex-shrink:0}
.p08-top-nav{background:var(--el-menu-bg-color);height:63px;flex:none;display:flex;align-items:stretch;overflow-x:auto;scrollbar-width:none}
.p08-nav-items{display:flex;align-items:stretch;min-width:max-content;width:100%;justify-content:space-between;padding-inline:12px 6px}
.p08-nav-item{display:flex;align-items:center;justify-content:center;gap:7px;white-space:nowrap;padding:0 clamp(7px,.75vw,18px);color:#b9d7f2;font-weight:600}
.p08-nav-item.is-active{color:#fff;background:var(--el-color-primary-dark-2)}
.p08-nav-item .el-icon{font-size:17px}
.p08-workspace{display:grid;grid-template-columns:clamp(185px,12.5vw,265px) minmax(0,1fr);flex:1;min-height:0}
.p08-side-folded .p08-workspace{grid-template-columns:63px minmax(0,1fr)}
html.coslBlue .p08-workspace>.p08-side{position:relative;min-height:0;background:var(--bg-color);background-image:none;padding-right:19px}
html.coslBlue .p08-side .left-menu{min-height:100%;width:100%;background:transparent;background-image:none;border-right:0}
.p08-side-divider{position:absolute;top:0;right:0;width:18px;height:100%;padding:0;color:#777e85;border:0;border-left:1px solid #d5d9dc;background:#e0e3e6;cursor:pointer}
.p08-side-folded .p08-side-divider{width:8px}
.p08-content{display:flex;flex-direction:column;min-width:0;min-height:0;margin:4px 4px 4px 2px;padding:8px 8px 0;background:#fff}
.p08-tabs-line{display:flex;align-items:flex-start;gap:5px;min-width:0;flex:none;border-bottom:1px solid #eef0f3}
.p08-tabs-line .admin-main-tabs{flex:1;min-width:0}
.p08-tabs-line .admin-main-tabs>.el-tabs__header{margin-bottom:0;border-bottom:0}
.p08-tabs-line .admin-main-tabs .el-tabs__item .el-icon{margin-right:6px}
.p08-tabs-line .p08-reset{color:var(--el-text-color-secondary);padding-inline:8px}
.p08-side .el-sub-menu .el-menu-item{min-width:0;padding-left:34px!important}
.p08-content>.c-page-container{min-height:0;flex:1}
html.coslBlue .cpage-ai-button{display:none!important}
.cfg-page>.el-header{padding:0}
.cfg-page>.el-header>.el-space{display:none}
.cfg-page>.el-main{margin:0 20px;padding:0!important}
.cfg-controls{padding:15px 0 16px}
.cfg-query{display:flex;align-items:center;flex-wrap:wrap;gap:8px 20px;min-height:32px}
.cfg-query .el-form-item{margin:0}
.cfg-query :is(.el-input,.el-select){width:170px}
.cfg-query .el-form-item__label{font-weight:400}
.cfg-toolbar{margin-top:14px}
.cfg-page .el-table th.el-table__cell{background:#f7f8f9;font-weight:600}
.cfg-page .el-table td.el-table__cell{padding:9px 0}
.cfg-page .el-table .el-table__cell .cell{padding-inline:12px}
.cfg-page .el-table .el-button--info{--el-button-bg-color:#0083a8;--el-button-border-color:#0083a8;--el-button-hover-bg-color:#128fb0;--el-button-hover-border-color:#128fb0;--el-button-active-bg-color:#006080;--el-button-active-border-color:#006080}
.cfg-state-PUBLISHED{color:#166d4d;font-weight:600}
.cfg-state-DRAFT{color:#926116;font-weight:600}
.cfg-state-DISABLED{color:#596571}
.cfg-page .c-page-bottom-zone{padding:14px 0 24px;margin-inline:20px;border-top:1px solid var(--el-border-color-lighter)}
.cfg-line{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px}
.cfg-end{margin-left:auto}
.cfg-muted{color:var(--el-text-color-secondary);font-size:13px}
.m5-bpmn-note{padding:16px}
</style>
