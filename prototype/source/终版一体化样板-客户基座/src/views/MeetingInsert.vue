<template>
 <c-insert ref="cInsertRef" :form-ref="formRef" :form-data="form" :insert-api-func="meetingApi.insert"
  :initial-save-cache-last-data="false" @cancel="$emit('handleCancel')" @success="handleSuccess">
  <el-form :model='form' :rules='formRules' ref="formRef" label-width="120px">
   <el-form-item label="会议名称" prop="title"><el-input placeholder="请输入会议名称" clearable v-model="form.title" show-word-limit :maxlength="100"/></el-form-item>
   <el-form-item label="关联项目" prop="projectId"><el-select v-model="form.projectId" clearable placeholder="可不关联项目"><el-option v-for="project in meetingProjects" :key="project.id" :value="project.id" :label="project.name"/></el-select></el-form-item>
   <el-form-item label="开始时间" prop="startAt"><el-date-picker style="width:100%" v-model="form.startAt" type="datetime" placeholder="请选择开始时间" :shortcuts="proxy.$util.dateShortcuts()" value-format="YYYY-MM-DD HH:mm:ss"/></el-form-item>
   <el-form-item label="结束时间" prop="endAt"><el-date-picker style="width:100%" v-model="form.endAt" type="datetime" placeholder="请选择结束时间" :shortcuts="proxy.$util.dateShortcuts()" value-format="YYYY-MM-DD HH:mm:ss"/></el-form-item>
   <el-form-item label="会议室房间号" prop="roomNo"><el-input placeholder="请输入会议室房间号" clearable v-model="form.roomNo" show-word-limit :maxlength="30"/></el-form-item>
  </el-form>
 </c-insert>
</template>
<script setup>
import {getCurrentInstance, reactive, ref} from "vue"
import CInsert from '@/components/CInsert.vue'
import {meetingProjects} from '../meeting-mock'
import {meetingApi} from '../api/owpApi'
const {proxy} = getCurrentInstance()
const cInsertRef = ref(null), formRef = ref(null)
const form = reactive({ id: null, title: null, projectId: null, startAt: null, endAt: null, roomNo: null })
const formRules = ref({
 title: [{validator: (_,value,done)=>String(value||"").trim()?done():done(new Error("请输入会议名称")), trigger:"blur"}, {required: true, message: "会议名称不能为空", trigger: "blur"}, {max: 100, message: "会议名称不能超过100个字符", trigger: "blur"}],
 startAt: [{required: true, message: "开始时间不能为空", trigger: "blur"}],
 endAt: [{validator: (_,value,done)=>!value || !form.startAt || value>form.startAt ? done() : done(new Error("结束时间必须晚于开始时间")), trigger:"change"}, {required: true, message: "结束时间不能为空", trigger: "blur"}],
 roomNo: [{max: 30, message: "会议室房间号不能超过30个字符", trigger: "blur"}],
})
function handleSuccess(closeDialog) { proxy.$emit('success', closeDialog) }
defineExpose({ resetFields: cInsertRef.value?.resetForm })
</script>
