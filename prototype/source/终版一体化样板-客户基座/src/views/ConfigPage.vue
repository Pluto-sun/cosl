<template>
 <c-page ref="pageRef" class="cfg-page" :form="filters" :form-ref="drawerForm" :table-ref="tableRef"
  :resource-code="kind+'Api'" :search-label="name+'名称'" :search-placeholder="'请输入'+name+'名称或编码'" search-keyword-field="keyword"
  :page-api-func="api.page" :enable-ai-search="false" :enable-query-tabs="false" :enable-import="false" :enable-export="false"
  :enable-export-attachments="false" :enable-batch-delete="false" :enable-cross-page-selection="false" @reset-search="reset">
  <template #header-top>
   <div class="cfg-controls">
    <el-form class="cfg-query" :model="filters" inline @submit.prevent="search">
     <el-form-item :label="name+'名称'"><el-input v-model="filters.keyword" clearable placeholder="请输入名称或编码" aria-label="查询名称或编码"/></el-form-item>
     <el-form-item v-if="!sheet" label="适用业务"><el-select v-model="filters.bizType" clearable placeholder="全部业务" aria-label="筛选适用业务" @change="filters.stageCode=''">
      <el-option v-for="(label,k) in scopeLabels" :key="k" :value="k" :label="label"/>
     </el-select></el-form-item>
     <el-form-item label="状态"><el-select v-model="filters.state" clearable placeholder="全部状态" aria-label="筛选状态">
      <el-option v-for="(label,k) in stateLabels" :key="k" :value="k" :label="label"/>
     </el-select></el-form-item>
     <el-form-item>
      <el-button type="primary" native-type="submit">搜索</el-button>
      <el-button @click="reset">重置</el-button>
      <el-button v-if="!sheet" @click="pageRef?.setSearchDrawerVisible(true)">更多筛选</el-button>
     </el-form-item>
    </el-form>
    <div class="cfg-toolbar"><el-button type="primary" @click="editor?.startEdit()">新增</el-button></div>
   </div>
  </template>
  <template #default="{hasPermission}">
   <el-table ref="tableRef" :data="page.data" row-key="id" height="100%" highlight-current-row table-layout="auto" empty-text="暂无数据">
    <el-table-column label="序号" type="index" width="68" :index="n=>(page.pageNum-1)*page.pageSize+n+1"/>
    <el-table-column label="编码" prop="code" min-width="118" show-overflow-tooltip/>
    <el-table-column :label="name+'名称'" prop="name" min-width="223" show-overflow-tooltip/>
    <template v-if="sheet">
     <el-table-column label="评分项" width="88"><template #default="{row}">{{row.dimensions.length}} 项</template></el-table-column>
     <el-table-column label="满分" width="80"><template #default="{row}">{{row.fullScore}} 分</template></el-table-column>
     <el-table-column label="个人结论方案" min-width="148"><template #default="{row}">{{conclusionModes[row.conclusionMode||'PASS_FAIL']}}</template></el-table-column>
    </template>
    <template v-else>
     <el-table-column label="适用业务 / 阶段" min-width="175" show-overflow-tooltip><template #default="{row}">{{scopeLabels[row.scope.bizType]}} / {{stages[row.scope.bizType]?.[row.scope.stageCode]}}</template></el-table-column>
     <el-table-column label="规则摘要" min-width="258" show-overflow-tooltip><template #default="{row}">{{summary(row)}}</template></el-table-column>
     <el-table-column label="最少专家数" width="100"><template #default="{row}">{{row.minExpertCount}} 人</template></el-table-column>
    </template>
    <el-table-column label="版本" min-width="112"><template #default="{row}">V{{row.versionNo}}<el-tag v-if="row.hasDraft" size="small" type="info" class="cfg-draft-tag">另有草稿</el-tag></template></el-table-column>
    <el-table-column label="状态" width="94"><template #default="{row}"><span :class="'cfg-state-'+row.state">{{stateLabels[row.state]}}</span></template></el-table-column>
    <el-table-column label="发布时间" min-width="152"><template #default="{row}">{{row.publishedAt||'未发布'}}</template></el-table-column>
    <el-table-column label="操作" :width="sheet?188:244" fixed="right">
     <template #default="{row}">
      <el-button type="info" @click="editor?.read(row.versionId)">查看</el-button>
      <el-button v-if="!sheet" type="info" @click="editor?.openTrial(row)">试算</el-button>
      <el-button v-if="row.state==='DRAFT' && hasPermission('UPDATE')" type="info" @click="editor?.startEdit(row)">修改</el-button>
      <el-dropdown v-else-if="row.state==='PUBLISHED'" trigger="click" class="cfg-more">
       <el-button type="info">更多<el-icon class="el-icon--right"><IconArrowDown/></el-icon></el-button>
       <template #dropdown><el-dropdown-menu>
        <el-dropdown-item @click="editor?.read(row.versionId)">查看版本记录</el-dropdown-item>
        <el-dropdown-item @click="editor?.stateAction('disable',row)">停用</el-dropdown-item>
       </el-dropdown-menu></template>
      </el-dropdown>
     </template>
    </el-table-column>
   </el-table>
  </template>
  <template #search-form>
   <el-form ref="drawerForm" :model="filters" label-position="top">
    <el-form-item v-if="!sheet" label="适用阶段" prop="stageCode">
     <el-select v-model="filters.stageCode" clearable placeholder="全部阶段" aria-label="筛选适用阶段">
      <el-option v-for="(label,k) in (filters.bizType?stages[filters.bizType]:allStages)" :key="k" :value="k" :label="label"/>
     </el-select>
    </el-form-item>
   </el-form>
  </template>
 </c-page>
 <ConfigDialog ref="editor" :kind="kind" :api="api" @changed="refresh"/>
</template>
<script setup>
import {computed,nextTick,onMounted,reactive,ref} from 'vue'
import CPage from '@/components/CPage.vue'
import ConfigDialog from './ConfigDialog.vue'
import {scoreSheetApi,reviewRuleApi} from '../api/owpApi'
import {scopeLabels,stages,conditionText,conclusionModes,deferRuleText} from '../rules'
import {stateLabels} from '../mock-transport'
const props=defineProps({kind:String})
const sheet=props.kind==='sheet',kind=sheet?'scoreSheet':'reviewRule',name=sheet?'评分表':'评审规则'
const api=sheet?scoreSheetApi:reviewRuleApi
const allStages=Object.assign({},...Object.values(stages))
const pageRef=ref(null),editor=ref(null),drawerForm=ref(null),tableRef=ref(null)
const initial={keyword:null,state:null,...(!sheet?{bizType:null,stageCode:null}:{})}
const filters=reactive({...initial})
const page=computed(()=>pageRef.value?.pageContent||{data:[],pageNum:1,pageSize:10})
const search=()=>pageRef.value?.handleConfirmSearch()
const refresh=()=>pageRef.value?.getPageData(true)
onMounted(async()=>{await nextTick();refresh()})
function reset(){Object.assign(filters,initial);return search()}
function summary(row){const base=row.expression.groups.map(g=>g.conditions.map(conditionText).join(g.mode==='AND'?' 且 ':' 或 ')).map(s=>row.expression.groups.length>1?'（'+s+'）':s).join(row.expression.mode==='AND'?' 且 ':' 或 ');return row.deferRule?.enabled?base+'；'+deferRuleText(row.deferRule):base}
</script>
