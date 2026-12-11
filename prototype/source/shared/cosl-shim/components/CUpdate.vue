<template>
  <el-container v-loading="loading">
    <el-main style="padding: 0"><slot></slot></el-main>
    <el-footer style="height: 44px; display: flex; justify-content: flex-end; gap: 8px; align-items: center">
      <el-button plain @click="emit('cancel')">取消</el-button>
      <el-button type="primary" @click="handleSave">保存</el-button>
      <slot name="footer-buttons"></slot>
    </el-footer>
  </el-container>
</template>
<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
const props = defineProps({
  formRef: { type: Object, required: true },
  formData: { type: Object, required: true },
  updateApiFunc: { type: Function, required: true },
  detailApiFunc: { type: Function, default: null },
  beforeOnSave: { type: Function, default: null },
})
const emit = defineEmits(['cancel', 'success', 'loaded'])
const loading = ref(false)

async function getDetail(id) {
  if (!props.detailApiFunc || id === undefined || id === null) return null
  loading.value = true
  try {
    const row = await props.detailApiFunc(id)
    if (row && props.formData) {
      Object.assign(props.formData, row)
    }
    emit('loaded', row)
    return row
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '加载详情失败')
    return null
  } finally {
    loading.value = false
  }
}

function resetForm() {
  props.formRef?.resetFields?.()
}

async function handleSave() {
  if (props.beforeOnSave && (await props.beforeOnSave()) === false) return
  if (props.formRef?.validate) {
    try { await props.formRef.validate() } catch { return }
  }
  loading.value = true
  try {
    await props.updateApiFunc(props.formData)
    ElMessage.success('保存成功')
    emit('success', true)
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '保存失败')
  } finally {
    loading.value = false
  }
}

defineExpose({ getDetail, resetForm })
</script>
