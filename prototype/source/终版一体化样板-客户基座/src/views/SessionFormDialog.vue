<template>
 <el-dialog :model-value="modelValue" @update:model-value="v=>emit('update:modelValue',v)" :title="dialogTitle"
  width="min(640px, 94vw)" append-to-body :close-on-click-modal="false" destroy-on-close draggable>
  <el-alert v-if="mode==='append'" type="warning" :closable="false" show-icon class="p09-sess-tip"
   title="追加会议模式：保存后将自动把本主题【计划开会次数 +1】并标记本场为「追加」，无需填写追加原因。"/>
  <el-alert v-else-if="mode==='add'" type="info" :closable="false" show-icon class="p09-sess-tip"
   :title="`当前主题进度 ${topic?.progressText || '—'}（已排有效场次 ${topic?.nonCanceledCount ?? 0} / 计划 ${topic?.plannedCount ?? 1} 次），每场子会议独立维护本场参会人员。`"/>
  <el-form ref="formRef" :model="form" :rules="rules" label-width="115px">
   <el-form-item label="所属主题">
    <span class="p09-sess-topic">{{ topic?.title || '—' }}</span>
   </el-form-item>
   <el-form-item label="子会议名称" prop="title">
    <el-input v-model="form.title" clearable show-word-limit :maxlength="120" placeholder="请输入本场子会议名称（如：第3次需求定稿会）"/>
   </el-form-item>
   <el-form-item label="开始时间" prop="startAt">
    <el-date-picker style="width:100%" v-model="form.startAt" type="datetime" placeholder="请选择开始时间" value-format="YYYY-MM-DD HH:mm:ss"/>
   </el-form-item>
   <el-form-item label="结束时间" prop="endAt">
    <el-date-picker style="width:100%" v-model="form.endAt" type="datetime" placeholder="请选择结束时间" value-format="YYYY-MM-DD HH:mm:ss"/>
   </el-form-item>
   <el-form-item label="会议室 / 地点" prop="roomNo">
    <el-input v-model="form.roomNo" clearable show-word-limit :maxlength="30" placeholder="如：研发楼302会议室"/>
   </el-form-item>
   <el-form-item label="本场参会人员" prop="attendeeUserIds">
    <el-select v-model="form.attendeeUserIds" multiple filterable clearable placeholder="请选择本场独立参会人员（可后续调整）" style="width:100%">
     <el-option v-for="p in meetingPeople" :key="p.id" :value="p.id" :label="`${p.name}（${p.deptName}）`"/>
    </el-select>
   </el-form-item>
  </el-form>
  <template #footer>
   <el-button :disabled="saving" @click="emit('update:modelValue', false)">取消</el-button>
   <el-button type="primary" :loading="saving" @click="submit">{{ mode==='edit' ? '保存修改' : mode==='append' ? '确认追加并创建' : '确认添加' }}</el-button>
  </template>
 </el-dialog>
</template>
<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { meetingApi, meetingTopicApi } from '../api/owpApi'
import { meetingPeople, mkRequestId } from '../meeting-mock'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  mode: { type: String, default: 'add' }, // 'add' | 'append' | 'edit'
  topic: { type: Object, default: null },
  session: { type: Object, default: null },
})
const emit = defineEmits(['update:modelValue', 'saved'])

const formRef = ref(null)
const saving = ref(false)
const form = reactive({
  id: null,
  title: '',
  startAt: '',
  endAt: '',
  roomNo: '',
  attendeeUserIds: [],
  version: 1,
})

const dialogTitle = computed(() =>
  props.mode === 'edit' ? '编辑子会议' : props.mode === 'append' ? '追加一次会议' : '添加子会议',
)

const rules = {
  title: [
    { validator: (_, v, done) => (String(v || '').trim() ? done() : done(new Error('请输入子会议名称'))), trigger: 'blur' },
    { max: 120, message: '子会议名称不能超过 120 字', trigger: 'blur' },
  ],
  startAt: [{ required: true, message: '请选择开始时间', trigger: 'change' }],
  endAt: [
    { required: true, message: '请选择结束时间', trigger: 'change' },
    { validator: (_, v, done) => (!v || !form.startAt || v > form.startAt ? done() : done(new Error('结束时间必须晚于开始时间'))), trigger: 'change' },
  ],
  roomNo: [{ max: 30, message: '会议室/地点不能超过 30 字', trigger: 'blur' }],
}

function initForm() {
  if (props.mode === 'edit' && props.session) {
    Object.assign(form, {
      id: props.session.id,
      title: props.session.title || '',
      startAt: props.session.startAt || '',
      endAt: props.session.endAt || '',
      roomNo: props.session.roomNo || '',
      attendeeUserIds: [...(props.session.attendeeIds || [])],
      version: props.session.version || 1,
    })
  } else {
    const nextNo = ((props.topic?.sessions?.reduce((m, s) => Math.max(m, s.sessionNo || 0), 0)) ?? (props.topic?.scheduledCount || 0)) + 1
    const baseDay = new Date(Date.now() + 86400000).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
    Object.assign(form, {
      id: null,
      title: `第${nextNo}次${props.mode === 'append' ? '追加讨论会' : '研讨会'}`,
      startAt: `${baseDay} 09:30:00`,
      endAt: `${baseDay} 11:30:00`,
      roomNo: '研发楼302',
      attendeeUserIds: [],
      version: 1,
    })
  }
}

watch(() => [props.modelValue, props.mode, props.session?.id, props.topic?.id], ([open]) => {
  if (open) initForm()
}, { immediate: true })

async function submit() {
  if (saving.value || !props.topic?.id) return
  try {
    await formRef.value?.validate()
  } catch {
    return
  }
  saving.value = true
  try {
    if (props.mode === 'edit') {
      await meetingApi.update({
        id: form.id,
        title: form.title.trim(),
        startAt: form.startAt,
        endAt: form.endAt,
        roomNo: form.roomNo.trim(),
        attendeeUserIds: form.attendeeUserIds,
        version: form.version,
        requestId: mkRequestId(),
      })
      ElMessage.success('子会议信息已更新')
    } else {
      const res = await meetingTopicApi.addSession(props.topic.id, {
        title: form.title.trim(),
        startAt: form.startAt,
        endAt: form.endAt,
        roomNo: form.roomNo.trim(),
        attendeeUserIds: form.attendeeUserIds,
        appendExtra: props.mode === 'append',
        topicVersion: props.topic.version,
        requestId: mkRequestId(),
      })
      ElMessage.success(
        props.mode === 'append'
          ? `已追加第 ${res.sessionNo} 次会议，主题计划次数同步更新为 ${res.plannedCount} 次（进度 ${res.progressText}）`
          : `已添加第 ${res.sessionNo} 次子会议`,
      )
    }
    emit('update:modelValue', false)
    emit('saved')
  } catch (err) {
    ElMessage.error(err.message || '保存失败')
  } finally {
    saving.value = false
  }
}
</script>
<style scoped>
.p09-sess-tip{margin-bottom:14px}
.p09-sess-topic{font-weight:600;color:#065798}
</style>
