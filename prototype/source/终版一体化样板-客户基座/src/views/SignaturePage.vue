<template>
 <CPage ref="pageRef" class="cfg-page p11-page" :form="filters" :form-ref="drawerForm" :table-ref="tableRef" resource-code="signatureTaskApi"
  search-label="项目" search-keyword-field="projectId" :page-api-func="api.page"
  :enable-ai-search="false" :enable-query-tabs="false" :enable-import="false" :enable-export="false" :enable-export-attachments="false"
  :enable-batch-delete="false" :enable-cross-page-selection="false" @reset-search="reset">
  <template #header-top>
   <div class="cfg-controls">
    <el-form :model="filters" inline class="cfg-query" @submit.prevent="search">
     <el-form-item label="项目">
      <el-select v-model="filters.projectId" filterable clearable placeholder="全部项目" aria-label="筛选项目" @change="filters.roundId=null">
       <el-option v-for="(label,value) in projects" :key="value" :label="label" :value="Number(value)"/>
      </el-select>
     </el-form-item>
     <el-form-item label="轮次">
      <el-select v-model="filters.roundId" clearable filterable placeholder="全部轮次" aria-label="筛选轮次">
       <el-option v-for="[id,r] in availableRounds" :key="id" :label="roundLabel(r)" :value="Number(id)"/>
      </el-select>
     </el-form-item>
     <el-form-item label="签署状态">
      <el-select v-model="filters.signatureState" clearable placeholder="全部签署状态" aria-label="筛选签署状态">
       <el-option v-for="(label,value) in signStateLabels" :key="value" :label="label" :value="value"/>
      </el-select>
     </el-form-item>
     <el-form-item label="归档状态">
      <el-select v-model="filters.archiveState" clearable placeholder="全部归档状态" aria-label="筛选归档状态">
       <el-option v-for="(label,value) in archiveStateLabels" :key="value" :label="label" :value="value"/>
      </el-select>
     </el-form-item>
     <el-form-item><el-button type="primary" native-type="submit">搜索</el-button><el-button @click="reset">重置</el-button><el-button @click="pageRef?.setSearchDrawerVisible(true)">更多筛选</el-button></el-form-item>
    </el-form>
    <div class="cfg-line p11-toolbar">
     <span>角色视角</span>
     <el-select v-model="role" aria-label="签章演示角色" style="width:148px" @change="switchRole"><el-option label="签章运维人员" value="ops"/><el-option label="仅查看人员" value="reader"/></el-select>
    </div>
   </div>
  </template>
  <template #default>
   <el-table ref="tableRef" :data="page.data" row-key="scoreFileId" height="100%" table-layout="auto" highlight-current-row empty-text="暂无匹配的签署记录">
    <el-table-column type="index" label="序号" width="60" :index="i=>(page.pageNum-1)*page.pageSize+i+1"/>
    <el-table-column label="签署编号" prop="recordNo" min-width="112"/>
    <el-table-column label="项目名称" prop="project" min-width="190" show-overflow-tooltip/>
    <el-table-column label="轮次" width="80"><template #default="{row}">第 {{row.roundNo}} 轮</template></el-table-column>
    <el-table-column label="专家" prop="expert" width="76"/>
    <el-table-column label="个人评分表" min-width="160"><template #default="{row}">{{row.document}} V{{row.revision}}</template></el-table-column>
    <el-table-column label="签署状态" min-width="124"><template #default="{row}"><span :class="'p11-sign-'+row.signatureState">{{signStateLabels[row.signatureState]}}</span></template></el-table-column>
    <el-table-column label="归档状态" min-width="168">
     <template #default="{row}">
      <span :class="'p11-arch-'+row.archiveState">{{archiveStateLabels[row.archiveState]}}</span>
      <el-tag v-if="row.archiveState==='RETRYING'||row.archiveState==='NEED_SUPPORT'" size="small" :type="row.autoRetryFailCount>=3?'danger':'warning'" style="margin-left:6px">
       失败 {{row.autoRetryFailCount}}/3
      </el-tag>
     </template>
    </el-table-column>
    <el-table-column label="签署时间" min-width="145"><template #default="{row}">{{row.signedAt||'—'}}</template></el-table-column>
    <el-table-column label="归档时间" min-width="145"><template #default="{row}">{{row.archivedAt||'—'}}</template></el-table-column>
    <el-table-column label="操作" width="90" fixed="right"><template #default="{row}"><el-button type="info" @click="open(row)">查看</el-button></template></el-table-column>
   </el-table>
  </template>
  <template #search-form>
   <el-form ref="drawerForm" :model="filters" label-position="top">
    <el-form-item label="专家" prop="expertId">
     <el-select v-model="filters.expertId" filterable clearable placeholder="全部专家"><el-option v-for="(label,value) in experts" :key="value" :label="label" :value="Number(value)"/></el-select>
    </el-form-item>
    <el-form-item label="记录日期" prop="date"><el-date-picker v-model="filters.date" value-format="YYYY-MM-DD" placeholder="选择记录日期"/></el-form-item>
   </el-form>
  </template>
 </CPage>
 <SignatureDetail v-if="selected" :key="selected.scoreFileId" :record="selected" @changed="refresh" @close="selected=null"/>
</template>
<script setup>
import {computed,nextTick,onMounted,reactive,ref} from 'vue'
import CPage from '@/components/CPage.vue'
import SignatureDetail from './SignatureDetail.vue'
import {signatureApi as api} from '../api/owpApi'
import {projects,experts,rounds,signStateLabels,archiveStateLabels,setSignRole} from '../signature-mock'
const role=ref('ops'),pageRef=ref(),drawerForm=ref(),tableRef=ref(),selected=ref(null)
const empty={projectId:null,roundId:null,expertId:null,signatureState:null,archiveState:null,date:null},filters=reactive({...empty})
const availableRounds=computed(()=>Object.entries(rounds).filter(([,r])=>!filters.projectId||Number(filters.projectId)===r.projectId))
const roundLabel=r=>(filters.projectId?'':projects[r.projectId]+' · ')+'第 '+r.no+' 轮'
const page=computed(()=>pageRef.value?.pageContent||{data:[],pageNum:1,pageSize:10})
function search(){return pageRef.value?.handleConfirmSearch()}
function reset(){Object.assign(filters,empty);return search()}
function refresh(){return pageRef.value?.getPageData(true)}
function open(row){selected.value=row;tableRef.value?.setCurrentRow(row)}
function switchRole(){setSignRole(role.value);selected.value=null;refresh()}
onMounted(async()=>{setSignRole(role.value);await nextTick();refresh()})
</script>
<style>
.p11-toolbar{margin-top:14px;color:var(--el-text-color-regular)}
.p11-sign-SIGNED,.p11-arch-ARCHIVED{color:#166d4d}
.p11-sign-FAILED,.p11-arch-NEED_SUPPORT{color:#a03324;font-weight:600}
.p11-sign-UNKNOWN,.p11-arch-RETRYING{color:#926116}
.p11-sign-PENDING,.p11-arch-QUEUED,.p11-arch-NOT_READY{color:#596571}
</style>
