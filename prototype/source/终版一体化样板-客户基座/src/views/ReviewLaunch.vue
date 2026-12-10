<template>
 <main class="p05-main">
  <div class="cfg-line p05-breadcrumb"><span>科研项目管理</span><span>/</span><span>立项详情</span></div>
  <section class="p05-section">
   <div class="cfg-line p05-heading"><h2>{{project.title}}</h2><el-tag effect="plain" :type="round?.result?.conclusion==='PASS'?'success':round?.result?.conclusion==='DEFER'?'warning':round?.result?'danger':'info'">{{round?.projectState||'待评审'}}</el-tag></div>
   <el-descriptions border :column="2" size="small" class="p05-project">
    <el-descriptions-item label="项目编号">{{project.code}}</el-descriptions-item><el-descriptions-item label="申请人">{{project.applicant}}</el-descriptions-item>
    <el-descriptions-item label="业务类型">科研项目</el-descriptions-item><el-descriptions-item label="当前业务环节">立项评审</el-descriptions-item>
   </el-descriptions>
  </section>
  <section class="p05-section">
   <div class="cfg-line p05-section-head"><strong>立项评审</strong><span class="cfg-muted">从当前待评审项目发起</span></div>
   <template v-if="!round">
    <p class="cfg-muted">当前项目尚未创建立项评审会，点击下方按钮配置评分表、评审规则与受邀专家。</p>
    <el-button type="primary" @click="openCreate">发起评审会</el-button>
   </template>
   <template v-else>
    <el-descriptions border :column="2" size="small">
     <el-descriptions-item label="评审轮次">第 {{round.roundNo}} 轮</el-descriptions-item><el-descriptions-item label="会议编号">{{round.meetingId}}</el-descriptions-item>
     <el-descriptions-item label="关联会议">{{round.meeting.title}}</el-descriptions-item><el-descriptions-item label="签署模式"><el-tag size="small" :type="round.signatureRequired?'primary':'info'">{{round.signatureRequired?'个人评分表必签':'免签（PDF就绪即完成）'}}</el-tag></el-descriptions-item>
     <el-descriptions-item label="评分表版本">{{round.sheet.name}} V{{round.sheet.versionNo}}</el-descriptions-item>
     <el-descriptions-item label="评审规则版本">{{round.rule.name}} V{{round.rule.versionNo}}</el-descriptions-item>
     <el-descriptions-item label="固定邀请">{{round.invites.length}} 人</el-descriptions-item>
     <el-descriptions-item label="材料版本">{{round.materials.map(m=>m.name+' '+m.version).join('；')}}</el-descriptions-item>
    </el-descriptions>
    <div class="cfg-line cfg-spaced">
     <el-button type="primary" @click="meetingOpen=true">查看评审会</el-button>
     <el-button v-if="round.state!=='READY'" @click="emit('work',round)">进入专家评分</el-button>
     <el-button v-if="canRelaunch" type="warning" @click="openCreate">发起二次评审</el-button>
    </div>
   </template>
  </section>
  <section v-if="round && round.state!=='READY'" class="p05-section">
   <div class="cfg-line p05-section-head"><strong>本轮评分进度</strong><span>{{Object.keys(round.completed).length}} / {{round.experts.length}} 人{{round.signatureRequired?'已归档':'PDF已就绪'}}</span></div>
   <el-table border :data="round.experts" size="small" max-height="275">
    <el-table-column prop="name" label="锁定专家" min-width="115"/>
    <el-table-column label="角色" width="80"><template #default="{row}">{{round.leaderId===row.id?'组长':'专家'}}</template></el-table-column>
    <el-table-column label="状态" min-width="140"><template #default="{row}">{{round.corrections?.[row.id]?'更正待处理':round.completed[row.id]?(round.signatureRequired?'个人评分表已归档':'个人PDF已就绪(免签完成)'):'尚未完成'}}</template></el-table-column>
   </el-table>
   <div v-if="round.result" class="cfg-line cfg-spaced" data-demo-result>
    <strong>正式结论：{{conclusionLabels[round.result.conclusion] || (round.result.pass?'通过':'不通过')}}</strong>
    <span>通过 {{round.result.statistics.agree}} / {{round.result.statistics.count}} 人<template v-if="round.result.deferEvaluation?.enabled">，暂缓 {{round.result.statistics.defer}} 人（{{round.result.statistics.deferRate}}%）</template>，平均 {{round.result.statistics.average}} 分</span>
    <span>项目状态：{{round.projectState}}</span>
   </div>
   <el-alert v-else-if="Object.keys(round.corrections||{}).length" class="cfg-spaced" type="warning" show-icon :closable="false" title="存在待审批的更正申请，请完成审批后再出具本轮结论。"/>
   <p v-else class="cfg-muted">{{round.signatureRequired?'全部锁定专家完成签后归档后自动形成正式结论。':'全部锁定专家完成提交且个人 PDF 就绪后自动形成正式结论。'}}</p>
  </section>
 </main>

 <el-dialog v-model="createOpen" title="发起评审会" class="cfg-dialog p05-dialog" width="min(840px, 94vw)" draggable :close-on-click-modal="false" destroy-on-close>
  <template v-if="opts">
   <el-descriptions border size="small" :column="2" class="cfg-spaced"><el-descriptions-item label="来源项目">{{project.title}}</el-descriptions-item><el-descriptions-item label="来源环节">立项评审（等待评审点）</el-descriptions-item></el-descriptions>
   <el-form label-width="124px" :model="form" @submit.prevent="submit">
    <el-form-item label="会议名称" required><el-input v-model="form.meeting.title" maxlength="120" aria-label="会议名称"/></el-form-item>
    <el-form-item label="开始时间" required>
     <el-date-picker v-model="form.meeting.startAt" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="请选择开始时间" aria-label="开始时间" style="width:100%"/>
    </el-form-item>
    <el-form-item label="结束时间" required>
     <el-date-picker v-model="form.meeting.endAt" type="datetime" value-format="YYYY-MM-DD HH:mm:ss" placeholder="请选择结束时间" aria-label="结束时间" style="width:100%"/>
    </el-form-item>
    <el-form-item label="会议室房间号"><el-input v-model="form.meeting.roomNo" maxlength="30" placeholder="填房间号，不预约" aria-label="会议室房间号"/></el-form-item>
    <el-form-item label="评分表版本" required><el-select v-model="form.sheetVersionId" placeholder="请先选择已发布的评分表" aria-label="评分表版本">
     <el-option v-for="x in opts.sheets" :key="x.versionId" :value="x.versionId" :label="x.name+' V'+x.versionNo+'（'+(x.conclusionMode==='PASS_FAIL_DEFER'?'含暂缓':'通过/不通过')+'）'"/>
    </el-select><p v-if="sheetObj" class="cfg-muted p05-rule-note">个人结论方案：{{conclusionModes[sheetObj.conclusionMode||'PASS_FAIL']}}。</p></el-form-item>
    <el-form-item label="评审规则版本" required><el-select v-model="form.ruleVersionId" placeholder="请选择与评分表匹配的已发布规则" aria-label="评审规则版本">
     <el-option v-for="x in opts.rules" :key="x.versionId" :value="x.versionId" :label="x.name+' V'+x.versionNo+'（'+(x.deferRule?.enabled?'含暂缓规则':'无暂缓规则')+'）'"/>
    </el-select><p v-if="rule" class="cfg-muted p05-rule-note">开评至少 {{rule.minExpertCount}} 位已签到专家<span v-if="ruleRequiresLeader(rule)">，且须指定组长</span><span v-if="rule.deferRule?.enabled">；{{deferRuleText(rule.deferRule)}}</span>。</p>
    <el-alert v-if="mismatchMsg" type="warning" show-icon :closable="false" :title="mismatchMsg" style="margin-top:6px"/>
    </el-form-item>
    <el-form-item label="个人表签字" required>
     <el-radio-group v-model="form.signatureRequired" aria-label="是否要求个人评分表签字">
      <el-radio :value="true">必签（专家须签署个人评分 PDF）</el-radio>
      <el-radio :value="false">免签（提交生成本人 PDF 即完成）</el-radio>
     </el-radio-group>
    </el-form-item>
    <el-form-item label="材料版本" required><el-select v-model="form.materialAttachmentIds" multiple placeholder="请选择材料版本" aria-label="材料版本">
     <el-option v-for="x in opts.materials" :key="x.id" :value="x.id" :label="x.name+' '+x.version"/>
    </el-select></el-form-item>
    <el-form-item label="专家领域">
     <el-select v-model="selectedDomain" clearable placeholder="全部领域（不选查全部专家）" aria-label="专家领域" @change="onDomainChange">
      <el-option v-for="d in domains" :key="d.domainCode" :value="d.domainCode" :label="d.domainName+'（'+d.expertCount+'人）'"/>
     </el-select>
    </el-form-item>
    <el-form-item label="受邀专家" required>
     <el-select v-model="form.expertIds" multiple filterable remote reserve-keyword :remote-method="remoteSearchExperts" :loading="searchingExperts"
      placeholder="输入姓名/专业关键词检索，支持跨领域多选" aria-label="受邀专家">
      <el-option v-for="x in expertOptions" :key="x.id" :value="x.id" :label="x.name+'（'+x.domainName+' · '+x.specialty+'）'"/>
     </el-select>
     <p class="cfg-muted p05-rule-note">切换领域不会清空已选的跨领域专家，当前已选 {{form.expertIds.length}} 人。</p>
    </el-form-item>
   </el-form>
  </template>
  <el-alert v-if="error" type="error" class="cfg-spaced" :title="error" :closable="false" show-icon/>
  <template #footer><el-button @click="createOpen=false">取消</el-button><el-button :disabled="!opts" @click="sample">填充示例</el-button><el-button type="primary" :disabled="!opts" :loading="busy" @click="submit">确认创建评审会</el-button></template>
 </el-dialog>

 <el-dialog v-if="round" v-model="meetingOpen" title="评审会详情" class="cfg-dialog p05-meeting" width="min(760px, 94vw)" draggable :close-on-click-modal="false" destroy-on-close>
  <el-descriptions border size="small" :column="1">
   <el-descriptions-item label="会议名称">{{round.meeting.title}}</el-descriptions-item>
   <el-descriptions-item label="会议时间">{{round.meeting.startAt}} 至 {{round.meeting.endAt}}</el-descriptions-item>
   <el-descriptions-item label="房间号">{{round.meeting.roomNo||'—'}}</el-descriptions-item>
   <el-descriptions-item label="签署模式">{{round.signatureRequired?'必签':'免签'}}</el-descriptions-item>
   <el-descriptions-item label="评分名单">{{round.state==='READY'?'尚未锁定':round.experts.length+' 人（已锁定）'}}</el-descriptions-item>
  </el-descriptions>
  <el-divider content-position="left">受邀及已签到专家</el-divider>
  <el-checkbox-group v-model="checked" :disabled="round.state!=='READY'" aria-label="已签到专家" class="p05-experts p05-attend"><el-checkbox v-for="x in round.invites" :key="x.id" :value="x.id">{{x.name}}</el-checkbox></el-checkbox-group>
  <p class="cfg-muted">{{round.state==='READY'?'仅已接受邀请并在海能 Work H5 完成签到的专家进入本轮评分名单。':'名单锁定后不再变更。'}}</p>
  <div v-if="round.state==='READY'" class="cfg-line">
   <span>评审组长{{needsLeader(round)?'（必填）':'（选填）'}}</span>
   <el-select v-model="leader" clearable aria-label="选择组长" style="width:200px" placeholder="从已签到专家选择">
    <el-option v-for="x in round.invites.filter(r=>checked.includes(r.id))" :key="x.id" :value="x.id" :label="x.name"/>
   </el-select>
  </div>
  <el-alert v-if="openError" type="error" show-icon :closable="false" :title="openError" class="cfg-spaced"/>
  <template #footer>
   <el-button @click="meetingOpen=false">关闭</el-button>
   <template v-if="round.state==='READY'">
    <el-button @click="checked=round.invites.slice(0,round.rule.minExpertCount).map(x=>x.id)">发起签到并同步状态</el-button>
    <el-button type="primary" @click="start">发起打分</el-button>
   </template>
   <el-button v-else type="primary" @click="meetingOpen=false;emit('work',round)">进入专家评分</el-button>
  </template>
 </el-dialog>
</template>
<script setup>
import {computed,ref} from 'vue'
import {ElMessage,ElMessageBox} from 'element-plus'
import {reviewRoundApi} from '../api/owpApi'
import {project,needsLeader,openLaunch} from '../launch-demo'
import {ruleRequiresLeader,conclusionModes,conclusionLabels,deferRuleText} from '../rules'
const props=defineProps({round:Object})
const emit=defineEmits(['changed','work'])
const createOpen=ref(false),meetingOpen=ref(false),opts=ref(),error=ref(''),openError=ref(''),busy=ref(false)
const domains=ref([]),selectedDomain=ref(''),filteredExperts=ref([]),expertCache=ref(new Map()),searchingExperts=ref(false)
const checked=ref(props.round?.experts.map(e=>e.id)||[]),leader=ref(props.round?.leaderId||null)
const context={bizId:project.id,bizType:project.bizType,stageCode:project.stageCode}
function empty(){
 return {...context,sheetVersionId:null,ruleVersionId:null,signatureRequired:true,expertIds:[],materialAttachmentIds:[],meeting:{title:project.title+'评审会',startAt:'',endAt:'',roomNo:''}}
}
const form=ref(empty())
const sheetObj=computed(()=>opts.value?.sheets.find(x=>x.versionId===form.value.sheetVersionId))
const rule=computed(()=>opts.value?.rules.find(x=>x.versionId===form.value.ruleVersionId))
const canRelaunch=computed(()=>props.round?.state==='CLOSED'&&['FAIL','DEFER'].includes(props.round?.result?.conclusion))
const mismatchMsg=computed(()=>{
 if(!sheetObj.value||!rule.value)return ''
 const sDefer=sheetObj.value.conclusionMode==='PASS_FAIL_DEFER',rDefer=!!rule.value.deferRule?.enabled
 if(sDefer&&!rDefer)return '所选评分表包含「暂缓」结论，请选用已启用暂缓判定规则的评审规则版本。'
 if(!sDefer&&rDefer)return '所选评分表仅含「通过/不通过」，请选用未启用暂缓判定的评审规则，或改选含「暂缓」的评分表。'
 return ''
})
const expertOptions=computed(()=>{
 const map=new Map()
 for(const x of filteredExperts.value)map.set(x.id,x)
 for(const id of form.value.expertIds){
  if(!map.has(id)&&expertCache.value.has(id))map.set(id,expertCache.value.get(id))
 }
 return [...map.values()]
})
async function loadExperts(keyword=''){
 searchingExperts.value=true
 try{
  const list=await reviewRoundApi.experts({domainCode:selectedDomain.value||'',keyword})
  filteredExperts.value=list
  for(const x of list)expertCache.value.set(x.id,x)
 }finally{searchingExperts.value=false}
}
function onDomainChange(){loadExperts('')}
function remoteSearchExperts(q){loadExperts(q)}
async function openCreate(){
 error.value='';opts.value=null;form.value=empty();selectedDomain.value='';createOpen.value=true
 try{
  const [o,doms]=await Promise.all([reviewRoundApi.launchOptions(context),reviewRoundApi.expertDomains()])
  opts.value=o;domains.value=doms
  for(const x of o.experts||[])expertCache.value.set(x.id,x)
  filteredExperts.value=o.experts||[]
 }catch(e){error.value=e.message}
}
function sample(){
 const o=opts.value,d=form.value
 d.sheetVersionId=o.sheets[0]?.versionId??null
 const sDefer=o.sheets[0]?.conclusionMode==='PASS_FAIL_DEFER'
 const matchedRule=o.rules.find(r=>!!r.deferRule?.enabled===sDefer)||o.rules[0]
 d.ruleVersionId=matchedRule?.versionId??null
 d.expertIds=o.experts.slice(0,4).map(x=>x.id);d.materialAttachmentIds=o.materials.slice(0,2).map(x=>x.id)
 Object.assign(d.meeting,{startAt:'2026-12-16 09:00:00',endAt:'2026-12-16 10:30:00',roomNo:'A-502'})
 error.value=''
}
async function submit(){
 if(busy.value)return
 busy.value=true;error.value=''
 try{const r=await reviewRoundApi.launch({...form.value,requestId:crypto.randomUUID()});emit('changed',r);createOpen.value=false;ElMessage.success('评审会已创建')}
 catch(e){error.value=e.message}finally{busy.value=false}
}
async function start(){
 const r=props.round
 openError.value=''
 if(checked.value.length<r.rule.minExpertCount){openError.value='已签到人数不足，至少需 '+r.rule.minExpertCount+' 位。';return}
 if(needsLeader(r)&&!checked.value.includes(leader.value)){openError.value='当前规则要求必须从已签到专家中指定组长。';return}
 try{
  await ElMessageBox.confirm('锁定 '+checked.value.length+' 位已签到专家名单，并自动结束签到、向入围专家发送个人评分任务。','确认发起打分',{type:'warning',confirmButtonText:'确认发起',cancelButtonText:'返回'})
 }catch{return}
 try{emit('changed',openLaunch(checked.value,leader.value));ElMessage.success('已锁定评分名单并发起打分')}
 catch(e){openError.value=e.message}
}
</script>
<style>
.p05-main{overflow:auto;padding:12px 20px 24px;flex:1;min-height:0}
.p05-breadcrumb{color:var(--el-text-color-secondary);font-size:13px;margin:0 0 14px}
.p05-section{border:1px solid var(--el-border-color-lighter);padding:15px 17px;margin-bottom:14px}
.p05-heading{margin-bottom:12px}.p05-heading h2{font-size:18px;margin:0;font-weight:600}
.p05-section-head{padding-bottom:10px}.p05-section .el-descriptions__label{width:108px}
.p05-rule-note{margin:4px 0 0;line-height:1.6}
.p05-experts{display:flex;flex-wrap:wrap;gap:4px 12px}.p05-experts .el-checkbox{margin-right:8px}
.p05-dialog .el-select{width:100%}
</style>
