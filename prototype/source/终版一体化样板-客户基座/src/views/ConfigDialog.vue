<template>
 <el-dialog v-model="visible" class="cfg-dialog" :title="title" width="min(900px, 95vw)" destroy-on-close draggable :close-on-click-modal="false">
  <CDetail v-if="screen==='detail' && current" class="cfg-detail" :data="current" :fields="[]" :enable-navigation="false" :enable-export="false" @handle-cancel="close">
   <el-descriptions :column="1" border size="small">
    <el-descriptions-item label="名称">{{current.name}}</el-descriptions-item>
    <el-descriptions-item label="编码">{{current.code}}</el-descriptions-item>
    <el-descriptions-item label="版本 / 状态">V{{current.versionNo}} / {{stateLabels[current.state]}}</el-descriptions-item>
    <el-descriptions-item label="发布时间">{{current.publishedAt||'未发布'}}</el-descriptions-item>
    <el-descriptions-item v-if="sheet" label="个人结论方案">{{conclusionModes[current.conclusionMode||'PASS_FAIL']}}</el-descriptions-item>
    <template v-if="!sheet">
     <el-descriptions-item label="适用业务">{{scopeLabels[current.scope.bizType]}} / {{stageText(current.scope)}}</el-descriptions-item>
     <el-descriptions-item label="最少专家数">{{current.minExpertCount}} 人</el-descriptions-item>
     <el-descriptions-item label="暂缓判定">{{deferRuleText(current.deferRule)}}</el-descriptions-item>
    </template>
   </el-descriptions>
   <el-divider content-position="left">{{sheet?'评分项':'判定条件'}}</el-divider>
   <template v-if="sheet">
    <el-table :data="current.dimensions" size="small" border>
     <el-table-column label="排序" prop="sort" width="58"/>
     <el-table-column label="编码" prop="code" width="90"/>
     <el-table-column label="评分项" prop="label" min-width="115"/>
     <el-table-column label="分值范围" width="96"><template #default="{row}">0–{{row.maxScore}} 分</template></el-table-column>
     <el-table-column label="评分标准" min-width="200"><template #default="{row}"><span class="cfg-std-cell">{{row.description||'—'}}</span></template></el-table-column>
    </el-table>
    <p class="cfg-muted">满分 {{current.fullScore}} 分。分项评分、评审意见和个人结论（{{conclusionModes[current.conclusionMode||'PASS_FAIL']}}）均必填。</p>
   </template>
   <RuleGroups v-else :model="current.expression" readonly/>
   <el-divider content-position="left">版本记录</el-divider>
   <el-table :data="history" border size="small">
    <el-table-column label="版本" width="70"><template #default="{row}">V{{row.versionNo}}</template></el-table-column>
    <el-table-column label="状态" width="90"><template #default="{row}">{{stateLabels[row.state]}}</template></el-table-column>
    <el-table-column label="发布时间" min-width="136"><template #default="{row}">{{row.publishedAt||'未发布'}}</template></el-table-column>
    <el-table-column label="操作" min-width="120">
     <template #default="{row}">
      <span v-if="row.versionId===current.versionId" class="cfg-muted">当前查看</span>
      <el-button v-else link type="primary" @click="read(row.versionId)">查看此版本</el-button>
      <el-button v-if="row.state==='DRAFT'" link type="primary" @click="startEdit(row)">修改</el-button>
     </template>
    </el-table-column>
   </el-table>
   <template #footer-buttons>
    <el-button v-if="!sheet" @click="openTrial()">试算</el-button>
    <el-button v-if="sheet" @click="previewSheet(current)">预览</el-button>
    <el-button v-if="current.state==='DRAFT'" @click="startEdit(current)">修改</el-button>
    <el-button v-else @click="nextVersion">新建版本</el-button>
    <el-button v-if="current.state==='DRAFT'" type="primary" @click="stateAction('publish')">发布</el-button>
    <el-button v-if="current.state==='PUBLISHED'" @click="stateAction('disable')">停用</el-button>
   </template>
  </CDetail>
  <template v-else-if="screen==='edit' && draft">
   <el-alert v-if="creatingVersion" title="以该版本创建新草稿，已发布内容及历史轮次不变。" type="info" show-icon :closable="false" class="cfg-spaced"/>
   <el-form :model="draft" label-width="116px" @submit.prevent="save">
    <el-form-item v-if="sheet || draft.code" label="编码" :required="sheet">
     <el-input v-model="draft.code" aria-label="编码" maxlength="64" :disabled="!!draft.id" placeholder="例如 SS-RD-INIT"/>
    </el-form-item>
    <el-form-item label="名称" required><el-input v-model="draft.name" aria-label="名称" maxlength="120" :placeholder="'请输入'+(sheet?'评分表':'评审规则')+'名称'"/></el-form-item>
    <el-form-item v-if="sheet" label="个人结论方案" required>
     <el-radio-group v-model="draft.conclusionMode" aria-label="个人结论方案">
      <el-radio value="PASS_FAIL">通过 / 不通过</el-radio>
      <el-radio value="PASS_FAIL_DEFER">通过 / 不通过 / 暂缓</el-radio>
     </el-radio-group>
    </el-form-item>
    <template v-if="!sheet">
     <el-form-item label="适用业务" required>
      <el-select v-model="draft.scope.bizType" aria-label="适用业务" @change="draft.scope.stageCode=''">
       <el-option v-for="(label,k) in scopeLabels" :key="k" :value="k" :label="label"/>
      </el-select>
     </el-form-item>
     <el-form-item label="适用阶段" required>
      <el-select v-model="draft.scope.stageCode" aria-label="适用阶段">
       <el-option v-for="(label,k) in stages[draft.scope.bizType]" :key="k" :value="k" :label="label"/>
      </el-select>
     </el-form-item>
     <el-form-item label="最少专家数" required>
      <el-input-number v-model="draft.minExpertCount" :min="1" :max="30" :precision="0" controls-position="right" aria-label="最少专家数"/>
     </el-form-item>
     <el-form-item label="暂缓判定">
      <div class="cfg-line" style="flex-wrap:wrap;gap:8px;">
       <el-switch v-model="draft.deferRule.enabled" aria-label="启用暂缓判定" active-text="启用" inactive-text="不启用"/>
       <template v-if="draft.deferRule.enabled">
        <span>暂缓比例</span>
        <el-select v-model="draft.deferRule.operator" aria-label="暂缓比例运算符" style="width:74px">
         <el-option v-for="(label,k) in deferOperators" :key="k" :value="k" :label="label"/>
        </el-select>
        <el-input v-model="draft.deferRule.threshold" inputmode="decimal" maxlength="6" aria-label="暂缓比例阈值" style="width:118px">
         <template #append>%</template>
        </el-input>
        <span class="cfg-muted">优先判暂缓：触发即定论「暂缓」，未触发再判通过/不通过</span>
       </template>
      </div>
     </el-form-item>
    </template>
   </el-form>
   <template v-if="sheet">
    <div class="cfg-line cfg-section"><strong>评分项</strong><span class="cfg-muted">每项最低 0 分，统一 100 分制；评分标准选填（最多 500 字）。</span><strong class="cfg-end" data-total>合计 {{total}} / 100 分</strong></div>
    <el-table :data="draft.dimensions" size="small" border>
     <el-table-column type="index" label="顺序" width="52"/>
     <el-table-column label="编码" width="96"><template #default="{row}"><el-input v-model="row.code" maxlength="64" aria-label="评分项编码" placeholder="编码" size="small"/></template></el-table-column>
     <el-table-column label="评分项名称" min-width="116"><template #default="{row}"><el-input v-model="row.label" maxlength="120" aria-label="评分项名称" placeholder="输入名称" size="small"/></template></el-table-column>
     <el-table-column label="最高分" width="76"><template #default="{row}"><el-input v-model="row.maxScore" inputmode="decimal" aria-label="最高分" maxlength="6" size="small"/></template></el-table-column>
     <el-table-column label="评分标准（选填）" min-width="210"><template #default="{row}"><el-input v-model="row.description" type="textarea" :autosize="{minRows:2,maxRows:4}" maxlength="500" aria-label="评分标准" placeholder="示例：25–30分：依据充分；15–24分：基本可行…" size="small"/></template></el-table-column>
     <el-table-column label="操作" width="132">
      <template #default="{$index}">
       <el-button link type="primary" :disabled="$index===0" @click="move($index,-1)">上移</el-button>
       <el-button link type="primary" :disabled="$index===draft.dimensions.length-1" @click="move($index,1)">下移</el-button>
       <el-button link type="danger" :disabled="draft.dimensions.length===1" @click="draft.dimensions.splice($index,1)">删除</el-button>
      </template>
     </el-table-column>
    </el-table>
    <div class="cfg-line cfg-spaced"><el-button size="small" :disabled="draft.dimensions.length>=30" @click="draft.dimensions.push(blankDim())">添加评分项</el-button><span class="cfg-muted">所有评分项分数均必填，评分标准供专家打分参考。</span></div>
    <el-descriptions :column="1" border size="small">
     <el-descriptions-item label="评审意见">必填，专家填写文字意见</el-descriptions-item>
     <el-descriptions-item label="个人结论">必选，{{conclusionModes[draft.conclusionMode||'PASS_FAIL']}}，不按总分自动推断</el-descriptions-item>
    </el-descriptions>
   </template>
   <RuleGroups v-else :model="draft.expression"/>
   <el-alert v-if="error" class="cfg-spaced cfg-error" type="error" :title="error" :closable="false" show-icon/>
  </template>
  <template #footer v-if="screen==='edit'">
   <el-button @click="close">取消</el-button>
   <el-button v-if="sheet" @click="previewSheet(draft)">预览</el-button>
   <el-button type="primary" :loading="busy" @click="save">保存草稿</el-button>
  </template>
 </el-dialog>
 <SheetPreview v-if="sheet && previewTarget" v-model="previewOpen" :record="previewTarget"/>
 <TrialDialog v-if="!sheet && trialTarget" v-model="trialOpen" :record="trialTarget" :api="api"/>
</template>
<script setup>
import {computed,ref} from 'vue'
import {ElMessage,ElMessageBox} from 'element-plus'
import CDetail from '@/components/CDetail.vue'
import RuleGroups from './RuleGroups.vue'
import SheetPreview from './SheetPreview.vue'
import TrialDialog from './TrialDialog.vue'
import {scopeLabels,stages,units,conclusionModes,deferOperators,deferRuleText} from '../rules'
import {stateLabels} from '../mock-transport'
const props=defineProps({kind:String,api:Object})
const emit=defineEmits(['changed'])
const visible=ref(false),screen=ref('detail'),current=ref(),draft=ref(),history=ref([]),creatingVersion=ref(false),busy=ref(false),error=ref('')
const trialOpen=ref(false),trialTarget=ref(),previewOpen=ref(false),previewTarget=ref()
const sheet=computed(()=>props.kind==='scoreSheet')
const name=computed(()=>sheet.value?'评分表':'评审规则')
const title=computed(()=>screen.value==='detail'?'查看'+name.value:creatingVersion.value?'新建'+name.value+'版本':draft.value?.id?'修改'+name.value:'新增'+name.value)
const stageText=scope=>stages[scope.bizType]?.[scope.stageCode]
const copy=v=>JSON.parse(JSON.stringify(v))
const blankDim=()=>({code:'',label:'',maxScore:'',description:'',required:true})
const total=computed(()=>(draft.value?.dimensions||[]).reduce((sum,d)=>sum+(units(d.maxScore)||0),0)/100)
function move(i,by){const dims=draft.value.dimensions;[dims[i],dims[i+by]]=[dims[i+by],dims[i]]}
function close(){visible.value=false}
async function read(versionId){
 try{
  const detail = await props.api.detail(versionId)
  current.value = detail
  history.value = await props.api.versions(detail.id)
  screen.value='detail';visible.value=true
 }catch(e){ElMessage.error(e.message)}
}
function startEdit(row=null,fork=false){
 error.value='';creatingVersion.value=fork
 const initial=sheet.value
  ?{conclusionMode:'PASS_FAIL',dimensions:[blankDim()],opinionRequired:true,decisionRequired:true}
  :{scope:{bizType:'RESEARCH',stageCode:'INIT'},minExpertCount:3,deferRule:{enabled:false,operator:'GT',threshold:30},expression:{mode:'AND',groups:[{mode:'AND',conditions:[{type:'PASS_RATE',operator:'GT',threshold:50}]}]}}
 const base=row?copy(row):null
 if(base&&sheet.value&&!base.conclusionMode)base.conclusionMode='PASS_FAIL'
 if(base&&!sheet.value&&!base.deferRule)base.deferRule={enabled:false,operator:'GT',threshold:30}
 draft.value=base?{...base,baseVersionId:row.versionId}:{name:'',code:'',...initial}
 screen.value='edit';visible.value=true
}
function nextVersion(){
 const existing=history.value.find(v=>v.state==='DRAFT')
 if(existing){ElMessage.info('已有未发布草稿，已打开该草稿。');startEdit(existing)}
 else startEdit(current.value,true)
}
async function save(){
 if(busy.value)return
 busy.value=true;error.value=''
 try{
  const d=draft.value
  if(!d.name.trim()||d.name.length>120)throw Error('请填写有效名称（1–120 字）。')
  if(sheet.value&&d.code.length>64)throw Error('编码不能超过 64 位。')
  const payload={id:d.id,versionId:d.state==='DRAFT'?d.versionId:undefined,baseVersionId:d.baseVersionId,name:d.name,code:d.code,requestId:crypto.randomUUID(),...(sheet.value?{conclusionMode:d.conclusionMode||'PASS_FAIL',dimensions:d.dimensions,opinionRequired:true,decisionRequired:true}:{scope:d.scope,minExpertCount:d.minExpertCount,deferRule:d.deferRule,expression:d.expression})}
  const {draftVersionId}=await (d.state==='DRAFT'?props.api.updateDraft(payload):props.api.insertDraft(payload))
  await read(draftVersionId);emit('changed');ElMessage.success('草稿已保存')
 }catch(e){error.value=e.message}
 finally{busy.value=false}
}
async function stateAction(action,row=current.value){
 const publishing=action==='publish'
 try{
  await ElMessageBox.confirm(
   publishing?'新评审轮次可选用此版本。既有轮次仍使用原先选定的版本。':'停用后新评审轮次不可选用此版本，已经引用的轮次不受影响。',
   publishing?'发布 V'+row.versionNo:'停用 V'+row.versionNo,
   {type:'warning',confirmButtonText:publishing?'确认发布':'确认停用',cancelButtonText:'返回'})
  await (publishing?props.api.publish(row.versionId,{requestId:crypto.randomUUID()}):props.api.disable(row.versionId,{requestId:crypto.randomUUID()}))
  if(visible.value)await read(row.versionId)
  emit('changed');ElMessage.success(publishing?'已发布':'已停用')
 }catch(e){if(e instanceof Error)ElMessage.error(e.message)}
}
function previewSheet(row){previewTarget.value=copy(row);previewOpen.value=true}
function openTrial(row=current.value){trialTarget.value=row;trialOpen.value=true}
defineExpose({read,startEdit,stateAction,openTrial})
</script>
