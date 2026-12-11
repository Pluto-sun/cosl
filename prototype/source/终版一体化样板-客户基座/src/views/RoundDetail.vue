<template>
 <el-dialog v-model="visible" title="评审轮次详情" class="cfg-dialog p06-detail" width="min(980px, 95vw)" draggable :close-on-click-modal="false" @closed="emit('close')">
  <CDetail v-if="detail" :data="detail" :fields="[]" class="cfg-detail" :enable-navigation="false" :enable-export="false" @handle-cancel="visible=false">
   <div class="cfg-line p06-identity">
    <strong>{{detail.title}}</strong><span class="cfg-muted">{{detail.reference}}</span>
    <el-tag size="small" :type="detail.signatureRequired?'primary':'info'">{{detail.signatureRequired?'必签模式':'免签模式'}}</el-tag>
    <span :class="'p06-state-'+detail.state">{{roundState[detail.state]}}</span>
    <el-select :model-value="detail.roundId" @change="switchRound" aria-label="切换评审轮次" style="width:202px" class="cfg-end">
     <el-option v-for="r in detail.rounds" :key="r.roundId" :value="r.roundId" :label="'第 '+r.roundNo+' 轮 · '+roundState[r.state]"/>
    </el-select>
   </div>
   <el-tabs v-model="tab" class="p06-sections">
    <el-tab-pane label="基本信息" name="overview">
     <el-descriptions border :column="1" size="small">
      <el-descriptions-item label="来源业务">{{bizLabels[detail.bizType]}} / {{stageLabels[detail.stageCode]}}</el-descriptions-item>
      <el-descriptions-item label="评审会">{{detail.meeting}}（{{detail.meetingState}}）</el-descriptions-item>
      <el-descriptions-item label="评审日期 / 房间号">{{detail.date}} / {{detail.room}}</el-descriptions-item>
      <el-descriptions-item label="发起人 / 组织人">{{detail.initiator}} / {{detail.organizer}}</el-descriptions-item>
      <el-descriptions-item label="固定评分表">{{detail.sheet}}</el-descriptions-item>
      <el-descriptions-item label="固定评审规则">{{detail.rule}}</el-descriptions-item>
      <el-descriptions-item label="发起打分时间">{{detail.openedAt||'待开评'}}</el-descriptions-item>
      <el-descriptions-item v-if="detail.cancelReason" label="取消原因">{{detail.cancelReason}}</el-descriptions-item>
     </el-descriptions>
     <el-divider content-position="left">材料版本</el-divider>
     <el-table :data="detail.materials" border size="small">
      <el-table-column label="材料名称" prop="name"/><el-table-column label="固定版本" prop="version" width="120"/>
     </el-table>
    </el-tab-pane>

    <el-tab-pane label="名单与评分进度" name="progress">
     <div class="cfg-line p06-subheading">
      <strong>{{detail.signatureRequired?'评分表已归档':'个人PDF已就绪'}} {{detail.completed}} / {{detail.locked}} 人</strong>
      <span class="cfg-muted">{{detail.lockedAt?'锁定时间：'+detail.lockedAt:'待在会议详情发起打分'}}</span>
     </div>
     <div v-if="detail.state!=='CLOSED' && detail.locked" class="cfg-muted cfg-spaced">结论出具前仅展示任务进度，不公开个人分数与评审意见。</div>
     <el-table :data="detail.people" border size="small" empty-text="本轮没有已锁定的参评专家">
      <el-table-column label="锁定专家" prop="name" min-width="101"/>
      <el-table-column label="角色" width="68"><template #default="{row}">{{row.leader?'组长':'专家'}}</template></el-table-column>
      <el-table-column label="评分状态" width="86"><template #default="{row}">{{submitState[row.state]}}</template></el-table-column>
      <el-table-column label="个人评分表 / 归档状态" min-width="180"><template #default="{row}">{{row.revision?'V'+row.revision+' · ':''}}{{fileState[row.file]}}<span v-if="detail.corrections.some(c=>c.state==='PENDING'&&c.expertId===row.id)" class="p06-warn">（更正待审批）</span></template></el-table-column>
      <el-table-column v-if="detail.permissions.canSeeScores" label="总分 / 个人结论" min-width="133">
       <template #default="{row}">{{row.state==='SUBMITTED'&&row.score!=null?row.score+' 分 / '+(conclusionLabels[row.decision]||'—'):'—'}}</template>
      </el-table-column>
      <el-table-column label="完成时间" prop="archivedAt" min-width="140"><template #default="{row}">{{row.archivedAt||'—'}}</template></el-table-column>
      <el-table-column v-if="detail.permissions.canSeeScores" label="操作" min-width="110">
       <template #default="{row}">
        <el-button v-if="row.state==='SUBMITTED'&&row.opinion" link type="primary" @click="showOpinion(row)">查看意见</el-button>
       </template>
      </el-table-column>
     </el-table>
     <div v-if="detail.permissions.remind && (submissionCount || (detail.signatureRequired && signCount))" class="cfg-line cfg-spaced">
      <el-button size="small" :disabled="!submissionCount" @click="ask('submission')">催办评分</el-button>
      <el-button v-if="detail.signatureRequired" size="small" :disabled="!signCount" @click="ask('signature')">催办签字</el-button>
     </div>
     <el-divider content-position="left">受邀与签到状态</el-divider>
     <p class="cfg-muted">受邀 {{detail.invitations.length}} 人 · 签到状态：{{detail.checkInState||'未发起'}}。</p>
     <el-table :data="detail.invitations" border size="small">
      <el-table-column label="受邀专家" prop="name" min-width="112"/>
      <el-table-column label="邀请答复" prop="reply" width="100"/>
      <el-table-column label="签到状态" width="102"><template #default="{row}">{{row.signedAt?'已签到':'未签到'}}</template></el-table-column>
      <el-table-column label="签到时间" min-width="140"><template #default="{row}">{{row.signedAt||'—'}}</template></el-table-column>
      <el-table-column label="是否进入锁定名单" min-width="145"><template #default="{row}">{{detail.people.some(p=>p.id===row.id)?'已锁定':!detail.lockedAt?'未锁定':row.signedAt?(row.signedAt>detail.lockedAt?'锁定后签到，不计入':'未进入锁定名单'):'未签到，不计入'}}</template></el-table-column>
     </el-table>
    </el-tab-pane>

    <el-tab-pane :label="'更正记录'+(pendingCount?'（'+pendingCount+'）':'')" name="correction">
     <p class="cfg-muted">专家正式提交后、出结论前，无论是否已签字均须申请更正并审批。批准仅退回申请人并置旧文件失效。</p>
     <el-table :data="detail.corrections" border size="small" empty-text="本轮没有更正申请">
      <el-table-column label="申请人" min-width="90"><template #default="{row}">{{detail.people.find(p=>p.id===row.expertId)?.name}}</template></el-table-column>
      <el-table-column label="申请时间" prop="at" min-width="145"/>
      <el-table-column label="状态" min-width="95"><template #default="{row}">{{correctionState[row.state]}}</template></el-table-column>
      <el-table-column v-if="detail.permissions.canSeeCorrectionReason" label="申请原因" prop="reason" min-width="190"/>
      <el-table-column v-if="detail.permissions.canSeeCorrectionReason" label="处理意见" min-width="139"><template #default="{row}">{{row.comment||'—'}}</template></el-table-column>
      <el-table-column v-if="detail.permissions.correct" label="审批" min-width="116"><template #default="{row}">
       <template v-if="row.state==='PENDING'"><el-button link type="primary" @click="ask('approve',row)">批准</el-button><el-button link type="danger" @click="ask('reject',row)">驳回</el-button></template>
      </template></el-table-column>
     </el-table>
    </el-tab-pane>

    <el-tab-pane label="评审结论" name="result">
     <el-alert v-if="!detail.result" :title="emptyResult" :closable="false" :type="pendingCount?'warning':'info'" show-icon/>
     <template v-else>
      <el-descriptions :column="1" border size="small">
       <el-descriptions-item label="正式评审结论"><strong :class="detail.result.conclusion==='PASS'?'p06-state-CLOSED':'p06-warn'">{{conclusionLabels[detail.result.conclusion] || (detail.result.pass?'通过':'不通过')}}</strong></el-descriptions-item>
       <el-descriptions-item label="结论编号 / 形成时间">{{detail.result.code}} / {{detail.result.formedAt}}</el-descriptions-item>
       <el-descriptions-item label="锁定分母 / 通过人数">{{detail.result.denominator}} 人 / {{detail.result.agree}} 人（{{detail.result.rate}}%）</el-descriptions-item>
       <el-descriptions-item v-if="detail.result.deferEvaluation?.enabled" label="暂缓票数 / 暂缓判定">{{detail.result.deferCount}} 人（{{detail.result.deferRate}}%）· {{detail.result.deferEvaluation.rule}} → {{detail.result.deferEvaluation.matched?'命中暂缓（优先）':'未命中'}}</el-descriptions-item>
       <el-descriptions-item label="原始总和 / 展示均分">{{detail.result.total}} 分 / {{detail.result.average}} 分（按未舍入原始值判定）</el-descriptions-item>
       <el-descriptions-item label="组间规则逻辑">{{modeLabels[detail.ruleDef?.expression?.mode || 'AND']}}</el-descriptions-item>
       <el-descriptions-item label="本轮项目处理">{{detail.result.conclusion==='PASS'?'评审通过：Flowable 同事务向前推进至下一业务环节':detail.result.conclusion==='DEFER'?'评审暂缓：Flowable 停留当前等待节点，业务人员可在来源入口发起二次评审':'评审不通过：Flowable 停留当前等待节点，业务人员可在来源入口发起二次评审'}}</el-descriptions-item>
      </el-descriptions>
      <el-divider content-position="left">冻结规则条件命中明细</el-divider>
      <div class="cfg-group" v-for="(g,i) in detail.result.groups" :key="i">
       <div class="cfg-line"><strong>第 {{i+1}} 组 · {{modeLabels[g.mode]}}</strong><el-tag size="small" :type="g.pass?'success':'danger'">{{g.pass?'满足':'不满足'}}</el-tag></div>
       <el-table :data="g.conditions" size="small" border>
        <el-table-column label="冻结条件" prop="rule" min-width="150"/>
        <el-table-column label="实际计算值" prop="actual" min-width="150"/>
        <el-table-column label="判定" width="90"><template #default="{row}">{{row.pass?'满足':'不满足'}}</template></el-table-column>
       </el-table>
      </div>
      <div class="cfg-line cfg-spaced">
       <el-button v-if="detail.permissions.export" type="primary" size="small" @click="download">导出结论</el-button>
      </div>
     </template>
     <el-divider v-if="detail.actions.length" content-position="left">操作记录</el-divider>
     <el-table v-if="detail.actions.length" :data="detail.actions" border size="small">
      <el-table-column label="时间" prop="at" width="170"/><el-table-column label="操作结果" prop="message"/>
     </el-table>
    </el-tab-pane>
   </el-tabs>
   <template #footer-buttons>
    <el-button @click="refreshDetail">刷新状态</el-button>
    <el-button v-if="detail.permissions.cancel" @click="ask('cancel')">取消本轮</el-button>
   </template>
  </CDetail>
  <el-alert v-else-if="loadError" type="error" :title="loadError" :closable="false"/>
 </el-dialog>

 <el-dialog v-model="actionOpen" :title="actionTitle" append-to-body width="min(540px, 94vw)" :close-on-click-modal="false" :close-on-press-escape="!busy" :show-close="!busy" class="cfg-dialog p06-action">
  <p>{{actionText}}</p>
  <el-input v-if="needsReason" v-model="reason" type="textarea" :rows="3" maxlength="500" show-word-limit aria-label="处理原因" placeholder="请输入处理原因（必填）"/>
  <el-alert v-if="actionError" type="error" :title="actionError" :closable="false" class="cfg-spaced"/>
  <template #footer>
   <el-button :disabled="busy" @click="actionOpen=false">返回</el-button>
   <el-button type="primary" :disabled="needsReason&&!reason.trim()" :loading="busy" @click="execute">确认操作</el-button>
  </template>
 </el-dialog>
</template>
<script setup>
import {computed,onMounted,ref} from 'vue'
import {ElMessage,ElMessageBox} from 'element-plus'
import CDetail from '@/components/CDetail.vue'
import {reviewRoundApi} from '../api/owpApi'
import {modeLabels,conclusionLabels} from '../rules'
import {roundState,bizLabels,stageLabels,submitState,fileState,correctionState} from '../round-mock'
const props=defineProps({record:Object,role:String})
const emit=defineEmits(['close','changed'])
const visible=ref(true),detail=ref(null),tab=ref('overview'),loadError=ref(''),busy=ref(false)
const actionOpen=ref(false),action=ref(null),target=ref(null),reason=ref(''),actionError=ref('')
const pendingCount=computed(()=>detail.value?.corrections.filter(x=>x.state==='PENDING').length||0)
const submissionCount=computed(()=>detail.value?.people.filter(x=>['TODO','DRAFT','RETURNED'].includes(x.state)).length||0)
const signCount=computed(()=>detail.value?.people.filter(x=>['WAIT_SIGN','SIGN_FAILED'].includes(x.file)&&!detail.value.corrections.some(c=>c.state==='PENDING'&&c.expertId===x.id)).length||0)
const emptyResult=computed(()=>detail.value.state==='CANCELLED'?'本轮已取消，不形成正式结论。':pendingCount.value?'有待处理的更正，暂不形成正式结论。':detail.value.signatureRequired?'尚未形成正式结论。锁定名单全员的当前版签后文件归档后，系统才自动汇总。':'尚未形成正式结论。免签模式下全员个人PDF就绪后，系统自动汇总。')
let serial=0
async function load(id,selectDefault=false){
 const request=++serial
 try{
  const next=await reviewRoundApi.detail(id,{role:props.role})
  if(request!==serial)return
  detail.value=next;loadError.value=''
  if(selectDefault)tab.value=next.state==='READY'||next.state==='CANCELLED'?'overview':next.state==='CLOSED'?'result':next.state==='CORRECTION'?'correction':'progress'
 }catch(e){if(request===serial){loadError.value=e.message;ElMessage.error(e.message)}}
}
const switchRound=id=>load(id,true)
const refreshDetail=()=>load(detail.value?.roundId||props.record.roundId)
onMounted(()=>load(props.record.roundId,true))
const titles={submission:'催办评分',signature:'催办签字',cancel:'取消本轮评审',approve:'批准更正申请',reject:'驳回更正申请'}
const actionTitle=computed(()=>titles[action.value])
const needsReason=computed(()=>['cancel','approve','reject'].includes(action.value))
const actionText=computed(()=>({
 submission:'仅催办锁定名单内尚未正式提交的 '+submissionCount.value+' 人，本次不发送实际通知。',
 signature:'仅催办锁定名单内待签或签署失败的 '+signCount.value+' 人，本次不发送实际通知。',
 cancel:'取消后，本轮和关联会议将一起取消，未完成的评分任务与待审批更正作废，不形成结论。',
 approve:'仅退回该专家的个人评分，当前版文件作废，其他专家的已归档文件保留。',
 reject:'不修改原评分，该专家保持原版有效状态。',
}[action.value]))
function ask(type,row=null){action.value=type;target.value=row;reason.value='';actionError.value='';actionOpen.value=true}
async function execute(){
 if(busy.value)return
 busy.value=true;actionError.value=''
 const d=detail.value,a=action.value,t=target.value,data={role:props.role,reason:reason.value,rowVersion:d.rowVersion,requestId:crypto.randomUUID()}
 try{
  let res
  if(a==='submission'||a==='signature')res=await reviewRoundApi.remind(d.roundId,{...data,category:a})
  if(a==='cancel')res=await reviewRoundApi.cancel(d.roundId,data)
  if(a==='approve'||a==='reject')res=await reviewRoundApi.decideCorrection(t.id,{...data,approve:a==='approve'})
  await refreshDetail();emit('changed');actionOpen.value=false
  if(a==='cancel')tab.value='overview'
  ElMessage.success(res.message)
 }catch(e){actionError.value=e.message}
 finally{busy.value=false}
}
function showOpinion(row){ElMessageBox.alert(row.opinion,row.name+' 的评审意见',{confirmButtonText:'关闭'}).catch(()=>{})}
async function download(){
 try{
  const {csv,filename}=await reviewRoundApi.exportResult(detail.value.roundId,{format:'csv',role:props.role})
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a')
  a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  ElMessage.success('结论已导出')
 }catch(e){ElMessage.error(e.message)}
}
</script>
