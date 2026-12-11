<template>
 <el-dialog v-model="show" title="评审规则试算" append-to-body width="min(810px, 94vw)" draggable :close-on-click-modal="false" destroy-on-close class="cfg-dialog cfg-trial">
  <div class="cfg-line cfg-spaced"><strong>{{record.name}} · V{{record.versionNo}}</strong><span class="cfg-muted">最少 {{record.minExpertCount}} 人 · {{deferRuleText(record.deferRule)}}</span></div>
  <div class="cfg-line cfg-spaced">
   <span>样本场景</span>
   <el-select v-model="caseKey" aria-label="样本场景" style="width:245px" @change="reset">
    <el-option v-for="(example,key) in availableCases" :key="key" :value="key" :label="example.label"/>
   </el-select>
   <el-button size="small" @click="reset">恢复样本</el-button>
   <el-button size="small" :disabled="samples.length>=30" @click="samples.push({score:'',decision:'',leader:false})">添加专家</el-button>
  </div>
  <el-table :data="samples" size="small" border>
   <el-table-column type="index" label="序号" width="58"/>
   <el-table-column label="专家" min-width="77"><template #default="{$index}">样本 {{ $index+1 }}</template></el-table-column>
   <el-table-column label="总分（0–100）" min-width="115"><template #default="{row}"><el-input v-model="row.score" inputmode="decimal" maxlength="6" size="small" aria-label="试算总分"/></template></el-table-column>
   <el-table-column label="个人结论" min-width="136">
    <template #default="{row}">
     <el-select v-model="row.decision" size="small" aria-label="试算个人结论" placeholder="请选择">
      <el-option label="通过" value="PASS"/>
      <el-option label="不通过" value="FAIL"/>
      <el-option v-if="record.deferRule?.enabled" label="暂缓" value="DEFER"/>
     </el-select>
    </template>
   </el-table-column>
   <el-table-column label="组长" width="90"><template #default="{row,$index}">
    <el-checkbox :model-value="row.leader" :aria-label="'设样本 '+($index+1)+' 为组长'" @change="checked=>setLeader($index,checked)"/>
   </template></el-table-column>
   <el-table-column label="操作" width="70"><template #default="{$index}"><el-button link type="danger" @click="samples.splice($index,1)">移除</el-button></template></el-table-column>
  </el-table>
  <p class="cfg-muted">所有样本均计入分母，个人结论独立于总分。任一条件组含组长条件时须选一位组长。</p>
  <el-alert v-if="error" class="cfg-error" :title="error" type="error" show-icon :closable="false"/>
  <template v-if="result">
   <el-divider content-position="left">试算结果</el-divider>
   <el-alert :title="result.conclusion==='PASS'?'试算通过':result.conclusion==='DEFER'?'试算暂缓（优先触发暂缓阈值）':'试算不通过'" :type="result.conclusion==='PASS'?'success':result.conclusion==='DEFER'?'warning':'error'" show-icon :closable="false"/>
   <div class="cfg-line cfg-spaced cfg-stat" aria-label="试算统计">
    <span>专家 {{result.statistics.count}} 人（分母）</span><span>通过 {{result.statistics.agree}} 人（{{result.statistics.rate}}%）</span><span v-if="record.deferRule?.enabled">暂缓 {{result.statistics.defer}} 人（{{result.statistics.deferRate}}%）</span><span>平均总分 {{result.statistics.average}} 分</span>
   </div>
   <div v-if="result.deferEvaluation?.enabled" class="cfg-group">
    <div class="cfg-line"><strong>暂缓判定（优先校验）</strong><el-tag size="small" :type="result.deferEvaluation.matched?'warning':'info'">{{result.deferEvaluation.matched?'命中暂缓':'未命中，继续判通过/不通过'}}</el-tag></div>
    <p class="cfg-muted" style="margin:6px 0 0">{{result.deferEvaluation.rule}} · 样本实际：{{result.deferEvaluation.actual}}</p>
   </div>
   <p class="cfg-muted">组间：{{modeLabels[record.expression.mode]}}。显示最多两位小数，实际比较使用未舍入原始总和交叉乘法。</p>
   <div class="cfg-group" v-for="(g,i) in result.groups" :key="i">
    <div class="cfg-line"><strong>第 {{i+1}} 组 · {{modeLabels[g.mode]}}</strong><el-tag size="small" :type="g.pass?'success':'danger'">{{g.pass?'满足':'不满足'}}</el-tag></div>
    <el-table :data="g.conditions" size="small" border>
     <el-table-column label="判定条件" prop="rule" min-width="130"/>
     <el-table-column label="样本结果" prop="actual" min-width="142"/>
     <el-table-column label="判定" width="92"><template #default="{row}">{{row.pass?'满足':'不满足'}}</template></el-table-column>
    </el-table>
   </div>
  </template>
  <template #footer><el-button @click="show=false">关闭</el-button><el-button type="primary" @click="calculate">开始试算</el-button></template>
 </el-dialog>
</template>
<script setup>
import {computed,nextTick,ref,watch} from 'vue'
import {loadCase,sampleCases,modeLabels,deferRuleText} from '../rules'
const props=defineProps({record:Object,api:Object})
const show=defineModel({type:Boolean})
const availableCases=computed(()=>props.record?.deferRule?.enabled?sampleCases:Object.fromEntries(Object.entries(sampleCases).filter(([k])=>k!=='defer')))
const caseKey=ref('baseline'),samples=ref(loadCase('baseline')),result=ref(),error=ref('')
function reset(){samples.value=loadCase(caseKey.value);result.value=null;error.value=''}
function setLeader(i,checked){samples.value.forEach((s,j)=>s.leader=checked&&i===j)}
watch(samples,()=>{result.value=null;error.value=''},{deep:true})
watch(show,v=>{if(v){caseKey.value='baseline';reset()}})
async function calculate(){
 result.value=null;error.value=''
 try{result.value=await props.api.trial(props.record.versionId,{samples:samples.value})}
 catch(e){error.value=e.message}
 await nextTick()
 document.querySelector('.cfg-trial :is(.cfg-stat,.cfg-error)')?.scrollIntoView({block:'nearest'})
}
</script>
