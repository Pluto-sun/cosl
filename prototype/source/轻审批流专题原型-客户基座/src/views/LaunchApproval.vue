<template>
 <div class="launch-page">
  <div class="launch-head">
   <div>
    <h2>发起审批</h2>
    <p>选择已发布的轻审批模板，填写自动生成的动态表单即可发起流转；新发布模板实时生效。</p>
   </div>
   <el-input v-model="keyword" clearable placeholder="搜索审批模板名称" style="width:240px"/>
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
       <p class="lc-desc">{{t.description || '点击填写表单发起审批'}}</p>
       <div class="lc-meta">{{t.formSchema.length}} 个表单项 · 点击立即发起</div>
      </div>
     </article>
    </div>
   </section>
   <el-empty v-if="!grouped.length" description="暂无可见的已发布审批模板"/>
  </div>

  <DynamicFormDialog v-if="selectedTemplate" :template="selectedTemplate" @close="selectedTemplate=null" @submitted="onSubmitted"/>
 </div>
</template>
<script setup>
import {computed, ref} from 'vue'
import DynamicFormDialog from './DynamicFormDialog.vue'
import {store, currentUser} from '../approval-store'

const emit = defineEmits(['launched'])
const keyword = ref('')
const selectedTemplate = ref(null)

const visibleTemplates = computed(() => {
  const me = currentUser()
  return store.templates.filter(t => {
    if (t.status !== 'PUBLISHED') return false
    if (keyword.value && !t.name.includes(keyword.value)) return false
    const vis = t.visibility || {scope: 'ALL'}
    if (vis.scope === 'DEPT' && vis.depts?.length && !vis.depts.includes(me.dept)) return false
    if (vis.scope === 'ROLE' && vis.roles?.length && !vis.roles.some(r => me.roles.includes(r))) return false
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
  return [...map.entries()].map(([category, items]) => ({category, items}))
})

function onSubmitted(inst) {
  selectedTemplate.value = null
  emit('launched', inst)
}
</script>
<style scoped>
.launch-page{height:100%;overflow:auto;padding:18px 20px;background:#fff;box-sizing:border-box}
.launch-head{display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #ebeef5;padding-bottom:12px;margin-bottom:18px}
.launch-head h2{margin:0;font-size:17px;color:#1f2d3d}
.launch-head p{margin:4px 0 0;font-size:12px;color:#606266}
.launch-group{margin-bottom:22px}
.launch-cat{margin:0 0 12px;font-size:14px;color:#1f2d3d;padding-left:8px;border-left:3px solid #065798}
.launch-grid{display:grid;grid-template-columns:repeat(auto-fill, minmax(290px, 1fr));gap:14px}
.launch-card{display:flex;gap:12px;padding:14px 16px;border:1px solid #e4e7ed;border-radius:8px;background:#fafcff;cursor:pointer;transition:all .15s}
.launch-card:hover{border-color:#065798;box-shadow:0 4px 12px rgba(6,87,152,.12);background:#fff}
.lc-icon{width:42px;height:42px;border-radius:8px;color:#fff;font-size:18px;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.lc-body{min-width:0;flex:1}
.lc-title{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:14px;color:#1f2d3d}
.lc-desc{margin:6px 0 8px;font-size:12px;color:#606266;line-height:1.45;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.lc-meta{font-size:11px;color:#065798}
</style>
