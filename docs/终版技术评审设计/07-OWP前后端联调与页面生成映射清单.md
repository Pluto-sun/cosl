# COSL 业务协同管理 · OWP 前后端联调与页面生成映射清单

> **文档编号**：07（配套 `01-前端开发设计评审.md`、`02-后端开发设计评审.md`、`03-数据库建表与回滚脚本.sql`、`06-目标环境核查表.md`、`openapi-3.0.json`）  
> **编制日期**：2026-12-15（**V1.5-Baseline 取消第三方签章与三类会议 H5 分步改造版 · 79 Paths / 84 Ops / 13 组字典 100% 对齐**；继承 V1.4 轻审批绑定客户零代码表单与 V1.3 普通会议主题与子会议扩展）  
> **核查依据（只读客户参考源码）**：`cosl-oc-ui-sys-develop`（`@lbtg/sys`）、`cosl-oc-h5-sys-develop`（`@lbtg-h5/sys`）、`cosl-oc-h5-owp-develop`（`@lbtg-h5/owp`）及 `cosl-oc-sys`

---

## 一、P01–P17 全页面工程接入与 `/genCode` 生成映射总表

> **工程基线约束**：
> - PC 端标准列表与弹窗遵循 `cosl-oc-ui-sys-develop/src/views/cosl-oc-sys/quartzJob/SysQuartzJobPage.vue` 标杆与 `/genCode`（`GenVue.vue` + `page.ftl`）骨架；**所有 OWP 列表页显式传 `:enable-ai-search="false"`**，禁用非业务 AI 搜索与 AI 导出按钮。
> - PC OWP 业务模块源码包获取已明确延后至开发与联调阶段（不阻塞当前技术评审交付）；下文组件路径按 `@lbtg/sys` 既有 `src/views/cosl-oc-owp/<domain>/` 约定规划，最终以开发阶段获取的客户 PC OWP 工程目录为准；H5 端对应 `cosl-oc-h5-owp-develop/src/views/owp/`。
> - 所有页面在 `sys_menu` 注册时必须配置 `meta.resourceId`、`meta.menuId` 与按钮级权限点，由 `axios.js` 自动写入请求头并由 `CPage` 的 `hasPermission()` 控制按钮渲染。

| 编号 | 页面名称 | 模块 | 载体 | 目标工程与组件路径 | 生成/开发方式（`/genCode` vs 手写） | 复用客户基座组件 | `resourceCode` & `hasPermission` 按钮权限点 | 路由元数据 / 深链约定 |
|---|---|---|---|---|---|---|---|---|
| **P01 / P02** | 流程定义列表与 BPMN 设计器 | M1 | PC | 直接路由嵌入客户既有 `@lbtg/sys` `FlowablePage`（**不纳入本期定制开发填报范围**） | **零开发直接嵌入**（不新建表、不改写设计器） | `FlowablePage`、`bpmn-js`、`sysRole.list` | 沿用 `sys` 原流程资源权限码（按角色数据范围隔离） | `meta: { resourceId, menuId, title: '流程定义维护' }`；角色候选组写入 `role.code` |
| **P03** | 评分表管理 | M2 | PC | `cosl-oc-owp-ui/src/views/cosl-oc-owp/review/ScoreSheetPage.vue` + `ScoreSheetEditDialog.vue` + `ScoreSheetDetail.vue` | **`/genCode` 生成列表/详情骨架** + 手写 100 分维度动态编辑、版本历史切换与只读预览 | `CPage`、`CDetail`、`CDictText`、`useDictionary` | `scoreSheetApi`：`VIEW` / `INSERT` / `UPDATE` / `PUBLISH` / `DISABLE` | `meta: { resourceId, menuId, title: '评分表管理' }`；通用 100 分制无适用范围列 |
| **P04** | 评审规则管理与试算 | M2 | PC | `cosl-oc-owp-ui/src/views/cosl-oc-owp/review/ReviewRulePage.vue` + `RuleGroupsEditor.vue` + `RuleTrialDialog.vue` | **`/genCode` 生成列表/详情骨架** + 手写两级 AND/OR 条件组、暂缓优先开关与试算弹窗 | `CPage`、`CDetail`、`CDictText` | `reviewRuleApi`：`VIEW` / `INSERT` / `UPDATE` / `PUBLISH` / `DISABLE` / `TRIAL` | `meta: { resourceId, menuId, title: '评审规则管理' }` |
| **P05** | 发起评审会弹窗 | M2 | PC | `cosl-oc-owp-ui/src/views/cosl-oc-owp/review/ReviewLaunchDialog.vue` | **手写业务组件**（嵌入来源业务详情等待节点，不设独立菜单） | `el-dialog`、`el-date-picker`、`CDictText` | `reviewRoundApi`：`LAUNCH`（随来源业务等待节点权限） | 弹窗组件无独立左侧菜单，透传来源页 `resourceId`/`menuId` |
| **P06** | 统一评审查询与轮次详情 | M2 | PC | `cosl-oc-owp-ui/src/views/cosl-oc-owp/review/ReviewRoundPage.vue` + `ReviewRoundDetail.vue` | **`/genCode` 生成列表骨架** + 手写历史轮次切换、结论前隐藏分数、更正审批与 CSV 导出 | `CPage`、`CDetail`、`CDictText`、`cAxiosDownload` | `reviewRoundApi`：`VIEW` / `REMIND` / `CANCEL` / `CORRECT_DECIDE` / `EXPORT` | `meta: { resourceId, menuId, title: '统一评审查询' }` |
| **P07** | 专家评审三步式 H5（邀请→签到→评分与手写签名） | M2 | H5 | `cosl-oc-h5-owp-develop/src/views/owp/review/WorkScorePage.vue` | **手写移动端三步向导页**（方案 A 顶部 `van-steps`：`1.确认邀请 → 2.会议签到 → 3.评分签名`；对齐 `@lbtg-h5/sys` 范式一 + 材料预览测试接口 + 拒邀收回预览权 + `CUserSignSingle` 手写签名） | `@lbtg-h5/sys` `Layout` / `CHeader` / `CGroupTitle` / **`CUserSignSingle`（或 `CUserSign`）** + `Vant 4` `van-steps` / `van-popup` + 客户 `/sys/userSignature` + 独立 PDF 预览封装 | 服务端按 JWT 本人 `invitationId` / `taskId` 强校验；拒邀后立即收回材料预览权 | 深链：`/owp/reviewWorkTask?source=hnwork&taskId={id}` 或 `/owp/reviewInvitation?source=hnwork&id={id}` |
| **P08** | 会议管理列表与普通会主题维护 | M3 | PC | `cosl-oc-owp-ui/src/views/cosl-oc-owp/meeting/MeetingPage.vue` + `MeetingInsert.vue` + `MeetingUpdate.vue` + `SessionFormDialog.vue` | **`/genCode` 生成列表/新增/编辑骨架** + 扩展普通会主题主行（`rowKind=TOPIC` / 进度 `plannedCount/actualCount`）与阶段会（支持签到状态展示）/评审会单场行隔离 | `CPage`、`CInsert`、`CUpdate`、`CDictText` | `meetingApi` + `meetingTopicApi`：`VIEW` / `TOPIC_INSERT` / `TOPIC_UPDATE` / `TOPIC_STATE` / `SESSION_ADD` | `meta: { resourceId, menuId, title: '会议管理' }`；消费 `MeetingPageVo` 扩展字段及 `checkInState`（含阶段会） |
| **P09** | 普通会主题详情、子会议工作台、阶段会/评审会详情 | M3/M2 | PC | `cosl-oc-owp-ui/src/views/cosl-oc-owp/meeting/MeetingTopicDetail.vue` + `MeetingDetail.vue` | **`CDetail` 骨架** + 手写主题 KPI/子会议清单/无原因追加/手动结束主题、面包屑下钻子会议单场工作台、阶段会参会人/角色维护与签到纪要、评审会防竞态开评弹窗 | `CDetail`、`CFileUploader`、`CDictText`、`cAxiosDownload` | `meetingTopicApi` + `meetingApi` + `reviewRoundApi`：`SESSION_ADD` / `TOPIC_APPEND` / `TOPIC_STATE` / `CHECKIN_MANAGE` / `OPEN_SCORING` / `MINUTES_MANAGE` | 复用 P08 路由上下文（普通会支持主题 ↔ 子会议两级下钻；阶段会/评审会保持 `CDetail` 上一条/下一条） |
| **P10** | 普通会/阶段会两步式会议签到 H5 | M3 | H5 | `cosl-oc-h5-owp-develop/src/views/owp/meeting/MeetingCheckInPage.vue` | **手写移动端两步向导页**（方案 A 顶部 `van-steps`：`1.会议信息 → 2.会议签到`，无邀请确认与打分；对齐 `@lbtg-h5/sys` 范式二） | `@lbtg-h5/sys` `Layout` + `Vant 4` `van-steps` + `useScan`（如后续扩展现场码） | 服务端按 JWT 解析 `sys_user.id` 幂等落库，请求体禁传 `userId`；非名单脱敏拦截 | 深链：`/owp/meetingCheckIn?source=hnwork&id={meetingId}`（服务普通会子会议与阶段会） |
| **P12** | 测试立项宿主（QA-01） | QA | PC | `cosl-oc-owp-ui/src/views/cosl-oc-owp/qa/QaProjectDemoPage.vue` | **手写测试沙箱页**（仅 `dev/test/qa` Profile 挂载，不入生产菜单） | `CPage` + `ReviewLaunchDialog` | 仅测试菜单开放 | 生产构建/菜单配置剔除 |
| **P14** | 轻审批模板管理与 3 步设计器 | M5 | PC | `cosl-oc-owp-ui/src/views/cosl-oc-owp/lightApproval/TemplateManagePage.vue` + `TemplateDesigner.vue` + `LowCodeFormBinder.vue` + `FlowTreeDesigner.vue` | **列表页由 `/genCode` 生成 `CPage` 骨架**；3 步全屏设计器（**拉取绑定客户零代码平台已发布表单 `formId` + 只读结构预览**；仿钉钉纵向流程树，审批人仅支持「指定角色写 `roleCode`」与「指定人员」、条件分支仅限必填金额/单选且支持删除节点 + BPMN 编译预览）**手写自研**（**已取消自建拖拽表单设计器，不再强依赖 `vuedraggable`**） | `CPage`、`CDictText`、`sys_user` / `sys_org` 选择器 + 客户零代码表单元数据适配接口 | `lightApprovalTemplateApi`：`VIEW` / `INSERT` / `UPDATE` / `PUBLISH` / `DISABLE` | `meta: { resourceId, menuId, title: '审批模板管理' }` |
| **P15** | 发起轻审批 | M5 | PC | `cosl-oc-owp-ui/src/views/cosl-oc-owp/lightApproval/LaunchApprovalPage.vue` + `DynamicFormDialog.vue` | **手写动态表单渲染器**（按可见范围分组展示模板 + 按零代码表单 JSON 动态渲染 + 实时匹配审批路径预览 + **两步提交：先调零代码保存得 `formDataId`，再绑定发起流程**） | `CFileUploader`（附件控件）、`sys_user` / `sys_org` 选择器、`el-dialog` + 客户零代码表单数据保存接口 | `lightApprovalInstanceApi`：`LAUNCH`（叠加模板 `visibilityScope` 服务端过滤） | `meta: { resourceId, menuId, title: '发起审批' }` |
| **P16** | 轻审批中心与审批抽屉 | M5 | PC | `cosl-oc-owp-ui/src/views/cosl-oc-owp/lightApproval/ApprovalCenterPage.vue` + `ApprovalDetailDrawer.vue` | **列表页由 `/genCode` 生成 `CPage` 骨架** + 手写四视图 Tab（`TODO/DONE/CC/INITIATED`）、按 `formId + formDataId` 动态只读渲染表单抽屉、进度轴与按 `sourceFormDataId` 回填复制重提 | `CPage`、`CDictText`、`el-drawer`、`el-descriptions` | `lightApprovalInstanceApi`：`VIEW` + 后端详情 `permissions { canApprove, canReject, canWithdraw, canCopyReinitiate }` | `meta: { resourceId, menuId, title: '审批中心' }` |
| **P17** | 海能 Work 轻审批处理页 H5 | M5 | H5 | `cosl-oc-h5-owp-develop/src/views/owp/lightApproval/WorkApprovalDetailPage.vue` | **手写移动端单页**（对齐 `@lbtg-h5/sys` 范式一：白底导航 + 按 `formId + formDataId` 动态只读渲染零代码表单 + 进度轴 + 底部 Sheet 同意/驳回） | `@lbtg-h5/sys` `Layout` / `CHeader` / `CGroupTitle` + `Vant 4` `van-popup` | 共享 `GET /lightApproval/instance/{instanceId}` 的 `permissions` 按钮位 | **已定案**：海能模板 `1021` 深链直达 `/owp/lightApproval/detail?source=hnwork&id={instanceId}`，页内完成审批 |

---

## 二、13 组业务字典（`useDictionary` / `CDictText`）映射清单

> 对齐 `03-数据库建表与回滚脚本.sql` 第七节初始化 SQL 草案与 `cosl-oc-ui-sys-develop/src/composables/useDictionary.js`、`CDictText.vue` 机制。  
> **对齐状态**：已与 V1.5 `03-数据库建表与回滚脚本.sql`（共 31 张表、13 组字典：已移除原 3 组君子签字典 `owp_signature_state`/`owp_archive_state`/`owp_sign_auth_state`，新增第 8 组 `owp_score_file_sign_state`）及 `openapi-3.0.json`（79 paths / 84 ops）100% 对齐。

| 序号 | `sys_dict_type.code` | 字典名称 | 适用页面 | 真实枚举值（`TINYINT` 编码 -> 枚举名 -> 展示名称） | 备注 / 对齐状态 |
|---|---|---|---|---|---|
| 1 | `owp_score_sheet_conclusion_mode` | OWP-评分表个人结论方案 | P03 / P05 / P07 | `1` PASS_FAIL（通过/不通过）、`2` PASS_FAIL_DEFER（通过/不通过/暂缓） | 与 DDL/OpenAPI 一致 |
| 2 | `owp_template_version_state` | OWP-评分表与规则版本状态 | P03 / P04 | `1` DRAFT（草稿）、`2` PUBLISHED（已发布）、`3` DISABLED（已停用）、`4` SUPERSEDED（历史版本） | 与 DDL/OpenAPI 一致 |
| 3 | `owp_review_round_state` | OWP-评审轮次状态 | P06 / P09 | `1` READY（准备中）、`2` SCORING（评分中）、`3` CORRECTION（更正待处理）、`4` CLOSED（已出结论）、`5` CANCELLED（已取消） | 已与 `03` 字典 SQL 及 OpenAPI 100% 对齐 |
| 4 | `owp_review_conclusion` | OWP-评审结论 | P04 / P06 / P07 | `1` PASS（通过）、`2` FAIL（不通过）、`3` DEFER（暂缓） | 与 DDL/OpenAPI 一致 |
| 5 | `owp_meeting_type` | OWP-会议类型 | P08 / P09 / P10 | `1` NORMAL（普通会议）、`2` STAGE（阶段会）、`3` REVIEW（评审会） | 与 DDL/OpenAPI 一致 |
| 6 | `owp_meeting_state` | OWP-会议状态 | P08 / P09 / P10 | `1` PLANNED（待开始/未开始）、`2` RUNNING（进行中）、`3` ENDED（已结束）、`4` CANCELED（已取消） | 与 DDL/OpenAPI 一致 |
| 7 | `owp_meeting_checkin_state` | OWP-会议签到窗口状态 | P08 / P09 / P10 | `1` NOT_OPEN（未开启）、`2` OPEN（签到中）、`3` CLOSED（已结束）；V1.5 阶段会 `STAGE` 同步启用签到状态 | 与 OpenAPI `MeetingPageVo.checkInState` 一致（C-04） |
| 8 | `owp_score_file_sign_state` | OWP-个人评分表手写签名合成状态 | P06 / P07 | `1` PENDING_SIGN（待选签名）、`2` EMBEDDING（后台嵌入合成中）、`3` ARCHIVED（已嵌入留档）、`4` VOID（已失效） | **V1.5 新增**（替换原 3 组君子签字典） |
| 9 | `owp_light_approval_category` | OWP-轻审批模板分类 | P14 / P15 | `1` 物资与采购、`2` 行政与用印、`3` 费用与差旅、`4` 综合请示 | 与 DDL/OpenAPI 一致 |
| 10 | `owp_light_approval_tpl_state` | OWP-轻审批模板状态 | P14 | `1` DRAFT（草稿）、`2` PUBLISHED（已发布）、`3` DISABLED（已停用）；版本表另含 `4` SUPERSEDED（历史版本） | 与 DDL/OpenAPI 一致 |
| 11 | `owp_light_approval_inst_state` | OWP-轻审批单状态 | P16 / P17 | `1` IN_PROGRESS（审批中）、`2` APPROVED（已通过）、`3` REJECTED（已驳回）、`4` WITHDRAWN（已撤回） | 与 OpenAPI/DDL 定稿枚举一致 |
| 12 | `owp_light_approval_task_action` | OWP-轻审批任务动作 | P16 / P17 | `1` PENDING（待审批）、`2` APPROVED（已同意）、`3` REJECTED（已驳回）、`4` CANCELED（已取消） | 与 OpenAPI/DDL 定稿枚举一致 |
| 13 | `owp_meeting_topic_state` | OWP-普通会议主题状态 | P08 / P09 | `1` ACTIVE（进行中）、`2` ENDED（已结束）、`3` CANCELLED（已取消） | 与 `sys_meeting_topic.state` 及 OpenAPI 100% 对齐 |

### 模块字典注册与 `CDictText` 复用范式

在 OWP 前端模块初始化入口调用 `@lbtg/sys` 导出的 `registerModuleDictGetters`（源码见 `cosl-oc-ui-sys-develop/src/composables/useDictionary.js:163`）：

```js
import { registerModuleDictGetters } from '@lbtg/sys'

registerModuleDictGetters('owp', {
  getOwpConclusionMode: 'owp_score_sheet_conclusion_mode',
  getOwpVersionState: 'owp_template_version_state',
  getOwpReviewRoundState: 'owp_review_round_state',
  getOwpReviewConclusion: 'owp_review_conclusion',
  getOwpMeetingType: 'owp_meeting_type',
  getOwpMeetingState: 'owp_meeting_state',
  getOwpCheckInState: 'owp_meeting_checkin_state',
  getOwpScoreFileSignState: 'owp_score_file_sign_state',
  getOwpLaCategory: 'owp_light_approval_category',
  getOwpLaTplState: 'owp_light_approval_tpl_state',
  getOwpLaInstState: 'owp_light_approval_inst_state',
  getOwpLaTaskAction: 'owp_light_approval_task_action',
  getOwpMeetingTopicState: 'owp_meeting_topic_state',
})
```

表格/详情展示直接复用 `CDictText`（`fieldMapping` 默认 `{ code: 'code', name: 'name' }`，采用非严格 `==` 匹配整型/字符串字典码）：

```html
<CDictText :dict-data="checkInStateDict" :value="row.checkInState" default-text="—" />
```

---

## 三、P07 个人 PDF 页内预览绕过 `axios.js` 强下载分支的工程方案

### 3.1 客户基座拦截机理（只读源码核证）

核查 `cosl-oc-ui-sys-develop/src/api/axios.js:206-266` 与 `cosl-oc-h5-sys-develop/src/api/axios.js:130-189`，PC 与 H5 基座的响应拦截器均存在相同的强下载逻辑：

```js
// cosl-oc-ui-sys-develop/src/api/axios.js & cosl-oc-h5-sys-develop/src/api/axios.js
function handleResponseSuccess(response) {
  touchSession(response)
  const contentType = response.headers['content-type']
  if (isDownloadableContent(contentType)) { // 包含 'application/pdf', 'text/csv', 'text/plain'
    return handleFileDownload(response)     // 直接触发 <a download> 并返回字符串 "download"
  }
  return response.data
}
```

如果 P07 专家评分页直接调用 `cAxios` 或 `cAxiosDownload` 拉取 `application/pdf` 预览流，拦截器会在手机端/海油浏览器内强行触发文件下载并返回 `"download"`，导致页内 PDF 预览容器无法获得 `Blob` 数据。

### 3.2 推荐双轨绕过封装（落地代码参考）

#### 方案 A（首选 · 零修改基座）：独立 `fetchRawPdfBlob` 封装 + `Blob URL / pdfjs-dist` 渲染

在 OWP 模块内单独创建轻量 `axios.create()` 实例（不挂载基座 `handleFileDownload` 拦截器，仅复用 Vuex Token 与 401/错误清洗逻辑），或向平台方提 PR 在基座 `handleResponseSuccess` 增加 `if (response.config?.rawBlob) return response.data` 透传开关：

```js
// src/api/owpPdfPreview.js（OWP 独立二进制预览请求，绕过基座 handleFileDownload）
import axios from 'axios'

export async function fetchProtectedPdfBlob(url, { getToken, resourceId, menuId } = {}) {
  const headers = {}
  const token = getToken?.()
  if (token) headers.Authorization = `Bearer ${token}`
  if (resourceId) headers.resourceId = resourceId
  if (menuId) headers.menuId = menuId

  const resp = await axios.request({
    url, // 例如 `/api/reviewWorkTask/${taskId}/scoreFile/stream` 或元数据返回的 previewUrl
    method: 'GET',
    responseType: 'blob',
    headers,
    timeout: 60000,
  })
  const contentType = resp.headers['content-type'] || 'application/pdf'
  if (contentType.includes('application/json')) {
    const errText = await resp.data.text()
    const errJson = JSON.parse(errText || '{}')
    throw new Error(errJson.message || '个人评分表 PDF 预览加载失败')
  }
  return new Blob([resp.data], { type: 'application/pdf' })
}
```

#### 方案 B（推荐配合使用 · 元数据 + 短期受保护预览 URL）：

1. 先通过标准 `cAxios` 调用 `GET /reviewWorkTask/{taskId}/scoreFile`（返回 JSON：`{ fileState, revisionNo, previewUrl, sha256Digest }`），不触发下载拦截；
2. 点击【预览个人 PDF】时，若 `previewUrl` 为后端短期受保护流接口，经 `fetchProtectedPdfBlob(previewUrl)` 获取 `Blob` 后：
   - **PC 端**：使用 `URL.createObjectURL(blob)` 配合 `iframe` 或基座已锁定依赖 `pdfjs-dist@6.5.438` 渲染（组件卸载时务必 `URL.revokeObjectURL` 防内存泄漏）；
   - **海能 Work H5 端**：移动端 WebView 对 `iframe` 渲染 `blob:` PDF 兼容性差异较大，**优先使用 `pdfjs-dist` Canvas 逐页渲染**（可叠加只读水印与防转发），仅在「下载已签 PDF」按钮处调用 `cAxiosDownload`。

### 3.3 联调必查项（S3 / Nginx / 海油浏览器）

| 核查项 | 预期配置 | 风险与规避 |
|---|---|---|
| **响应头 `Content-Disposition`** | 预览接口返回 `inline; filename*=UTF-8''...`；下载接口返回 `attachment; filename*=UTF-8''...` | 若对象存储强制返回 `attachment`，浏览器将直接弹出保存框而无法内嵌预览 |
| **CORS 与暴露头** | 若直连 `fileServer` / S3 预签名 URL，须放行当前域 `Access-Control-Allow-Origin` 并暴露 `Content-Disposition`、`Content-Length` | 建议统一走 `/api` 或 `/fileServer` 同源反代，彻底规避跨域与预签名暴露内网地址 |
| **错误 Blob 解析** | `responseType: 'blob'` 下后端返回 HTTP 400/500 JSON 错误体时，须用 `blob.text()` 解析 `RestErrorVo { code, message, errors }` | 避免页面空白或直接把错误 JSON 当作损坏 PDF 渲染 |

---

## 四、请求层、响应契约与 H5 模块接入规范

### 4.1 统一请求头、HTTP 方法覆盖与错误/分页契约

| 维度 | 客户基座实测规范（`cosl-oc-ui-sys-develop` / `cosl-oc-sys`） | OWP 前端封装要求 |
|---|---|---|
| **认证与数据范围头** | `Authorization: Bearer <token>`、`resourceId`、`menuId`（由 `axios.js` 从 `router.currentRoute.value.meta` 自动注入） | 所有 OWP 路由在 `sys_menu` 必须补齐 `resourceId`/`menuId`；H5 深链页需确认静默登录后再发起业务请求 |
| **HTTP 方法覆盖与网关前缀（C-03）** | `axios.js` 将所有非 `GET/POST` 请求（`PUT`、`DELETE`）自动转为 `POST` 并附带 `X-HTTP-Method-Override: PUT\|DELETE`，由后端 `HttpMethodOverrideFilter` 还原；**已定案：生产网关统一挂载 `/api` 前缀** | OWP `owpApi.js` 直接按 OpenAPI 语义调用 `cAxios(url, 'PUT', data)` 即可，无需手工改写；后端 Controller 与 OpenAPI 不硬编码 `/api`，由前端 `axios.js` 通过 `baseURL: '/api'` 统一注入 |
| **成功响应与 `PageC`（C-02）** | 成功直接返回 VO / 数组 / `PageC`，**不套外层 `{ code, data }` 包装**；分页体统一为 `{ pageNum, total, results }` | 所有列表消费 `res.pageNum / res.total / res.results` |
| **失败响应 `RestErrorVo`（C-01）** | `RestExceptionHandler` 输出 `{ code, message, errors }`（清理历史 `status` 字段）；**注意**：部分 HTTP `400` 参数校验异常在客户基座中仍可能写入 body `code: 500` | OWP 前端禁止把 `res.data.code === 400` 作为唯一判断依据，须以 `error.response.status` 区分 HTTP 状态，并优先展示 `errors.join('\n') || message` |
| **附件上传（`CFileUploader`）** | `POST /fileServer/upload`（multipart：`file`、`fileType=3`、`fileName`）返回 `{ id, url }` | P09 成品纪要、P15 轻审批附件控件统一复用 `CFileUploader` / `cAxiosForm`，仅将返回的 `attachmentId` 提交业务接口由服务端校验 `is_deleted=0` 与归属 |
| **幂等与乐观锁** | 写操作防重 `requestId`（UUID）；并发编辑/状态流转带 `version` / `revisionLock` | 前端提交中置按钮 `loading` + `disabled`，每次点击生成新 `requestId`；老内核浏览器需提供 `crypto.randomUUID` polyfill |

### 4.2 H5 模块注册（`cosl-oc-h5-owp-develop`）与扫码集成

对照 `cosl-oc-h5-owp-develop/src/main.js`、`src/index.js`、`src/router/index.js`，OWP H5 业务页（P07 / P10 / P17）按如下方式接入宿主：

```js
// cosl-oc-h5-owp-develop/src/router/index.js（扩展 childRoutes，注册 P07 / P10 / P17 深链路由）
import { SysLayout, registerModuleDevRoutes } from '@lbtg-h5/sys'

const owpModules = import.meta.glob('../views/**/*.vue')

const owpChildRoutes = [
  {
    path: '/owp/reviewInvitation',
    name: 'OwpReviewInvitation',
    component: () => import('../views/owp/review/WorkScorePage.vue'),
    meta: { title: '评审邀请答复', keepAlive: false },
  },
  {
    path: '/owp/reviewWorkTask',
    name: 'OwpReviewWorkTask',
    component: () => import('../views/owp/review/WorkScorePage.vue'),
    meta: { title: '专家评审打分', keepAlive: false },
  },
  {
    path: '/owp/meetingCheckIn',
    name: 'OwpMeetingCheckIn',
    component: () => import('../views/owp/meeting/MeetingCheckInPage.vue'),
    meta: { title: '会议签到', keepAlive: false },
  },
  {
    path: '/owp/lightApproval/detail',
    name: 'OwpLightApprovalDetail',
    component: () => import('../views/owp/lightApproval/WorkApprovalDetailPage.vue'),
    meta: { title: '轻审批处理', keepAlive: false },
  },
]
// main.js 保持既有 bootstrap({ modules: [commonModule, owpModule] }) 挂载入口不变
```

- **扫码能力集成规范（`useScan` / `useQRScanner`）**：
  - 核查 `cosl-oc-h5-sys-develop/src/composables/useScan.js`：优先检测 `uni.postMessage({ data: { action: 'scan' } })`（uni-app WebView 消息桥）与 `uni.scanCode({ scanType: ['qrCode', 'barCode'] })`；另提供 `composables/phone/useQRScanner.js` 供手机端浏览器相机扫码。
  - 本期 P10 会议签到主链路为**海能 Work 模板 `1021` 深链卡片直达**，不强依赖现场扫码；若客户二期增加「扫会议室二维码签到」，须直接复用 `useScan()` 并在回调中解析 `meetingId` 跳转 `/owp/meetingCheckIn?source=scan&id={meetingId}`，严禁自引第三方扫码 SDK。

---

## 五、V1.4 零代码表单依赖边界说明与 M5（P14–P17）接口契约核验表

### 5.1 V1.4 依赖边界变更（移除自建表单设计器与 `vuedraggable` 必选依赖）

| 维度 | V1.2/V1.3 原口径 | V1.4 定稿口径 | 工程落地说明 |
|---|---|---|---|
| **P14 Step 2 表单来源** | 页面自建 10 控件拖拽表单设计器（复用宿主 `vuedraggable@^4.1.0`） | **彻底移除自建拖拽表单设计器**，改为拉取客户零代码平台已发布表单列表并绑定 `formId` | 组件由 `FormDesigner.vue` 替换为 `LowCodeFormBinder.vue`（只读字段结构预览 + 标注 `conditionEligible` 字段） |
| **`vuedraggable` 依赖** | 必选复用宿主已预装 `vuedraggable@^4.1.0` | **不再作为 M5 必选依赖**（宿主仍保留该包可供其他模块选用，但 M5 全量页面零拖拽库依赖） | 零新增第三方私服依赖，减少打包体积与内网浏览器兼容风险 |
| **表单结构与数据存储** | 模板存 `formSchema`，实例冻结 `formSchemaSnapshot` + `formData` | **零快照原则**：因零代码平台已锁定关联流程的表单不可修改，模板仅存 `formId`（+ 展示名 `formName`），实例仅存流程状态与 `formId + formDataId` | P15 提交前先调客户零代码平台持久化接口获取 `formDataId`，失败即阻断，严禁产生孤立实例；P16/P17 实时按 `formId + formDataId` 回显 |
| **条件分支与节点删除** | 引用数字/单选/部门字段；仅 `branches.length > 2` 可删单分支 | 严格仅允许 **`conditionEligible === true`（必填金额/单选）** 字段；**支持单分支删除（`<2` 支自动拆路由）与整个 `ROUTE` 条件节点直接删除并无损重连下游主干** | `FlowTreeNode.vue` + `FlowTreeDesigner.vue` 双原型同源实现并通过 Headless E2E 验证 |

### 5.2 M5 轻审批流（P14–P17）前端消费接口契约（已与 V1.5 终版 `openapi-3.0.json` 79 paths / 84 ops 100% 对齐）

以下 **18 个 `/lightApproval/*` 接口**（含 V1.4 新增 2 个零代码表单适配接口）及客户零代码平台外部数据保存链路，已与架构定稿 `openapi-3.0.json`（V1.5 共 79 paths / 84 ops）及 `03-数据库建表与回滚脚本.sql`（`form_id` / `form_data_id` / `uk_la_inst_form_data`）逐一核验无差异（生产网关统一挂载 `/api` 前缀，后端 Controller 与 OpenAPI 不硬编码 `/api`，由前端 `axios.js` `baseURL: '/api'` 统一注入）：

| 归属页面 | 方法与路径 | 用途 | 关键入参 / Query | 关键出参模型与字段 |
|---|---|---|---|---|
| **P14** | `GET /lightApproval/lowCodeForms` | **【V1.4 新增】**拉取客户零代码平台已发布表单列表 | `keyword?`（名称/编码模糊检索） | `LowCodeFormSummaryVo[] { formId, formCode, formName, category, publishedAt, boundByFlow }` |
| **P14/P15** | `GET /lightApproval/lowCodeForms/{formId}/fields` | **【V1.4 新增】**拉取指定零代码表单字段 JSON 元数据 | Path: `formId` | `LowCodeFormSchemaVo { formId, formName, fields: LowCodeFormFieldVo[] { key, type, label, required, unit?, options?, conditionEligible } }` |
| **P14** | `GET /lightApproval/template/{pageNum}/{pageSize}` | 模板管理分页 | `keyword`, `category(1..4)`, `state(1..3)` | `PageLightApprovalTemplate { pageNum, total, results: LightApprovalTemplatePageVo[]（含 formId, formName，无 formSchema） }` |
| **P14** | `GET /lightApproval/template/{templateId}` | 模板详情（含绑定 `formId` 与流程树） | `versionId?` | `LightApprovalTemplateDetailVo { id, versionId, versionNo, code, name, category, formId, formName, visibilityScope, visibilityOrgIds, visibilityRoleCodes, flowTree, revisionLock }` |
| **P14** | `POST /lightApproval/template/draft` | 新建模板草稿（绑定 `formId`） | `LightApprovalTemplateDraftDto { code, name, category, formId, formName?, visibilityScope, flowTree, requestId }`（`required` 含 `formId`，无 `formSchema`） | `{ templateId, versionId, versionNo, revisionLock }` |
| **P14** | `PUT /lightApproval/template/draft` | 更新或从已发布版派生草稿 | `LightApprovalTemplateDraftDto { templateId, versionId, ..., formId, revisionLock, requestId }` | `{ templateId, versionId, versionNo, revisionLock }` |
| **P14** | `POST /lightApproval/template/version/{versionId}/compilePreview` | 预览 Flowable 编译节点清单 | 可选草稿 | `BpmnCompilePreviewVo { processKey, version, elements[] }` |
| **P14** | `POST /lightApproval/template/version/{versionId}/publish` | 发布上线并部署 Flowable | `{ revisionLock, requestId }` | `{ templateId, versionId, versionNo, flowableProcessKey, flowableProcDefId }` |
| **P14** | `POST /lightApproval/template/{templateId}/state` | 启用 / 停用模板 | `{ targetState: 2\|3, requestId }` | `{ templateId, state }` |
| **P15** | `GET /lightApproval/template/available` | 按当前人可见范围查已发布模板 | `category?`, `keyword?` | `LightApprovalTemplatePageVo[]`（含 `activeVersionId`、`formId`、`formName`） |
| **P15** | `POST /lightApproval/instance/previewPath` | 发起前实时匹配审批路径 | `{ templateVersionId, formData }` | `{ steps: [{ nodeKey, type, title, multiMode, actors[] }] }` |
| **P15** | `POST /lightApproval/instance` | 提交发起审批（**先调零代码平台保存表单数据取得 `formDataId`，再调用本接口绑定发起**） | `{ templateVersionId, formId, formDataId, conditionValues?, copiedFromInstanceId?, requestId }`（`required: [templateVersionId, formId, formDataId, requestId]`） | `{ instanceId, instanceNo, flowableProcInstId, state }` |
| **P16** | `GET /lightApproval/instance/{pageNum}/{pageSize}` | 审批中心四视图分页 | `tab=TODO\|DONE\|CC\|INITIATED`, `keyword?`, `templateId?`, `state(1..4)?` | `PageLightApprovalInstance { pageNum, total, results: LightApprovalInstancePageVo[] }` |
| **P16/P17** | `GET /lightApproval/instance/{instanceId}` | 审批单详情（PC & H5 共用，按 `formId + formDataId` 动态拉取只读表单） | `instanceId` | `LightApprovalInstanceDetailVo { ..., state(1..4), formId, formDataId, formFields[], formData, tasks[], ccRecords[], permissions: { canApprove, canReject, canWithdraw, canCopyReinitiate } }`（无 `formSchemaSnapshot`） |
| **P16/P17** | `POST /lightApproval/instance/{instanceId}/approve` | 同意通过（PC & H5 共用） | `{ taskId, comment?, version, sourceChannel(1-PC\|2-H5), requestId }` | 更新后的状态与下一节点信息 |
| **P16/P17** | `POST /lightApproval/instance/{instanceId}/reject` | 驳回终结（PC & H5 共用） | `{ taskId, comment(必填), version, sourceChannel(1-PC\|2-H5), requestId }` | `{ instanceId, state: 3(REJECTED) }` |
| **P16** | `POST /lightApproval/instance/{instanceId}/withdraw` | 发起人撤回（首节点未审前） | `{ version, requestId }` | `{ instanceId, state: 4(WITHDRAWN) }` |
| **P16** | `GET /lightApproval/instance/{instanceId}/copyDraft` | 复制并重新发起回填数据（按原 `formDataId` 回填） | `instanceId` | `{ copiedFromInstanceId, templateId, activeVersionId, activeVersionNo, formId, sourceFormDataId, formFields[], prefillFormData, droppedFieldLabels[] }` |

> **客户零代码平台表单数据保存与回显联调边界**：P15 点击【提交审批】时，先通过客户零代码平台既有的表单数据持久化接口保存用户填报数据并返回 `formDataId`（离线原型以模拟接口 `POST /lowCode/formData/{formId}` 与 `GET /lowCode/formData/{formId}/{formDataId}` 完整演练该两步契约与失败阻断），具体生产路径与鉴权参数在开发联调阶段对接零代码平台实测确认。

---

## 六、M3 普通会议主题与子会议（P08 / P09）前端消费接口契约（V1.3 定稿对齐）

以下 6 个 `/meetingTopic*` 接口、阶段会发起接口及 `MeetingPageVo` 扩展字段已与架构定稿 `openapi-3.0.json`（V1.5 共 79 paths / 84 ops）及 `03-数据库建表与回滚脚本.sql`（31 张表 + 13 组字典，含 `sys_meeting_topic` 与 `owp_meeting_topic_state`）100% 核验对齐（后端不硬编码 `/api`，由前端 `axios.js` `baseURL: '/api'` 统一注入；子会议与阶段会参会人/签到/纪要 100% 复用 `/meeting/{meetingId}/*`）：

| 归属页面 | 方法与路径 | 用途 | 关键入参 / Query | 关键出参模型与字段 |
|---|---|---|---|---|
| **P08** | `GET /meeting/{pageNum}/{pageSize}` | 统一分页（普通会主题主行 + 阶段/评审单场行） | `title?`, `type?`, `state?`, `checkInState?`, `projectId?`, `startDateFrom?`, `startDateTo?` | `PageMeeting { pageNum, total, results: MeetingPageVo[] }`；扩展字段：`rowKind("TOPIC"\|"MEETING")`, `topicId`, `plannedCount`, `actualCount`, `progressText("3/2")`, `topicState(1\|2\|3)` |
| **P08** | `POST /meetingTopic` | 新建普通会议主题（禁设默认参会人） | `MeetingTopicCreateDto { title, plannedCount(1..99), bizType?, bizId?, bizTitle?, description?, requestId }` | `{ id, plannedCount, actualCount, progressText, state, version }` |
| **P08/P09** | `PUT /meetingTopic` | 编辑进行中主题基础信息 | `MeetingTopicUpdateDto { id, title, bizType?, bizId?, bizTitle?, description?, version, requestId }` | `{ id, version }` |
| **P09** | `GET /meetingTopic/{topicId}` | 主题详情及全部子会议摘要列表 | `topicId` | `MeetingTopicDetailVo { id, title, bizType, bizId, bizTitle, description, plannedCount, actualCount, progressText, organizerId, organizerName, state(1..3), endedAt, version, sessions: MeetingSessionSummaryVo[], permissions: { canEditTopic, canAddSession, canAppendSession, canEndTopic, canCancelTopic } }` |
| **P09** | `POST /meetingTopic/{topicId}/sessions` | 逐条添加或无原因追加子会议 | `MeetingSessionCreateDto { title, startAt, endAt, roomNo?, attendeeUserIds[], appendExtra(boolean), topicVersion, requestId }` | `{ meetingId, sessionNo, isExtra(0\|1), plannedCount, actualCount, progressText, topicVersion }` |
| **P09** | `POST /meetingTopic/{topicId}/append` | 单独追加一次计划开会次数（无需原因） | `{ version, requestId }` | `{ topicId, plannedCount, actualCount, progressText, version }` |
| **P08/P09** | `POST /meetingTopic/{topicId}/state` | 手动结束或取消主题（不自动结束） | `{ targetState(2-ENDED\|3-CANCELLED), cancelReason?, forceCloseActiveSessions?, version, requestId }` | `{ topicId, state, endedAt, closedSessionCount, version }` |

> **联调补充核对项（子会议开始动作）**：当前定稿 `POST /meeting/{meetingId}/state`（`MeetingStateDto.action`）已定义 `END` / `CANCEL`；对于新创建的 `1-PLANNED` 普通会子会议如何进入 `2-RUNNING`（驱动 `actualCount + 1`），前端原型已同时兼容显式触发 `action: "START"` 与到达开始时间/开启签到联动，联调阶段请后端确认是否将 `START` 正式加入 `MeetingStateDto.action` 枚举或由服务端定时/开启签到自动置为 `RUNNING`。

---

## 七、V1.5 新增：P07 内部手写签名组件复用（`CUserSignSingle` / `/sys/userSignature`）、材料预览与阶段会契约映射

### 7.1 客户内部手写签名组件与 API 核查对齐（只读核查 `cosl-oc-ui-sys-develop` & `cosl-oc-h5-sys-develop`）

| 复用对象 | 客户源码位置（只读参考） | 核心 Props / Events / 方法 | P07 Step 3 接入说明 |
|---|---|---|---|
| **`sysUserSignature` API** | `src/api/cosl-oc-sys/userSignature/sysUserSignature.js` | `list(data)` (`GET /sys/userSignature`)、`insert(data)` (`POST /sys/userSignature`)、`updateSysIsDefaultSignature(id, code)`、`delete(ids)` | P07 必签模式加载当前专家个人签名库（`orderBys: 'createDate descending', userId`），现场新增手写签名后调 `insert` 保存透明 PNG Base64 并自动选中 |
| **`CUserSignSingle.vue` / `CUserSign.vue`** | `cosl-oc-h5-sys-develop/src/components/CUserSignSingle.vue`、`CUserSign.vue`、`src/views/user/signature.vue` | Props：`isSelectMode: Boolean`、`userId: String\|Number`、`readOnly: Boolean`；Events：`@select(selectedSignature)`、`@change(base64)`；H5 端 `views/user/signature.vue` 提供 Vant4 底部 `van-popup` + Canvas 手写画板 | P07 Step 3 预览未签 PDF 后弹出手写签名选择/新增 Sheet，支持勾选已有签名或 Canvas 现场书写保存；选中后调用 `POST /reviewWorkTask/{taskId}/sign` 提交嵌入 PDF 留档 |

### 7.2 V1.5 新增与修订核心接口契约（已与 `openapi-3.0.json` 79 paths / 84 ops 100% 对齐）

| 归属页面 | 方法与路径 | 用途 | 关键入参 | 关键出参 |
|---|---|---|---|---|
| **P07 Step 1** | `GET /reviewInvitation/{invitationId}/materials/{materialId}/preview` | 评审材料文档预览（预留测试接口；拒邀后立即拦截收回权限） | Path: `invitationId`, `materialId` | `{ materialId, materialName, previewUrl, mockPreview }` |
| **P07 Step 1** | `POST /reviewInvitation/{invitationId}/respond` | 邀请答复（拒邀 `declineReason` 必填；开签未接受视为邀请已过期） | `{ action: "ACCEPT"\|"DECLINE", declineReason?, requestId }` | `InvitationRespondVo { response, respondedAt, meetingId, checkInState }` |
| **P07 Step 3** | `POST /reviewWorkTask/{taskId}/sign` | 提交所选手写签名并后台异步嵌入 PDF 留档（替换原君子签） | `{ userSignatureId, signatureImageAttachmentId, confirmedDigest, version, requestId }` | `{ scoreFileId, signState(1..4), signedAt, version }`（字典 `owp_score_file_sign_state`） |
| **M3 阶段会** | `POST /meeting/stageRecord` | 来源业务发起阶段会（支持指定角色与参会人，落库 `PLANNED`） | `{ bizType, bizId, bizTitle, stageCode, stageName, title, startAt, endAt, roomNo?, roleCodes[], attendeeUserIds[], requestId }` | `MeetingSaveVo`（开放 P09 签到控台与文本/成品纪要） |
| **P10 H5** | `GET /meetingCheckIn/{meetingId}` | 普通会子会议 / 阶段会两步式签到详情（`1.会议信息 → 2.会议签到`） | Path: `meetingId` | `H5MeetingCheckInDetailResp` |
