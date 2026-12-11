<template>
 <div class="m5-launch-page">
  <div class="cfg-controls m5-launch-controls">
   <el-form inline class="cfg-query" @submit.prevent>
    <el-form-item label="模板名称">
     <el-input v-model="keyword" clearable placeholder="搜索可见已发布模板"/>
    </el-form-item>
    <el-form-item label="模板分类">
     <el-select v-model="category" clearable placeholder="全部分类">
      <el-option v-for="c in TEMPLATE_CATEGORIES" :key="c" :label="c" :value="c"/>
     </el-select>
    </el-form-item>
    <el-form-item>
     <el-button @click="keyword='';category=''">重置</el-button>
    </el-form-item>
   </el-form>
   <div class="cfg-line cfg-toolbar">
    <span class="cfg-muted">当前可见已发布模板 <strong>{{visibleTemplates.length}}</strong> 个（按登录人部门「{{me.dept}}」与角色实时过滤；按绑定零代码表单 JSON 动态渲染，提交时先调零代码平台保存数据得 <code>formDataId</code> 再发起流程）。</span>
    <div class="cfg-end m5-role-switch">
     <span class="cfg-muted">模拟发起人：</span>
     <el-select v-model="store.currentUserId" size="small" style="width:196px" aria-label="切换轻审批发起人">
      <el-option v-for="u in DEMO_USERS" :key="u.id" :label="u.name + '（' + u.dept + '）'" :value="u.id"/>
     </el-select>
    </div>
   </div>
  </div>

  <div class="launch-groups">
   <section v-for="g in grouped" :key="g.category" class="launch-group">
    <h3 class="launch-cat">{{g.category}}（{{g.items.length}}）</h3>
    <div class="launch-grid">
     <article v-for="t in g.items" :key="t.id" class="launch-card" @click="selectedTemplate = t">
      <div class="lc-icon" :style="{background: t.color || '#065798'}">{{t.name.slice(0,1)}}</div>
      <div class="lc-body">
       <div class="lc-title">
        <strong>{{t.name}}</strong>
        <el-tag size="small" type="info">V{{t.version}}</el-tag>
       </div>
       <p class="lc-desc">{{t.description || '点击填写零代码表单发起审批'}}</p>
       <div class="lc-meta">
        <span>表单：{{t.formName || t.formId}}（{{fieldCountOf(t.formId)}} 项）</span>
        <span class="lc-cta">立即发起 ›</span>
       </div>
      </div>
     </article>
    </div>
   </section>
   <el-empty v-if="!grouped.length" description="当前身份暂无可见的已发布审批模板"/>
  </div>

  <DynamicFormDialog v-if="selectedTemplate" :template="selectedTemplate" @close="selectedTemplate=null" @submitted="onSubmitted"/>
 </div>
</template>
<script setup>
import {computed, ref} from 'vue'
import DynamicFormDialog from './DynamicFormDialog.vue'
import {DEMO_USERS, TEMPLATE_CATEGORIES, currentUser, getLowCodeFormFields, isTemplateVisibleToUser, store} from '../approval-store'

const emit = defineEmits(['launched'])
const keyword = ref('')
const category = ref('')
const selectedTemplate = ref(null)
const me = computed(() => currentUser())

function fieldCountOf(formId) {
  return getLowCodeFormFields(formId).length
}

const visibleTemplates = computed(() => {
  const kw = keyword.value.trim().toLowerCase()
  return store.templates.filter(t => {
    if (!isTemplateVisibleToUser(t, me.value)) return false
    if (category.value && t.category !== category.value) return false
    if (kw && !t.name.toLowerCase().includes(kw) && !t.code.toLowerCase().includes(kw)) return false
    return true
  })
})

const grouped = computed(() => {
  const map = new Map()
  for (const t of visibleTemplates.value) {
    const k = t.category || '其他'
    if (!map.has(k)) map.set(k, [])
    map.get(k).push(t)
  }
  return [...map.entries()].map(([cat, items]) => ({category: cat, items}))
})

function onSubmitted(inst) {
  selectedTemplate.value = null
  emit('launched', inst)
}
</script>
<style scoped>
.m5-launch-page{flex:1;min-height:0;overflow:auto;padding:0 20px 24px;background:#fff;box-sizing:border-box}
.m5-launch-controls{border-bottom:1px solid var(--el-border-color-lighter);margin-bottom:16px}
.m5-role-switch{display:inline-flex;align-items:center;gap:6px}
.launch-group{margin-bottom:20px}
.launch-cat{margin:0 0 12px;font-size:14px;color:#1f2d3d;padding-left:8px;border-left:3px solid var(--el-color-primary)}
.launch-grid{display:grid;grid-template-columns:repeat(auto-fill, minmax(300px, 1fr));gap:12px}
.launch-card{display:flex;gap:12px;padding:13px 15px;border:1px solid var(--el-border-color-light);border-radius:4px;background:#fafcff;cursor:pointer;transition:border-color .15s,box-shadow .15s}
.launch-card:hover{border-color:var(--el-color-primary);box-shadow:0 2px 10px rgba(6,87,152,.12);background:#fff}
.lc-icon{width:38px;height:38px;border-radius:4px;color:#fff;font-size:16px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.lc-body{min-width:0;flex:1}
.lc-title{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:14px;color:#1f2d3d}
.lc-desc{margin:5px 0 8px;font-size:12px;color:#606266;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.lc-meta{display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#909399;gap:8px}
.lc-cta{color:var(--el-color-primary);font-weight:600;flex-shrink:0}
</style>
