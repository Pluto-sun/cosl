<template>
 <el-descriptions v-if="readonly" :column="1" size="small" border>
  <el-descriptions-item label="组间关系">{{modeLabels[model.mode]}}</el-descriptions-item>
  <el-descriptions-item v-for="(g,i) in model.groups" :key="i" :label="'条件组 '+(i+1)">
   <strong>{{modeLabels[g.mode]}}</strong><div v-for="(c,j) in g.conditions" :key="j">{{j+1}}. {{conditionText(c)}}</div>
  </el-descriptions-item>
 </el-descriptions>
 <template v-else>
  <div class="cfg-line">
   <strong>组间关系</strong>
   <el-select v-model="model.mode" aria-label="组间关系" class="cfg-mode"><el-option v-for="(label,k) in modeLabels" :key="k" :value="k" :label="label"/></el-select>
   <span class="cfg-muted">先算每组，再计算组间关系。</span>
  </div>
  <div v-for="(group,i) in model.groups" :key="i" class="cfg-group">
   <div class="cfg-line cfg-group-head">
    <strong>条件组 {{i+1}}</strong>
    <el-select v-model="group.mode" :aria-label="'第 '+(i+1)+' 组组内关系'" size="small" class="cfg-mode"><el-option v-for="(label,k) in modeLabels" :key="k" :value="k" :label="label"/></el-select>
    <el-button link type="danger" class="cfg-end" :disabled="model.groups.length===1" @click="model.groups.splice(i,1)">移除此组</el-button>
   </div>
   <div class="cfg-condition" v-for="(c,j) in group.conditions" :key="j">
    <span class="cfg-muted">{{j+1}}.</span>
    <el-select v-model="c.type" aria-label="条件类型" @change="typeChanged(c)">
     <el-option v-for="(label,k) in labels" :key="k" :value="k" :label="label"/>
    </el-select>
    <template v-if="withThreshold(c.type)">
     <el-select v-model="c.operator" aria-label="比较运算符">
      <el-option v-for="(label,k) in operators" :key="k" :value="k" :label="label"/>
     </el-select>
     <el-input :model-value="c.threshold" @update:model-value="c.threshold=$event" inputmode="decimal" maxlength="7" aria-label="条件阈值">
      <template #append>{{c.type==='PASS_RATE'?'%':c.type==='AVERAGE'?'分':'人'}}</template>
     </el-input>
    </template>
    <el-button link type="danger" class="cfg-end" :disabled="group.conditions.length===1" @click="group.conditions.splice(j,1)">移除</el-button>
   </div>
   <el-button size="small" :disabled="group.conditions.length>=6" @click="group.conditions.push(defaultCond())">添加条件</el-button>
  </div>
  <el-button size="small" :disabled="model.groups.length>=5" @click="model.groups.push({mode:'AND',conditions:[defaultCond()]})">添加条件组</el-button>
 </template>
</template>
<script setup>
import {conditionText,labels,operators,modeLabels,withThreshold} from '../rules'
defineProps({model:Object,readonly:Boolean})
const defaultCond=()=>({type:'PASS_RATE',operator:'GT',threshold:50})
function typeChanged(c){
 delete c.operator;delete c.threshold
 if(withThreshold(c.type)){c.operator='GT';c.threshold={PASS_RATE:50,AVERAGE:80,PASS_COUNT:1}[c.type]}
}
</script>
