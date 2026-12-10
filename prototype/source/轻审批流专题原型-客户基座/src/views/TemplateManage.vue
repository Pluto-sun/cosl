<template>
 <div class="la-page">
  <div class="la-filter-bar">
   <el-form :model="query" inline class="la-inline-form">
    <el-form-item label="模板名称">
     <el-input v-model="query.keyword" clearable placeholder="输入审批模板名称" style="width:220px"/>
    </el-form-item>
    <el-form-item label="分类">
     <el-select v-model="query.category" clearable placeholder="全部分类" style="width:150px">
      <el-option v-for="c in TEMPLATE_CATEGORIES" :key="c" :label="c" :value="c"/>
     </el-select>
    </el-form-item>
    <el-form-item label="状态">
     <el-select v-model="query.status" clearable placeholder="全部状态" style="width:130px">
      <el-option label="已发布" value="PUBLISHED"/>
      <el-option label="草稿" value="DRAFT"/>
      <el-option label="已停用" value="DISABLED"/>
     </el-select>
    </el-form-item>
    <el-form-item>
     <el-button type="primary" @click="query.keyword = query.keyword.trim()">查询</el-button>
     <el-button @click="resetQuery">重置</el-button>
    </el-form-item>
   </el-form>
   <div class="la-toolbar">
    <el-button type="primary" @click="createNew">新建审批模板</el-button>
    <span class="la-hint">面向业务管理员：3 步零代码配置表单与审批流，发布后自动编译部署至平台 Flowable 引擎。</span>
   </div>
  </div>

  <div class="la-table-wrap">
   <el-table :data="filtered" row-key="id" height="100%" highlight-current-row>
    <el-table-column type="index" label="序号" width="60"/>
    <el-table-column label="模板名称" min-width="210">
     <template #default="{row}">
      <div class="tpl-name-cell">
       <span class="tpl-badge" :style="{background: row.color || '#065798'}">{{row.name.slice(0,1)}}</span>
       <div>
        <div class="tpl-title">{{row.name}}</div>
        <div class="tpl-sub">{{row.description}}</div>
       </div>
      </div>
     </template>
    </el-table-column>
    <el-table-column label="分类" prop="category" width="120"/>
    <el-table-column label="表单字段" width="95">
     <template #default="{row}">{{row.formSchema.length}} 项</template>
    </el-table-column>
    <el-table-column label="可见范围" width="145">
     <template #default="{row}">
      {{row.visibility?.scope==='ALL' ? '全员可发起' : row.visibility?.scope==='DEPT' ? '指定部门('+(row.visibility.depts?.length||0)+')' : '指定角色'}}
     </template>
    </el-table-column>
    <el-table-column label="版本" width="76">
     <template #default="{row}">V{{row.version}}</template>
    </el-table-column>
    <el-table-column label="状态" width="96">
     <template #default="{row}">
      <el-tag :type="row.status==='PUBLISHED'?'success':row.status==='DRAFT'?'warning':'info'" size="small">
       {{row.status==='PUBLISHED'?'已发布':row.status==='DRAFT'?'草稿':'已停用'}}
      </el-tag>
     </template>
    </el-table-column>
    <el-table-column label="最近更新" prop="updatedAt" width="150"/>
    <el-table-column label="操作" width="248" fixed="right">
     <template #default="{row}">
      <el-button type="primary" size="small" @click="$emit('edit', row)">设计编辑</el-button>
      <el-button size="small" @click="toggle(row)">{{row.status==='PUBLISHED'?'停用':'启用发布'}}</el-button>
      <el-button size="small" @click="copy(row)">复制</el-button>
     </template>
    </el-table-column>
   </el-table>
  </div>
 </div>
</template>
<script setup>
import {computed, reactive} from 'vue'
import {ElMessage} from 'element-plus'
import {store, TEMPLATE_CATEGORIES, toggleTemplateStatus, duplicateTemplate, uid} from '../approval-store'

const emit = defineEmits(['edit'])
const query = reactive({keyword: '', category: '', status: ''})

const filtered = computed(() => store.templates.filter(t => {
  if (query.keyword && !t.name.includes(query.keyword) && !t.code.includes(query.keyword)) return false
  if (query.category && t.category !== query.category) return false
  if (query.status && t.status !== query.status) return false
  return true
}))

function resetQuery() {
  query.keyword = ''
  query.category = ''
  query.status = ''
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
    formSchema: [
      {key: 'title', type: 'text', label: '申请事项', placeholder: '请输入申请事项', required: true},
      {key: 'amount', type: 'number', label: '涉及金额', placeholder: '请输入金额', unit: '元', required: true, conditionable: true},
      {key: 'detail', type: 'textarea', label: '具体说明', placeholder: '请填写申请原因及说明', required: true},
    ],
    flowTree: {
      id: uid('root'),
      type: 'START',
      title: '发起人',
      child: {
        id: uid('app'),
        type: 'APPROVER',
        title: '部门主管审批',
        approverType: 'DEPT_HEAD',
        userIds: ['u_chen'],
        roleCode: 'DEPT_MGR',
        multiMode: 'OR',
        child: null,
      },
    },
  })
}

function toggle(row) {
  toggleTemplateStatus(row.id)
  ElMessage.success(row.status === 'PUBLISHED' ? `「${row.name}」已启用发布` : `「${row.name}」已停用`)
}

function copy(row) {
  const cloned = duplicateTemplate(row.id)
  if (cloned) ElMessage.success(`已复制草稿「${cloned.name}」`)
}
</script>
<style scoped>
.la-page{display:flex;flex-direction:column;height:100%;padding:14px 16px;background:#fff;box-sizing:border-box;overflow:hidden}
.la-filter-bar{border-bottom:1px solid #ebeef5;padding-bottom:10px;margin-bottom:12px}
.la-inline-form{margin-bottom:6px}
.la-inline-form .el-form-item{margin-bottom:8px;margin-right:16px}
.la-toolbar{display:flex;align-items:center;gap:14px}
.la-hint{font-size:12px;color:#606266}
.la-table-wrap{flex:1;min-height:0}
.tpl-name-cell{display:flex;align-items:center;gap:10px}
.tpl-badge{width:32px;height:32px;border-radius:6px;color:#fff;font-weight:700;font-size:14px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.tpl-title{font-weight:600;color:#1f2d3d;line-height:1.3}
.tpl-sub{font-size:12px;color:#909399;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:260px}
</style>
