<template>
 <el-dialog v-model="visible" title="签署记录详情" class="cfg-dialog p11-detail" width="min(840px, 94vw)" draggable :close-on-click-modal="false" @closed="emit('close')">
  <CDetail v-if="detail" class="cfg-detail" :data="detail" :fields="[]" :enable-navigation="false" :enable-export="false" @handle-cancel="visible=false">
   <div class="cfg-line p11-heading">
    <strong>{{detail.document}} V{{detail.revision}}</strong>
    <span class="cfg-muted">{{detail.recordNo}} · scoreFileId={{detail.scoreFileId}}</span>
    <span :class="'p11-sign-'+detail.signatureState">{{signStateLabels[detail.signatureState]}}</span>
    <span :class="'p11-arch-'+detail.archiveState">{{archiveStateLabels[detail.archiveState]}}</span>
   </div>
   <el-descriptions :column="1" border size="small">
    <el-descriptions-item label="项目 / 轮次">{{detail.project}} / 第 {{detail.roundNo}} 轮</el-descriptions-item>
    <el-descriptions-item label="专家">{{detail.expert}}</el-descriptions-item>
    <el-descriptions-item label="当前尝试 ID">{{detail.currentAttemptId || '尚无签署尝试'}}</el-descriptions-item>
    <el-descriptions-item label="自动归档失败次数">{{detail.autoRetryFailCount}} / 3 次（连续 3 次自动失败才开放人工补归档）</el-descriptions-item>
    <el-descriptions-item v-if="detail.reason" label="异常摘要">{{detail.reason}}</el-descriptions-item>
    <el-descriptions-item label="签署时间">{{detail.signedAt||'—'}}</el-descriptions-item>
    <el-descriptions-item label="归档时间">{{detail.archivedAt||'—'}}</el-descriptions-item>
    <el-descriptions-item label="更新于">{{detail.updatedAt}}</el-descriptions-item>
   </el-descriptions>
   <el-divider content-position="left">当版签署尝试</el-divider>
   <el-table border size="small" :data="detail.attempts" empty-text="尚无签署尝试">
    <el-table-column label="尝试ID" prop="attemptId" width="90"/>
    <el-table-column label="序次" width="68"><template #default="{row}">第 {{row.no}} 次</template></el-table-column>
    <el-table-column label="时间" min-width="148" prop="at"/>
    <el-table-column label="状态" width="112"><template #default="{row}">{{attemptLabel[row.status]}}</template></el-table-column>
    <el-table-column label="说明" min-width="170" prop="note"/>
   </el-table>
   <el-divider content-position="left">历史版本</el-divider>
   <el-table border size="small" :data="detail.history" empty-text="暂无历史版本">
    <el-table-column label="文件版本" width="86"><template #default="{row}">V{{row.revision}}</template></el-table-column>
    <el-table-column label="状态" width="86"><template #default="{row}">已失效</template></el-table-column>
    <el-table-column label="时间" min-width="147" prop="at"/>
    <el-table-column label="原因" min-width="190" prop="reason"/>
   </el-table>
   <el-divider content-position="left">处理记录</el-divider>
   <el-table border size="small" :data="detail.events">
    <el-table-column label="时间" prop="at" width="168"/>
    <el-table-column label="说明" prop="description" min-width="180"/>
   </el-table>
   <template #footer-buttons>
    <el-button v-if="detail.permissions.refresh" :loading="busy==='refresh'" :disabled="!!busy" @click="change('refresh')">刷新签署状态</el-button>
    <el-button v-if="detail.permissions.archive" type="warning" :loading="busy==='archive'" :disabled="!!busy" @click="change('archive')">手动补归档</el-button>
    <el-button v-if="detail.permissions.download" type="primary" :loading="busy==='download'" :disabled="!!busy" @click="download">下载归档 PDF</el-button>
   </template>
  </CDetail>
  <el-alert v-else-if="error" type="error" :title="error" :closable="false"/>
 </el-dialog>
</template>
<script setup>
import {onMounted,ref} from 'vue'
import {ElMessage,ElMessageBox} from 'element-plus'
import CDetail from '@/components/CDetail.vue'
import {signatureApi as api} from '../api/owpApi'
import {signStateLabels,archiveStateLabels} from '../signature-mock'
const props=defineProps({record:Object})
const emit=defineEmits(['changed','close'])
const visible=ref(true),detail=ref(),error=ref(''),busy=ref('')
const attemptLabel={VERIFIED:'已核验',FAILED:'签署失败',UNKNOWN:'待确认'}
async function load(){
 try{detail.value=await api.detail(props.record.scoreFileId);error.value=''}
 catch(e){error.value=e.message;ElMessage.error(error.value)}
}
onMounted(load)
async function change(type){
 if(busy.value)return
 if(type==='archive'){
  try{await ElMessageBox.confirm('当前已连续 3 次自动归档失败，将沿用原签署尝试（attemptId='+detail.value.currentAttemptId+'）补归档，不要求专家重签。','确认手动补归档',{type:'warning',confirmButtonText:'确认补归档',cancelButtonText:'返回'})}
  catch{return}
 }
 busy.value=type
 try{
  const data={requestId:crypto.randomUUID(),rowVersion:detail.value.rowVersion}
  const res=await (type==='refresh'?api.queryResult(detail.value.currentAttemptId,data):api.retryArchive(detail.value.currentAttemptId,data))
  await load();emit('changed');ElMessage.success(res.message)
 }catch(e){ElMessage.error(e.message)}
 finally{busy.value=''}
}
async function download(){
 if(busy.value)return
 busy.value='download'
 try{
  const {bytes,filename}=await api.downloadSignedFile(props.record.scoreFileId)
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),a=document.createElement('a')
  a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200)
  await load();ElMessage.success('已下载归档 PDF')
 }catch(e){ElMessage.error(e.message)}
 finally{busy.value=''}
}
</script>
<style>
.p11-heading{margin-bottom:12px}
.p11-heading>strong:first-child{font-size:16px}
.p11-detail .el-descriptions__label{width:145px}
.p11-detail .cfg-detail>.el-footer{border-top:1px solid var(--el-border-color-lighter);margin-top:12px}
</style>
