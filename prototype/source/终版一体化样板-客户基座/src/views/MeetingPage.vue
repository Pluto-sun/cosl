<template>
 <c-page ref="cPageRef" class="p08-sheet" search-placeholder="请输入会议名称" search-label="会议名称"
  search-keyword-field="title" insert-label="新增普通会议" :table-ref="tableRef"
  :form="form" :form-ref="searchFormRef" resource-code="meetingApi"
  :page-api-func="meetingApi.page" :enable-ai-search="false" :enable-query-tabs="false"
  :enable-import="false" :enable-export="false" :enable-export-attachments="false"
  :enable-batch-delete="false" :enable-cross-page-selection="false"
  :preserve-fields="['orderBys']" :convert-field-value="formatFilter"
  @insert="dialog = 'insert'" @reset-search="resetSearch">
  <template #header-top>
   <div class="p08-controls">
    <el-form class="p08-inline-query" :inline="true" :model="form" @submit.prevent="applySearch">
     <el-form-item label="会议名称" prop="title"><el-input v-model="form.title" clearable placeholder="请输入会议名称"/></el-form-item>
     <el-form-item label="会议类型" prop="type">
      <el-select v-model="form.type" clearable placeholder="全部类型">
       <el-option v-for="(label,val) in typeLabels" :key="val" :value="val" :label="label"/>
      </el-select>
     </el-form-item>
     <el-form-item label="会议状态" prop="state">
      <el-select v-model="form.state" clearable placeholder="全部状态">
       <el-option v-for="(label,val) in stateLabels" :key="val" :value="val" :label="label"/>
      </el-select>
     </el-form-item>
     <el-form-item class="p08-query-actions">
      <el-button type="primary" native-type="submit">搜索</el-button>
      <el-button @click="resetSearch">重置</el-button>
      <el-button @click="cPageRef?.setSearchDrawerVisible(true)">更多筛选</el-button>
     </el-form-item>
    </el-form>
    <div class="p08-toolbar"><el-button type="primary" @click="dialog='insert'">新增</el-button></div>
   </div>
  </template>
  <template v-slot="{hasPermission,tableSortClass,handleSortChange}">
   <el-table ref="tableRef" height="100%" empty-text="暂无数据" table-layout="auto" highlight-current-row row-key="id"
    :data="pageContent.data" :header-cell-class-name="tableSortClass" @sort-change="handleSortChange">
    <el-table-column type="index" label="序号" width="56" :index="indexMethod"/>
    <el-table-column prop="title" label="会议名称" min-width="165" show-overflow-tooltip/>
    <el-table-column prop="type" label="类型" width="84"><template #default="{row}">{{typeLabels[row.type]}}</template></el-table-column>
    <el-table-column prop="projectName" label="关联项目 / 阶段" min-width="150" show-overflow-tooltip>
     <template #default="{row}">{{row.projectName || '—'}}<template v-if="row.stageName"> / {{row.stageName}}</template></template>
    </el-table-column>
    <el-table-column prop="startAt" label="开始时间" width="138" show-overflow-tooltip/>
    <el-table-column prop="roomNo" label="房间号" width="76" show-overflow-tooltip><template #default="{row}">{{row.roomNo || '—'}}</template></el-table-column>
    <el-table-column prop="state" label="会议状态" width="82"><template #default="{row}">{{stateLabels[row.state]}}</template></el-table-column>
    <el-table-column prop="checkInState" label="签到状态" width="132">
     <template #default="{row}">
      <span v-if="!row.checkInState || row.type==='STAGE'">—</span>
      <span v-else class="p08-ci-cell">
       <el-tag size="small" :type="row.checkInState==='OPEN' ? 'success' : row.checkInState==='CLOSED' ? 'info' : 'warning'" effect="plain">
        {{checkInStateLabels[row.checkInState] || row.checkInState}}
       </el-tag>
       <span class="p08-ci-ratio">{{(row.checkInProgressText || '').replace(/^[^\(]+/, '')}}</span>
      </span>
     </template>
    </el-table-column>
    <el-table-column label="操作" width="218" fixed="right">
     <template #default="{row}">
      <el-button type="info" @click="open('detail',row)">查看</el-button>
      <el-button v-if="editableMeeting(row) && hasPermission('UPDATE')" type="info" @click="open('update',row)">修改</el-button>
      <el-dropdown v-if="editableMeeting(row)" trigger="click" @command="command=>handleAction(command,row)" class="p08-row-more">
       <el-button type="info">更多<el-icon class="el-icon--right"><IconArrowDown/></el-icon></el-button>
       <template #dropdown><el-dropdown-menu>
        <el-dropdown-item command="people">参会人员</el-dropdown-item>
        <el-dropdown-item v-if="row.state==='RUNNING'" command="END">结束会议</el-dropdown-item>
        <el-dropdown-item command="CANCEL" divided>取消会议</el-dropdown-item>
       </el-dropdown-menu></template>
      </el-dropdown>
     </template>
    </el-table-column>
   </el-table>
  </template>
  <template #search-form>
   <el-form ref="searchFormRef" :model="form" label-position="top">
    <el-form-item label="会议类型" prop="type"><el-select v-model="form.type" clearable placeholder="全部类型"><el-option v-for="(label,val) in typeLabels" :key="val" :value="val" :label="label"/></el-select></el-form-item>
    <el-form-item label="会议状态" prop="state"><el-select v-model="form.state" clearable placeholder="全部状态"><el-option v-for="(label,val) in stateLabels" :key="val" :value="val" :label="label"/></el-select></el-form-item>
    <el-form-item label="签到状态" prop="checkInState">
     <el-select v-model="form.checkInState" clearable placeholder="全部签到状态">
      <el-option label="未开启" value="NOT_STARTED"/>
      <el-option label="签到中" value="OPEN"/>
      <el-option label="已结束" value="CLOSED"/>
     </el-select>
    </el-form-item>
    <el-form-item label="关联项目" prop="projectId"><el-select v-model="form.projectId" clearable placeholder="全部项目"><el-option v-for="p in meetingProjects" :key="p.id" :value="p.id" :label="p.name"/></el-select></el-form-item>
    <el-form-item label="开始日期范围" prop="dateRange"><el-date-picker v-model="form.dateRange" type="daterange" value-format="YYYY-MM-DD" start-placeholder="开始日期" end-placeholder="结束日期"/></el-form-item>
   </el-form>
  </template>
 </c-page>
 <el-dialog :model-value="dialog === 'insert'" @update:model-value="value=>closeIf('insert',value)" title="新增普通会议" width="min(680px, 94vw)" :close-on-click-modal="false" destroy-on-close draggable>
  <MeetingInsert @success="saveComplete" @handle-cancel="close"/>
 </el-dialog>
 <el-dialog :model-value="dialog === 'update'" @update:model-value="value=>closeIf('update',value)" title="编辑普通会议" width="min(680px, 94vw)" :close-on-click-modal="false" destroy-on-close draggable>
  <MeetingUpdate :data-id="currentId" @success="saveComplete" @handle-cancel="close"/>
 </el-dialog>
 <el-dialog :model-value="dialog === 'detail'" @update:model-value="value=>closeIf('detail',value)" title="会议详情" class="p09-modal" width="min(max(920px, 68vw), 94vw)" :close-on-click-modal="false" destroy-on-close draggable>
  <MeetingDetail :data-id="currentId" :current-page-data-ids="pageContent.data.map(row=>row.id)" @handle-cancel="close" @set-row-select="selectDetail" @changed="refresh"/>
 </el-dialog>
 <el-dialog :model-value="dialog === 'people'" @update:model-value="value=>closeIf('people',value)" title="维护参会人员" width="min(560px, 94vw)" :close-on-click-modal="false" destroy-on-close draggable>
  <el-form label-width="90px">
   <el-form-item label="会议名称">{{ selected?.title }}</el-form-item>
   <el-form-item label="参会人员">
    <el-select v-model="attendeeIds" multiple filterable clearable placeholder="请选择参会人员">
     <el-option v-for="p in meetingPeople" :key="p.id" :value="p.id" :label="p.name"/>
    </el-select>
   </el-form-item>
  </el-form>
  <template #footer><el-button @click="close">取消</el-button><el-button type="primary" :loading="saving" @click="savePeople">保存</el-button></template>
 </el-dialog>
</template>
<script setup>
import {computed, nextTick, onMounted, reactive, ref} from 'vue'
import {ElMessage,ElMessageBox} from 'element-plus'
import CPage from '@/components/CPage.vue'
import MeetingDetail from './MeetingDetail.vue'
import MeetingInsert from './MeetingInsert.vue'
import MeetingUpdate from './MeetingUpdate.vue'
import {meetingApi} from '../api/owpApi'
import {checkInStateLabels,editableMeeting,meetingPeople,meetingProjects,stateLabels,typeLabels} from '../meeting-mock'
const cPageRef=ref(null), tableRef=ref(null), searchFormRef=ref(null), dialog=ref(null)
const selected=ref(null), attendeeIds=ref([]), saving=ref(false)
const defaults={title:null,type:null,state:null,checkInState:null,projectId:null,dateRange:null,orderBys:'createDate descending'}
const form=reactive({...defaults})
const pageContent=computed(()=>cPageRef.value?.pageContent || {data:[],pageNum:1,pageSize:10})
const indexMethod=i=>(pageContent.value.pageNum-1)*pageContent.value.pageSize+i+1
const currentId=computed(()=>selected.value?.id ?? null)
function formatFilter(value,key){
 if(key==='type')return typeLabels[value]
 if(key==='state')return stateLabels[value]
 if(key==='checkInState')return checkInStateLabels[value]
 if(key==='projectId')return meetingProjects.find(p=>p.id===value)?.name
 if(key==='dateRange')return value.join(' 至 ')
 return value
}
const refresh=()=>cPageRef.value?.getPageData(true)
function applySearch(){return cPageRef.value?.handleConfirmSearch()}
function resetSearch(){Object.assign(form,defaults);tableRef.value?.clearSort();return cPageRef.value?.handleConfirmSearch()}
function close(){dialog.value=null}
function closeIf(name,value){if(!value && dialog.value===name)close()}
function selectDetail(id){const row=pageContent.value.data.find(item=>item.id===id);if(row) tableRef.value?.setCurrentRow(row)}
function open(name,row){selected.value=row;dialog.value=name;if(name==='detail')selectDetail(row.id)}
function saveComplete(shouldClose){if(shouldClose)close();return refresh()}
async function handleAction(command,row){
 if(!editableMeeting(row))return
 if(command==='people'){attendeeIds.value=[...row.attendeeIds];open('people',row);return}
 if(saving.value)return
 const label=command==='END'?'结束会议':'取消会议'
 saving.value=true
 try{
  await ElMessageBox.confirm('确定'+label+'「'+row.title+'」？','操作确认',{type:'warning',confirmButtonText:'确定',cancelButtonText:'返回'})
  await meetingApi.changeState(row.id,{action:command,version:row.version,requestId:crypto.randomUUID()})
  await refresh();ElMessage.success(command==='END'?'会议已结束':'会议已取消')
 }catch(err){if(err instanceof Error)ElMessage.error(err.message)}
 finally{saving.value=false}
}
async function savePeople(){
 if(saving.value || !currentId.value)return
 saving.value=true
 try{await meetingApi.saveAttendees(currentId.value,{userIds:attendeeIds.value,version:selected.value.version,requestId:crypto.randomUUID()});close();await refresh();ElMessage.success('参会人员已保存')}
 catch(err){ElMessage.error(err.message)}
 finally{saving.value=false}
}
onMounted(async()=>{await nextTick();refresh()})
defineExpose({refresh:resetSearch})
</script>
<style scoped>
.p08-sheet > :deep(.el-header){padding:0}
.p08-sheet > :deep(.el-header > .el-space){display:none}
.p08-sheet > :deep(.el-main){margin:0 20px;padding:0!important}
.p08-controls{padding-top:15px;padding-bottom:20px}
.p08-inline-query{display:flex;align-items:center;flex-wrap:wrap;gap:8px 20px;min-height:32px}
.p08-inline-query :deep(.el-form-item){margin:0}
.p08-inline-query :deep(.el-input),.p08-inline-query :deep(.el-select){width:170px}
.p08-inline-query :deep(.el-form-item__label){font-weight:400}
.p08-toolbar{display:flex;align-items:center;gap:12px;margin-top:17px}
.p08-sheet :deep(.el-table th.el-table__cell){background:#f7f8f9;font-weight:600}
.p08-sheet :deep(.el-table td.el-table__cell){padding:9px 0}
.p08-sheet :deep(.el-table .el-table__cell .cell){padding-inline:12px}
.p08-sheet :deep(.el-table .el-button--info){--el-button-bg-color:#0083a8;--el-button-border-color:#0083a8;--el-button-hover-bg-color:#128fb0;--el-button-hover-border-color:#128fb0;--el-button-active-bg-color:#006080;--el-button-active-border-color:#006080}
.p08-row-more{margin-left:12px;vertical-align:middle}
.p08-ci-cell{display:inline-flex;align-items:center;gap:4px}
.p08-ci-ratio{font-size:12px;color:var(--el-text-color-secondary)}
.p08-sheet :deep(.c-page-bottom-zone){padding:14px 0 24px;margin-inline:20px;border-top:1px solid var(--el-border-color-lighter)}
</style>
