<template>
 <div class="h5-view">
  <!-- 对齐 cosl-oc-h5-sys-develop 范式一：白底 van-nav-bar / CHeader -->
  <header class="h5-nav">
   <button v-if="embedded" type="button" class="h5-nav-btn" @click="$emit('close')">‹ 返回</button>
   <span v-else class="h5-brand">海能 Work · H5</span>
   <div class="h5-nav-title">轻审批处理</div>
   <div class="h5-nav-right">
    <button v-if="!embedded" type="button" class="h5-nav-btn" @click="doReset">重置</button>
   </div>
  </header>

  <main class="h5-main" v-if="activeInst">
   <!-- 独立 H5 演示场景切换条 -->
   <section v-if="!embedded" class="h5-card h5-scene-card">
    <div class="h5-scene-row">
     <span class="h5-k">演示场景</span>
     <select v-model="sceneKey" class="h5-select" aria-label="H5审批场景">
      <option value="AP-20261209-001">待我审批（大额领用·两级）</option>
      <option value="AP-20261209-002">会签审批中（分管待审）</option>
      <option value="AP-20261206-004">已通过归档 / 抄送只读</option>
      <option value="AP-20261208-003">已驳回（引导PC复制重提）</option>
     </select>
    </div>
   </section>

   <!-- 概要白卡 -->
   <section class="h5-card">
    <div class="h5-group-title">
     <span class="h5-bar"></span>
     <span class="h5-group-text">{{activeInst.category}} · V{{activeInst.templateVersion}}</span>
     <span class="h5-status-pill" :data-status="activeInst.status">{{STATUS_META[activeInst.status]?.label}}</span>
    </div>
    <h1 class="h5-title">{{activeInst.templateName}}</h1>
    <div class="h5-info-row"><span class="h5-k">审批单号</span><span class="h5-v mono">{{activeInst.id}}</span></div>
    <div class="h5-info-row"><span class="h5-k">发起人</span><span class="h5-v">{{activeInst.applicantName}} · {{activeInst.applicantDept}}</span></div>
    <div class="h5-info-row"><span class="h5-k">提交时间</span><span class="h5-v">{{activeInst.createdAt}}</span></div>
    <div class="h5-info-row"><span class="h5-k">零代码表单</span><span class="h5-v mono">{{activeInst.formId}}</span></div>
    <div class="h5-info-row"><span class="h5-k">表单数据凭证</span><span class="h5-v mono">{{activeInst.formDataId}}</span></div>
   </section>

   <!-- 零代码动态只读表单内容卡 -->
   <section class="h5-card">
    <div class="h5-group-title">
     <span class="h5-bar"></span>
     <span class="h5-group-text">申请表单内容</span>
     <span class="h5-sub-hint">零代码实时拉取只读</span>
    </div>
    <div v-for="f in activeFormFields" :key="f.key" class="h5-form-row">
     <div class="h5-fk">{{f.label}}</div>
     <div class="h5-fv">
      <template v-if="f.type==='attachment'">
       <span v-if="!activeFormData[f.key]?.length" class="h5-muted">无附件</span>
       <button v-for="(fn, idx) in (activeFormData[f.key]||[])" :key="idx" type="button" class="h5-file-link" @click="previewFile=fn">
        📎 {{fn}}
       </button>
      </template>
      <template v-else>{{formatVal(f, activeFormData[f.key])}}</template>
     </div>
    </div>
   </section>

   <!-- 审批进度时间轴卡 -->
   <section class="h5-card">
    <div class="h5-group-title">
     <span class="h5-bar"></span>
     <span class="h5-group-text">审批流程进度</span>
    </div>
    <div class="h5-tl">
     <div class="h5-tl-row is-done">
      <span class="h5-dot"></span>
      <div class="h5-tl-body">
       <div class="h5-tl-top"><strong>发起申请</strong><span>{{activeInst.createdAt}}</span></div>
       <div class="h5-tl-desc">{{activeInst.applicantName}} 提交了表单</div>
      </div>
     </div>
     <div v-for="(s, idx) in activeInst.steps" :key="idx" class="h5-tl-row" :class="tlClass(s)">
      <span class="h5-dot"></span>
      <div class="h5-tl-body">
       <div class="h5-tl-top">
        <strong>{{s.title}}</strong>
        <span class="h5-tl-st">{{s.type==='CC' ? (s.status==='DONE'?'已抄送':'待抄送') : ({APPROVED:'已通过',PENDING:'待审批',REJECTED:'已驳回',WAITING:'等待中'}[s.status])}}</span>
       </div>
       <div v-for="a in s.actors" :key="a.userId" class="h5-tl-actor">
        <span>{{a.userName}} · {{decText(a.decision)}}</span>
        <span v-if="a.actedAt" class="h5-muted">{{a.actedAt.slice(5)}}</span>
        <div v-if="a.comment" class="h5-tl-cmt">{{a.comment}}</div>
       </div>
      </div>
     </div>
    </div>
   </section>

   <div v-if="activeInst.status==='REJECTED'" class="h5-callout is-warn">
    本单已驳回终止，如需重新提交请在 PC 端「审批中心」点击【复制并重新发起】。
   </div>
   <div v-if="toast" class="h5-toast">{{toast}}</div>
  </main>

  <!-- 底部粘性审批操作栏 -->
  <footer v-if="canApproveHere" class="h5-footer">
   <button type="button" class="h5-btn is-reject" @click="openAction('REJECT')">驳回</button>
   <button type="button" class="h5-btn is-primary" @click="openAction('APPROVE')">同意</button>
  </footer>
  <footer v-else class="h5-footer is-readonly">
   <span class="h5-readonly-tip">
    {{activeInst?.status==='APPROVED' ? '该审批单已通过归档（只读）' : activeInst?.status==='REJECTED' ? '该审批单已驳回终止（只读）' : '当前仅查看进度（无需本人处理）'}}
   </span>
  </footer>

  <!-- 圆角底部审批意见 Sheet（对齐 Vant van-popup position="bottom" round） -->
  <div v-if="sheetAction" class="h5-mask" @click.self="sheetAction=''">
   <div class="h5-sheet">
    <div class="h5-sheet-head">
     <strong>{{sheetAction==='APPROVE' ? '同意该审批申请' : '驳回该审批申请'}}</strong>
     <button type="button" class="h5-nav-btn" @click="sheetAction=''">取消</button>
    </div>
    <textarea v-model="opinion" rows="4" class="h5-textarea"
     :placeholder="sheetAction==='APPROVE' ? '选填审批意见（默认：同意）' : '请填写驳回原因（必填）'"></textarea>
    <div class="h5-sheet-actions">
     <button type="button" class="h5-btn" @click="sheetAction=''">取消</button>
     <button type="button" class="h5-btn" :class="sheetAction==='APPROVE' ? 'is-primary' : 'is-reject-solid'" @click="confirmAction">
      {{sheetAction==='APPROVE' ? '确认同意' : '确认驳回'}}
     </button>
    </div>
   </div>
  </div>

  <!-- 附件摘要模拟弹层 -->
  <div v-if="previewFile" class="h5-mask" @click.self="previewFile=''">
   <div class="h5-sheet">
    <div class="h5-sheet-head">
     <strong>附件预览 · {{previewFile}}</strong>
     <button type="button" class="h5-nav-btn" @click="previewFile=''">关闭</button>
    </div>
    <p style="font-size:13px;color:#4a5568;line-height:1.6;margin:6px 0 14px">
     此处复用平台受保护文件预览能力展示 PDF / 图片原件（离线演示模式，不外发网络请求）。
    </p>
    <button type="button" class="h5-btn is-primary" style="width:100%" @click="previewFile=''">我知道了</button>
   </div>
  </div>
 </div>
</template>
<script setup>
import {computed, ref} from 'vue'
import {STATUS_META, approveTask, getLowCodeFormData, getLowCodeFormFields, rejectTask, resetStore, store} from '../approval-store'

const props = defineProps({
  instanceId: {type: String, default: ''},
  embedded: {type: Boolean, default: false},
})
defineEmits(['close'])

const stateMap = {
  pending: 'AP-20261209-001',
  countersign: 'AP-20261209-002',
  approved: 'AP-20261206-004',
  cc: 'AP-20261206-004',
  rejected: 'AP-20261208-003',
}
const queryParam = (() => {
  if (typeof window === 'undefined') return ''
  const sp = new URLSearchParams(window.location.search)
  return sp.get('id') || stateMap[String(sp.get('state') || '').toLowerCase()] || ''
})()
const sceneKey = ref(props.instanceId || queryParam || 'AP-20261209-001')
const sheetAction = ref('')
const opinion = ref('')
const previewFile = ref('')
const toast = ref('')

const activeInst = computed(() => {
  const id = props.embedded && props.instanceId ? props.instanceId : sceneKey.value
  return store.instances.find(i => i.id === id) || store.instances[0]
})

const activeFormFields = computed(() => (activeInst.value ? getLowCodeFormFields(activeInst.value.formId) : []))
const activeFormData = computed(() => (activeInst.value ? getLowCodeFormData(activeInst.value.formId, activeInst.value.formDataId) : {}))

const activePendingActorId = computed(() => {
  const inst = activeInst.value
  if (!inst || inst.status !== 'IN_PROGRESS') return ''
  const step = inst.steps[inst.currentStepIndex]
  if (!step || step.type !== 'APPROVER') return ''
  const hit = step.actors.find(a => a.decision === 'PENDING')
  return hit ? hit.userId : ''
})

const canApproveHere = computed(() => !!activePendingActorId.value)

function formatVal(f, v) {
  if (v === undefined || v === null || v === '') return '—'
  if (f.type === 'daterange' && Array.isArray(v)) return `${v[0]} 至 ${v[1]}`
  if (Array.isArray(v)) return v.join('、')
  if (f.type === 'number') return `${v}${f.unit ? ' ' + f.unit : ''}`
  return String(v)
}

function tlClass(s) {
  if (s.status === 'APPROVED' || s.status === 'DONE') return 'is-done'
  if (s.status === 'PENDING') return 'is-pending'
  if (s.status === 'REJECTED') return 'is-rejected'
  return ''
}
function decText(d) {
  return {APPROVED: '已同意', PENDING: '待审批', REJECTED: '已驳回', SKIPPED: '或签跳过', CC: '已抄送'}[d] || d
}

function openAction(kind) {
  sheetAction.value = kind
  opinion.value = ''
}

function showToast(msg) {
  toast.value = msg
  setTimeout(() => { toast.value = '' }, 2600)
}

function confirmAction() {
  const inst = activeInst.value
  const operatorId = activePendingActorId.value
  if (!inst || !operatorId) return
  if (sheetAction.value === 'REJECT' && !opinion.value.trim()) {
    return showToast('请先填写驳回原因')
  }
  if (sheetAction.value === 'APPROVE') {
    approveTask(inst.id, opinion.value, operatorId)
    showToast('已同意通过，流程已自动推进')
  } else {
    rejectTask(inst.id, opinion.value, operatorId)
    showToast('已驳回终止该申请')
  }
  sheetAction.value = ''
}

function doReset() {
  resetStore()
  sceneKey.value = 'AP-20261209-001'
  showToast('已恢复初始演示数据')
}
</script>
<style scoped>
.h5-view{min-height:100vh;max-width:430px;margin:0 auto;background:#f7f8fa;color:#333;font-family:-apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif;display:flex;flex-direction:column;position:relative;box-shadow:0 0 24px rgba(0,0,0,.08)}
.h5-nav{position:sticky;top:0;z-index:10;height:46px;background:#fff;border-bottom:1px solid #edf0f5;display:flex;align-items:center;justify-content:space-between;padding:0 14px}
.h5-brand{font-size:12px;font-weight:600;color:#065798;background:#e8f2fc;padding:3px 8px;border-radius:4px}
.h5-nav-title{font-size:16px;font-weight:600;color:#1f2d3d}
.h5-nav-right{min-width:48px;text-align:right}
.h5-nav-btn{border:0;background:transparent;color:#065798;font-size:14px;cursor:pointer;padding:4px 2px}
.h5-main{flex:1;padding:12px 12px 84px;display:flex;flex-direction:column;gap:10px}
.h5-card{background:#fff;border-radius:10px;padding:14px;box-shadow:0 1px 4px rgba(15,35,66,.04)}
.h5-scene-card{padding:10px 14px}
.h5-scene-row{display:flex;align-items:center;justify-content:space-between;gap:10px}
.h5-select{flex:1;height:32px;border:1px solid #dcdfe6;border-radius:6px;padding:0 8px;font-size:13px;color:#333;background:#fff}
.h5-group-title{display:flex;align-items:center;gap:8px;margin-bottom:10px}
.h5-bar{width:3px;height:14px;border-radius:2px;background:#0067c0;flex-shrink:0}
.h5-group-text{font-size:14px;font-weight:600;color:#1f2d3d}
.h5-sub-hint{margin-left:auto;font-size:12px;color:#909399}
.h5-status-pill{margin-left:auto;font-size:12px;padding:2px 8px;border-radius:4px;font-weight:600}
.h5-status-pill[data-status="IN_PROGRESS"]{background:#fff4e5;color:#b56f00}
.h5-status-pill[data-status="APPROVED"]{background:#eaf7ec;color:#1d9b28}
.h5-status-pill[data-status="REJECTED"]{background:#fdeceb;color:#e23e1d}
.h5-status-pill[data-status="WITHDRAWN"]{background:#f0f2f5;color:#606266}
.h5-title{margin:0 0 10px;font-size:17px;color:#1f2d3d}
.h5-info-row{display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-top:1px solid #f2f4f7;font-size:13px}
.h5-k{color:#7a869a}
.h5-v{color:#1f2d3d;font-weight:500}
.mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.h5-form-row{padding:8px 0;border-top:1px solid #f2f4f7}
.h5-form-row:first-of-type{border-top:0;padding-top:2px}
.h5-fk{font-size:12px;color:#7a869a;margin-bottom:3px}
.h5-fv{font-size:14px;color:#1f2d3d;line-height:1.5;word-break:break-word}
.h5-file-link{display:inline-block;margin:2px 6px 2px 0;padding:4px 8px;border:1px solid #d6e6f5;background:#f4f8fc;color:#065798;border-radius:5px;font-size:12px;cursor:pointer}
.h5-muted{color:#909399;font-size:12px}
.h5-tl{padding-left:14px;border-left:2px solid #e4e7ed;margin-left:4px}
.h5-tl-row{position:relative;padding-bottom:12px}
.h5-tl-row:last-child{padding-bottom:0}
.h5-dot{position:absolute;left:-20px;top:4px;width:10px;height:10px;border-radius:50%;background:#c0c4cc;border:2px solid #fff}
.h5-tl-row.is-done .h5-dot{background:#1d9b28}
.h5-tl-row.is-pending .h5-dot{background:#e67e22}
.h5-tl-row.is-rejected .h5-dot{background:#e23e1d}
.h5-tl-top{display:flex;justify-content:space-between;font-size:13px;color:#1f2d3d}
.h5-tl-st{font-size:12px;color:#606266}
.h5-tl-desc,.h5-tl-actor{font-size:12px;color:#606266;margin-top:4px}
.h5-tl-cmt{margin-top:3px;padding:4px 8px;background:#f7f8fa;border-radius:4px;color:#333}
.h5-callout{padding:10px 12px;border-radius:8px;font-size:12px;line-height:1.5}
.h5-callout.is-warn{background:#fff4e5;color:#9a5b00;border:1px solid #f7d9a8}
.h5-toast{position:fixed;left:50%;bottom:80px;transform:translateX(-50%);background:rgba(24,35,51,.9);color:#fff;padding:8px 16px;border-radius:20px;font-size:13px;z-index:50;white-space:nowrap}
.h5-footer{position:fixed;bottom:0;left:50%;transform:translateX(-50%);width:100%;max-width:430px;box-sizing:border-box;background:#fff;border-top:1px solid #edf0f5;padding:10px 14px calc(10px + env(safe-area-inset-bottom, 0px));display:flex;gap:10px;z-index:15}
.h5-footer.is-readonly{justify-content:center}
.h5-readonly-tip{font-size:13px;color:#7a869a;padding:6px 0}
.h5-btn{flex:1;min-height:44px;border-radius:8px;border:1px solid #dcdfe6;background:#fff;color:#333;font-size:15px;font-weight:600;cursor:pointer}
.h5-btn.is-primary{background:#065798;border-color:#065798;color:#fff}
.h5-btn.is-reject{border-color:#e23e1d;color:#e23e1d;background:#fff}
.h5-btn.is-reject-solid{background:#e23e1d;border-color:#e23e1d;color:#fff}
.h5-mask{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:30;display:flex;align-items:flex-end;justify-content:center}
.h5-sheet{width:100%;max-width:430px;background:#fff;border-radius:16px 16px 0 0;padding:16px 16px 22px;box-sizing:border-box}
.h5-sheet-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;font-size:15px}
.h5-textarea{width:100%;box-sizing:border-box;border:1px solid #dcdfe6;border-radius:8px;padding:10px;font-size:14px;font-family:inherit;margin-bottom:14px;resize:none}
.h5-sheet-actions{display:flex;gap:10px}
</style>
