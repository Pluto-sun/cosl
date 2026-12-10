<template>
 <KeepAlive :key="refreshKey">
  <WorkCheckIn v-if="checkInOnly || checkInOpen" @close="checkInOpen=false" @open-invitation="checkInOpen=false;workOpen=true"/>
  <WorkScore v-else-if="workOnly || workOpen" :round="workOnly?undefined:demoRound" @close="workOpen=false" @completed="handleCompleted" @correction="handleCorrection" @open-check-in="checkInOpen=true"/>
 </KeepAlive>
 <div v-if="!workOnly && !checkInOnly && !workOpen && !checkInOpen" class="admin nav-pos-top p08-shell" :class="{'p08-side-folded':folded}">
  <header class="cosl-admin-header p08-top">
   <div class="p08-brand">
    <img :src="logo" alt="中海油服" class="p08-logo">
    <span class="p08-area">业务运营 <el-icon><IconArrowDown/></el-icon></span>
   </div>
   <div class="title p08-system-name">智慧油服 - 油化业务运营与决策支持平台</div>
   <div class="header-right p08-user">
    <el-avatar :size="30">李</el-avatar>
    <div><div>李建国</div><div>工程技术研究院</div></div>
   </div>
  </header>
  <nav class="aside-leader-menu p08-top-nav" aria-label="平台业务导航">
   <div class="p08-nav-items">
    <div v-for="item in topNav" :key="item.label" :class="['p08-nav-item',{'is-active':item.active}]">
     <el-icon><component :is="'Icon'+item.icon"/></el-icon>{{item.label}}
    </div>
   </div>
  </nav>
  <div class="p08-workspace">
   <aside class="submenu-left p08-side" aria-label="业务协同管理菜单">
    <el-menu class="left-menu" :default-active="active" :default-openeds="['review','seal','lightApproval']" @select="selectTab" :collapse="folded" :collapse-transition="false">
     <el-menu-item index="flow"><el-icon><IconConnection/></el-icon><template #title>业务流程管理</template></el-menu-item>
     <el-sub-menu index="review">
      <template #title><el-icon><IconDocumentChecked/></el-icon><span>评审流程管理</span></template>
      <el-menu-item index="sheet">评分表管理</el-menu-item>
      <el-menu-item index="rule">评审规则管理</el-menu-item>
      <el-menu-item index="round">统一评审查询</el-menu-item>
      <el-menu-item index="launch">立项评审发起</el-menu-item>
     </el-sub-menu>
     <el-menu-item index="meeting"><el-icon><IconCalendar/></el-icon><template #title>会议管理</template></el-menu-item>
     <el-sub-menu index="seal">
      <template #title><el-icon><IconEditPen/></el-icon><span>签章管理</span></template>
      <el-menu-item index="authRecord">认证记录</el-menu-item>
      <el-menu-item index="signature">签署记录</el-menu-item>
     </el-sub-menu>
     <el-sub-menu index="lightApproval">
      <template #title><el-icon><IconChecked/></el-icon><span>轻审批流管理</span></template>
      <el-menu-item index="lightTemplate">审批模板管理</el-menu-item>
      <el-menu-item index="lightLaunch">发起审批</el-menu-item>
      <el-menu-item index="lightCenter">审批中心</el-menu-item>
     </el-sub-menu>
    </el-menu>
    <button type="button" class="p08-side-divider" :aria-label="folded?'展开侧栏':'折叠侧栏'" @click="folded=!folded">
     <el-icon><component :is="folded?'IconCaretRight':'IconCaretLeft'"/></el-icon>
    </button>
   </aside>
   <section class="admin-main-content p08-content">
    <div class="p08-tabs-line">
     <el-button class="p08-side-toggle" :icon="folded?'IconExpand':'IconFold'" :aria-label="folded?'展开菜单':'收起菜单'" @click="folded=!folded"/>
     <el-tabs class="admin-main-tabs" type="card" v-model="active">
      <el-tab-pane v-for="t in tabDefs" :key="t.name" :label="t.label" :name="t.name">
       <template #label><el-icon><component :is="'Icon'+t.icon"/></el-icon>{{t.label}}</template>
      </el-tab-pane>
     </el-tabs>
     <el-button class="p08-reset" link @click="reset">重置数据</el-button>
    </div>
    <FlowReusePage v-if="active==='flow'" :key="'flow'+refreshKey"/>
    <ConfigPage v-else-if="active==='sheet'||active==='rule'" :key="active+refreshKey" :kind="active"/>
    <RoundPage v-else-if="active==='round'" :key="'round'+refreshKey"/>
    <ReviewLaunch v-else-if="active==='launch'" :key="'launch'+refreshKey" :round="demoRound" @changed="demoRound=$event" @work="workOpen=true"/>
    <MeetingPage v-else-if="active==='meeting'" :key="'meeting'+refreshKey"/>
    <AuthRecordPage v-else-if="active==='authRecord'" :key="'authRecord'+refreshKey"/>
    <SignaturePage v-else-if="active==='signature'" :key="'signature'+refreshKey"/>
    <TemplateManage v-else-if="active==='lightTemplate'" :key="'lightTemplate'+refreshKey" @edit="editingTemplate=$event"/>
    <LaunchApproval v-else-if="active==='lightLaunch'" :key="'lightLaunch'+refreshKey" @launched="onLightLaunched"/>
    <ApprovalCenter v-else-if="active==='lightCenter'" ref="lightCenterRef" :key="'lightCenter'+refreshKey" @go-launch="active='lightLaunch'" @preview-h5="h5PreviewInst=$event"/>
   </section>
  </div>
  <TemplateDesigner v-if="editingTemplate" :template="editingTemplate" @close="editingTemplate=null" @saved="editingTemplate=null"/>
  <el-dialog v-if="h5PreviewInst" :model-value="true" title="海能 Work 手机 H5 审批效果预览（P17）" width="460px" draggable @close="h5PreviewInst=null">
   <div style="max-height:74vh;overflow:auto;border:1px solid #e4e7ed;border-radius:10px">
    <WorkApprovalH5 :instance-id="h5PreviewInst.id" embedded @close="h5PreviewInst=null"/>
   </div>
  </el-dialog>
 </div>
</template>
<script setup>
import {nextTick,ref} from 'vue'
import {ElMessage,ElMessageBox} from 'element-plus'
import logo from '@/assets/imgs/cosl-logo.png?inline'
import FlowReusePage from './views/FlowReusePage.vue'
import ConfigPage from './views/ConfigPage.vue'
import RoundPage from './views/RoundPage.vue'
import ReviewLaunch from './views/ReviewLaunch.vue'
import MeetingPage from './views/MeetingPage.vue'
import AuthRecordPage from './views/AuthRecordPage.vue'
import SignaturePage from './views/SignaturePage.vue'
import WorkScore from './views/WorkScore.vue'
import WorkCheckIn from './views/WorkCheckIn.vue'
import TemplateManage from '../../轻审批流专题原型-客户基座/src/views/TemplateManage.vue'
import LaunchApproval from '../../轻审批流专题原型-客户基座/src/views/LaunchApproval.vue'
import ApprovalCenter from '../../轻审批流专题原型-客户基座/src/views/ApprovalCenter.vue'
import TemplateDesigner from '../../轻审批流专题原型-客户基座/src/views/TemplateDesigner.vue'
import WorkApprovalH5 from '../../轻审批流专题原型-客户基座/src/views/WorkApprovalH5.vue'
import {completeLaunchExpert,getLaunch,resetLaunch,requestLaunchCorrection} from './launch-demo'
import {resetAllDemos} from './mock-transport'

const topNav = [
  ['首页','House'],['钻完井液作业管理','Tickets'],['固井作业管理','Tickets'],
  ['EPS作业管理','Tickets'],['实验分析管理','DataAnalysis'],['岸基服务支持管理','OfficeBuilding'],
  ['远程技术支持','Monitor'],['协同科技研发','Connection'],['业务协同管理','Calendar',true],
  ['知识库管理','Reading'],['智能决策支持','TrendCharts'],['平台通用功能','Box'],['系统管理','Setting'],
].map(([label,icon,active])=>({label,icon,active}))

const tabDefs = [
  { name: 'sheet', label: '评分表管理', icon: 'Document' },
  { name: 'rule', label: '评审规则管理', icon: 'Operation' },
  { name: 'round', label: '统一评审查询', icon: 'DocumentChecked' },
  { name: 'meeting', label: '会议管理', icon: 'Calendar' },
  { name: 'authRecord', label: '认证记录', icon: 'UserFilled' },
  { name: 'signature', label: '签署记录', icon: 'EditPen' },
  { name: 'launch', label: '立项评审发起', icon: 'Files' },
  { name: 'flow', label: '流程定义管理', icon: 'Connection' },
  { name: 'lightTemplate', label: '审批模板管理', icon: 'Setting' },
  { name: 'lightLaunch', label: '发起审批', icon: 'Promotion' },
  { name: 'lightCenter', label: '审批中心', icon: 'Checked' },
]

const workOnly = document.body.dataset.entry === 'work'
const checkInOnly = document.body.dataset.entry === 'checkin'
const workOpen = ref(false)
const checkInOpen = ref(false)
const demoRound = ref(getLaunch())
const folded = ref(false)
const active = ref('sheet')
const refreshKey = ref(0)
const editingTemplate = ref(null)
const h5PreviewInst = ref(null)
const lightCenterRef = ref(null)

function selectTab(key){ active.value = key }
async function onLightLaunched(inst){
  active.value = 'lightCenter'
  await nextTick()
  lightCenterRef.value?.openInstance(inst.id)
}
function handleCompleted(data){
  if(workOnly)return
  try{demoRound.value=completeLaunchExpert(data)}catch(e){ElMessage.error(e.message)}
}
function handleCorrection(data){
  if(workOnly)return
  try{demoRound.value=requestLaunchCorrection(data)}catch(e){ElMessage.error(e.message)}
}
async function reset(){
  try{await ElMessageBox.confirm('将恢复全模块初始数据状态。','重置确认',{type:'warning'})}
  catch{return}
  resetAllDemos()
  resetLaunch()
  demoRound.value=null
  editingTemplate.value=null
  h5PreviewInst.value=null
  refreshKey.value++
  ElMessage.success('已重置')
}
</script>
<style>
html,body,#app,.p08-shell{height:100%;margin:0;overflow:hidden}
.p08-shell{display:flex;flex-direction:column;background:var(--bg-color);color:var(--el-text-color-primary);font:var(--el-font-size-base) var(--el-font-family)}
.p08-top{height:62px;flex:none;display:grid;grid-template-columns:minmax(305px,1fr) minmax(0,2.1fr) minmax(190px,1fr);gap:14px}
.p08-brand,.p08-user{display:flex;align-items:center;gap:17px;min-width:0}
.p08-logo{width:min(70%,293px);max-height:30px;object-fit:contain;object-position:left center}
html.coslBlue .p08-area{color:white;margin:0;gap:6px;display:inline-flex;align-items:center;white-space:nowrap}
.p08-system-name{text-align:center;overflow:hidden;white-space:nowrap}
.p08-user{justify-content:flex-end;color:#ecf6fa;font-size:13px;line-height:19px;gap:9px;white-space:nowrap}
.p08-user .el-avatar{background:#279b76;color:white;font-size:11px}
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
.p08-side .el-sub-menu .el-menu-item{min-width:0;padding-left:34px!important}.p08-content>.c-page-container{min-height:0;flex:1}
html.coslBlue .cpage-ai-button{display:none!important}
.cfg-page>.el-header{padding:0}.cfg-page>.el-header>.el-space{display:none}.cfg-page>.el-main{margin:0 20px;padding:0!important}
.cfg-controls{padding:15px 0 20px}.cfg-query{display:flex;align-items:center;flex-wrap:wrap;gap:8px 20px;min-height:32px}
.cfg-query .el-form-item{margin:0}.cfg-query :is(.el-input,.el-select){width:170px}.cfg-query .el-form-item__label{font-weight:400}.cfg-toolbar{margin-top:17px}
.cfg-page .el-table th.el-table__cell{background:#f7f8f9;font-weight:600}.cfg-page .el-table td.el-table__cell{padding:9px 0}
.cfg-page .el-table .el-table__cell .cell{padding-inline:12px}
.cfg-page .el-table .el-button--info{--el-button-bg-color:#0083a8;--el-button-border-color:#0083a8;--el-button-hover-bg-color:#128fb0;--el-button-hover-border-color:#128fb0;--el-button-active-bg-color:#006080;--el-button-active-border-color:#006080}
.cfg-more{margin-left:12px;vertical-align:middle}.cfg-draft-tag{margin-left:5px}
.cfg-state-PUBLISHED{color:#166d4d}.cfg-state-DRAFT{color:#926116}.cfg-state-DISABLED,.cfg-state-SUPERSEDED{color:#596571}
.cfg-page .c-page-bottom-zone{padding:14px 0 24px;margin-inline:20px;border-top:1px solid var(--el-border-color-lighter)}
.cfg-dialog{margin-block:8vh 0;max-height:84vh;display:flex;flex-direction:column}
.cfg-dialog .el-dialog__header,.cfg-dialog .el-dialog__footer{flex:none}.cfg-dialog .el-dialog__body{min-height:0;overflow:auto}
.cfg-dialog .cfg-detail>.el-main{overflow:visible}.cfg-dialog .cfg-detail>.el-footer{height:auto;padding:12px 0 0}.cfg-detail>.el-footer .el-row{gap:6px}
.cfg-spaced,.cfg-section{margin-block:12px}.cfg-line{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px}.cfg-end{margin-left:auto}
.cfg-muted{color:var(--el-text-color-secondary);font-size:13px}.cfg-mode{width:144px!important}
.cfg-group{border:1px solid var(--el-border-color-lighter);margin:10px 0;padding:10px;background:#fafbfc}.cfg-group>.el-table{margin-top:8px}
.cfg-condition{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0}.cfg-condition>.el-select{width:140px}.cfg-condition>.el-select:nth-of-type(2){width:78px}.cfg-condition>.el-input{width:126px}
.p06-toolbar{margin-top:16px;color:var(--el-text-color-regular)}
.p06-detail .el-descriptions__label{width:150px}.p06-identity{padding-bottom:8px}.p06-identity>strong{font-size:16px}
.p06-state-CLOSED{color:#166d4d}.p06-state-SCORING{color:#005d91}.p06-state-CORRECTION,.p06-warn{color:#926116}.p06-state-READY,.p06-state-CANCELLED{color:#596571}
.p06-subheading{margin-block:4px}.p06-sections .el-tabs__header{margin-bottom:12px}.p06-detail .cfg-detail>.el-footer{border-top:1px solid var(--el-border-color-lighter);margin-top:12px}.p06-action p{margin-top:0;line-height:1.65}
</style>
