<template>
 <el-dialog v-model="visible" title="实名认证记录详情" class="cfg-dialog p13-detail" width="min(820px, 94vw)" draggable :close-on-click-modal="false" @closed="emit('close')">
  <CDetail v-if="detail" class="cfg-detail" :data="detail" :fields="[]" :enable-navigation="false" :enable-export="false" @handle-cancel="visible=false">
   <div class="cfg-line p13-heading">
    <strong>{{detail.expertName}} · {{authTypeLabels[detail.authType]||'运营商三要素'}}</strong>
    <span class="cfg-muted">{{detail.recordNo}} · {{detail.authSerialNo}}</span>
    <span :class="'p13-auth-'+detail.authState">{{authStateLabels[detail.authState]}}</span>
   </div>
   <el-descriptions :column="1" border size="small">
    <el-descriptions-item label="专家姓名">{{detail.expertName}}</el-descriptions-item>
    <el-descriptions-item label="证件号（脱敏）">{{detail.idCardMask}}</el-descriptions-item>
    <el-descriptions-item label="手机号（脱敏）">{{detail.mobileMask||'—'}}</el-descriptions-item>
    <el-descriptions-item label="服务商 / 方式">君子签（{{authTypeLabels[detail.authType]||'运营商三要素'}} · 仅申请个人证书）</el-descriptions-item>
    <el-descriptions-item label="君子签认证流水号">{{detail.authSerialNo||'—'}}</el-descriptions-item>
    <el-descriptions-item label="数字证书序列号">{{detail.certSn||'尚未生成或待同步'}}</el-descriptions-item>
    <el-descriptions-item label="证书算法 / 类型">{{detail.certAlgorithm===1?'RSA':detail.certAlgorithm===2?'国密 SM2':'—'}} / {{detail.certType===1?'落地证书':detail.certType===2?'半证书':'—'}}</el-descriptions-item>
    <el-descriptions-item label="证书有效期至">{{detail.certExpireTime||'—'}}</el-descriptions-item>
    <el-descriptions-item label="触发评审项目">{{detail.triggerProject}} · 第 {{detail.triggerRoundNo}} 轮（scoreFileId={{detail.triggerScoreFileId}}）</el-descriptions-item>
    <el-descriptions-item label="发起 / 通过时间">{{detail.initiatedAt}} / {{detail.authenticatedAt||'—'}}</el-descriptions-item>
    <el-descriptions-item label="最近主动查证">{{detail.lastSyncAt||'—'}}</el-descriptions-item>
    <el-descriptions-item v-if="detail.failReason" label="异常原因">{{detail.failReason}}</el-descriptions-item>
   </el-descriptions>
   <el-divider content-position="left">过程同步留痕</el-divider>
   <el-table border size="small" :data="detail.events" empty-text="暂无状态变更记录">
    <el-table-column label="时间" prop="at" width="168"/>
    <el-table-column label="过程说明" prop="description" min-width="240"/>
   </el-table>
   <template #footer-buttons>
    <el-button type="primary" :loading="busy" :disabled="busy" @click="syncNow">刷新认证状态</el-button>
   </template>
  </CDetail>
  <el-alert v-else-if="error" type="error" :title="error" :closable="false"/>
 </el-dialog>
</template>
<script setup>
import {onMounted,ref} from 'vue'
import {ElMessage} from 'element-plus'
import CDetail from '@/components/CDetail.vue'
import {authRecordApi as api} from '../api/owpApi'
import {authStateLabels,authTypeLabels} from '../auth-record-mock'

const props=defineProps({record:Object})
const emit=defineEmits(['changed','close'])
const visible=ref(true),detail=ref(null),error=ref(''),busy=ref(false)

async function load(){
 try{detail.value=await api.detail(props.record.id);error.value=''}
 catch(e){error.value=e.message;ElMessage.error(error.value)}
}
async function syncNow(){
 if(busy.value||!detail.value)return
 busy.value=true
 try{
  const res=await api.syncStatus(detail.value.id,{version:detail.value.version,requestId:crypto.randomUUID()})
  await load();emit('changed');ElMessage.success(res.message||'认证状态已刷新')
 }catch(e){ElMessage.error(e.message)}
 finally{busy.value=false}
}
onMounted(load)
</script>
<style>
.p13-heading{margin-bottom:12px}
.p13-heading>strong:first-child{font-size:16px}
.p13-detail .el-descriptions__label{width:155px}
.p13-detail .cfg-detail>.el-footer{border-top:1px solid var(--el-border-color-lighter);margin-top:12px}
</style>
