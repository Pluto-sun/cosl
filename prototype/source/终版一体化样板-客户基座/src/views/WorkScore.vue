<template>
 <div class="p07-view" ref="scroller">
  <!-- 对齐 cosl-oc-h5-sys-develop CHeader 白底导航栏 -->
  <header class="p07-nav">
   <button v-if="round" class="p07-nav-back" type="button" aria-label="返回项目" @click="$emit('close')">‹</button>
   <span v-else class="p07-nav-brand">海能 Work</span>
   <div class="p07-nav-title">专家评分任务</div>
   <div class="p07-nav-right">
    <button v-if="!round" type="button" class="p07-nav-action" @click="askReset">重置</button>
   </div>
  </header>

  <main class="p07-main">
   <!-- 任务概要卡片 -->
   <section class="p07-card p07-overview" aria-labelledby="p07-title">
    <div class="p07-group-title">
     <span class="p07-bar"></span>
     <span class="p07-group-text">第 {{active.roundNo}} 轮评审 · {{isSignRequired?'个人评分表必签':'免签模式'}}</span>
     <span class="p07-state-tag" :data-state="task.phase">{{phaseLabel}}</span>
    </div>
    <h1 id="p07-title" class="p07-title">{{active.title}}</h1>
    <div class="p07-info-row">
     <span class="p07-k">评分表模板</span>
     <span class="p07-v">{{active.sheet.name}} V{{active.sheet.versionNo}}</span>
    </div>
    <div class="p07-info-row">
     <span class="p07-k">当前专家</span>
     <span class="p07-v">
      <select v-if="active.experts.length>1" v-model="expertId" class="p07-inline-select" aria-label="演示专家">
       <option v-for="e in active.experts" :key="e.id" :value="e.id">{{e.name}}</option>
      </select>
      <strong v-else>{{displayExpert?.name||'未分配'}}</strong>
     </span>
    </div>
    <div v-if="!round" class="p07-info-row p07-scenario-row">
     <span class="p07-k">任务场景</span>
     <select v-model="scenario" class="p07-inline-select" aria-label="Work演示场景">
      <option value="normal_sign">常规评分（必签）</option>
      <option value="defer_sign">含暂缓结论评分（必签）</option>
      <option value="unverified_sign">未认证专家（三要素认证）</option>
      <option value="normal_nosign">常规评分（免签）</option>
      <option value="invitation">评审邀请卡片</option>
      <option value="failed">签署失败后重新发起</option>
     </select>
    </div>
   </section>

   <!-- 评审材料卡片 -->
   <section v-if="active.materials?.length" class="p07-card">
    <div class="p07-group-title">
     <span class="p07-bar"></span>
     <span class="p07-group-text">本轮冻结材料</span>
     <span class="p07-group-sub">仅本人授权可见</span>
    </div>
    <ul class="p07-materials">
     <li v-for="m in active.materials" :key="m.id">
      <div class="p07-mat-name">
       <strong>{{m.name}}</strong>
       <span class="p07-ver-pill">{{m.version}}</span>
      </div>
      <button type="button" class="p07-link-btn" @click="previewMaterial(m)">查看摘要</button>
     </li>
    </ul>
   </section>

   <!-- 场景 1：评审邀请答复 -->
   <section v-if="task.phase==='INVITE'" class="p07-card p07-post">
    <div class="p07-group-title">
     <span class="p07-bar"></span>
     <span class="p07-group-text">评审会议邀请</span>
    </div>
    <div class="p07-info-row"><span class="p07-k">会议主题</span><span class="p07-v">{{active.meeting.title}}</span></div>
    <div class="p07-info-row"><span class="p07-k">计划时间</span><span class="p07-v">{{active.meeting.startAt}}</span></div>
    <div class="p07-info-row"><span class="p07-k">会议地点</span><span class="p07-v">{{active.meeting.roomNo}}</span></div>
    <div class="p07-callout" :data-state="task.inviteResponse==='ACCEPTED'?'ARCHIVED':'READY'">
     <strong>{{task.inviteResponse==='ACCEPTED'?'已接受邀请':task.inviteResponse==='DECLINED'?'已拒绝邀请':'等待本人答复'}}</strong>
     <p>{{task.inviteResponse==='ACCEPTED'?'已确认接受邀请。组织人在 Web 端发起签到后，可点击下方按钮进入会议签到。':'仅已接受邀请的专家可参与本场评审会签到。'}}</p>
    </div>
    <div class="p07-btn-row">
     <button class="p07-button p07-primary" @click="respond('ACCEPTED')">接受邀请</button>
     <button class="p07-button" @click="respond('DECLINED')">拒绝邀请</button>
     <button v-if="task.inviteResponse==='ACCEPTED'" class="p07-button p07-primary" @click="$emit('openCheckIn')">前往会议签到</button>
    </div>
   </section>

   <!-- 场景 2：分项评分表单 -->
   <form v-else-if="displayExpert&&task.phase==='DRAFT'" class="p07-form" @submit.prevent="askSubmit" novalidate>
    <section class="p07-card" aria-labelledby="p07-score">
     <div class="p07-group-title">
      <span class="p07-bar"></span>
      <span id="p07-score" class="p07-group-text">分项评分（{{filled}} / {{active.sheet.dimensions.length}}）</span>
      <div class="p07-total" aria-live="polite"><strong>{{count.total}}</strong><span> / {{count.max}} 分</span></div>
     </div>
     <div v-for="(d,i) in active.sheet.dimensions" :key="d.code" class="p07-field">
      <div class="p07-field-row">
       <label :for="'p07-score-'+i">
        <strong>{{d.label}}</strong>
        <small>满分 {{d.maxScore}} 分</small>
       </label>
       <div class="p07-num">
        <input :id="'p07-score-'+i" v-model.trim="form.scores[d.code]" inputmode="decimal" type="text" :placeholder="'0–' + d.maxScore" :aria-invalid="!!errors[d.code]" @input="clear(d.code)">
        <span>分</span>
       </div>
      </div>
      <div v-if="d.description" class="p07-std-box">
       <p class="p07-std-text" :class="{'is-clamped': d.description.length > 36 && !expandedStd[d.code]}">{{d.description}}</p>
       <button v-if="d.description.length > 36" type="button" class="p07-std-toggle" @click="toggleStd(d.code)">{{expandedStd[d.code]?'收起标准':'展开标准'}}</button>
      </div>
      <p v-if="errors[d.code]" class="p07-error">{{errors[d.code]}}</p>
     </div>
    </section>

    <section class="p07-card p07-opinion" aria-labelledby="p07-comment">
     <div class="p07-group-title">
      <span class="p07-bar"></span>
      <span id="p07-comment" class="p07-group-text"><label for="p07-opinion">评审意见</label><span class="p07-required"> *</span></span>
      <span class="p07-group-sub">{{form.opinion.length}} / 2000</span>
     </div>
     <textarea id="p07-opinion" v-model="form.opinion" rows="4" maxlength="2000" placeholder="请填写本人独立评审意见" :aria-invalid="!!errors.opinion" @input="clear('opinion')"></textarea>
     <p v-if="errors.opinion" class="p07-error">{{errors.opinion}}</p>
     <fieldset>
      <legend>个人评审结论<span class="p07-required"> *</span></legend>
      <div class="p07-options">
       <label :class="{selected: form.decision==='PASS'}"><input type="radio" value="PASS" v-model="form.decision" @change="clear('decision')">通过</label>
       <label :class="{selected: form.decision==='FAIL'}"><input type="radio" value="FAIL" v-model="form.decision" @change="clear('decision')">不通过</label>
       <label v-if="activeSheet.conclusionMode==='PASS_FAIL_DEFER'" :class="{selected: form.decision==='DEFER'}"><input type="radio" value="DEFER" v-model="form.decision" @change="clear('decision')">暂缓</label>
      </div>
      <p v-if="errors.decision" class="p07-error">{{errors.decision}}</p>
     </fieldset>
    </section>

    <footer class="p07-actions">
     <button class="p07-button" type="button" @click="saveDraft">保存草稿</button>
     <button class="p07-button p07-primary" type="submit">确认提交评分</button>
    </footer>
   </form>

   <!-- 场景 3：提交后 / PDF / 实名认证与君子签签署 / 归档 -->
   <section v-else-if="displayExpert" class="p07-card p07-post">
    <div class="p07-group-title">
     <span class="p07-bar"></span>
     <span class="p07-group-text">本人评分表 V{{task.frozen.revision}}</span>
     <div class="p07-total"><strong>{{task.frozen.total}}</strong><span> / {{task.frozen.max}} 分</span></div>
    </div>
    <ol class="p07-steps" aria-label="任务进度">
     <li class="done"><span>1</span>已提交评分</li>
     <li :class="{done:task.phase!=='PREPARING'}"><span>2</span>{{isSignRequired?'实名核验与签署':'PDF就绪'}}</li>
     <li :class="{done:task.phase==='ARCHIVED'||task.phase==='NOSIGN_DONE'}"><span>3</span>{{isSignRequired?'保全归档':'任务完成'}}</li>
    </ol>
    <div class="p07-callout" :data-state="task.phase" aria-live="polite">
     <strong>{{phaseLabel}}</strong>
     <p>{{statusCopy}}</p>
     <small v-if="task.attempts">签署尝试：{{task.attempts}} 次 · 文件版本 V{{task.frozen.revision}}</small>
     <small v-if="certVerifyState.certSn" style="display:block;margin-top:4px">数字证书：{{certVerifyState.certSn}}（有效至 {{certVerifyState.certExpireTime}}）</small>
    </div>

    <div v-if="task.correction" class="p07-callout" data-state="FAILED" aria-live="polite">
     <strong>更正待处理</strong>
     <p>更正申请已提交，等待组织人在 P06 审批。审批前暂不可继续签署或计完成。</p>
     <small>{{task.correction.reason}}</small>
    </div>
    <div v-else-if="task.phase==='PREPARING'" class="p07-btn-row">
     <button class="p07-button p07-primary" @click="finishPdf">刷新 PDF 生成状态</button>
    </div>
    <div v-else-if="task.phase==='NOSIGN_DONE'" class="p07-btn-row">
     <button class="p07-button" @click="open('preview')">预览个人 PDF</button>
     <button class="p07-button p07-primary" @click="download">下载个人 PDF</button>
    </div>
    <div v-else-if="task.phase==='UNKNOWN'" class="p07-btn-row">
     <button class="p07-button p07-primary" @click="query">查询签署结果</button>
    </div>
    <div v-else-if="task.phase==='SIGNED'" class="p07-btn-row">
     <button class="p07-button p07-primary" @click="finish">刷新归档状态</button>
    </div>
    <div v-else-if="task.phase==='READY'||task.phase==='FAILED'" class="p07-btn-row">
     <button class="p07-button" @click="open('preview')">预览评分表</button>
     <button class="p07-button p07-primary" @click="startAuthOrPreview">{{task.phase==='FAILED'?'重新发起签署':'去实名核验并签字'}}</button>
    </div>
    <div v-else class="p07-btn-row">
     <button class="p07-button" @click="open('preview')">查看已归档评分表</button>
     <button class="p07-button p07-primary" @click="download">下载签后 PDF</button>
    </div>

    <div v-if="mayCorrect" class="p07-correction">
     <button type="button" class="p07-link-btn" @click="openCorrection">申请更正</button>
    </div>
   </section>

   <section v-else class="p07-card p07-post">
    <div class="p07-group-title"><span class="p07-bar"></span><span class="p07-group-text">暂无待办任务</span></div>
    <p class="p07-muted">请先由评审组织人在 Web 端锁定签到名单并发起打分。</p>
   </section>

   <p v-if="notice" class="p07-toast" role="status">{{notice}}</p>
  </main>

  <!-- 底部圆角弹层（对齐 Vant van-popup position="bottom" round） -->
  <dialog ref="modal" class="p07-dialog">
   <article v-if="dialogKind==='submit'" class="p07-dialog-body">
    <div class="p07-dialog-head"><h2>确认提交评分</h2><button class="p07-link-btn" type="button" @click="dismiss">关闭</button></div>
    <p class="p07-dialog-desc">本表总分 <strong>{{count.total}} / {{count.max}} 分</strong>，个人结论为「{{decisionLabel(form.decision)}}」。提交后内容即冻结，后台将生成个人评分 PDF。</p>
    <div class="p07-dialog-actions"><button class="p07-button" @click="dismiss">返回修改</button><button class="p07-button p07-primary" @click="submit">确认提交</button></div>
   </article>

   <article v-else-if="dialogKind==='material' && activeMaterial" class="p07-dialog-body">
    <div class="p07-dialog-head"><h2>{{activeMaterial.name}} {{activeMaterial.version}}</h2><button class="p07-link-btn" type="button" @click="dismiss">关闭</button></div>
    <p class="p07-dialog-desc">{{activeMaterial.summary}}</p>
   </article>

   <article v-else-if="dialogKind==='reset'" class="p07-dialog-body">
    <div class="p07-dialog-head"><h2>重置当前任务</h2><button class="p07-link-btn" type="button" @click="dismiss">取消</button></div>
    <p class="p07-dialog-desc">将清空本地临时草稿与当前演示进度。</p>
    <div class="p07-dialog-actions"><button class="p07-button" @click="dismiss">取消</button><button class="p07-button p07-primary" @click="reset">确认</button></div>
   </article>

   <article v-else-if="dialogKind==='correction'" class="p07-dialog-body">
    <div class="p07-dialog-head"><h2>申请更正</h2><button class="p07-link-btn" type="button" @click="dismiss">关闭</button></div>
    <p class="p07-dialog-desc">提交后至出结论前均须经组织人在 P06 审批，仅退回本人 V{{task.frozen.revision}} 评分表。</p>
    <label for="p07-correction" class="p07-field-label">更正原因（必填）</label>
    <textarea id="p07-correction" v-model.trim="correctionReason" maxlength="2000" rows="4" placeholder="请说明需要更正的内容"></textarea>
    <div class="p07-dialog-actions"><button class="p07-button" @click="dismiss">取消</button><button class="p07-button p07-primary" :disabled="!correctionReason" @click="submitCorrection">提交更正申请</button></div>
   </article>

   <!-- 个人 PDF 预览弹窗 -->
   <article v-else-if="dialogKind==='preview'&&task.frozen" class="p07-dialog-body">
    <div class="p07-dialog-head"><h2>本人 PDF 预览</h2><button class="p07-link-btn" type="button" @click="dismiss">关闭</button></div>
    <div class="p07-paper">
     <div class="p07-paper-banner">{{isSignRequired?'个人评分表签署件':'免签个人评分表'}}</div>
     <h3>个人评分表 V{{task.frozen.revision}}</h3>
     <p>{{active.title}} · 第 {{active.roundNo}} 轮 · {{displayExpert.name}}</p>
     <p>{{task.frozen.sheetName}} · 模板 V{{task.frozen.sheetVersion}}</p>
     <dl>
      <template v-for="d in task.frozen.dimensions" :key="d.code"><dt>{{d.label}}</dt><dd>{{task.frozen.scores[d.code]}} / {{d.maxScore}} 分</dd></template>
      <dt>总分</dt><dd>{{task.frozen.total}} / {{task.frozen.max}} 分</dd>
      <dt>个人结论</dt><dd>{{decisionLabel(task.frozen.decision)}}</dd>
     </dl>
     <p class="p07-paper-opinion"><strong>评审意见：</strong>{{task.frozen.opinion}}</p>
     <div v-if="isSignRequired" class="p07-signature-box">{{signed?'签字位置：已完成本人电子签署':'专家签字位置（待签署）'}}</div>
    </div>
    <div class="p07-dialog-actions">
     <button v-if="task.phase==='ARCHIVED'||task.phase==='NOSIGN_DONE'" class="p07-button p07-primary" @click="download">下载 PDF</button>
     <button v-else-if="task.phase==='READY'&&!task.confirmed" class="p07-button p07-primary" @click="confirmFile">确认文件无误</button>
     <button v-else-if="task.phase==='READY'&&task.confirmed" class="p07-button p07-primary" @click="openAuthDialog">去签字（先核验实名状态）</button>
    </div>
    <div v-if="task.phase==='FAILED'" class="p07-sign-controls">
     <div class="p07-auth-badge is-ok">已具备个人数字证书，可对本版文件重新发起签署</div>
     <label for="p07-result">签署结果模拟</label>
     <select id="p07-result" v-model="simulate"><option value="success">签署成功</option><option value="fail">明确失败</option><option value="unknown">结果暂未知</option></select>
     <button class="p07-button p07-primary" @click="sign">发起签署</button>
    </div>
   </article>

   <!-- 两步身份核验与君子签运营商三要素认证弹窗 -->
   <article v-else-if="dialogKind==='auth'" class="p07-dialog-body">
    <div class="p07-dialog-head">
     <h2>{{authStep===1 ? '签字前身份核验（Step 1）' : authStep===2 ? '运营商三要素认证（Step 2）' : '核验通过 · 发起电子签署'}}</h2>
     <button class="p07-link-btn" type="button" @click="dismiss">关闭</button>
    </div>

    <div class="p07-privacy-tip">安全说明：姓名、身份证号与手机号仅在本次签字会话短期暂存，签后立即销毁，系统不保存证件及手机号明文。</div>

    <!-- Step 1: 姓名 + 身份证号查证 -->
    <div v-if="authStep===1" class="p07-auth-form">
     <div class="p07-auth-field">
      <label for="p07-auth-name">真实姓名</label>
      <input id="p07-auth-name" v-model.trim="authForm.realName" type="text" placeholder="请输入身份证上的真实姓名">
     </div>
     <div class="p07-auth-field">
      <label for="p07-auth-idcard">身份证号</label>
      <input id="p07-auth-idcard" v-model.trim="authForm.idCard" maxlength="18" type="text" placeholder="请输入 18 位身份证号">
     </div>
     <p v-if="authError" class="p07-error">{{authError}}</p>
     <div class="p07-dialog-actions">
      <button class="p07-button" type="button" @click="dismiss">取消</button>
      <button class="p07-button p07-primary" type="button" @click="runAuthCheck">核验认证状态</button>
     </div>
    </div>

    <!-- Step 2: 未认证 -> 仅补输手机号发起君子签运营商三要素 -->
    <div v-else-if="authStep===2" class="p07-auth-form">
     <div class="p07-callout" data-state="FAILED">
      <strong>未检测到有效数字证书</strong>
      <p>系统已暂存核验信息（{{certVerifyState.expertName}} · {{certVerifyState.idCardMask}}），请补充本人实名手机号发起君子签运营商三要素认证。</p>
     </div>
     <div class="p07-auth-field">
      <label for="p07-auth-mobile">实名手机号（仅支持运营商三要素）</label>
      <input id="p07-auth-mobile" v-model.trim="authForm.mobile" maxlength="11" inputmode="tel" type="text" placeholder="请输入本人实名手机号">
     </div>
     <div v-if="pendingAuthStart" class="p07-callout" data-state="READY">
      <strong>已生成君子签三要素认证链接</strong>
      <p>流水号：{{pendingAuthStart.authSerialNo}}（同步记入 P13 认证记录）</p>
     </div>
     <p v-if="authError" class="p07-error">{{authError}}</p>
     <div class="p07-dialog-actions">
      <button class="p07-button" type="button" @click="authStep=1">上一步</button>
      <button v-if="!pendingAuthStart" class="p07-button p07-primary" type="button" @click="runAuthStart">发起三要素认证</button>
      <button v-else class="p07-button p07-primary" type="button" @click="finishCarrierAuth">完成君子签认证</button>
     </div>
    </div>

    <!-- Step 3: 已通过认证 -> 发起君子签签署 -->
    <div v-else class="p07-sign-controls" style="border-top:0;margin-top:8px;padding-top:0">
     <div class="p07-auth-badge is-ok">
      ✓ 实名认证已通过（{{certVerifyState.expertName}} · {{certVerifyState.idCardMask}}）<br>
      <small>证书序列号：{{certVerifyState.certSn}} · 有效至 {{certVerifyState.certExpireTime}}</small>
     </div>
     <div class="p07-auth-field">
      <label for="p07-result-auth">签署结果模拟</label>
      <select id="p07-result-auth" v-model="simulate"><option value="success">签署成功（君子签已保全）</option><option value="fail">明确失败</option><option value="unknown">结果暂未知</option></select>
     </div>
     <div class="p07-dialog-actions">
      <button class="p07-button" type="button" @click="dismiss">暂不签字</button>
      <button class="p07-button p07-primary" type="button" @click="sign">发起签署</button>
     </div>
    </div>
   </article>
  </dialog>
 </div>
</template>

<script setup>
import {computed,nextTick,ref,watch} from 'vue'
import {advance,demoRound,emptyTask,failedTask,freeze,phases,totals,validate,unverifiedReadyTask} from '../p07-review'
import {makeReviewPdf} from '../p07-pdf'
import {checkCertForWork,startCarrierAuthForWork,completeCarrierAuthForWork,purgeAuthSession} from '../auth-record-mock'

const props=defineProps({round:{type:Object,default:null}})
const emit=defineEmits(['close','completed','correction','openCheckIn'])
const active=computed(()=>props.round||demoRound)
const activeSheet=computed(()=>!props.round&&scenario.value==='defer_sign'?{...active.value.sheet,conclusionMode:'PASS_FAIL_DEFER'}:active.value.sheet)
const decisionLabel=v=>({PASS:'通过',FAIL:'不通过',DEFER:'暂缓'}[v]||'—')
const expandedStd=ref({})
function toggleStd(code){expandedStd.value={...expandedStd.value,[code]:!expandedStd.value[code]}}
const expertId=ref(null),scenario=ref('normal_sign'),simulate=ref('success'),modal=ref(),scroller=ref(),activeMaterial=ref(null)
const isSignRequired=computed(()=>props.round?props.round.signatureRequired:scenario.value!=='normal_nosign')
const task=ref(emptyTask()),form=ref(emptyTask().form),errors=ref({}),notice=ref(''),dialogKind=ref('')
const memory=new Map()

const expert=computed(()=>active.value.experts.find(e=>String(e.id)===String(expertId.value)))
const displayExpert=computed(()=>!props.round&&scenario.value==='unverified_sign'?{id:206,name:'周航'}:expert.value)

const authStep=ref(1)
const authError=ref('')
const authForm=ref({realName:'',idCard:'',mobile:''})
const certVerifyState=ref({})
const pendingAuthStart=ref(null)

const taskKey=computed(()=>{
 const a=active.value
 return 'cosl-owp-final-p07:'+JSON.stringify([a.id??a.roundId??a.title,a.roundNo,a.sheet.name,a.sheet.versionNo,expertId.value,props.round?'embedded':scenario.value])
})
const snapshot=v=>JSON.parse(JSON.stringify(v))
const correctionReason=ref('')
const mayCorrect=computed(()=>!!task.value.frozen&&!task.value.correction&&!props.round?.result)
const phaseLabel=computed(()=>task.value.correction?'更正待处理':phases[task.value.phase])
const signed=computed(()=>['SIGNED','ARCHIVED'].includes(task.value.phase))
const count=computed(()=>totals(active.value.sheet,form.value.scores))
const filled=computed(()=>active.value.sheet.dimensions.filter(d=>form.value.scores[d.code]!=null&&form.value.scores[d.code]!=='').length)
const statusCopy=computed(()=>({
 PREPARING:'个人评分 PDF 正在后台生成中，未就绪前不可签署或计完成。',
 NOSIGN_DONE:'本轮为免签模式，个人评分 PDF 已就绪并计为完成。',
 READY:'个人评分 PDF 已就绪，核对内容无误后可进行签字前实名核验与电子签署。',
 FAILED:'第三方已确认本次签署失败。请对同一版文件重新发起签署，无需重新评分。',
 UNKNOWN:'第三方尚未确认结果。请先查询原签署单，避免重复发起签署。',
 SIGNED:'签署已确认并完成上链保全，系统正在验签归档。',
 ARCHIVED:'签后文件已验签归档，本次评分任务已完成（临时核验信息已回收）。'
})[task.value.phase])

function resetAuthState(){
 authStep.value=1
 authError.value=''
 authForm.value={realName:displayExpert.value?.name||'',idCard:!props.round&&scenario.value==='unverified_sign'?'110105198907152218':'110105198803121234',mobile:''}
 certVerifyState.value={}
 pendingAuthStart.value=null
}

function readTask(){
 const k=taskKey.value
 let data=memory.get(k)
 if(!props.round){try{data=JSON.parse(localStorage.getItem(k))||data}catch{}}
 if(!data){
  if(!props.round&&scenario.value==='failed')data=failedTask(active.value)
  else if(!props.round&&scenario.value==='unverified_sign')data=unverifiedReadyTask(active.value)
  else data=emptyTask(props.round?'normal_sign':scenario.value)
 }
 task.value=snapshot(data);form.value=snapshot(data.form);errors.value={};notice.value='';simulate.value='success'
 resetAuthState()
 if(modal.value?.open)modal.value.close()
 dialogKind.value=''
}
function save(data){
 task.value=data;const copy=snapshot(data);memory.set(taskKey.value,copy)
 if(!props.round){try{localStorage.setItem(taskKey.value,JSON.stringify(copy))}catch{}}
}
watch([()=>active.value.id??active.value.roundId??active.value.title,()=>active.value.roundNo,()=>active.value.experts.map(e=>String(e.id)).join(',')],(next,old)=>{
 if(!old||next[0]!==old[0]||next[1]!==old[1]||!expert.value)expertId.value=active.value.experts[0]?.id??null
},{immediate:true})
watch(taskKey,readTask,{immediate:true})

function clear(k){if(errors.value[k])delete errors.value[k]}
function saveDraft(){if(task.value.phase!=='DRAFT')return;save({...task.value,form:snapshot(form.value)});notice.value='草稿已保存。'}
async function open(kind){dialogKind.value=kind;await nextTick();if(!modal.value?.open)modal.value?.showModal()}
function previewMaterial(m){activeMaterial.value=m;open('material')}
function dismiss(){modal.value?.close();dialogKind.value=''}
function askReset(){open('reset')}
function reset(){memory.delete(taskKey.value);try{localStorage.removeItem(taskKey.value)}catch{}dismiss();readTask()}
function respond(choice){save(advance(task.value,'respond',choice));notice.value=choice==='ACCEPTED'?'已接受邀请，待组织人开启签到后请完成会议签到。':'已答复：拒绝邀请。'}
function askSubmit(){
 errors.value=validate(activeSheet.value,form.value)
 if(Object.keys(errors.value).length){notice.value='请补齐评分、评审意见和个人结论。';nextTick(()=>scroller.value?.querySelector('[aria-invalid=true]')?.focus());return}
 open('submit')
}
function submit(){save(freeze(activeSheet.value,task.value,form.value));notice.value='评分已冻结，后台正在准备个人 PDF。';dismiss();scroller.value?.scrollTo(0,0)}
function finishPdf(){
 const t=advance(task.value,'pdfReady',isSignRequired.value)
 save(t)
 if(!isSignRequired.value){
  const f=t.frozen
  emit('completed',{expertId:displayExpert.value.id,score:f.total,decision:f.decision,opinion:f.opinion,revision:f.revision})
  notice.value='个人 PDF 已就绪（免签模式已完成）。'
 }else{
  notice.value='个人待签 PDF 已就绪，请核对后发起实名核验与签署。'
 }
}
function openCorrection(){if(mayCorrect.value){correctionReason.value='';open('correction')}}
function submitCorrection(){
 if(!mayCorrect.value||!correctionReason.value)return
 const data={expertId:displayExpert.value.id,revision:task.value.frozen.revision,reason:correctionReason.value}
 save(advance(task.value,'correct',data.reason));dismiss();emit('correction',data)
}
function confirmFile(){save(advance(task.value,'confirm'))}

function startAuthOrPreview(){
 if(task.value.phase==='FAILED'){open('preview');return}
 if(!task.value.confirmed){open('preview');return}
 openAuthDialog()
}

function openAuthDialog(){
 resetAuthState()
 authStep.value=1
 open('auth')
}

function runAuthCheck(){
 authError.value=''
 try{
  const res=checkCertForWork(taskKey.value,{realName:authForm.value.realName,idCard:authForm.value.idCard})
  certVerifyState.value=res
  authStep.value=res.authenticated?3:2
 }catch(e){authError.value=e.message}
}

function runAuthStart(){
 authError.value=''
 try{
  const res=startCarrierAuthForWork(taskKey.value,{
   authSessionToken:certVerifyState.value.authSessionToken,
   mobile:authForm.value.mobile,
   expertUserId:displayExpert.value?.id||206,
   triggerProject:active.value.title,
   triggerRoundNo:active.value.roundNo,
  })
  pendingAuthStart.value=res
 }catch(e){authError.value=e.message}
}

function finishCarrierAuth(){
 authError.value=''
 try{
  const done=completeCarrierAuthForWork({
   authRecordId:pendingAuthStart.value.authRecordId,
   authSessionToken:certVerifyState.value.authSessionToken,
  })
  certVerifyState.value={...certVerifyState.value,...done}
  pendingAuthStart.value=null
  authStep.value=3
 }catch(e){authError.value=e.message}
}

function sign(){
 const next=advance(task.value,'sign',simulate.value)
 save(next)
 if(certVerifyState.value.authSessionToken){
  purgeAuthSession(certVerifyState.value.authSessionToken)
 }
 authForm.value={realName:'',idCard:'',mobile:''}
 notice.value='已向君子签发起签署，临时姓名与证件信息已从会话回收。'
 dismiss()
}
function query(){save(advance(task.value,'query','fail'));notice.value='已确认本次签署失败，可点击重新发起签署。'}
function finish(){
 if(task.value.phase!=='SIGNED')return
 const t=advance(task.value,'archive');save(t)
 const f=t.frozen
 emit('completed',{expertId:displayExpert.value.id,score:f.total,decision:f.decision,opinion:f.opinion,revision:f.revision})
 notice.value='签后文件已验签归档，计入本轮完成进度。'
}
function download(){
 if(!['ARCHIVED','NOSIGN_DONE'].includes(task.value.phase))return
 const blob=makeReviewPdf({round:active.value,expert:displayExpert.value,snapshot:task.value.frozen,archived:task.value.phase==='ARCHIVED',signatureRequired:isSignRequired.value})
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='个人评分表-V'+task.value.frozen.revision+'.pdf';a.click();setTimeout(()=>URL.revokeObjectURL(url),1250)
}
</script>

<style scoped>
/* 参照 cosl-oc-h5-sys-develop 范式 1（CHeader + #F7F8FA + CGroupTitle + coslBlue） */
.p07-view{--primary:#065798;--bar:#0067C0;--bg:#F7F8FA;--ink:#303133;--regular:#606266;--muted:#818694;--line:#EBEDF0;min-height:0;height:100dvh;overflow:auto;background:var(--bg);color:var(--ink);font:14px/1.5 "PingFang SC","Microsoft YaHei",-apple-system,sans-serif;overscroll-behavior:contain}
.p07-view *{box-sizing:border-box}
.p07-nav{position:sticky;top:0;z-index:10;height:46px;background:#fff;border-bottom:1px solid var(--line);display:grid;grid-template-columns:84px 1fr 84px;align-items:center;padding:0 12px}
.p07-nav-back{justify-self:start;border:0;background:transparent;color:#aaa;font-size:26px;line-height:1;padding:4px 8px;cursor:pointer}
.p07-nav-brand{justify-self:start;font-size:12px;font-weight:700;color:var(--primary);background:#e8f2fb;padding:3px 8px;border-radius:4px;white-space:nowrap}
.p07-nav-title{text-align:center;font-size:16px;font-weight:700;color:#333;white-space:nowrap}
.p07-nav-right{justify-self:end}
.p07-nav-action{border:0;background:transparent;color:var(--primary);font-size:13px;font-weight:500;cursor:pointer;padding:4px 6px}

.p07-main{width:min(100%,640px);margin:0 auto;padding:12px 12px 92px;display:flex;flex-direction:column;gap:10px}
.p07-card{background:#fff;border-radius:8px;padding:12px 14px;box-shadow:0 2px 8px rgba(0,0,0,.04)}
.p07-group-title{display:flex;align-items:center;min-height:28px;margin-bottom:8px;gap:8px}
.p07-bar{width:3px;height:16px;border-radius:2px;background:var(--bar);flex:none}
.p07-group-text{font-size:14px;font-weight:600;color:#303133;flex:1}
.p07-group-sub{font-size:12px;color:var(--muted)}
.p07-state-tag{font-size:12px;padding:2px 8px;border-radius:4px;border:1px solid #9ec5e6;background:#f0f7fd;color:var(--primary);font-weight:600;white-space:nowrap}
.p07-state-tag[data-state=FAILED]{border-color:#fbc4ca;background:#fff1ed;color:#E23E1D}
.p07-state-tag[data-state=ARCHIVED],.p07-state-tag[data-state=NOSIGN_DONE]{border-color:#b7ebbf;background:#f0faf2;color:#1D9B28}
.p07-title{margin:4px 0 8px;font-size:17px;font-weight:700;color:#1f2937;line-height:1.4}

.p07-info-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid #f0f0f0;font-size:13px}
.p07-k{color:var(--muted);flex:none}
.p07-v{color:#303133;text-align:right;font-weight:500}
.p07-inline-select{min-height:32px;padding:4px 8px;border:1px solid #dcdfe6;border-radius:4px;background:#fff;color:#303133;font:inherit;font-size:13px}

.p07-materials{list-style:none;margin:0;padding:0}
.p07-materials li{display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-top:1px solid #f0f0f0;gap:10px}
.p07-mat-name{display:flex;align-items:center;gap:6px;min-width:0;font-size:13px}
.p07-ver-pill{font-size:11px;padding:1px 6px;border-radius:3px;border:1px solid #d4e3f2;color:var(--primary);background:#f5f9fd}
.p07-link-btn{border:0;background:transparent;color:var(--primary);font:inherit;font-size:13px;font-weight:500;cursor:pointer;padding:2px 4px;white-space:nowrap}

.p07-total{color:var(--primary);white-space:nowrap}.p07-total strong{font-size:22px}.p07-total span{font-size:12px;color:var(--muted)}
.p07-field{border-top:1px solid #f0f0f0;padding:10px 0 4px}
.p07-field-row{display:flex;align-items:center;justify-content:space-between;gap:12px}
.p07-field label strong{display:block;font-size:14px;color:#303133}
.p07-field label small{display:block;font-size:12px;color:var(--muted)}
.p07-num{display:flex;align-items:center;gap:6px}
.p07-num input{width:96px;height:36px;text-align:right;padding:0 10px;border:1px solid #dcdfe6;border-radius:4px;font:inherit}
.p07-view textarea{width:100%;margin-top:4px;padding:8px 10px;border:1px solid #dcdfe6;border-radius:4px;font:inherit;resize:vertical;min-height:76px}
.p07-opinion fieldset{border:0;padding:0;margin:10px 0 0}
.p07-opinion legend{font-size:14px;font-weight:600;color:#303133;padding:0;margin-bottom:6px}
.p07-options{display:flex;gap:10px}
.p07-options label{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;height:38px;border:1px solid #dcdfe6;border-radius:4px;cursor:pointer;font-size:14px}
.p07-options label.selected{border-color:var(--primary);background:#f0f7fd;color:var(--primary);font-weight:600}
.p07-required,.p07-error{color:#E23E1D;font-size:12px;margin:4px 0 0}

.p07-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;list-style:none;padding:0;margin:6px 0 10px}
.p07-steps li{display:flex;align-items:center;gap:5px;padding:6px;border-radius:4px;border:1px solid #ebedf0;background:#fafafa;font-size:12px;color:var(--muted)}
.p07-steps li span{width:18px;height:18px;border-radius:50%;background:#e4e7ed;display:grid;place-items:center;font-size:11px;flex:none}
.p07-steps li.done{border-color:#b7ebbf;background:#f0faf2;color:#1D9B28}
.p07-steps li.done span{background:#1D9B28;color:#fff}

.p07-callout{padding:10px 12px;border-radius:6px;background:#f0f7fd;color:#065798;font-size:13px;margin-bottom:10px}
.p07-callout p{margin:4px 0 0;font-size:12px;color:var(--regular)}
.p07-callout[data-state=FAILED]{background:#fff1ed;color:#b62f14}
.p07-callout[data-state=ARCHIVED],.p07-callout[data-state=NOSIGN_DONE]{background:#f0faf2;color:#1D9B28}

.p07-btn-row{display:flex;gap:8px;flex-wrap:wrap}
.p07-actions{position:fixed;left:0;right:0;bottom:0;z-index:9;background:#fff;border-top:1px solid var(--line);padding:10px 12px 14px;display:flex;gap:10px;justify-content:center}
.p07-actions>.p07-button{max-width:300px}
.p07-button{flex:1;min-height:42px;border-radius:6px;border:1px solid #dcdfe6;background:#fff;color:#303133;font:inherit;font-size:14px;font-weight:600;padding:8px 12px;cursor:pointer}
.p07-primary{background:var(--primary);border-color:var(--primary);color:#fff}
.p07-correction{border-top:1px solid #f0f0f0;margin-top:10px;padding-top:6px;text-align:right}
.p07-toast{background:#ecf5ff;border-left:3px solid var(--primary);color:#065798;padding:8px 10px;border-radius:4px;font-size:13px}
.p07-muted{color:var(--muted);font-size:13px;margin:4px 0 0}

/* Vant 底部圆角弹层风格 */
.p07-dialog{width:min(100vw,540px);margin:auto auto 0;border:0;border-radius:16px 16px 0 0;padding:0;background:#fff;box-shadow:0 -4px 20px rgba(0,0,0,.14)}
.p07-dialog::backdrop{background:rgba(0,0,0,.55)}
.p07-dialog-body{padding:16px 16px 20px}
.p07-dialog-head{display:flex;align-items:center;justify-content:space-between;padding-bottom:10px;border-bottom:1px solid var(--line);margin-bottom:10px}
.p07-dialog-head h2{margin:0;font-size:16px;font-weight:600;color:#303133}
.p07-dialog-desc{font-size:13px;color:var(--regular);margin:0 0 12px;line-height:1.6}
.p07-dialog-actions{display:flex;gap:10px;margin-top:14px}
.p07-paper{border:1px solid #dcdfe6;border-radius:6px;padding:12px;background:#fafcff}
.p07-paper-banner{font-size:12px;font-weight:600;color:#B56F00;margin-bottom:4px}
.p07-paper h3{margin:0 0 4px;font-size:15px}
.p07-paper p{margin:2px 0;font-size:12px;color:var(--regular)}
.p07-paper dl{display:grid;grid-template-columns:1fr auto;gap:4px 12px;margin:8px 0;font-size:13px}
.p07-paper dt{color:var(--muted)}.p07-paper dd{margin:0;font-weight:600}
.p07-signature-box{margin-top:8px;padding:8px;border:1px dashed #9ec5e6;border-radius:4px;text-align:center;font-size:12px;color:var(--primary)}
.p07-sign-controls{margin-top:12px;padding-top:10px;border-top:1px solid var(--line);display:grid;gap:8px}
.p07-sign-controls select,.p07-auth-field input,.p07-auth-field select{width:100%;height:38px;border:1px solid #dcdfe6;border-radius:6px;padding:0 10px;font:inherit;background:#fff}
.p07-privacy-tip{background:#f5f7fa;border-radius:6px;padding:8px 10px;font-size:12px;color:var(--muted);margin-bottom:10px}
.p07-auth-form{display:grid;gap:10px}
.p07-auth-field label,.p07-field-label{display:block;font-size:13px;font-weight:600;color:#303133;margin-bottom:4px}
.p07-auth-badge.is-ok{background:#f0faf2;border:1px solid #b7ebbf;color:#1D9B28;border-radius:6px;padding:10px 12px;font-size:13px;font-weight:600}
.p07-std-box{margin-top:6px;background:#f7f9fc;border-radius:4px;padding:6px 8px}
.p07-std-text{margin:0;font-size:12px;line-height:1.5;color:#606266;white-space:pre-wrap}
.p07-std-text.is-clamped{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.p07-std-toggle{border:0;background:transparent;color:#0067C0;font-size:12px;padding:2px 0 0;cursor:pointer}
</style>
