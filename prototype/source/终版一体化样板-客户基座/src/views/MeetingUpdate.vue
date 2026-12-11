<template>
 <c-update ref="cUpdateRef" :form-ref="formRef" :form-data="form" :enable-navigation="false"
  :update-api-func="submitUpdate" :detail-api-func="loadTopicDetail"
  @cancel="$emit('handleCancel')" @success="handleSuccess" @navigate="handleNavigate">
  <el-form :model="form" :rules="formRules" ref="formRef" label-width="120px">
   <el-form-item label="主题名称" prop="title">
    <el-input placeholder="请输入普通会议主题名称" clearable v-model="form.title" show-word-limit :maxlength="120"/>
   </el-form-item>
   <el-form-item label="关联项目" prop="projectId">
    <el-select v-model="form.projectId" clearable placeholder="可不关联项目" style="width:100%">
     <el-option v-for="project in meetingProjects" :key="project.id" :value="project.id" :label="project.name"/>
    </el-select>
   </el-form-item>
   <el-form-item label="当前开会进度">
    <div class="p08-ro-progress">
     <el-tag type="primary" effect="plain" size="small">{{ form.progressText || `${form.plannedCount}/${form.actualCount}` }}</el-tag>
     <span class="p08-ro-hint">计划 {{ form.plannedCount }} 次 · 实际有效已开 {{ form.actualCount }} 次（如需增加计划次数请在主题详情点击【追加一次会议】）</span>
    </div>
   </el-form-item>
   <el-form-item label="主题说明" prop="description">
    <el-input v-model="form.description" type="textarea" :rows="3" placeholder="可选填写主题目标与说明" show-word-limit :maxlength="500"/>
   </el-form-item>
  </el-form>
 </c-update>
</template>
<script setup>
import { getCurrentInstance, onMounted, reactive, ref, watch } from 'vue'
import CUpdate from '@/components/CUpdate.vue'
import { meetingProjects, mkRequestId } from '../meeting-mock'
import { meetingTopicApi } from '../api/owpApi'

const { proxy } = getCurrentInstance()
const cUpdateRef = ref(null)
const formRef = ref(null)
const props = defineProps({ dataId: { type: Number, default: null }, currentPageDataIds: { type: Array, default: () => [] } })
watch(() => props.dataId, val => { if (val != null) getDetail() })

const form = reactive({
  id: null,
  title: '',
  projectId: null,
  description: '',
  plannedCount: 1,
  actualCount: 0,
  progressText: '1/0',
  version: 1,
})

const formRules = ref({
  title: [
    { validator: (_, value, done) => (String(value || '').trim() ? done() : done(new Error('请输入主题名称'))), trigger: 'blur' },
    { required: true, message: '主题名称不能为空', trigger: 'blur' },
    { max: 120, message: '主题名称不能超过120个字符', trigger: 'blur' },
  ],
  description: [{ max: 500, message: '主题说明不能超过500个字符', trigger: 'blur' }],
})

async function loadTopicDetail(id) {
  const res = await meetingTopicApi.detail(id)
  return {
    id: res.id,
    title: res.title,
    projectId: res.bizId || res.projectId || null,
    description: res.description || '',
    plannedCount: res.plannedCount,
    actualCount: res.actualCount,
    progressText: res.progressText,
    version: res.version,
  }
}

async function submitUpdate(payload) {
  const proj = meetingProjects.find(p => p.id === Number(payload.projectId))
  return meetingTopicApi.update({
    id: payload.id,
    title: String(payload.title || '').trim(),
    bizType: proj ? 'RESEARCH' : null,
    bizId: proj ? proj.id : null,
    bizTitle: proj ? proj.name : null,
    description: String(payload.description || '').trim() || null,
    version: payload.version,
    requestId: mkRequestId(),
  })
}

function handleSuccess(closeDialog) { proxy.$emit('success', closeDialog) }
function handleNavigate(id) { proxy.$emit('setRowSelect', id) }
function getDetail() { cUpdateRef.value?.getDetail?.(props.dataId) }
onMounted(() => { getDetail() })
defineExpose({ resetFields: () => cUpdateRef.value?.resetForm?.() })
</script>
<style scoped>
.p08-ro-progress{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.p08-ro-hint{font-size:12px;color:var(--el-text-color-secondary)}
</style>
