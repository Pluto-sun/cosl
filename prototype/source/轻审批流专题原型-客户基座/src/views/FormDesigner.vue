<template>
 <div class="fd-shell">
  <!-- 左栏：10 种常用控件库 -->
  <aside class="fd-left">
   <div class="fd-panel-title">基础控件库（点击或拖入画布）</div>
   <div class="fd-palette">
    <div v-for="item in FIELD_PALETTE" :key="item.type" class="fd-pill" draggable="true"
     @dragstart="onDragPalette($event, item)" @click="addField(item)">
     <el-icon><component :is="'Icon' + item.icon"/></el-icon>
     <span>{{item.label}}</span>
    </div>
   </div>
   <div class="fd-left-tip">
    <strong>提示：</strong>「数字 / 金额」「下拉单选」「部门选择」字段可直接用于第 3 步流程中的条件分支分流。
   </div>
  </aside>

  <!-- 中栏：所见即所得表单画布 -->
  <section class="fd-center" @dragover.prevent @drop="onDropCanvas">
   <div class="fd-canvas-head">
    <span>表单预览画布（共 {{fields.length}} 个字段）</span>
    <span class="fd-canvas-sub">点击字段卡片可在右侧配置标题、必填与选项</span>
   </div>
   <div class="fd-canvas-body">
    <div v-if="!fields.length" class="fd-empty">从左侧点击或拖拽控件到此处构建审批表单</div>
    <div v-for="(f, idx) in fields" :key="f.key" class="fd-item" :class="{'is-selected': selectedIdx===idx}"
     draggable="true" @dragstart="onDragItem($event, idx)" @dragover.prevent @drop.stop="onDropItem(idx)"
     @click="selectedIdx=idx">
     <div class="fd-item-head">
      <div class="fd-item-label">
       <span v-if="f.required" class="fd-req">*</span>
       <strong>{{f.label}}</strong>
       <el-tag v-if="f.conditionable" size="small" type="info" effect="plain">可作条件</el-tag>
      </div>
      <div class="fd-item-ops" @click.stop>
       <button type="button" title="上移" :disabled="idx===0" @click="move(idx, -1)">↑</button>
       <button type="button" title="下移" :disabled="idx===fields.length-1" @click="move(idx, 1)">↓</button>
       <button type="button" title="复制" @click="cloneField(idx)">复制</button>
       <button type="button" class="is-danger" title="删除" @click="removeField(idx)">删除</button>
      </div>
     </div>
     <!-- 控件预览 -->
     <div class="fd-preview">
      <el-input v-if="f.type==='text'" disabled :placeholder="f.placeholder||'请输入内容'"/>
      <el-input v-else-if="f.type==='textarea'" type="textarea" :rows="2" disabled :placeholder="f.placeholder||'请输入详细说明'"/>
      <div v-else-if="f.type==='number'" class="fd-num-prev">
       <el-input disabled :placeholder="f.placeholder||'请输入数值'"/>
       <span v-if="f.unit" class="fd-unit">{{f.unit}}</span>
      </div>
      <el-date-picker v-else-if="f.type==='date'" disabled type="date" :placeholder="f.placeholder||'请选择日期'" style="width:100%"/>
      <el-date-picker v-else-if="f.type==='daterange'" disabled type="daterange" start-placeholder="开始日期" end-placeholder="结束日期" style="width:100%"/>
      <el-select v-else-if="f.type==='select'" disabled :placeholder="f.placeholder||'请选择'" style="width:100%"/>
      <div v-else-if="f.type==='checkbox'" class="fd-chk-prev">
       <el-checkbox v-for="o in (f.options||[])" :key="o" disabled>{{o}}</el-checkbox>
      </div>
      <el-input v-else-if="f.type==='user'" disabled :placeholder="f.placeholder||'选择平台人员（复用 sys_user）'" prefix-icon="IconUser"/>
      <el-input v-else-if="f.type==='dept'" disabled :placeholder="f.placeholder||'选择组织部门（复用 sys_org）'" prefix-icon="IconOfficeBuilding"/>
      <div v-else-if="f.type==='attachment'" class="fd-att-prev">
       <el-button size="small" disabled>点击上传附件</el-button>
       <span>{{f.tip||'支持 PDF / Word / 图片'}}</span>
      </div>
     </div>
    </div>
   </div>
  </section>

  <!-- 右栏：字段属性面板 -->
  <aside class="fd-right">
   <div class="fd-panel-title">字段属性配置</div>
   <el-form v-if="currentField" label-position="top" size="small" class="fd-prop-form">
    <el-form-item label="字段标题">
     <el-input v-model="currentField.label" maxlength="30"/>
    </el-form-item>
    <el-form-item label="字段标识（系统自动生成）">
     <el-input :model-value="currentField.key" disabled/>
    </el-form-item>
    <el-form-item v-if="['text','textarea','number','date','select','user','dept'].includes(currentField.type)" label="输入提示语">
     <el-input v-model="currentField.placeholder" maxlength="40"/>
    </el-form-item>
    <el-form-item v-if="currentField.type==='number'" label="数值单位">
     <el-input v-model="currentField.unit" placeholder="如：元 / 天 / 份" maxlength="10"/>
    </el-form-item>
    <el-form-item label="是否必填">
     <el-switch v-model="currentField.required" active-text="必填" inactive-text="选填"/>
    </el-form-item>
    <el-form-item v-if="['number','select','dept'].includes(currentField.type)" label="作为流程条件字段">
     <el-switch v-model="currentField.conditionable" active-text="允许分流" inactive-text="否"/>
    </el-form-item>
    <el-form-item v-if="['select','checkbox'].includes(currentField.type)" label="选项列表（每行一个）">
     <el-input type="textarea" :rows="4" :model-value="(currentField.options||[]).join('\n')"
      @update:model-value="updateOptions"/>
    </el-form-item>
    <el-form-item v-if="currentField.type==='attachment'" label="上传提示">
     <el-input v-model="currentField.tip" maxlength="60"/>
    </el-form-item>
   </el-form>
   <div v-else class="fd-empty-prop">请在中间画布点击选择一个表单字段进行配置</div>
  </aside>
 </div>
</template>
<script setup>
import {computed, ref} from 'vue'
import {FIELD_PALETTE, uid} from '../approval-store'

const props = defineProps({modelValue: {type: Array, required: true}})
const emit = defineEmits(['update:modelValue'])

const fields = computed({
  get: () => props.modelValue,
  set: v => emit('update:modelValue', v),
})
const selectedIdx = ref(0)
const dragPayload = ref(null)
const currentField = computed(() => fields.value[selectedIdx.value] || null)

function addField(paletteItem, insertAt = -1) {
  const f = {
    key: uid('f'),
    type: paletteItem.type,
    label: paletteItem.label,
    ...JSON.parse(JSON.stringify(paletteItem.defaultProps || {})),
  }
  const next = [...fields.value]
  if (insertAt >= 0) {
    next.splice(insertAt, 0, f)
    selectedIdx.value = insertAt
  } else {
    next.push(f)
    selectedIdx.value = next.length - 1
  }
  fields.value = next
}

function onDragPalette(e, item) {
  dragPayload.value = {kind: 'palette', item}
  e.dataTransfer.effectAllowed = 'copy'
}
function onDragItem(e, idx) {
  dragPayload.value = {kind: 'reorder', idx}
  e.dataTransfer.effectAllowed = 'move'
}
function onDropCanvas() {
  if (dragPayload.value?.kind === 'palette') {
    addField(dragPayload.value.item)
  }
  dragPayload.value = null
}
function onDropItem(targetIdx) {
  if (!dragPayload.value) return
  if (dragPayload.value.kind === 'palette') {
    addField(dragPayload.value.item, targetIdx)
  } else if (dragPayload.value.kind === 'reorder') {
    const from = dragPayload.value.idx
    if (from !== targetIdx) {
      const next = [...fields.value]
      const [moved] = next.splice(from, 1)
      next.splice(targetIdx, 0, moved)
      fields.value = next
      selectedIdx.value = targetIdx
    }
  }
  dragPayload.value = null
}

function move(idx, delta) {
  const to = idx + delta
  if (to < 0 || to >= fields.value.length) return
  const next = [...fields.value]
  const [item] = next.splice(idx, 1)
  next.splice(to, 0, item)
  fields.value = next
  selectedIdx.value = to
}
function cloneField(idx) {
  const src = fields.value[idx]
  const copy = JSON.parse(JSON.stringify(src))
  copy.key = uid('f')
  copy.label = src.label + '（副本）'
  const next = [...fields.value]
  next.splice(idx + 1, 0, copy)
  fields.value = next
  selectedIdx.value = idx + 1
}
function removeField(idx) {
  const next = fields.value.filter((_, i) => i !== idx)
  fields.value = next
  selectedIdx.value = Math.min(idx, next.length - 1)
}
function updateOptions(txt) {
  if (!currentField.value) return
  currentField.value.options = txt.split('\n').map(s => s.trim()).filter(Boolean)
}
</script>
<style scoped>
.fd-shell{display:grid;grid-template-columns:250px 1fr 290px;height:100%;background:#f2f4f7;overflow:hidden}
.fd-left,.fd-right{background:#fff;padding:14px;overflow:auto;border-right:1px solid #e4e7ed}
.fd-right{border-right:0;border-left:1px solid #e4e7ed}
.fd-panel-title{font-weight:600;font-size:13px;color:#1f2d3d;margin-bottom:12px;padding-left:8px;border-left:3px solid #065798}
.fd-palette{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.fd-pill{display:flex;align-items:center;gap:6px;padding:8px 9px;border:1px solid #dcdfe6;border-radius:6px;font-size:12px;color:#303133;background:#fafbfd;cursor:grab;user-select:none;transition:all .15s}
.fd-pill:hover{border-color:#065798;color:#065798;background:#eef5fc}
.fd-left-tip{margin-top:16px;padding:10px;border-radius:6px;background:#f4f8fc;color:#4a5c73;font-size:12px;line-height:1.5}
.fd-center{display:flex;flex-direction:column;min-width:0;overflow:hidden;padding:14px 20px}
.fd-canvas-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;font-size:13px;font-weight:600;color:#303133}
.fd-canvas-sub{font-size:12px;font-weight:400;color:#909399}
.fd-canvas-body{flex:1;overflow:auto;background:#fff;border-radius:8px;border:1px solid #e4e7ed;padding:16px 20px;box-shadow:0 1px 4px rgba(0,0,0,.04)}
.fd-empty{padding:48px 0;text-align:center;color:#909399;border:1px dashed #dcdfe6;border-radius:6px}
.fd-item{border:1px solid #ebeef5;border-radius:6px;padding:12px 14px;margin-bottom:10px;cursor:pointer;background:#fff;transition:all .15s}
.fd-item:hover{border-color:#9fc5e8;background:#fafcff}
.fd-item.is-selected{border-color:#065798;box-shadow:0 0 0 2px rgba(6,87,152,.12);background:#f8fbff}
.fd-item-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.fd-item-label{display:flex;align-items:center;gap:6px;font-size:13px;color:#1f2d3d}
.fd-req{color:#f56c6c;font-weight:700}
.fd-item-ops{display:flex;gap:6px}
.fd-item-ops button{border:1px solid #dcdfe6;background:#fff;border-radius:4px;font-size:12px;padding:2px 7px;cursor:pointer;color:#606266}
.fd-item-ops button:hover:not(:disabled){border-color:#065798;color:#065798}
.fd-item-ops button.is-danger:hover{border-color:#f56c6c;color:#f56c6c}
.fd-item-ops button:disabled{opacity:.4;cursor:not-allowed}
.fd-num-prev{display:flex;align-items:center;gap:8px}
.fd-unit{font-size:12px;color:#606266;white-space:nowrap}
.fd-chk-prev{display:flex;flex-wrap:wrap;gap:12px}
.fd-att-prev{display:flex;align-items:center;gap:10px;font-size:12px;color:#909399}
.fd-prop-form{padding-top:4px}
.fd-empty-prop{color:#909399;font-size:12px;text-align:center;margin-top:40px}
</style>
