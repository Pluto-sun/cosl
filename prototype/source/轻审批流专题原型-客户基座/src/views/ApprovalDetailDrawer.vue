<template>
 <el-drawer :model-value="true" :title="`审批单详情 · ${instance.id}`" size="640px" :append-to-body="true" @close="$emit('close')">
  <div class="ad-wrap">
   <div class="ad-banner">
    <div>
     <div class="ad-title">{{instance.templateName}} <el-tag size="small" type="info">V{{instance.templateVersion}}</el-tag></div>
     <div class="ad-sub">发起人：{{instance.applicantName}}（{{instance.applicantDept}}） · 提交时间：{{instance.createdAt}}</div>
     <div class="ad-binding-row">
      <el-tag size="small" type="primary" effect="plain">零代码 formId: {{instance.formId}}</el-tag>
      <el-tag size="small" type="success" effect="plain">数据凭证 formDataId: {{instance.formDataId}}</el-tag>
     </div>
    </div>
    <div class="ad-banner-right">
     <el-tag :type="STATUS_META[instance.status]?.tag || 'info'" effect="dark">{{STATUS_META[instance.status]?.label}}</el-tag>
     <el-button size="small" link type="primary" @click="$emit('preview-h5', instance)">手机 H5 审批视图</el-button>
    </div>
   </div>

   <!-- 上半区：按 formId + formDataId 从客户零代码平台实时拉取动态只读渲染 -->
   <div class="ad-sec-title">零代码表单内容（按 formId + formDataId 实时拉取只读渲染，不存快照）</div>
   <el-descriptions :column="1" border size="small" class="ad-desc">
    <el-descriptions-item v-for="f in formFields" :key="f.key" :label="f.label">
     <template v-if="f.type==='attachment'">
      <span v-if="!formData[f.key]?.length" class="ad-muted">无附件</span>
      <div v-else class="ad-files">
       <el-tag v-for="(fn, idx) in formData[f.key]" :key="idx" size="small" effect="plain">{{fn}}</el-tag>
      </div>
     </template>
     <template v-else>{{formatFieldValue(f, formData[f.key])}}</template>
    </el-descriptions-item>
   </el-descriptions>

   <!-- 下半区：审批流转时间轴 -->
   <div class="ad-sec-title" style="margin-top:18px">审批流转进度</div>
   <div class="ad-timeline">
    <div class="ad-tl-item is-done">
     <div class="ad-tl-dot"></div>
     <div class="ad-tl-card">
      <div class="ad-tl-head"><strong>发起申请</strong><span>{{instance.createdAt}}</span></div>
      <div class="ad-tl-actor">{{instance.applicantName}}（{{instance.applicantDept}}）提交表单（绑定 {{instance.formDataId}}）</div>
     </div>
    </div>

    <div v-for="(s, idx) in instance.steps" :key="idx" class="ad-tl-item" :class="stepClass(s)">
     <div class="ad-tl-dot"></div>
     <div class="ad-tl-card">
      <div class="ad-tl-head">
       <strong>{{s.title}}</strong>
       <el-tag size="small" :type="stepTag(s)">{{stepLabel(s)}}</el-tag>
      </div>
      <div v-for="a in s.actors" :key="a.userId" class="ad-tl-actor">
       <span class="ad-actor-name">{{a.userName}}</span>
       <span class="ad-actor-dec" :class="'is-' + a.decision.toLowerCase()">{{decisionLabel(a.decision)}}</span>
       <span v-if="a.actedAt" class="ad-actor-time">{{a.actedAt}}</span>
       <div v-if="a.comment" class="ad-actor-comment">意见：{{a.comment}}</div>
      </div>
     </div>
    </div>
   </div>
  </div>

  <!-- 底部操作区 -->
  <template #footer>
   <div v-if="perms.canApprove || perms.canReject" class="ad-act-box">
    <el-input v-model="comment" placeholder="请输入审批意见（驳回时必填说明原因）" style="margin-bottom:10px"/>
    <div class="ad-act-btns">
     <el-button @click="$emit('close')">关闭</el-button>
     <div class="ad-act-right">
      <el-button v-if="perms.canReject" type="danger" plain @click="doReject">驳回（终结）</el-button>
      <el-button v-if="perms.canApprove" type="primary" @click="doApprove">同意通过</el-button>
     </div>
    </div>
   </div>
   <div v-else class="ad-act-btns">
    <el-button @click="$emit('close')">关闭</el-button>
    <div class="ad-act-right">
     <el-button v-if="perms.canWithdraw" type="warning" plain @click="doWithdraw">撤回申请</el-button>
     <el-button v-if="perms.canCopyReinitiate" type="primary" @click="$emit('relaunch', instance)">复制并重新发起</el-button>
    </div>
   </div>
  </template>
 </el-drawer>
</template>
<script setup>
import {computed, ref} from 'vue'
import {ElMessage} from 'element-plus'
import {
  STATUS_META,
  approveTask,
  getInstancePermissions,
  getLowCodeFormData,
  getLowCodeFormFields,
  rejectTask,
  store,
  withdrawInstance,
} from '../approval-store'

const props = defineProps({instance: {type: Object, required: true}})
const emit = defineEmits(['close', 'relaunch', 'preview-h5'])
const comment = ref('')

const perms = computed(() => getInstancePermissions(props.instance, store.currentUserId))
const formFields = computed(() => getLowCodeFormFields(props.instance.formId))
const formData = computed(() => getLowCodeFormData(props.instance.formId, props.instance.formDataId))

function formatFieldValue(f, val) {
  if (val === undefined || val === null || val === '') return '—'
  if (f.type === 'daterange' && Array.isArray(val)) return `${val[0]} 至 ${val[1]}`
  if (Array.isArray(val)) return val.length ? val.join('、') : '—'
  if (f.type === 'number') return `${val}${f.unit ? ' ' + f.unit : ''}`
  return String(val)
}

function stepClass(s) {
  if (s.status === 'APPROVED' || s.status === 'DONE') return 'is-done'
  if (s.status === 'PENDING') return 'is-pending'
  if (s.status === 'REJECTED') return 'is-rejected'
  return 'is-waiting'
}
function stepTag(s) {
  if (s.status === 'APPROVED' || s.status === 'DONE') return 'success'
  if (s.status === 'PENDING') return 'warning'
  if (s.status === 'REJECTED') return 'danger'
  return 'info'
}
function stepLabel(s) {
  if (s.type === 'CC') return s.status === 'DONE' ? '已抄送' : '待抄送'
  const mode = s.actors.length > 1 ? (s.multiMode === 'AND' ? '会签·' : '或签·') : ''
  return mode + ({APPROVED: '已通过', PENDING: '审批中', REJECTED: '已驳回', WAITING: '未到达'}[s.status] || s.status)
}
function decisionLabel(d) {
  return {APPROVED: '已同意', PENDING: '待审批', REJECTED: '已驳回', SKIPPED: '或签跳过', CC: '抄送知会'}[d] || d
}

function doApprove() {
  approveTask(props.instance.id, comment.value)
  comment.value = ''
  ElMessage.success('已同意通过，流程自动流转')
}
function doReject() {
  if (!comment.value.trim()) return ElMessage.warning('请填写驳回原因')
  rejectTask(props.instance.id, comment.value)
  comment.value = ''
  ElMessage.warning('已驳回终止本单，发起人可点击「复制并重新发起」')
}
function doWithdraw() {
  withdrawInstance(props.instance.id)
  ElMessage.info('已撤回申请')
}
</script>
<style scoped>
.ad-wrap{padding-bottom:12px}
.ad-banner{display:flex;justify-content:space-between;align-items:flex-start;padding:12px 14px;background:#f4f8fc;border:1px solid #d6e6f5;border-radius:8px;margin-bottom:16px}
.ad-title{font-size:15px;font-weight:700;color:#1f2d3d;display:flex;align-items:center;gap:8px}
.ad-sub{font-size:12px;color:#606266;margin-top:4px}
.ad-binding-row{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.ad-banner-right{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.ad-sec-title{font-size:13px;font-weight:600;color:#1f2d3d;padding-left:8px;border-left:3px solid #065798;margin-bottom:10px}
.ad-desc :deep(.el-descriptions__label){width:140px}
.ad-muted{color:#909399}
.ad-files{display:flex;flex-wrap:wrap;gap:6px}
.ad-timeline{position:relative;padding-left:18px;border-left:2px solid #dcdfe6;margin-left:6px}
.ad-tl-item{position:relative;margin-bottom:14px}
.ad-tl-dot{position:absolute;left:-25px;top:4px;width:12px;height:12px;border-radius:50%;background:#c0c4cc;border:2px solid #fff;box-shadow:0 0 0 1px #c0c4cc}
.ad-tl-item.is-done .ad-tl-dot{background:#1d9b28;box-shadow:0 0 0 1px #1d9b28}
.ad-tl-item.is-pending .ad-tl-dot{background:#e67e22;box-shadow:0 0 0 1px #e67e22}
.ad-tl-item.is-rejected .ad-tl-dot{background:#e23e1d;box-shadow:0 0 0 1px #e23e1d}
.ad-tl-card{padding:10px 12px;border:1px solid #ebeef5;border-radius:6px;background:#fafbfd}
.ad-tl-head{display:flex;justify-content:space-between;align-items:center;font-size:13px;margin-bottom:6px}
.ad-tl-actor{font-size:12px;color:#4a5568;margin-top:4px;padding-top:4px;border-top:1px dashed #ebeef5}
.ad-tl-actor:first-of-type{border-top:0;padding-top:0}
.ad-actor-name{font-weight:600;color:#1f2d3d;margin-right:8px}
.ad-actor-dec.is-approved{color:#1d9b28}
.ad-actor-dec.is-pending{color:#b56f00}
.ad-actor-dec.is-rejected{color:#e23e1d}
.ad-actor-time{color:#909399;margin-left:8px}
.ad-actor-comment{margin-top:3px;color:#303133;background:#fff;padding:4px 8px;border-radius:4px;border:1px solid #ebeef5}
.ad-act-box{width:100%}
.ad-act-btns{display:flex;justify-content:space-between;align-items:center;width:100%}
.ad-act-right{display:flex;gap:8px}
</style>
