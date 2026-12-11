<template>
 <CPage ref="pageRef" class="cfg-page p06-page" :form="filters" :form-ref="drawerForm" :table-ref="tableRef" resource-code="reviewRoundApi"
  search-label="来源业务" search-keyword-field="keyword" :page-api-func="reviewRoundApi.page"
  :enable-ai-search="false" :enable-query-tabs="false" :enable-import="false" :enable-export="false" :enable-export-attachments="false"
  :enable-batch-delete="false" :enable-cross-page-selection="false" @reset-search="reset">
  <template #header-top>
   <div class="cfg-controls">
    <el-form :model="filters" inline class="cfg-query" @submit.prevent="search">
     <el-form-item label="来源业务"><el-input v-model="filters.keyword" clearable aria-label="查询来源业务" placeholder="请输入业务名称或评审编号"/></el-form-item>
     <el-form-item label="业务类型"><el-select v-model="filters.bizType" clearable placeholder="全部类型" aria-label="筛选业务类型" @change="filters.stageCode=''">
      <el-option v-for="(label,value) in bizLabels" :key="value" :label="label" :value="value"/>
     </el-select></el-form-item>
     <el-form-item label="轮次状态"><el-select v-model="filters.state" clearable placeholder="全部状态" aria-label="筛选轮次状态">
      <el-option v-for="(label,value) in roundState" :key="value" :label="label" :value="value"/>
     </el-select></el-form-item>
     <el-form-item>
      <el-button type="primary" native-type="submit">搜索</el-button><el-button @click="reset">重置</el-button>
      <el-button @click="pageRef?.setSearchDrawerVisible(true)">更多筛选</el-button>
     </el-form-item>
    </el-form>
    <div class="cfg-line p06-toolbar">
     <span>角色视角</span>
     <el-select v-model="role" aria-label="角色视角" style="width:154px"><el-option label="授权组织人员" value="manager"/><el-option label="只读查看人" value="viewer"/></el-select>
    </div>
   </div>
  </template>
  <template #default>
   <el-table ref="tableRef" :data="page.data" row-key="reviewGroupId" height="100%" table-layout="auto" highlight-current-row empty-text="暂无匹配的评审">
    <el-table-column label="序号" type="index" width="62" :index="i=>(page.pageNum-1)*page.pageSize+i+1"/>
    <el-table-column label="评审编号" prop="reference" min-width="140"/>
    <el-table-column label="来源业务" prop="title" min-width="195" show-overflow-tooltip/>
    <el-table-column label="业务类型 / 环节" min-width="160"><template #default="{row}">{{bizLabels[row.bizType]}} / {{stageLabels[row.stageCode]}}</template></el-table-column>
    <el-table-column label="最新轮次" width="88"><template #default="{row}">第 {{row.roundNo}} 轮</template></el-table-column>
    <el-table-column label="签署要求" width="88"><template #default="{row}"><el-tag size="small" :type="row.signatureRequired?'primary':'info'">{{row.signatureRequired?'必签':'免签'}}</el-tag></template></el-table-column>
    <el-table-column label="评审日期" prop="date" min-width="112"/>
    <el-table-column label="轮次状态" width="110"><template #default="{row}"><span :class="'p06-state-'+row.state">{{roundState[row.state]}}</span></template></el-table-column>
    <el-table-column label="完成进度" width="128"><template #default="{row}">{{row.locked?row.completed+' / '+row.locked+(row.signatureRequired?' 已归档':' 已就绪'):'未锁定'}}</template></el-table-column>
    <el-table-column label="正式结论" width="96"><template #default="{row}">
     <el-tag v-if="row.result" size="small" :type="row.result.conclusion==='PASS'?'success':row.result.conclusion==='DEFER'?'warning':'danger'">
      {{conclusionLabels[row.result.conclusion] || (row.result.pass?'通过':'不通过')}}
     </el-tag>
     <span v-else>—</span>
    </template></el-table-column>
    <el-table-column label="操作" width="90" fixed="right"><template #default="{row}"><el-button type="info" @click="open(row)">查看</el-button></template></el-table-column>
   </el-table>
  </template>
  <template #search-form>
   <el-form ref="drawerForm" :model="filters" label-position="top">
    <el-form-item label="评审环节" prop="stageCode"><el-select v-model="filters.stageCode" clearable placeholder="全部环节" aria-label="筛选评审环节">
     <el-option v-for="[value,label] of availableStages" :key="value" :label="label" :value="value"/>
    </el-select></el-form-item>
    <el-form-item label="起始日期" prop="from"><el-date-picker v-model="filters.from" value-format="YYYY-MM-DD" placeholder="起始日期"/></el-form-item>
    <el-form-item label="结束日期" prop="to"><el-date-picker v-model="filters.to" value-format="YYYY-MM-DD" placeholder="结束日期"/></el-form-item>
   </el-form>
  </template>
 </CPage>
 <RoundDetail v-if="selected" :key="selected.reviewGroupId" :record="selected" :role="role" @close="selected=null" @changed="refresh"/>
</template>
<script setup>
import {computed,nextTick,onMounted,reactive,ref} from 'vue'
import CPage from '@/components/CPage.vue'
import {reviewRoundApi} from '../api/owpApi'
import {roundState,bizLabels,stageLabels} from '../round-mock'
import {conclusionLabels} from '../rules'
import RoundDetail from './RoundDetail.vue'
const pageRef=ref(),drawerForm=ref(),tableRef=ref(),role=ref('manager'),selected=ref()
const empty={keyword:null,bizType:null,stageCode:null,state:null,from:null,to:null}
const filters=reactive({...empty})
const availableStages=computed(()=>Object.entries(stageLabels).filter(([k])=>!filters.bizType||(filters.bizType==='RESEARCH'?k!=='PLAN':k==='PLAN')))
const page=computed(()=>pageRef.value?.pageContent||{data:[],pageNum:1,pageSize:10})
const search=()=>pageRef.value?.handleConfirmSearch()
const refresh=()=>pageRef.value?.getPageData(true)
function reset(){Object.assign(filters,empty);return search()}
function open(row){selected.value=row;tableRef.value?.setCurrentRow(row)}
onMounted(async()=>{await nextTick();refresh()})
</script>
