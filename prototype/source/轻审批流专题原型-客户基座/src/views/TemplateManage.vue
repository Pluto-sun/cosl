<template>
 <CPage ref="pageRef" class="cfg-page m5-tpl-page" :form="query" :form-ref="drawerForm" :table-ref="tableRef"
  resource-code="lightApprovalTemplateApi" search-label="模板名称" search-keyword-field="keyword"
  :page-api-func="fetchPage" :enable-insert="false" :enable-ai-search="false" :enable-query-tabs="false"
  :enable-import="false" :enable-export="false" :enable-export-attachments="false"
  :enable-batch-delete="false" :enable-cross-page-selection="false" @reset-search="resetQuery">
  <template #header-top>
   <div class="cfg-controls">
    <el-form :model="query" inline class="cfg-query" @submit.prevent="applySearch">
     <el-form-item label="模板名称">
      <el-input v-model="query.keyword" clearable placeholder="名称或编码"/>
     </el-form-item>
     <el-form-item label="模板分类">
      <el-select v-model="query.category" clearable placeholder="全部分类">
       <el-option v-for="c in TEMPLATE_CATEGORIES" :key="c" :label="c" :value="c"/>
      </el-select>
     </el-form-item>
     <el-form-item label="状态">
      <el-select v-model="query.state" clearable placeholder="全部状态">
       <el-option label="已发布" value="PUBLISHED"/>
       <el-option label="草稿" value="DRAFT"/>
       <el-option label="已停用" value="DISABLED"/>
      </el-select>
     </el-form-item>
     <el-form-item>
      <el-button type="primary" native-type="submit">搜索</el-button>
      <el-button @click="resetQuery">重置</el-button>
     </el-form-item>
    </el-form>
    <div class="cfg-line cfg-toolbar">
     <el-button v-if="canInsert" type="primary" @click="createNew">新建审批模板</el-button>
     <span class="cfg-muted">面向授权业务管理员：3 步配置（基础设置 → 绑定客户零代码平台已发布表单 → 仿钉钉流程树），发布时版本自增并自动编译部署至 Flowable 引擎（零表单快照）。</span>
     <div class="cfg-end m5-role-switch">
      <span class="cfg-muted">模拟身份：</span>
      <el-select v-model="store.currentUserId" size="small" style="width:196px" aria-label="切换轻审批模拟身份">
       <el-option v-for="u in DEMO_USERS" :key="u.id" :label="u.name + '（' + u.title + '）'" :value="u.id"/>
      </el-select>
     </div>
    </div>
   </div>
  </template>

  <template v-slot="{hasPermission}">
   <el-table ref="tableRef" :data="page.data" row-key="id" height="100%" table-layout="auto" highlight-current-row empty-text="暂无匹配的轻审批模板">
    <el-table-column type="index" label="序号" width="60" :index="i => (page.pageNum - 1) * page.pageSize + i + 1"/>
    <el-table-column label="模板编码" prop="code" width="145" show-overflow-tooltip/>
    <el-table-column label="模板名称" min-width="210">
     <template #default="{row}">
      <div class="tpl-name-cell">
       <span class="tpl-badge" :style="{background: row.color || '#065798'}">{{row.name.slice(0,1)}}</span>
       <div class="tpl-meta">
        <div class="tpl-title">{{row.name}}</div>
        <div class="tpl-sub">{{row.description || '—'}}</div>
       </div>
      </div>
     </template>
    </el-table-column>
    <el-table-column label="分类" prop="category" width="110"/>
    <el-table-column label="绑定零代码表单" min-width="190" show-overflow-tooltip>
     <template #default="{row}">
      <div class="tpl-form-cell">
       <span>{{row.formName || '未绑定'}}</span>
       <code class="tpl-form-id">{{row.formId || '—'}}</code>
      </div>
     </template>
    </el-table-column>
    <el-table-column label="可见发起范围" min-width="140">
     <template #default="{row}">
      {{formatVisibility(row.visibility)}}
     </template>
    </el-table-column>
    <el-table-column label="版本" width="70">
     <template #default="{row}">V{{row.version}}</template>
    </el-table-column>
    <el-table-column label="状态" width="90">
     <template #default="{row}">
      <span :class="'cfg-state-' + row.status">{{TPL_STATE_META[row.status]?.label || row.status}}</span>
     </template>
    </el-table-column>
    <el-table-column label="最近更新" prop="updatedAt" width="148"/>
    <el-table-column label="操作" width="248" fixed="right">
     <template #default="{row}">
      <el-button v-if="canUpdate && hasPermission('UPDATE')" type="primary" @click="$emit('edit', row)">设计编辑</el-button>
      <el-button v-else type="info" @click="$emit('edit', row)">查看配置</el-button>
      <el-button v-if="canPublish && hasPermission('UPDATE')" type="info" @click="toggle(row)">{{row.status === 'PUBLISHED' ? '停用' : '启用发布'}}</el-button>
      <el-button v-if="canInsert && hasPermission('INSERT')" @click="copy(row)">复制</el-button>
     </template>
    </el-table-column>
   </el-table>
  </template>

  <template #search-form>
   <el-form ref="drawerForm" :model="query" label-position="top">
    <el-form-item label="模板分类" prop="category">
     <el-select v-model="query.category" clearable placeholder="全部分类">
      <el-option v-for="c in TEMPLATE_CATEGORIES" :key="c" :label="c" :value="c"/>
     </el-select>
    </el-form-item>
    <el-form-item label="模板状态" prop="state">
     <el-select v-model="query.state" clearable placeholder="全部状态">
      <el-option label="已发布" value="PUBLISHED"/>
      <el-option label="草稿" value="DRAFT"/>
      <el-option label="已停用" value="DISABLED"/>
     </el-select>
    </el-form-item>
   </el-form>
  </template>
 </CPage>
</template>
<script setup>
import {computed, nextTick, onMounted, reactive, ref, watch} from 'vue'
import {ElMessage} from 'element-plus'
import CPage from '@/components/CPage.vue'
import {
  DEMO_USERS,
  TEMPLATE_CATEGORIES,
  TPL_STATE_META,
  duplicateTemplate,
  handleLightApproval,
  hasLightPermission,
  store,
  toggleTemplateStatus,
  uid,
} from '../approval-store'

const emit = defineEmits(['edit'])
const pageRef = ref(null)
const tableRef = ref(null)
const drawerForm = ref(null)

const defaults = {keyword: '', category: '', state: ''}
const query = reactive({...defaults})
const page = computed(() => pageRef.value?.pageContent || {data: [], pageNum: 1, pageSize: 10})

const canInsert = computed(() => hasLightPermission('INSERT'))
const canUpdate = computed(() => hasLightPermission('UPDATE'))
const canPublish = computed(() => hasLightPermission('PUBLISH'))

function fetchPage(pageNum, pageSize, params) {
  return handleLightApproval(`/lightApproval/template/${pageNum}/${pageSize}`, 'GET', params)
}

function refresh() {
  return pageRef.value?.getPageData(true)
}
function applySearch() {
  return pageRef.value?.handleConfirmSearch()
}
function resetQuery() {
  Object.assign(query, defaults)
  return pageRef.value?.handleConfirmSearch()
}

function formatVisibility(vis) {
  if (!vis || vis.scope === 'ALL') return '全员可发起'
  if (vis.scope === 'DEPT') return `指定部门 (${vis.depts?.length || 0})`
  return `指定角色 (${vis.roles?.length || 0})`
}

function createNew() {
  emit('edit', {
    id: '',
    code: 'CUSTOM_' + Math.floor(1000 + Math.random() * 9000),
    name: '未命名轻审批模板',
    category: '综合请示',
    color: '#065798',
    description: '',
    visibility: {scope: 'ALL', depts: [], roles: []},
    status: 'DRAFT',
    version: 1,
    formId: 'LC_FORM_MEMO_004',
    formName: '综合事务请示单',
    flowTree: {
      id: uid('root'),
      type: 'START',
      title: '发起人',
      child: {
        id: uid('app'),
        type: 'APPROVER',
        title: '部门审核岗审批',
        approverType: 'ROLE',
        userIds: ['u_chen'],
        roleCode: 'DEPT_MGR',
        multiMode: 'OR',
        child: null,
      },
    },
  })
}

function toggle(row) {
  try {
    const updated = toggleTemplateStatus(row.id)
    refresh()
    ElMessage.success(updated.status === 'PUBLISHED' ? `「${updated.name}」已启用发布` : `「${updated.name}」已停用`)
  } catch (e) {
    ElMessage.error(e.message)
  }
}

function copy(row) {
  const cloned = duplicateTemplate(row.id)
  if (cloned) {
    refresh()
    ElMessage.success(`已复制草稿「${cloned.name}」`)
  }
}

watch(() => store.templates.map(t => `${t.id}:${t.version}:${t.status}:${t.updatedAt}`).join('|'), () => {
  refresh()
})

onMounted(async () => {
  await nextTick()
  refresh()
})

defineExpose({refresh})
</script>
<style scoped>
.m5-role-switch{display:inline-flex;align-items:center;gap:6px}
.tpl-name-cell{display:flex;align-items:center;gap:10px;min-width:0}
.tpl-badge{width:28px;height:28px;border-radius:4px;color:#fff;font-weight:700;font-size:13px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.tpl-meta{min-width:0}
.tpl-title{font-weight:600;color:#1f2d3d;line-height:1.3}
.tpl-sub{font-size:12px;color:#909399;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:250px}
.tpl-form-cell{display:flex;flex-direction:column;gap:2px}
.tpl-form-id{font-size:11px;color:#065798;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
</style>
