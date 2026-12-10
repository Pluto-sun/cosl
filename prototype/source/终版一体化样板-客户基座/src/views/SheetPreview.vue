<template>
 <el-dialog v-model="show" title="评分表预览" append-to-body width="min(630px, 94vw)" destroy-on-close draggable :close-on-click-modal="false" class="cfg-dialog">
  <p><strong>{{record.name || '未命名评分表'}}</strong><span class="cfg-muted">　以下评分项均为专家必填</span></p>
  <el-table :data="record.dimensions" size="small" border>
   <el-table-column label="序号" type="index" width="64"/>
   <el-table-column label="评分项" min-width="120"><template #default="{row}">{{row.label||'未命名评分项'}}</template></el-table-column>
   <el-table-column label="评分标准" min-width="190"><template #default="{row}"><span style="white-space:pre-wrap;font-size:12px;color:#606266">{{row.description||'—'}}</span></template></el-table-column>
   <el-table-column label="分值范围" width="96"><template #default="{row}">0–{{row.maxScore===''?'待配置':row.maxScore}} 分</template></el-table-column>
   <el-table-column label="专家评分" width="98"><template #default><el-input readonly placeholder="必填" size="small" aria-label="专家评分示例"/></template></el-table-column>
  </el-table>
  <el-form label-width="86px" class="cfg-spaced">
   <el-form-item label="总分">自动计算分项合计</el-form-item>
   <el-form-item label="评审意见" required><el-input readonly type="textarea" placeholder="填写评审意见" aria-label="评审意见示例"/></el-form-item>
   <el-form-item label="个人结论" required>
    <el-radio-group disabled>
     <el-radio value="PASS">通过</el-radio>
     <el-radio value="FAIL">不通过</el-radio>
     <el-radio v-if="record.conclusionMode==='PASS_FAIL_DEFER'" value="DEFER">暂缓</el-radio>
    </el-radio-group>
   </el-form-item>
  </el-form>
  <template #footer><el-button @click="show=false">关闭预览</el-button></template>
 </el-dialog>
</template>
<script setup>
defineProps({record:Object})
const show=defineModel({type:Boolean})
</script>
