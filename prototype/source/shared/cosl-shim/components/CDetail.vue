<template>
  <el-container class="c-detail-container" v-loading="loading">
    <el-main style="padding: 0"><slot></slot></el-main>
    <el-footer style="height: auto; padding-top: 12px">
      <el-row justify="end" align="middle" style="gap: 8px">
        <el-button-group v-if="enableNavigation && allDataIds.length > 1">
          <el-button plain @click="navigate(-1)">上一条</el-button>
          <el-button plain @click="navigate(1)">下一条</el-button>
        </el-button-group>
        <el-button plain @click="emit('handleCancel')">取消</el-button>
        <slot name="footer-buttons"></slot>
      </el-row>
    </el-footer>
  </el-container>
</template>
<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  data: { type: Object, default: () => ({}) },
  fields: { type: Array, default: () => [] },
  title: { type: String, default: '详情' },
  enableNavigation: { type: Boolean, default: false },
  enableExport: { type: Boolean, default: false },
  allDataIds: { type: Array, default: () => [] },
  detailApiFunc: { type: Function, default: null },
})
const emit = defineEmits(['handleCancel', 'navigate', 'loaded'])
const loading = ref(false)

async function getDetail(id) {
  if (!props.detailApiFunc || id === undefined || id === null) return null
  loading.value = true
  try {
    const row = await props.detailApiFunc(id)
    if (row && props.data) {
      for (const k of Object.keys(props.data)) delete props.data[k]
      Object.assign(props.data, row)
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

function navigate(delta) {
  const idx = props.allDataIds.indexOf(props.data?.id)
  if (idx < 0) return
  const next = props.allDataIds[idx + delta]
  if (next !== undefined) {
    emit('navigate', next)
    getDetail(next)
  }
}

defineExpose({ getDetail })
</script>
