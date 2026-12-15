<template>
 <div class="p07-view" ref="scroller">
  <!-- 对齐 cosl-oc-h5-sys-develop CHeader 白底导航栏 -->
  <header class="p07-nav">
   <button v-if="round" class="p07-nav-back" type="button" aria-label="返回项目" @click="$emit('close')">‹</button>
   <span v-else class="p07-nav-brand">海能 Work</span>
   <div class="p07-nav-title">专家评审任务（P07）</div>
   <div class="p07-nav-right">
    <button v-if="!round" type="button" class="p07-nav-action" @click="askReset">重置</button>
   </div>
  </header>

  <!-- 方案 A：顶部固定横向 3 步进度条（对齐 Vant van-steps） -->
  <nav class="p07-wizard-bar" aria-label="评审三步进度条">
   <ol class="p07-van-steps">
    <li v-for="st in wizardSteps" :key="st.step"
     :class="['p07-van-step', {
      'is-active': viewStep === st.step,
      'is-done': st.done,
      'is-locked': st.locked,
      'is-error': st.error
     }]"
     :data-step="st.step"
     @click="goStep(st.step)">
     <div class="p07-step-node">
      <span v-if="st.error">!</span>
      <span v-else-if="st.done">✓</span>
      <span v-else>{{st.step}}</span>
     </div>
     <div class="p07-step-label">{{st.label}}</div>
    </li>
   </ol>
  </nav>

  <main class="p07-main">
   <!-- 顶部演示场景切换器（仅独立 H5 演示时展示） -->
   <section v-if="!round" class="p07-card p07-scene-card">
    <div class="p07-info-row" style="border-top:0;padding:2px 0">
     <span class="p07-k">演示场景</span>
     <select v-model="scenario" class="p07-inline-select" aria-label="P07演示场景">
      <option v-for="opt in sceneOptions" :key="opt.value" :value="opt.value">{{opt.label}}</option>
     </select>
    </div>
   </section>

   <!-- 任务概要卡片 -->
   <section class="p07-card p07-overview" aria-labelledby="p07-title">
    <div class="p07-group-title">
     <span class="p07-bar"></span>
     <span class="p07-group-text">第 {{active.roundNo}} 轮评审 · {{isSignRequired?'个人评分表必签':'免签模式'}}</span>
     <span class="p07-state-tag" :data-state="task.phase">{{phaseLabel}}</span>
    </div>
    <h1 id="p07-title" class="p07-title">{{active.title}}</h1>
    <div class="p07-info-row">
     <span class="p07-k">关联业务 / 阶段</span>
     <span class="p07-v">{{active.bizType || '科研立项'}} · {{active.stageName || '立项评审'}}</span>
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
   </section>

   <!-- ==================== STEP 1：确认邀请与材料文档预览 ==================== -->
   <template v-if="viewStep===1">
    <section class="p07-card">
     <div class="p07-group-title">
      <span class="p07-bar"></span>
      <span class="p07-group-text">评审会基础信息</span>
      <span class="p07-group-sub">组织人：{{active.meeting?.organizer || '李建国'}}</span>
     </div>
     <div class="p07-info-row"><span class="p07-k">会议名称</span><span class="p07-v">{{active.meeting?.title || active.title + '评审会'}}</span></div>
     <div class="p07-info-row"><span class="p07-k">会议时间</span><span class="p07-v">{{active.meeting?.startAt || '2026-12-16 09:00:00'}} ~ {{(active.meeting?.endAt || '2026-12-16 10:30:00').slice(11,16)}}</span></div>
     <div class="p07-info-row"><span class="p07-k">会议地点</span><span class="p07-v">{{active.meeting?.roomNo || 'A-502'}}</span></div>
     <div class="p07-info-row"><span class="p07-k">评分表模板</span><span class="p07-v">{{active.sheet.name}} V{{active.sheet.versionNo}}</span></div>
     <div v-if="task.inviteState==='ACCEPTED'" class="p07-callout" data-state="ARCHIVED" style="margin-top:10px;margin-bottom:0">
      <strong>已接受评审邀请</strong>
      <p>答复时间：{{task.respondedAt || '已确认'}} · 您可随时回看会议信息与预览材料，并继续完成签到与评分。</p>
     </div>
    </section>

    <!-- 评审材料文档列表（拒邀后立即收回预览权限） -->
    <section v-if="active.materials?.length" class="p07-card" :class="{'p07-revoked-card': !canPreviewMaterial}">
     <div class="p07-group-title">
      <span class="p07-bar"></span>
      <span class="p07-group-text">本轮评审材料文档</span>
      <span class="p07-group-sub">{{canPreviewMaterial ? '仅本人授权预览' : '预览权限已收回'}}</span>
     </div>
     <div v-if="!canPreviewMaterial" class="p07-callout" data-state="INVITE_DECLINED">
      <strong>{{task.inviteState==='DECLINED' ? '您已拒绝邀请，材料文档预览权限已立即收回' : '邀请已过期，材料文档预览权限已关闭'}}</strong>
      <p>依据评审保密规范，仅「待确认」或「已接受」邀请的专家可在线预览本轮材料。</p>
     </div>
     <ul class="p07-materials">
      <li v-for="m in active.materials" :key="m.id" :class="{'is-revoked': !canPreviewMaterial}">
       <div class="p07-mat-name">
        <span class="p07-file-badge">{{m.fileType || 'PDF'}}</span>
        <strong>{{m.name}}</strong>
        <span class="p07-ver-pill">{{m.version}}</span>
       </div>
       <button v-if="canPreviewMaterial" type="button" class="p07-link-btn" @click="previewMaterial(m)">预览</button>
       <span v-else class="p07-revoked-tag">无预览权限</span>
      </li>
     </ul>
    </section>

    <!-- 拒邀 / 过期 固定下侧终态提示卡 -->
    <section v-if="task.inviteState==='DECLINED'" class="p07-card p07-terminal-banner is-declined" role="status">
     <div class="p07-terminal-title">您已拒绝参加</div>
     <p class="p07-terminal-desc">已拒绝本次评审会邀请，文档预览权限已收回，后续签到与评分步骤已锁定。</p>
     <div v-if="task.declineReason" class="p07-decline-reason">
      <span>拒绝原因：</span>{{task.declineReason}}
     </div>
    </section>

    <section v-else-if="task.inviteState==='EXPIRED'" class="p07-card p07-terminal-banner is-expired" role="status">
     <div class="p07-terminal-title">邀请已过期</div>
     <p class="p07-terminal-desc">本场评审会已开启签到，因您未在开签前接受邀请，当前邀请已自动过期，无法再接受或参与签到打分。</p>
    </section>

    <!-- Step 1 底部固定操作栏 -->
    <footer class="p07-actions">
     <template v-if="task.inviteState==='PENDING'">
      <button class="p07-button p07-danger-outline" type="button" @click="openDecline">拒绝邀请</button>
      <button class="p07-button p07-primary" type="button" @click="acceptInvitation">接受邀请</button>
     </template>
     <template v-else-if="task.inviteState==='ACCEPTED'">
      <button class="p07-button p07-primary" type="button" @click="goStep(task.checkedIn ? 3 : 2)">
       {{task.checkedIn ? '返回 Step 3：评分与签名' : '前往 Step 2：会议签到'}}
      </button>
     </template>
     <template v-else-if="task.inviteState==='DECLINED'">
      <div class="p07-sticky-status is-declined">您已拒绝参加</div>
     </template>
     <template v-else-if="task.inviteState==='EXPIRED'">
      <div class="p07-sticky-status is-expired">邀请已过期</div>
     </template>
    </footer>
   </template>

   <!-- ==================== STEP 2：会议签到 ==================== -->
   <template v-else-if="viewStep===2">
    <section class="p07-card">
     <div class="p07-group-title">
      <span class="p07-bar"></span>
      <span class="p07-group-text">评审会签到信息</span>
      <span class="p07-group-sub">JWT 身份防代签</span>
     </div>
     <div class="p07-info-row"><span class="p07-k">会议名称</span><span class="p07-v">{{active.meeting?.title || active.title + '评审会'}}</span></div>
     <div class="p07-info-row"><span class="p07-k">会议时间</span><span class="p07-v">{{active.meeting?.startAt || '2026-12-16 09:00:00'}}</span></div>
     <div class="p07-info-row"><span class="p07-k">会议室</span><span class="p07-v">{{active.meeting?.roomNo || 'A-502'}}</span></div>
     <div v-if="!round && !task.checkedIn" class="p07-info-row">
      <span class="p07-k">签到窗口模拟</span>
      <select v-model="task.checkInWindow" class="p07-inline-select" aria-label="签到窗口状态模拟">
       <option value="OPEN">签到进行中（可签）</option>
       <option value="NOT_STARTED">尚未开启签到</option>
       <option value="CLOSED">签到已结束</option>
      </select>
     </div>
    </section>

    <section class="p07-card p07-checkin-hero">
     <template v-if="task.checkedIn">
      <div class="p07-hero-icon is-signed">✓</div>
      <div class="p07-hero-title">已完成会议签到</div>
      <p class="p07-hero-desc">您已成功完成本场评审会签到，可进入 Step 3 填报个人评分与手写签名。</p>
      <div class="p07-voucher">
       <div class="p07-v-row"><span>签到专家</span><strong>{{displayExpert?.name}}</strong></div>
       <div class="p07-v-row"><span>签到时间</span><strong class="mono">{{task.checkedInAt}}</strong></div>
       <div class="p07-v-row"><span>签到凭证</span><strong class="mono">{{task.attendanceId}}</strong></div>
      </div>
     </template>
     <template v-else-if="task.checkInWindow==='OPEN'">
      <div class="p07-hero-icon is-ready">✓</div>
      <div class="p07-hero-title">签到窗口已开启</div>
      <p class="p07-hero-desc">请确认本人到场参会后点击下方【一键签到】，签到后将自动解锁 Step 3 评分与手写签名。</p>
     </template>
     <template v-else-if="task.checkInWindow==='NOT_STARTED'">
      <div class="p07-hero-icon is-closed">⏳</div>
      <div class="p07-hero-title">本场签到尚未开启</div>
      <p class="p07-hero-desc">请等待评审组织人在 Web 端点击【发起签到】后再试。</p>
     </template>
     <template v-else>
      <div class="p07-hero-icon is-closed">⏹</div>
      <div class="p07-hero-title">签到已结束，无法再签</div>
      <p class="p07-hero-desc">本场会议签到窗口已关闭；如有疑问请联系评审组织人。</p>
     </template>
    </section>

    <footer class="p07-actions">
     <button v-if="task.checkedIn" class="p07-button p07-primary" type="button" @click="goStep(3)">进入 Step 3：评分与签名</button>
     <button v-else-if="task.checkInWindow==='OPEN'" class="p07-button p07-primary p07-big-btn" type="button" @click="submitCheckIn">一键签到</button>
     <button v-else class="p07-button p07-disabled-btn" type="button" disabled>{{task.checkInWindow==='NOT_STARTED' ? '签到尚未开启' : '签到已结束'}}</button>
    </footer>
   </template>

   <!-- ==================== STEP 3：评分填报、PDF 预览与客户手写签名 ==================== -->
   <template v-else>
    <!-- 快捷回看入口提示 -->
    <div class="p07-quick-hint">
     <span>打分过程中可随时点击顶部 <strong>1. 确认邀请</strong> 回看会议信息与评审材料。</span>
     <button type="button" class="p07-link-btn" @click="goStep(1)">查看材料</button>
    </div>

    <!-- 等待开评态 -->
    <section v-if="!task.scoringOpened" class="p07-card p07-post">
     <div class="p07-group-title"><span class="p07-bar"></span><span class="p07-group-text">已签到 · 等待组织人开评</span></div>
     <p class="p07-muted">您已完成会议签到，请等待评审组织人在 Web 端核对签到名单并点击【发起打分】。</p>
    </section>

    <!-- 分项评分表单（DRAFT） -->
    <form v-else-if="displayExpert && task.phase==='DRAFT'" class="p07-form" @submit.prevent="askSubmit" novalidate>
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

    <!-- 提交后：PDF 预览 + 客户内部手写签名（CUserSignSingle / /sys/userSignature）+ 留档 -->
    <section v-else-if="displayExpert && task.frozen" class="p07-card p07-post">
     <div class="p07-group-title">
      <span class="p07-bar"></span>
      <span class="p07-group-text">本人评分表 V{{task.frozen.revision}}</span>
      <div class="p07-total"><strong>{{task.frozen.total}}</strong><span> / {{task.frozen.max}} 分</span></div>
     </div>
     <ol class="p07-sub-steps" aria-label="评分与签名子进度">
      <li class="done"><span>1</span>已提交评分</li>
      <li :class="{done:task.phase!=='PREPARING'}"><span>2</span>{{isSignRequired?'预览并手写签名':'PDF已就绪'}}</li>
      <li :class="{done:task.phase==='EMBEDDING'||task.phase==='ARCHIVED'||task.phase==='NOSIGN_DONE'}"><span>3</span>{{isSignRequired?'嵌入PDF留档':'任务完成'}}</li>
     </ol>
     <div class="p07-callout" :data-state="task.phase" aria-live="polite">
      <strong>{{phaseLabel}}</strong>
      <p>{{statusCopy}}</p>
      <small v-if="task.signedAt" style="display:block;margin-top:4px">签名提交时间：{{task.signedAt}} · 文件版本 V{{task.frozen.revision}}</small>
      <small v-if="task.archivedAttachmentId" style="display:block;margin-top:2px">留档附件（sys_attachments）：{{task.archivedAttachmentId}}</small>
     </div>

     <!-- 已选手写签名缩略回显 -->
     <div v-if="task.selectedSignature && isSignRequired" class="p07-chosen-sig">
      <span class="p07-chosen-sig-label">已选用本人手写签名：{{task.selectedSignature.signatureName}}</span>
      <img v-if="resolvedSelectedSigData" :src="resolvedSelectedSigData" alt="已选手写签名" class="p07-chosen-sig-img">
     </div>

     <div v-if="task.correction" class="p07-callout" data-state="INVITE_DECLINED" aria-live="polite">
      <strong>更正待处理</strong>
      <p>更正申请已提交，等待组织人在 P06 审批。批准后将作废本人旧版 PDF 留档并退回重填重签。</p>
      <small>{{task.correction.reason}}</small>
     </div>
     <div v-else-if="task.phase==='PREPARING'" class="p07-btn-row">
      <button class="p07-button p07-primary" type="button" @click="finishPdf">刷新 PDF 生成状态</button>
     </div>
     <div v-else-if="task.phase==='NOSIGN_DONE'" class="p07-btn-row">
      <button class="p07-button" type="button" @click="open('preview')">预览个人 PDF</button>
      <button class="p07-button p07-primary" type="button" @click="download">下载个人 PDF</button>
     </div>
     <div v-else-if="task.phase==='READY'" class="p07-btn-row">
      <button class="p07-button" type="button" @click="open('preview')">预览未签 PDF</button>
      <button class="p07-button p07-primary" type="button" @click="openHandSignSheet">选择手写签名并提交</button>
     </div>
     <div v-else-if="task.phase==='EMBEDDING'" class="p07-btn-row">
      <button class="p07-button" type="button" @click="open('preview')">预览评分表</button>
      <button class="p07-button p07-primary" type="button" @click="finishArchive">刷新留档状态</button>
     </div>
     <div v-else class="p07-btn-row">
      <button class="p07-button" type="button" @click="open('preview')">查看已留档评分表</button>
      <button class="p07-button p07-primary" type="button" @click="download">下载签后 PDF</button>
     </div>

     <div v-if="mayCorrect" class="p07-correction">
      <button type="button" class="p07-link-btn" @click="openCorrection">申请更正</button>
     </div>
    </section>
   </template>

   <p v-if="notice" class="p07-toast" role="status">{{notice}}</p>
  </main>

  <!-- 底部圆角弹层（对齐 Vant van-popup position="bottom" round） -->
  <dialog ref="modal" class="p07-dialog">
   <!-- 1. 拒绝邀请弹窗（拒绝原因必填） -->
   <article v-if="dialogKind==='decline'" class="p07-dialog-body">
    <div class="p07-dialog-head"><h2>拒绝评审邀请</h2><button class="p07-link-btn" type="button" @click="dismiss">取消</button></div>
    <p class="p07-dialog-desc">拒绝邀请后将<strong>立即收回本轮评审材料文档预览权限</strong>，且不可再参与本场签到与评分。</p>
    <label for="p07-decline-reason" class="p07-field-label">拒绝原因<span class="p07-required"> *</span></label>
    <textarea id="p07-decline-reason" v-model.trim="declineReasonInput" maxlength="500" rows="3" placeholder="请填写无法参会的具体原因（必填）" @input="declineError=''"></textarea>
    <p v-if="declineError" class="p07-error">{{declineError}}</p>
    <div class="p07-dialog-actions">
     <button class="p07-button" type="button" @click="dismiss">返回</button>
     <button class="p07-button p07-danger-btn" type="button" @click="confirmDecline">确认拒绝邀请</button>
    </div>
   </article>

   <!-- 2. 材料文档在线预览弹窗（预留测试预览接口 Mock） -->
   <article v-else-if="dialogKind==='material' && activeMaterialPreview" class="p07-dialog-body">
    <div class="p07-dialog-head">
     <h2>{{activeMaterialPreview.materialName}}</h2>
     <button class="p07-link-btn" type="button" @click="dismiss">关闭</button>
    </div>
    <div class="p07-doc-preview">
     <div class="p07-doc-meta">
      <span class="p07-ver-pill">{{activeMaterialPreview.fileType || 'PDF'}} 预览测试态</span>
      <span>共 {{activeMaterialPreview.pages || 10}} 页</span>
      <code class="p07-preview-url">{{activeMaterialPreview.previewUrl}}</code>
     </div>
     <div class="p07-doc-page">
      <h3>{{activeMaterialPreview.materialName}}</h3>
      <p>{{activeMaterialPreview.summary}}</p>
      <ul v-if="activeMaterialPreview.highlights?.length">
       <li v-for="(h,idx) in activeMaterialPreview.highlights" :key="idx">{{h}}</li>
      </ul>
      <div class="p07-doc-watermark">COSL 评审材料仅限本人在线预览 · 禁止外传</div>
     </div>
    </div>
    <div class="p07-dialog-actions">
     <button class="p07-button p07-primary" type="button" @click="dismiss">关闭预览</button>
    </div>
   </article>

   <!-- 3. 确认提交评分弹窗 -->
   <article v-else-if="dialogKind==='submit'" class="p07-dialog-body">
    <div class="p07-dialog-head"><h2>确认提交评分</h2><button class="p07-link-btn" type="button" @click="dismiss">关闭</button></div>
    <p class="p07-dialog-desc">本表总分 <strong>{{count.total}} / {{count.max}} 分</strong>，个人结论为「{{decisionLabel(form.decision)}}」。提交后内容即冻结，后台将生成个人评分 PDF。</p>
    <div class="p07-dialog-actions"><button class="p07-button" type="button" @click="dismiss">返回修改</button><button class="p07-button p07-primary" type="button" @click="submit">确认提交</button></div>
   </article>

   <!-- 4. 重置确认弹窗 -->
   <article v-else-if="dialogKind==='reset'" class="p07-dialog-body">
    <div class="p07-dialog-head"><h2>重置当前任务</h2><button class="p07-link-btn" type="button" @click="dismiss">取消</button></div>
    <p class="p07-dialog-desc">将清空本地临时草稿与当前演示进度。</p>
    <div class="p07-dialog-actions"><button class="p07-button" type="button" @click="dismiss">取消</button><button class="p07-button p07-primary" type="button" @click="reset">确认</button></div>
   </article>

   <!-- 5. 申请更正弹窗 -->
   <article v-else-if="dialogKind==='correction'" class="p07-dialog-body">
    <div class="p07-dialog-head"><h2>申请更正</h2><button class="p07-link-btn" type="button" @click="dismiss">关闭</button></div>
    <p class="p07-dialog-desc">提交后至出结论前均须经组织人在 P06 审批；批准后将作废本人旧版 V{{task.frozen.revision}} PDF 留档并退回重填重签。</p>
    <label for="p07-correction" class="p07-field-label">更正原因<span class="p07-required"> *</span></label>
    <textarea id="p07-correction" v-model.trim="correctionReason" maxlength="2000" rows="4" placeholder="请说明需要更正的内容"></textarea>
    <div class="p07-dialog-actions"><button class="p07-button" type="button" @click="dismiss">取消</button><button class="p07-button p07-primary" type="button" :disabled="!correctionReason" @click="submitCorrection">提交更正申请</button></div>
   </article>

   <!-- 6. 个人未签/签后 PDF 页内预览弹窗（绕过 axios.js 强下载拦截） -->
   <article v-else-if="dialogKind==='preview' && task.frozen" class="p07-dialog-body">
    <div class="p07-dialog-head"><h2>本人评分表 PDF 预览</h2><button class="p07-link-btn" type="button" @click="dismiss">关闭</button></div>
    <div class="p07-paper">
     <div class="p07-paper-banner">{{!isSignRequired?'免签个人评分表':isSignedDone?'已嵌入本人手写签名（留档件）':'待签名个人评分表（页内预览 · 绕过强下载）'}}</div>
     <h3>个人评分表 V{{task.frozen.revision}}</h3>
     <p>{{active.title}} · 第 {{active.roundNo}} 轮 · {{displayExpert.name}}</p>
     <p>{{task.frozen.sheetName}} · 模板 V{{task.frozen.sheetVersion}}</p>
     <dl>
      <template v-for="d in task.frozen.dimensions" :key="d.code"><dt>{{d.label}}</dt><dd>{{task.frozen.scores[d.code]}} / {{d.maxScore}} 分</dd></template>
      <dt>总分</dt><dd>{{task.frozen.total}} / {{task.frozen.max}} 分</dd>
      <dt>个人结论</dt><dd>{{decisionLabel(task.frozen.decision)}}</dd>
     </dl>
     <p class="p07-paper-opinion"><strong>评审意见：</strong>{{task.frozen.opinion}}</p>
     <div v-if="isSignRequired" class="p07-signature-box">
      <template v-if="isSignedDone && resolvedSelectedSigData">
       <div class="p07-sig-embed-caption">专家手写签名（已嵌入固定签名栏）</div>
       <img :src="resolvedSelectedSigData" alt="嵌入签名" class="p07-sig-embed-img">
      </template>
      <span v-else>专家手写签名栏（待选择个人手写签名后由后台嵌入）</span>
     </div>
    </div>
    <div class="p07-dialog-actions">
     <button v-if="task.phase==='ARCHIVED'||task.phase==='NOSIGN_DONE'" class="p07-button p07-primary" type="button" @click="download">下载 PDF</button>
     <button v-else-if="task.phase==='READY'" class="p07-button p07-primary" type="button" @click="openHandSignSheet">选择手写签名并提交</button>
     <button v-else class="p07-button" type="button" @click="dismiss">关闭</button>
    </div>
   </article>

   <!-- 7. 客户内部手写签名选择 / 新增画板弹窗（对齐 CUserSignSingle / /sys/userSignature） -->
   <article v-else-if="dialogKind==='handSign'" class="p07-dialog-body">
    <div class="p07-dialog-head">
     <h2>选择个人手写签名（CUserSignSingle）</h2>
     <button class="p07-link-btn" type="button" @click="dismiss">关闭</button>
    </div>
    <p class="p07-dialog-desc">复用平台个人签名库（<code>/sys/userSignature</code>）：勾选已有手写签名或现场新增签名后点击【确认提交】，后台将自动嵌入 PDF 并留档。</p>

    <!-- 已有个人手写签名列表 -->
    <div class="p07-sig-grid">
     <button v-for="sig in userSignatures" :key="sig.id" type="button"
      :class="['p07-sig-card', { 'is-selected': pickedSigId === sig.id }]"
      @click="pickedSigId = sig.id">
      <div class="p07-sig-preview">
       <img :src="sig.signatureData" :alt="sig.signatureName">
      </div>
      <div class="p07-sig-foot">
       <span class="p07-sig-name">{{sig.signatureName}}</span>
       <span v-if="pickedSigId === sig.id" class="p07-sig-checked">✓ 已选</span>
       <span v-else-if="sig.isDefaultSignature===1" class="p07-sig-default">默认</span>
      </div>
     </button>

     <button type="button" class="p07-sig-add-btn" @click="toggleDrawPad">
      <span class="p07-sig-plus">{{showDrawPad ? '×' : '+'}}</span>
      <span>{{showDrawPad ? '收起画板' : '新增签名'}}</span>
     </button>
    </div>

    <!-- HTML5 Canvas 手写画板 -->
    <div v-if="showDrawPad" class="p07-pad-box">
     <div class="p07-pad-bar">
      <strong>手写签名画板</strong>
      <div class="p07-pad-tools">
       <label class="p07-pen-opt">粗细
        <select v-model.number="penWidth" aria-label="画笔粗细">
         <option :value="2">细</option>
         <option :value="3">中</option>
         <option :value="5">粗</option>
        </select>
       </label>
       <button type="button" class="p07-link-btn" @click="clearCanvas">清空重写</button>
      </div>
     </div>
     <canvas ref="padCanvas" class="p07-canvas" width="460" height="150"
      @pointerdown="startDraw" @pointermove="moveDraw" @pointerup="endDraw" @pointerleave="endDraw"></canvas>
     <div class="p07-pad-actions">
      <span class="p07-muted">{{hasStrokes ? '已书写，点击保存将自动存入个人签名库并选中' : '请在上方白色区域手写您的姓名'}}</span>
      <button type="button" class="p07-button p07-primary p07-sm-btn" @click="saveNewSignature">保存至签名库</button>
     </div>
    </div>

    <p v-if="handSignError" class="p07-error">{{handSignError}}</p>
    <div class="p07-dialog-actions">
     <button class="p07-button" type="button" @click="dismiss">取消</button>
     <button class="p07-button p07-primary" type="button" :disabled="!pickedSigId" @click="confirmHandSign">确认提交</button>
    </div>
   </article>
  </dialog>
 </div>
</template>

<script setup>
import {computed,nextTick,onMounted,ref,watch} from 'vue'
import {advance,buildSceneTask,demoRound,freeze,phases,sceneOptions,totals,validate} from '../p07-review'
import {makeReviewPdf} from '../p07-pdf'
import {reviewInvitationApi,sysUserSignatureApi} from '../api/owpApi'

const props=defineProps({round:{type:Object,default:null}})
const emit=defineEmits(['close','completed','correction','openCheckIn'])

const query=new URLSearchParams(window.location.search)
const validScenes=new Set(sceneOptions.map(s=>s.value))
const initScene=query.get('scene')
const scenario=ref(validScenes.has(initScene)?initScene:'invite_pending')

const active=computed(()=>props.round||demoRound)
const activeSheet=computed(()=>!props.round&&scenario.value==='defer_sign'?{...active.value.sheet,conclusionMode:'PASS_FAIL_DEFER'}:active.value.sheet)
const isSignRequired=computed(()=>props.round?props.round.signatureRequired:scenario.value!=='scoring_nosign')
const decisionLabel=v=>({PASS:'通过',FAIL:'不通过',DEFER:'暂缓'}[v]||'—')

const expandedStd=ref({})
function toggleStd(code){expandedStd.value={...expandedStd.value,[code]:!expandedStd.value[code]}}

const expertId=ref(null),modal=ref(),scroller=ref()
const task=ref(buildSceneTask(scenario.value,demoRound))
const form=ref({scores:{},opinion:'',decision:''})
const errors=ref({}),notice=ref(''),dialogKind=ref('')
const viewStep=ref(1)
const memory=new Map()

// Step 1 材料预览 & 拒绝原因
const activeMaterialPreview=ref(null)
const declineReasonInput=ref('')
const declineError=ref('')

// Step 3 更正 & 客户内部手写签名 (CUserSignSingle / /sys/userSignature)
const correctionReason=ref('')
const userSignatures=ref([])
const pickedSigId=ref(null)
const showDrawPad=ref(false)
const padCanvas=ref(null)
const penWidth=ref(3)
const hasStrokes=ref(false)
const handSignError=ref('')
let drawing=false

const expert=computed(()=>active.value.experts.find(e=>String(e.id)===String(expertId.value)))
const displayExpert=computed(()=>expert.value||active.value.experts[0]||{id:203,name:'周宁'})

const canPreviewMaterial=computed(()=>['PENDING','ACCEPTED'].includes(task.value.inviteState))
const maxUnlockedStep=computed(()=>{
 if(task.value.inviteState!=='ACCEPTED')return 1
 if(!task.value.checkedIn)return 2
 return 3
})

const wizardSteps=computed(()=>{
 const inv=task.value.inviteState
 const checked=task.value.checkedIn
 const step3Done=['NOSIGN_DONE','EMBEDDING','ARCHIVED'].includes(task.value.phase)
 return [
  {
   step:1,
   label:'1. 确认邀请',
   done:inv==='ACCEPTED',
   locked:false,
   error:inv==='DECLINED'||inv==='EXPIRED',
  },
  {
   step:2,
   label:'2. 会议签到',
   done:checked,
   locked:maxUnlockedStep.value<2,
   error:false,
  },
  {
   step:3,
   label:'3. 评分签名',
   done:step3Done,
   locked:maxUnlockedStep.value<3,
   error:false,
  },
 ]
})

const taskKey=computed(()=>{
 const a=active.value
 return 'cosl-owp-v15-p07:'+JSON.stringify([a.id??a.roundId??a.title,a.roundNo,a.sheet.name,a.sheet.versionNo,expertId.value,props.round?'embedded':scenario.value])
})
const snapshot=v=>JSON.parse(JSON.stringify(v))
const mayCorrect=computed(()=>!!task.value.frozen&&!task.value.correction&&!props.round?.result)
const phaseLabel=computed(()=>task.value.correction?'更正待处理':phases[task.value.phase]||'进行中')
const isSignedDone=computed(()=>['EMBEDDING','ARCHIVED'].includes(task.value.phase))
const count=computed(()=>totals(active.value.sheet,form.value.scores))
const filled=computed(()=>active.value.sheet.dimensions.filter(d=>form.value.scores[d.code]!=null&&form.value.scores[d.code]!=='').length)

const resolvedSelectedSigData=computed(()=>{
 if(!task.value.selectedSignature)return ''
 if(task.value.selectedSignature.signatureData)return task.value.selectedSignature.signatureData
 const hit=userSignatures.value.find(s=>s.id===task.value.selectedSignature.id)||userSignatures.value[0]
 return hit?.signatureData||''
})

const statusCopy=computed(()=>({
 PREPARING:'个人评分 PDF 正在后台生成中，未就绪前不可手写签名或计完成。',
 NOSIGN_DONE:'本轮为免签模式，个人评分 PDF 已就绪并完成本次评分任务（无需签名）。',
 READY:'个人未签评分 PDF 已就绪，请先预览确认内容，再通过个人手写签名库选择或新增签名提交。',
 EMBEDDING:'已完成打分！后台正在将所选手写签名嵌入 PDF 固定签名栏并留档至 sys_attachments（偶发失败由 @ScheduledTask 定时任务自动重试，无需重签）。',
 ARCHIVED:'签后个人评分表已嵌入本人手写签名并留档至 sys_attachments，本次评审任务已全部完成。',
})[task.value.phase]||'')

async function loadUserSignatures(){
 try{
  const list=await sysUserSignatureApi.list({orderBys:'createDate descending',userId:displayExpert.value?.id||203})
  userSignatures.value=Array.isArray(list)?list:[]
  if(userSignatures.value.length&&!userSignatures.value.some(s=>s.id===pickedSigId.value)){
   const def=userSignatures.value.find(s=>s.isDefaultSignature===1)||userSignatures.value[0]
   pickedSigId.value=def?.id??null
  }
 }catch(e){
  userSignatures.value=[]
 }
}

function readTask(){
 const k=taskKey.value
 let data=memory.get(k)
 if(!props.round){try{data=JSON.parse(localStorage.getItem(k))||data}catch{}}
 if(!data){
  const effectiveScene=props.round?(props.round.signatureRequired?'scoring_sign':'scoring_nosign'):scenario.value
  data=buildSceneTask(effectiveScene,active.value)
 }
 task.value=snapshot(data)
 form.value=snapshot(data.form||{scores:{},opinion:'',decision:''})
 errors.value={};notice.value=''
 viewStep.value=maxUnlockedStep.value
 if(modal.value?.open)modal.value.close()
 dialogKind.value=''
}

function save(data){
 task.value=data
 const copy=snapshot(data)
 memory.set(taskKey.value,copy)
 if(!props.round){try{localStorage.setItem(taskKey.value,JSON.stringify(copy))}catch{}}
}

watch([()=>active.value.id??active.value.roundId??active.value.title,()=>active.value.roundNo,()=>active.value.experts.map(e=>String(e.id)).join(',')],(next,old)=>{
 if(!old||next[0]!==old[0]||next[1]!==old[1]||!expert.value)expertId.value=active.value.experts[0]?.id??null
},{immediate:true})
watch(taskKey,readTask,{immediate:true})
onMounted(loadUserSignatures)

function goStep(step){
 if(step>maxUnlockedStep.value){
  if(task.value.inviteState==='DECLINED'){
   notice.value='您已拒绝参加本次评审，后续步骤已锁定。'
  }else if(task.value.inviteState==='EXPIRED'){
   notice.value='当前邀请已过期，无法进入后续步骤。'
  }else if(step===2){
   notice.value='请先在 Step 1 确认接受评审邀请后再进入会议签到。'
  }else{
   notice.value='请先完成 Step 2 会议签到后再进入评分与签名。'
  }
  return
 }
 viewStep.value=step
 scroller.value?.scrollTo(0,0)
}

async function open(kind){dialogKind.value=kind;await nextTick();if(!modal.value?.open)modal.value?.showModal()}
function dismiss(){modal.value?.close();dialogKind.value=''}
function askReset(){open('reset')}
function reset(){memory.delete(taskKey.value);try{localStorage.removeItem(taskKey.value)}catch{}dismiss();readTask()}

// Step 1 操作
async function previewMaterial(m){
 if(!canPreviewMaterial.value){
  notice.value='当前无评审材料预览权限。'
  return
 }
 try{
  const res=await reviewInvitationApi.previewMaterial(active.value.invitationId||180000000009001,m.id)
  activeMaterialPreview.value={...res,summary:res.summary||m.summary}
  await open('material')
 }catch(e){
  notice.value=e.message||'材料预览接口调用失败'
 }
}

function acceptInvitation(){
 const next=advance(task.value,'acceptInvite')
 save(next)
 viewStep.value=2
 notice.value='已接受邀请，已为您解锁 Step 2 会议签到。'
 scroller.value?.scrollTo(0,0)
}

function openDecline(){
 declineReasonInput.value=''
 declineError.value=''
 open('decline')
}

function confirmDecline(){
 if(!declineReasonInput.value.trim()){
  declineError.value='请填写拒绝原因（必填）'
  return
 }
 const next=advance(task.value,'declineInvite',declineReasonInput.value)
 save(next)
 dismiss()
 notice.value='已拒绝邀请，评审材料预览权限已立即收回。'
}

// Step 2 操作
function submitCheckIn(){
 try{
  const next=advance(task.value,'checkIn')
  save(next)
  viewStep.value=3
  notice.value='签到成功！已为您解锁 Step 3 评分与手写签名。'
  scroller.value?.scrollTo(0,0)
 }catch(e){
  notice.value=e.message||'当前不可签到'
 }
}

// Step 3 评分操作
function clear(k){if(errors.value[k])delete errors.value[k]}
function saveDraft(){if(task.value.phase!=='DRAFT')return;save({...task.value,form:snapshot(form.value)});notice.value='评分草稿已保存。'}
function askSubmit(){
 errors.value=validate(activeSheet.value,form.value)
 if(Object.keys(errors.value).length){notice.value='请补齐评分、评审意见和个人结论。';nextTick(()=>scroller.value?.querySelector('[aria-invalid=true]')?.focus());return}
 open('submit')
}
function submit(){
 save(freeze(activeSheet.value,task.value,form.value))
 notice.value='评分已冻结，后台正在准备个人未签 PDF。'
 dismiss()
 scroller.value?.scrollTo(0,0)
}
function finishPdf(){
 const t=advance(task.value,'pdfReady',isSignRequired.value)
 save(t)
 if(!isSignRequired.value){
  const f=t.frozen
  emit('completed',{expertId:displayExpert.value.id,score:f.total,decision:f.decision,opinion:f.opinion,revision:f.revision})
  notice.value='个人 PDF 已就绪（免签模式已完成）。'
 }else{
  notice.value='个人未签 PDF 已就绪，请预览确认后选择手写签名提交。'
 }
}

// Step 3 客户内部手写签名弹窗（CUserSignSingle / /sys/userSignature）
async function openHandSignSheet(){
 handSignError.value=''
 showDrawPad.value=false
 hasStrokes.value=false
 await loadUserSignatures()
 await open('handSign')
}

async function toggleDrawPad(){
 showDrawPad.value=!showDrawPad.value
 hasStrokes.value=false
 handSignError.value=''
 if(showDrawPad.value){
  await nextTick()
  clearCanvas()
 }
}

function getCanvasPoint(e){
 const c=padCanvas.value
 const rect=c.getBoundingClientRect()
 const scaleX=c.width/rect.width
 const scaleY=c.height/rect.height
 return {x:(e.clientX-rect.left)*scaleX,y:(e.clientY-rect.top)*scaleY}
}

function startDraw(e){
 const c=padCanvas.value
 if(!c)return
 drawing=true
 const ctx=c.getContext('2d')
 const pt=getCanvasPoint(e)
 ctx.strokeStyle='#18222c'
 ctx.lineWidth=penWidth.value
 ctx.lineCap='round'
 ctx.lineJoin='round'
 ctx.beginPath()
 ctx.moveTo(pt.x,pt.y)
 ctx.lineTo(pt.x+0.5,pt.y+0.5)
 ctx.stroke()
 hasStrokes.value=true
}

function moveDraw(e){
 if(!drawing||!padCanvas.value)return
 const ctx=padCanvas.value.getContext('2d')
 const pt=getCanvasPoint(e)
 ctx.lineTo(pt.x,pt.y)
 ctx.stroke()
}

function endDraw(){drawing=false}

function clearCanvas(){
 const c=padCanvas.value
 if(!c)return
 const ctx=c.getContext('2d')
 ctx.clearRect(0,0,c.width,c.height)
 hasStrokes.value=false
}

async function saveNewSignature(){
 handSignError.value=''
 if(!hasStrokes.value||!padCanvas.value){
  handSignError.value='请先在手写画板区域书写您的签名'
  return
 }
 try{
  const base64=padCanvas.value.toDataURL('image/png')
  const created=await sysUserSignatureApi.insert({
   userId:displayExpert.value?.id||203,
   signatureName:`${displayExpert.value?.name||'专家'}（现场手写）`,
   signatureData:base64,
   isDefaultSignature:0,
  })
  await loadUserSignatures()
  pickedSigId.value=created.id
  showDrawPad.value=false
  notice.value='已保存新签名至个人签名库并自动选中。'
 }catch(e){
  handSignError.value=e.message||'保存手写签名失败'
 }
}

function confirmHandSign(){
 handSignError.value=''
 const picked=userSignatures.value.find(s=>s.id===pickedSigId.value)
 if(!picked){
  handSignError.value='请先选择或新增一个手写签名'
  return
 }
 const next=advance(task.value,'submitHandSign',picked)
 save(next)
 const f=next.frozen
 emit('completed',{expertId:displayExpert.value.id,score:f.total,decision:f.decision,opinion:f.opinion,revision:f.revision})
 notice.value='手写签名已提交，已完成打分！后台正在将签名嵌入 PDF 并留档。'
 dismiss()
}

function finishArchive(){
 if(task.value.phase!=='EMBEDDING')return
 const t=advance(task.value,'archiveReady')
 save(t)
 notice.value='后台已完成签名图片嵌入 PDF 并留档至 sys_attachments。'
}

// 更正申请与下载
function openCorrection(){if(mayCorrect.value){correctionReason.value='';open('correction')}}
function submitCorrection(){
 if(!mayCorrect.value||!correctionReason.value)return
 const data={expertId:displayExpert.value.id,revision:task.value.frozen.revision,reason:correctionReason.value}
 save(advance(task.value,'correct',data.reason))
 dismiss()
 emit('correction',data)
}

function download(){
 if(!['ARCHIVED','NOSIGN_DONE'].includes(task.value.phase))return
 const blob=makeReviewPdf({round:active.value,expert:displayExpert.value,snapshot:task.value.frozen,archived:task.value.phase==='ARCHIVED',signatureRequired:isSignRequired.value})
 const url=URL.createObjectURL(blob),a=document.createElement('a')
 a.href=url;a.download='个人评分表-V'+task.value.frozen.revision+'.pdf';a.click()
 setTimeout(()=>URL.revokeObjectURL(url),1250)
}
</script>

<style scoped>
/* 参照 cosl-oc-h5-sys-develop 范式 1（CHeader + #F7F8FA + CGroupTitle + coslBlue）与方案 A 顶部 van-steps */
.p07-view{--primary:#065798;--bar:#0067C0;--bg:#F7F8FA;--ink:#303133;--regular:#606266;--muted:#818694;--line:#EBEDF0;min-height:0;height:100dvh;overflow:auto;background:var(--bg);color:var(--ink);font:14px/1.5 "PingFang SC","Microsoft YaHei",-apple-system,sans-serif;overscroll-behavior:contain}
.p07-view *{box-sizing:border-box}
.p07-nav{position:sticky;top:0;z-index:12;height:46px;background:#fff;border-bottom:1px solid var(--line);display:grid;grid-template-columns:84px 1fr 84px;align-items:center;padding:0 12px}
.p07-nav-back{justify-self:start;border:0;background:transparent;color:#aaa;font-size:26px;line-height:1;padding:4px 8px;cursor:pointer}
.p07-nav-brand{justify-self:start;font-size:12px;font-weight:700;color:var(--primary);background:#e8f2fb;padding:3px 8px;border-radius:4px;white-space:nowrap}
.p07-nav-title{text-align:center;font-size:15px;font-weight:700;color:#333;white-space:nowrap}
.p07-nav-right{justify-self:end}
.p07-nav-action{border:0;background:transparent;color:var(--primary);font-size:13px;font-weight:500;cursor:pointer;padding:4px 6px}

/* 方案 A：顶部固定横向 3 步进度条（van-steps 视觉） */
.p07-wizard-bar{position:sticky;top:46px;z-index:11;background:#fff;border-bottom:1px solid var(--line);padding:10px 12px}
.p07-van-steps{width:min(100%,640px);margin:0 auto;padding:0;list-style:none;display:grid;grid-template-columns:repeat(3,1fr);position:relative}
.p07-van-step{display:flex;flex-direction:column;align-items:center;gap:5px;position:relative;cursor:pointer;user-select:none}
.p07-van-step::after{content:'';position:absolute;top:12px;left:50%;width:100%;height:2px;background:#dcdfe6;z-index:0}
.p07-van-step:last-child::after{display:none}
.p07-van-step.is-done::after{background:#1D9B28}
.p07-step-node{position:relative;z-index:1;width:24px;height:24px;border-radius:50%;background:#e4e7ed;color:#909399;font-size:12px;font-weight:700;display:grid;place-items:center;border:2px solid #fff;box-shadow:0 0 0 1px #dcdfe6;transition:all .2s}
.p07-step-label{font-size:12px;color:#606266;font-weight:500;text-align:center}
.p07-van-step.is-active .p07-step-node{background:var(--primary);color:#fff;box-shadow:0 0 0 2px #9ec5e6}
.p07-van-step.is-active .p07-step-label{color:var(--primary);font-weight:700}
.p07-van-step.is-done .p07-step-node{background:#1D9B28;color:#fff;box-shadow:0 0 0 1px #1D9B28}
.p07-van-step.is-done.is-active .p07-step-node{background:var(--primary);box-shadow:0 0 0 2px #9ec5e6}
.p07-van-step.is-error .p07-step-node{background:#E23E1D;color:#fff;box-shadow:0 0 0 2px #fbc4ca}
.p07-van-step.is-error .p07-step-label{color:#E23E1D;font-weight:700}
.p07-van-step.is-locked{opacity:.52;cursor:not-allowed}

.p07-main{width:min(100%,640px);margin:0 auto;padding:12px 12px 96px;display:flex;flex-direction:column;gap:10px}
.p07-card{background:#fff;border-radius:8px;padding:12px 14px;box-shadow:0 2px 8px rgba(0,0,0,.04)}
.p07-scene-card{padding:8px 14px;background:#f4f8fc;border:1px solid #d9e9f8}
.p07-group-title{display:flex;align-items:center;min-height:28px;margin-bottom:8px;gap:8px}
.p07-bar{width:3px;height:16px;border-radius:2px;background:var(--bar);flex:none}
.p07-group-text{font-size:14px;font-weight:600;color:#303133;flex:1}
.p07-group-sub{font-size:12px;color:var(--muted)}
.p07-state-tag{font-size:12px;padding:2px 8px;border-radius:4px;border:1px solid #9ec5e6;background:#f0f7fd;color:var(--primary);font-weight:600;white-space:nowrap}
.p07-state-tag[data-state=INVITE_DECLINED],.p07-state-tag[data-state=INVITE_EXPIRED]{border-color:#fbc4ca;background:#fff1ed;color:#E23E1D}
.p07-state-tag[data-state=ARCHIVED],.p07-state-tag[data-state=NOSIGN_DONE],.p07-state-tag[data-state=EMBEDDING]{border-color:#b7ebbf;background:#f0faf2;color:#1D9B28}
.p07-title{margin:4px 0 8px;font-size:17px;font-weight:700;color:#1f2937;line-height:1.4}

.p07-info-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid #f0f0f0;font-size:13px}
.p07-k{color:var(--muted);flex:none}
.p07-v{color:#303133;text-align:right;font-weight:500}
.p07-inline-select{min-height:32px;padding:4px 8px;border:1px solid #dcdfe6;border-radius:4px;background:#fff;color:#303133;font:inherit;font-size:13px;max-width:240px}

.p07-materials{list-style:none;margin:0;padding:0}
.p07-materials li{display:flex;align-items:center;justify-content:space-between;padding:9px 0;border-top:1px solid #f0f0f0;gap:10px}
.p07-materials li.is-revoked{opacity:.55}
.p07-mat-name{display:flex;align-items:center;gap:6px;min-width:0;font-size:13px}
.p07-file-badge{font-size:10px;font-weight:700;padding:1px 5px;border-radius:3px;background:#e8f2fb;color:var(--primary);flex:none}
.p07-ver-pill{font-size:11px;padding:1px 6px;border-radius:3px;border:1px solid #d4e3f2;color:var(--primary);background:#f5f9fd;flex:none}
.p07-revoked-tag{font-size:12px;color:#909399;white-space:nowrap}
.p07-link-btn{border:0;background:transparent;color:var(--primary);font:inherit;font-size:13px;font-weight:600;cursor:pointer;padding:2px 6px;white-space:nowrap}

.p07-terminal-banner{text-align:center;padding:18px 16px;border:1px solid transparent}
.p07-terminal-banner.is-declined{background:#fff5f3;border-color:#fbc4ca}
.p07-terminal-banner.is-expired{background:#fdf6ec;border-color:#f3d19e}
.p07-terminal-title{font-size:17px;font-weight:700;color:#c93518;margin-bottom:6px}
.p07-terminal-banner.is-expired .p07-terminal-title{color:#b56f00}
.p07-terminal-desc{margin:0;font-size:13px;color:var(--regular);line-height:1.6}
.p07-decline-reason{margin-top:10px;padding:8px 10px;border-radius:6px;background:#fff;border:1px solid #f5d3cf;text-align:left;font-size:12px;color:#303133}
.p07-decline-reason span{color:var(--muted)}

.p07-checkin-hero{padding:22px 16px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px}
.p07-hero-icon{width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:700}
.p07-hero-icon.is-ready{background:#e8f3ff;color:var(--primary);border:2px solid #a3d0f2}
.p07-hero-icon.is-signed{background:#f0faf2;color:#1D9B28;border:2px solid #b7ebbf}
.p07-hero-icon.is-closed{background:#f2f3f5;color:#818694;border:2px solid #dcdfe6}
.p07-hero-title{font-size:17px;font-weight:700;color:#303133}
.p07-hero-desc{font-size:13px;color:#606266;margin:0;max-width:340px}
.p07-voucher{width:100%;margin-top:8px;background:#f6ffed;border:1px solid #d9f7be;border-radius:8px;padding:10px 12px;display:flex;flex-direction:column;gap:6px;font-size:12px;color:#1D9B28}
.p07-v-row{display:flex;justify-content:space-between;gap:10px}
.p07-v-row>span:first-child{color:#606266}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}

.p07-quick-hint{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#ecf5ff;border:1px solid #cce2f7;border-radius:6px;padding:7px 10px;font-size:12px;color:#065798}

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

.p07-sub-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;list-style:none;padding:0;margin:6px 0 10px}
.p07-sub-steps li{display:flex;align-items:center;gap:5px;padding:6px;border-radius:4px;border:1px solid #ebedf0;background:#fafafa;font-size:12px;color:var(--muted)}
.p07-sub-steps li span{width:18px;height:18px;border-radius:50%;background:#e4e7ed;display:grid;place-items:center;font-size:11px;flex:none}
.p07-sub-steps li.done{border-color:#b7ebbf;background:#f0faf2;color:#1D9B28}
.p07-sub-steps li.done span{background:#1D9B28;color:#fff}

.p07-callout{padding:10px 12px;border-radius:6px;background:#f0f7fd;color:#065798;font-size:13px;margin-bottom:10px}
.p07-callout p{margin:4px 0 0;font-size:12px;color:var(--regular)}
.p07-callout[data-state=INVITE_DECLINED]{background:#fff1ed;color:#b62f14}
.p07-callout[data-state=ARCHIVED],.p07-callout[data-state=NOSIGN_DONE],.p07-callout[data-state=EMBEDDING]{background:#f0faf2;color:#1D9B28}

.p07-chosen-sig{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border:1px solid #d9f7be;background:#f9fff5;border-radius:6px;margin-bottom:10px}
.p07-chosen-sig-label{font-size:12px;color:#303133;font-weight:600}
.p07-chosen-sig-img{height:38px;max-width:130px;object-fit:contain;background:#fff;border:1px solid #e4e7ed;border-radius:4px;padding:2px 6px}

.p07-btn-row{display:flex;gap:8px;flex-wrap:wrap}
.p07-actions{position:fixed;left:0;right:0;bottom:0;z-index:9;background:#fff;border-top:1px solid var(--line);padding:10px 12px 14px;display:flex;gap:10px;justify-content:center}
.p07-actions>.p07-button{max-width:300px}
.p07-button{flex:1;min-height:42px;border-radius:6px;border:1px solid #dcdfe6;background:#fff;color:#303133;font:inherit;font-size:14px;font-weight:600;padding:8px 12px;cursor:pointer}
.p07-primary{background:var(--primary);border-color:var(--primary);color:#fff}
.p07-big-btn{max-width:440px!important;height:46px;font-size:15px;border-radius:10px;background:linear-gradient(to right,#1e90ff,#065798);border:none}
.p07-danger-outline{border-color:#f5b7b1;color:#E23E1D;background:#fff5f3}
.p07-danger-btn{background:#E23E1D;border-color:#E23E1D;color:#fff}
.p07-disabled-btn{background:#ebedf0;color:#909399;border-color:#ebedf0;cursor:not-allowed}
.p07-sticky-status{width:min(100%,460px);height:42px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:15px;font-weight:700}
.p07-sticky-status.is-declined{background:#fff1ed;color:#E23E1D;border:1px solid #fbc4ca}
.p07-sticky-status.is-expired{background:#fdf6ec;color:#b56f00;border:1px solid #f3d19e}

.p07-correction{border-top:1px solid #f0f0f0;margin-top:10px;padding-top:6px;text-align:right}
.p07-toast{background:#ecf5ff;border-left:3px solid var(--primary);color:#065798;padding:8px 10px;border-radius:4px;font-size:13px}
.p07-muted{color:var(--muted);font-size:13px;margin:4px 0 0}

/* Vant 底部圆角弹层风格 */
.p07-dialog{width:min(100vw,540px);margin:auto auto 0;border:0;border-radius:16px 16px 0 0;padding:0;background:#fff;box-shadow:0 -4px 20px rgba(0,0,0,.14);max-height:88dvh;overflow:auto}
.p07-dialog::backdrop{background:rgba(0,0,0,.55)}
.p07-dialog-body{padding:16px 16px 20px}
.p07-dialog-head{display:flex;align-items:center;justify-content:space-between;padding-bottom:10px;border-bottom:1px solid var(--line);margin-bottom:10px}
.p07-dialog-head h2{margin:0;font-size:16px;font-weight:600;color:#303133}
.p07-dialog-desc{font-size:13px;color:var(--regular);margin:0 0 12px;line-height:1.6}
.p07-dialog-actions{display:flex;gap:10px;margin-top:14px}
.p07-field-label{display:block;font-size:13px;font-weight:600;color:#303133;margin-bottom:4px}

.p07-doc-preview{border:1px solid #dcdfe6;border-radius:8px;overflow:hidden;background:#f7f9fc}
.p07-doc-meta{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:8px 10px;background:#edf4fb;border-bottom:1px solid #d4e3f2;font-size:12px;color:#606266}
.p07-preview-url{font-size:11px;color:#065798;background:#fff;padding:1px 6px;border-radius:3px}
.p07-doc-page{padding:14px;background:#fff;margin:10px;border:1px solid #e4e7ed;border-radius:4px}
.p07-doc-page h3{margin:0 0 6px;font-size:14px;color:#1f2937}
.p07-doc-page p{margin:0 0 8px;font-size:12px;color:#606266;line-height:1.6}
.p07-doc-page ul{margin:0;padding-left:18px;font-size:12px;color:#303133;line-height:1.7}
.p07-doc-watermark{margin-top:10px;padding-top:6px;border-top:1px dashed #dcdfe6;text-align:center;font-size:11px;color:#909399}

.p07-paper{border:1px solid #dcdfe6;border-radius:6px;padding:12px;background:#fafcff}
.p07-paper-banner{font-size:12px;font-weight:600;color:#B56F00;margin-bottom:4px}
.p07-paper h3{margin:0 0 4px;font-size:15px}
.p07-paper p{margin:2px 0;font-size:12px;color:var(--regular)}
.p07-paper dl{display:grid;grid-template-columns:1fr auto;gap:4px 12px;margin:8px 0;font-size:13px}
.p07-paper dt{color:var(--muted)}.p07-paper dd{margin:0;font-weight:600}
.p07-signature-box{margin-top:8px;padding:10px;border:1px dashed #9ec5e6;border-radius:4px;text-align:center;font-size:12px;color:var(--primary)}
.p07-sig-embed-caption{font-size:11px;color:#1D9B28;margin-bottom:4px}
.p07-sig-embed-img{height:44px;max-width:180px;object-fit:contain}

/* CUserSignSingle 风格手写签名选择与画板 */
.p07-sig-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:12px}
.p07-sig-card{border:1.5px solid #dcdfe6;border-radius:8px;background:#fff;padding:8px;cursor:pointer;display:flex;flex-direction:column;gap:6px;text-align:left;transition:border-color .15s}
.p07-sig-card.is-selected{border-color:var(--primary);background:#f0f7fd;box-shadow:0 0 0 2px rgba(6,87,152,.12)}
.p07-sig-preview{height:64px;display:flex;align-items:center;justify-content:center;background:#fafbfc;border-radius:4px;overflow:hidden}
.p07-sig-preview img{max-width:100%;max-height:100%;object-fit:contain}
.p07-sig-foot{display:flex;align-items:center;justify-content:space-between;gap:4px;font-size:12px}
.p07-sig-name{color:#303133;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.p07-sig-checked{color:var(--primary);font-weight:700;flex:none}
.p07-sig-default{color:#1D9B28;background:#f0faf2;padding:0 5px;border-radius:3px;font-size:11px;flex:none}
.p07-sig-add-btn{border:1.5px dashed #9ec5e6;border-radius:8px;background:#f7fbff;color:var(--primary);min-height:96px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;cursor:pointer;font-weight:600;font-size:13px}
.p07-sig-plus{font-size:24px;line-height:1}

.p07-pad-box{border:1px solid #cce2f7;border-radius:8px;background:#f7fbff;padding:10px;margin-bottom:10px}
.p07-pad-bar{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;font-size:13px}
.p07-pad-tools{display:flex;align-items:center;gap:8px}
.p07-pen-opt{font-size:12px;color:#606266;display:inline-flex;align-items:center;gap:4px}
.p07-pen-opt select{border:1px solid #dcdfe6;border-radius:4px;padding:2px 4px;background:#fff}
.p07-canvas{width:100%;height:136px;background:#fff;border:1px solid #dcdfe6;border-radius:6px;touch-action:none;cursor:crosshair;display:block}
.p07-pad-actions{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px}
.p07-sm-btn{flex:none;min-height:34px;padding:4px 14px;font-size:13px}

.p07-std-box{margin-top:6px;background:#f7f9fc;border-radius:4px;padding:6px 8px}
.p07-std-text{margin:0;font-size:12px;line-height:1.5;color:#606266;white-space:pre-wrap}
.p07-std-text.is-clamped{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.p07-std-toggle{border:0;background:transparent;color:#0067C0;font-size:12px;padding:2px 0 0;cursor:pointer}
</style>
