<template>
 <main class="flow-reuse">
  <div class="flow-query-bar">
   <el-form :inline="true" :model="query" @submit.prevent>
    <el-form-item label="流程名称"><el-input v-model="query.name" clearable placeholder="请输入流程名称" style="width:190px"/></el-form-item>
    <el-form-item label="流程Key"><el-input v-model="query.key" clearable placeholder="请输入流程Key" style="width:190px"/></el-form-item>
    <el-form-item label="状态">
     <el-select v-model="query.state" clearable placeholder="全部状态" style="width:140px">
      <el-option label="已激活" value="已激活"/><el-option label="已挂起" value="已挂起"/>
     </el-select>
    </el-form-item>
    <el-form-item>
     <el-button type="primary" @click="applySearch">搜索</el-button>
     <el-button @click="resetQuery">重置</el-button>
    </el-form-item>
   </el-form>
   <div><el-button type="primary" @click="ElMessage.info('请在平台流程设计器中创建流程定义')">新增流程定义</el-button></div>
  </div>

  <el-table :data="filtered" border style="width:100%" empty-text="暂无匹配的流程定义">
   <el-table-column type="index" label="序号" width="64"/>
   <el-table-column label="流程Key" prop="key" min-width="190"/>
   <el-table-column label="流程名称" prop="name" min-width="230"/>
   <el-table-column label="版本" prop="version" width="84"/>
   <el-table-column label="状态" width="100">
    <template #default="{row}"><el-tag size="small" :type="row.state==='已激活'?'success':'info'">{{row.state}}</el-tag></template>
   </el-table-column>
   <el-table-column label="更新人" prop="updater" width="100"/>
   <el-table-column label="更新时间" prop="updatedAt" min-width="156"/>
   <el-table-column label="操作" width="210" fixed="right">
    <template #default="{row}">
     <el-button type="info" size="small" @click="openDiagram(row)">流程图</el-button>
     <el-button type="info" size="small" @click="ElMessage.info('正在打开 BPMN 设计器：'+row.name)">设计</el-button>
     <el-button type="info" size="small" @click="row.state=row.state==='已激活'?'已挂起':'已激活'">{{row.state==='已激活'?'挂起':'激活'}}</el-button>
    </template>
   </el-table-column>
  </el-table>

  <el-dialog v-model="diagramOpen" :title="'流程查看 — '+(current?.name||'')" width="min(680px, 94vw)" destroy-on-close>
   <el-descriptions :column="2" border size="small" v-if="current">
    <el-descriptions-item label="流程 Key">{{current.key}}</el-descriptions-item>
    <el-descriptions-item label="当前版本">{{current.version}}</el-descriptions-item>
    <el-descriptions-item label="候选角色">{{current.roles}}</el-descriptions-item>
    <el-descriptions-item label="节点说明">{{current.waitNode}}</el-descriptions-item>
   </el-descriptions>
   <template #footer><el-button @click="diagramOpen=false">关闭</el-button></template>
  </el-dialog>
 </main>
</template>
<script setup>
import { computed, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'

const query = reactive({ name: '', key: '', state: '' })
const defs = ref([
  { key: 'owp_research_init_v1', name: '科研项目立项审批与评审流程', version: 'V3', state: '已激活', updater: '张帆', updatedAt: '2026-12-02 14:20:00', roles: '科研管理岗、专家评审组', waitNode: 'WaitReviewNode（等待评审结论同事务推进）' },
  { key: 'owp_tech_support_plan_v1', name: '技术支持方案评审流程', version: 'V1', state: '已激活', updater: '李建国', updatedAt: '2026-11-28 09:45:00', roles: '技术主管、评审组织人', waitNode: 'PlanReviewWait（等待方案评审结论回写）' },
  { key: 'owp_research_accept_v1', name: '科研项目结题验收流程', version: 'V2', state: '已激活', updater: '刘敏', updatedAt: '2026-11-19 16:10:00', roles: '项目负责人、验收评审组', waitNode: 'AcceptReviewWait（验收结论联动归档）' },
])
const applied = reactive({ name: '', key: '', state: '' })
const diagramOpen = ref(false)
const current = ref(null)

const filtered = computed(() => defs.value.filter(d =>
  (!applied.name || d.name.includes(applied.name.trim())) &&
  (!applied.key || d.key.includes(applied.key.trim())) &&
  (!applied.state || d.state === applied.state)
))

function applySearch() { Object.assign(applied, query) }
function resetQuery() { Object.assign(query, { name: '', key: '', state: '' }); Object.assign(applied, query) }
function openDiagram(row) { current.value = row; diagramOpen.value = true }
</script>
<style scoped>
.flow-reuse { padding: 16px 20px; overflow: auto; flex: 1; min-height: 0; }
.flow-query-bar { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 10px; margin-bottom: 14px; }
</style>
