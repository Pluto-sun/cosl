<template>
  <el-container class="c-detail-container">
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
const props = defineProps({
  data: { type: Object, default: () => ({}) },
  fields: { type: Array, default: () => [] },
  title: { type: String, default: '详情' },
  enableNavigation: { type: Boolean, default: false },
  enableExport: { type: Boolean, default: false },
  allDataIds: { type: Array, default: () => [] },
})
const emit = defineEmits(['handleCancel', 'navigate'])
function navigate(delta) {
  const idx = props.allDataIds.indexOf(props.data?.id)
  if (idx < 0) return
  const next = props.allDataIds[idx + delta]
  if (next !== undefined) emit('navigate', next)
}
</script>
