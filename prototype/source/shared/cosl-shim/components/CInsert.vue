<template>
  <el-container v-loading="loading">
    <el-main style="padding: 0"><slot></slot></el-main>
    <el-footer style="height: 44px; display: flex; justify-content: flex-end; gap: 8px; align-items: center">
      <el-button v-if="showResetButton" plain @click="handleReset">重置</el-button>
      <el-button v-if="showCancelButton" plain @click="emit('cancel')">取消</el-button>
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
  insertApiFunc: { type: Function, required: true },
  beforeOnSave: { type: Function, default: null },
  showResetButton: { type: Boolean, default: true },
  showCancelButton: { type: Boolean, default: true },
})
const emit = defineEmits(['cancel', 'reset', 'success'])
const loading = ref(false)
function handleReset() { props.formRef?.resetFields?.(); emit('reset') }
async function handleSave() {
  if (props.beforeOnSave && (await props.beforeOnSave()) === false) return
  if (props.formRef?.validate) {
    try { await props.formRef.validate() } catch { return }
  }
  loading.value = true
  try {
    await props.insertApiFunc(props.formData)
    ElMessage.success('保存成功')
    emit('success', true)
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || e?.message || '保存失败')
  } finally {
    loading.value = false
  }
}
</script>
