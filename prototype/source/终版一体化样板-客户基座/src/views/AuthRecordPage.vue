<template>
 <CPage ref="pageRef" class="cfg-page p13-page" :form="filters" :form-ref="drawerForm" :table-ref="tableRef" resource-code="signatureAuthRecordApi"
  search-label="专家姓名" search-keyword-field="expertName" :page-api-func="api.page"
  :enable-insert="false" :enable-ai-search="false" :enable-query-tabs="false" :enable-import="false" :enable-export="false" :enable-export-attachments="false"
  :enable-batch-delete="false" :enable-cross-page-selection="false" @reset-search="reset">
  <template #header-top>
   <div class="cfg-controls">
    <el-form :model="filters" inline class="cfg-query" @submit.prevent="search">
     <el-form-item label="专家姓名">
      <el-input v-model="filters.expertName" clearable placeholder="专家姓名或认证编号" aria-label="筛选认证专家"/>
     </el-form-item>
     <el-form-item label="认证状态">
      <el-select v-model="filters.authState" clearable placeholder="全部认证状态" aria-label="筛选认证状态">
       <el-option v-for="(label,value) in authStateLabels" :key="value" :label="label" :value="value"/>
      </el-select>
     </el-form-item>
     <el-form-item label="认证流水号">
      <el-input v-model="filters.authSerialNo" clearable placeholder="君子签流水号" aria-label="筛选君子签流水号"/>
     </el-form-item>
     <el-form-item label="关联项目">
      <el-select v-model="filters.projectId" filterable clearable placeholder="全部项目" aria-label="筛选认证项目">
       <el-option v-for="(label,value) in projects" :key="value" :label="label" :value="Number(value)"/>
      </el-select>
     </el-form-item>
     <el-form-item>
      <el-button type="primary" native-type="submit">搜索</el-button>
      <el-button @click="reset">重置</el-button>
      <el-button @click="pageRef?.setSearchDrawerVisible(true)">更多筛选</el-button>
     </el-form-item>
    </el-form>
    <div class="cfg-line p13-toolbar">
     <span class="cfg-muted">说明：个人实名认证仅在专家 H5 签字前自动触发（固定运营商三要素），系统仅留存脱敏掩码与君子签认证流水号，PC 端不人工代发认证且不展示证件明文。</span>
    </div>
   </div>
  </template>
  <template #default>
   <el-table ref="tableRef" :data="page.data" row-key="id" height="100%" table-layout="auto" highlight-current-row empty-text="暂无匹配的实名认证记录">
    <el-table-column type="index" label="序号" width="60" :index="i=>(page.pageNum-1)*page.pageSize+i+1"/>
    <el-table-column label="认证编号" prop="recordNo" min-width="105"/>
    <el-table-column label="专家姓名" prop="expertName" width="84"/>
    <el-table-column label="证件号(脱敏)" prop="idCardMask" min-width="150"/>
    <el-table-column label="手机号(脱敏)" prop="mobileMask" width="118"/>
    <el-table-column label="认证方式" width="108"><template #default="{row}">{{authTypeLabels[row.authType]||'运营商三要素'}}</template></el-table-column>
    <el-table-column label="认证状态" width="104"><template #default="{row}"><span :class="'p13-auth-'+row.authState">{{authStateLabels[row.authState]}}</span></template></el-table-column>
    <el-table-column label="君子签流水号" prop="authSerialNo" min-width="175"/>
    <el-table-column label="证书有效期" min-width="150"><template #default="{row}">{{row.certExpireTime||'—'}}</template></el-table-column>
    <el-table-column label="触发项目 / 轮次" min-width="175" show-overflow-tooltip><template #default="{row}">{{row.triggerProject}} · 第{{row.triggerRoundNo}}轮</template></el-table-column>
    <el-table-column label="发起时间" prop="initiatedAt" min-width="148"/>
    <el-table-column label="操作" width="176" fixed="right">
     <template #default="{row}">
      <el-button type="info" @click="open(row)">查看</el-button>
      <el-button type="primary" :loading="syncingId===row.id" :disabled="!!syncingId" @click="syncRow(row)">刷新状态</el-button>
     </template>
    </el-table-column>
   </el-table>
  </template>
  <template #search-form>
   <el-form ref="drawerForm" :model="filters" label-position="top">
    <el-form-item label="发起日期起" prop="initiatedDateFrom"><el-date-picker v-model="filters.initiatedDateFrom" value-format="YYYY-MM-DD" placeholder="开始日期"/></el-form-item>
    <el-form-item label="发起日期止" prop="initiatedDateTo"><el-date-picker v-model="filters.initiatedDateTo" value-format="YYYY-MM-DD" placeholder="结束日期"/></el-form-item>
   </el-form>
  </template>
 </CPage>
 <AuthRecordDetail v-if="selected" :key="selected.id" :record="selected" @changed="refresh" @close="selected=null"/>
</template>
<script setup>
import {computed,nextTick,onMounted,reactive,ref} from 'vue'
import {ElMessage} from 'element-plus'
import CPage from '@/components/CPage.vue'
import AuthRecordDetail from './AuthRecordDetail.vue'
import {authRecordApi as api} from '../api/owpApi'
import {authStateLabels,authTypeLabels} from '../auth-record-mock'
import {projects} from '../signature-mock'

const pageRef=ref(),drawerForm=ref(),tableRef=ref(),selected=ref(null),syncingId=ref(null)
const empty={expertName:'',authState:null,authSerialNo:'',projectId:null,initiatedDateFrom:null,initiatedDateTo:null}
const filters=reactive({...empty})
const page=computed(()=>pageRef.value?.pageContent||{data:[],pageNum:1,pageSize:10})

function search(){return pageRef.value?.handleConfirmSearch()}
function reset(){Object.assign(filters,empty);return search()}
function refresh(){return pageRef.value?.getPageData(true)}
function open(row){selected.value=row;tableRef.value?.setCurrentRow(row)}
async function syncRow(row){
 if(syncingId.value)return
 syncingId.value=row.id
 try{
  const res=await api.syncStatus(row.id,{version:row.version,requestId:crypto.randomUUID()})
  await refresh()
  ElMessage.success(res.message||'状态已同步')
 }catch(e){ElMessage.error(e.message)}
 finally{syncingId.value=null}
}
onMounted(async()=>{await nextTick();refresh()})
</script>
<style>
.p13-toolbar{margin-top:10px}
.p13-auth-PASSED{color:#166d4d;font-weight:600}
.p13-auth-AUTHENTICATING{color:#005d91;font-weight:600}
.p13-auth-PENDING{color:#926116}
.p13-auth-FAILED,.p13-auth-EXPIRED{color:#a03324;font-weight:600}
</style>
