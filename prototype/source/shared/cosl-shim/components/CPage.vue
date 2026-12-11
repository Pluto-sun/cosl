<template>
  <el-container v-loading="pageLoading" class="c-page-container">
    <el-header :style="{ height: 'auto' }">
      <slot name="header-top"></slot>
      <el-space direction="vertical" :fill="true" style="width: 100%">
        <el-row justify="space-between" align="middle">
          <el-col :span="16">
            <slot name="search-area"></slot>
          </el-col>
          <el-col :span="8" style="text-align: right">
            <el-button v-if="enableInsert" type="primary" @click="emit('insert')">{{ insertLabel }}</el-button>
            <slot name="custom-buttons"></slot>
          </el-col>
        </el-row>
      </el-space>
    </el-header>
    <el-main style="padding: 6px 0">
      <slot :hasPermission="hasPermission" :tableSortClass="tableSortClass" :handleSortChange="handleSortChange"></slot>
    </el-main>
    <div class="c-page-bottom-zone">
      <el-row justify="end" align="middle">
        <el-pagination
          background
          layout="total, sizes, prev, pager, next, jumper"
          :page-sizes="[10, 20, 50, 100]"
          :total="pageContent.total"
          :current-page="pageContent.pageNum"
          :page-size="pageContent.pageSize"
          @size-change="handleSizeChange"
          @current-change="handleCurrentChange"
        />
      </el-row>
    </div>
    <el-drawer title="更多筛选" v-model="searchDrawerVisible">
      <el-container style="height: 100%">
        <el-main style="padding: 12px 0"><slot name="search-form"></slot></el-main>
        <el-footer style="height: 44px; display: flex; justify-content: flex-end; gap: 8px; align-items: center">
          <el-button @click="handleResetSearch">重置</el-button>
          <el-button type="primary" @click="handleConfirmSearch">确认</el-button>
        </el-footer>
      </el-container>
    </el-drawer>
  </el-container>
</template>
<script setup>
import { reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  searchPlaceholder: { type: String, default: '请输入关键字' },
  searchLabel: { type: String, default: '搜索' },
  searchKeywordField: { type: String, default: 'name' },
  insertLabel: { type: String, default: '新增' },
  tableRef: { type: Object, default: () => ({}) },
  form: { type: Object, default: () => ({}) },
  formRef: { type: Object, default: () => ({}) },
  resourceCode: { type: String, default: '' },
  pageApiFunc: { type: Function, default: null },
  enableInsert: { type: Boolean, default: true },
  enableAiSearch: { type: Boolean, default: false },
  enableQueryTabs: { type: Boolean, default: false },
  enableImport: { type: Boolean, default: false },
  enableExport: { type: Boolean, default: false },
  enableExportAttachments: { type: Boolean, default: false },
  enableBatchDelete: { type: Boolean, default: false },
  enableCrossPageSelection: { type: Boolean, default: false },
  preserveFields: { type: Array, default: () => [] },
  convertFieldValue: { type: Function, default: null },
})

const emit = defineEmits(['insert', 'reset-search', 'search', 'refresh'])

const pageLoading = ref(false)
const searchDrawerVisible = ref(false)
const pageContent = reactive({ pageNum: 1, pageSize: 10, total: 0, data: [] })

function hasPermission() {
  return true
}
function tableSortClass() {
  return ''
}
function handleSortChange({ prop, order }) {
  if (prop) props.form.orderBys = order ? `${prop} ${order}` : undefined
  getPageData(true)
}
async function getPageData(keepPage = false) {
  if (!props.pageApiFunc) return
  if (!keepPage) pageContent.pageNum = 1
  pageLoading.value = true
  try {
    const res = await props.pageApiFunc(pageContent.pageNum, pageContent.pageSize, { ...props.form })
    pageContent.pageNum = Number(res?.pageNum || pageContent.pageNum)
    pageContent.total = Number(res?.total || 0)
    pageContent.data = Array.isArray(res?.results) ? res.results : []
  } catch (err) {
    ElMessage.error(err?.response?.data?.message || err?.message || '查询失败')
  } finally {
    pageLoading.value = false
  }
}
function handleSizeChange(size) {
  pageContent.pageSize = size
  pageContent.pageNum = 1
  getPageData(true)
}
function handleCurrentChange(num) {
  pageContent.pageNum = num
  getPageData(true)
}
function handleConfirmSearch() {
  searchDrawerVisible.value = false
  pageContent.pageNum = 1
  return getPageData(true)
}
function handleResetSearch() {
  searchDrawerVisible.value = false
  emit('reset-search')
}
function setSearchDrawerVisible(v) {
  searchDrawerVisible.value = !!v
}
function handleSelectionChange() {}
function handleSetRowSelect() {}

defineExpose({
  pageContent,
  getPageData,
  handleConfirmSearch,
  handleResetSearch,
  setSearchDrawerVisible,
  handleSelectionChange,
  handleSetRowSelect,
})
</script>
