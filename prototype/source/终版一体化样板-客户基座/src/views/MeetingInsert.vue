<template>
 <c-insert ref="cInsertRef" :form-ref="formRef" :form-data="form" :insert-api-func="submitTopic"
  :initial-save-cache-last-data="false" @cancel="$emit('handleCancel')" @success="handleSuccess">
  <el-alert type="info" :closable="false" show-icon class="p08-topic-tip"
   title="主题层仅设定名称、关联项目与计划开会次数，严禁预设默认参会人；创建后在主题详情按需逐条【添加子会议】，每场独立维护时间、地点与本场参会人。"/>
  <el-form :model="form" :rules="formRules" ref="formRef" label-width="120px">
   <el-form-item label="主题名称" prop="title">
    <el-input placeholder="请输入普通会议主题名称（如：油化工艺需求讨论会）" clearable v-model="form.title" show-word-limit :maxlength="120"/>
   </el-form-item>
   <el-form-item label="关联项目" prop="projectId">
    <el-select v-model="form.projectId" clearable placeholder="可不关联项目" style="width:100%">
     <el-option v-for="project in meetingProjects" :key="project.id" :value="project.id" :label="project.name"/>
    </el-select>
   </el-form-item>
   <el-form-item label="计划开会次数" prop="plannedCount">
    <div class="p08-plan-input">
     <el-input-number v-model="form.plannedCount" :min="1" :max="99" :step="1" step-strictly controls-position="right"/>
     <span class="p08-plan-hint">若仅开 1 次会填 1；系列讨论会可按需填写（后续可无原因随时追加，且达计划数不会自动结束）</span>
    </div>
   </el-form-item>
   <el-form-item label="主题说明" prop="description">
    <el-input v-model="form.description" type="textarea" :rows="3" placeholder="可选填写本主题讨论目标与阶段议题说明" show-word-limit :maxlength="500"/>
   </el-form-item>
  </el-form>
 </c-insert>
</template>
<script setup>
import { getCurrentInstance, reactive, ref } from 'vue'
import CInsert from '@/components/CInsert.vue'
import { meetingProjects, mkRequestId } from '../meeting-mock'
import { meetingTopicApi } from '../api/owpApi'

const { proxy } = getCurrentInstance()
const cInsertRef = ref(null)
const formRef = ref(null)

const form = reactive({
  title: '',
  projectId: null,
  plannedCount: 1,
  description: '',
})

const formRules = ref({
  title: [
    { validator: (_, value, done) => (String(value || '').trim() ? done() : done(new Error('请输入主题名称'))), trigger: 'blur' },
    { required: true, message: '主题名称不能为空', trigger: 'blur' },
    { max: 120, message: '主题名称不能超过120个字符', trigger: 'blur' },
  ],
  plannedCount: [
    { required: true, message: '请填写计划开会次数', trigger: 'change' },
    { validator: (_, value, done) => (Number.isInteger(Number(value)) && Number(value) >= 1 && Number(value) <= 99 ? done() : done(new Error('计划开会次数必须为 1–99 的整数'))), trigger: 'change' },
  ],
  description: [{ max: 500, message: '主题说明不能超过500个字符', trigger: 'blur' }],
})

async function submitTopic(payload) {
  const proj = meetingProjects.find(p => p.id === Number(payload.projectId))
  return meetingTopicApi.create({
    title: String(payload.title || '').trim(),
    plannedCount: Number(payload.plannedCount || 1),
    bizType: proj ? 'RESEARCH' : null,
    bizId: proj ? proj.id : null,
    bizTitle: proj ? proj.name : null,
    description: String(payload.description || '').trim() || null,
    requestId: mkRequestId(),
  })
}

function handleSuccess(closeDialog) {
  proxy.$emit('success', closeDialog)
}

defineExpose({ resetFields: () => cInsertRef.value?.resetForm?.() })
</script>
<style scoped>
.p08-topic-tip{margin-bottom:16px}
.p08-plan-input{display:flex;align-items:center;gap:12px;flex-wrap:wrap;width:100%}
.p08-plan-hint{font-size:12px;color:var(--el-text-color-secondary);line-height:1.4;flex:1;min-width:220px}
</style>
