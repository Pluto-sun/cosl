# COSL 业务协同管理 · 终版技术评审交付包

> 更新日期：2026-12-11  
> 适用工程：`cosl-oc-owp`（后端，遵循 `cosl-oc-sys` / `cosl-oc-docs` 开发规范）及 OWP 前端模块（PC 复用 `@lbtg/sys`，Work H5 对齐 `@lbtg-h5/sys` + `Vant 4`）  
> 目标数据库：`cosl_oc_sys`（MySQL 8，已定案落库 `cosl_oc_sys` 且表前缀统一 `sys_`，通用技术留痕表用 `sys_owp_*`，轻审批流表用 `sys_light_approval_*`，4 张关联表以 `_rel` 结尾）

## 1. 交付物清单

| 序号 | 文件 | 用途说明 |
|---|---|---|
| 1 | [01-前端开发设计评审.md](file:///Users/alexander/work/Projects/cosl/docs/终版技术评审设计/01-前端开发设计评审.md) | 对齐客户 Apifox 前端评审模板与 `cosl-oc-ui-sys-develop` / `cosl-oc-h5-sys-develop` 规范；覆盖 **P01–P17（含 M5 轻审批流管理）**菜单路径、交互规则、按钮权限、`PageC`/`RestErrorVo` 契约、`axios.js` PDF 预览/下载适配、P07/P10/P17 H5 与 P13 认证记录规范。 |
| 2 | [02-后端开发设计评审.md](file:///Users/alexander/work/Projects/cosl/docs/终版技术评审设计/02-后端开发设计评审.md) | 对齐客户 Apifox 后端评审模板与 `cosl-oc-sys` 契约（`RestErrorVo.code`、`PageC.pageNum`、`@ScheduledTask`）；包含 M1–M5（含普通会议主题两级结构与轻审批流）全量 REST 接口、35 张表概要、`cosl-oc-owp` 代码分层与事务设计。 |
| 3 | [03-数据库建表与回滚脚本.sql](file:///Users/alexander/work/Projects/cosl/docs/终版技术评审设计/03-数据库建表与回滚脚本.sql) | 完整的 MySQL 8 评审用 DDL（**35 张 `sys_` 表**：含 `sys_meeting_topic`、轻审批流 5 张表、4 张 `_rel` 关联表 + 31 张全量公共字段表）、**15 组 `sys_dict_type`/`sys_dict_detail` 字典初始化 SQL** 及按外键逆序排列的回滚脚本。 |
| 4 | [04-联调验收与上线核查清单.md](file:///Users/alexander/work/Projects/cosl/docs/终版技术评审设计/04-联调验收与上线核查清单.md) | 覆盖端到端业务验收用例（含 AC-10 君子签三要素与零明文验收）、Flowable 同源事务双向回滚验证、外部适配替身边界及客户 `dev-checklist-template` 上线自检表。 |
| 5 | [05-君子签第三方对接接口与交互流程说明.md](file:///Users/alexander/work/Projects/cosl/docs/终版技术评审设计/05-君子签第三方对接接口与交互流程说明.md) | **独立技术查阅文档（不导入 Apifox）**：系统梳理君子签个人认证/证书查询/签字发起/查单/下载/验签/回调共 10 项第三方契约，以及前后端与君子签完整交互时序图。 |
| 6 | [06-目标环境核查表.md](file:///Users/alexander/work/Projects/cosl/docs/终版技术评审设计/06-目标环境核查表.md) | 汇总 V1.2 已定案口径（`cosl_oc_sys`/`sys_`、生产 `/api` 前缀、轻审批取消部门主管与模板 `1021` 直达 P17、同源事务设计）及开发联调期再对接清单。 |
| 7 | [07-OWP前后端联调与页面生成映射清单.md](file:///Users/alexander/work/Projects/cosl/docs/终版技术评审设计/07-OWP前后端联调与页面生成映射清单.md) | 覆盖 P01–P17 全页面 `/genCode` 生成与手写扩展边界、14 组 `sys_dict_type` 字典映射（已与 `03` 字典 SQL 100% 对齐）、P07 PDF 预览绕过 `axios.js` 强下载封装、H5 `bootstrap`/`useScan` 接入、`vuedraggable@4.1.0` 预装核查实证与 M5 16 接口前端消费核验表。 |
| 8 | [openapi-3.0.json](file:///Users/alexander/work/Projects/cosl/docs/终版技术评审设计/openapi-3.0.json) | **本地开发保留版**（含完整 `components.schemas` 数据模型，90 个路径 / 95 个接口操作，已对齐 `code`/`pageNum`/`checkInState`，补齐 M3 普通会议主题 6 接口与 M5 轻审批流 18 接口含零代码表单拉取）。 |
| 9 | [Apifox导入包/](file:///Users/alexander/work/Projects/cosl/docs/终版技术评审设计/Apifox导入包/README.md) | **面向 Apifox 导入的三部分终版包**：① 无数据模型纯接口文档（**100 个接口操作**+多场景测试用例，0 `$ref`）② 按页面组织的 **12 份前端 MD + 47 张实拍截图**③ 按页面组织的 **11 份后端 MD**（含 `P14-P16-轻审批流-后端开发设计文档.md`；注：M1 P01/P02 直接嵌入客户既有页面，不纳入本次定制开发填报）。 |
| 10 | [COSL-业务协同管理-PC端全模块-终版评审.html](file:///Users/alexander/work/Projects/cosl/prototype/前端原型/COSL-业务协同管理-PC端全模块-终版评审.html) | 收口后的 PC 端全模块一体化离线评审 HTML（复用 `@lbtg/sys` 双层海油蓝导航与 `CPage`，覆盖 M1–M5：流程管理、评分表、规则、立项发起、统一评审查询、会议管理、认证记录 P13、签署记录 P11 与**轻审批流管理 P14–P16**，零公网 CDN）。 |
| 11 | [COSL-海能Work专家评分H5-终版评审.html](file:///Users/alexander/work/Projects/cosl/prototype/前端原型/COSL-海能Work专家评分H5-终版评审.html) | 独立的 P07 海能 Work 专家评分 H5 终版离线 HTML（对齐 `cosl-oc-h5-sys-develop` 范式一，含邀请答复、材料预览、必签/免签、君子签两步三要素认证、PDF 生成中、查单/重试、更正申请场景）。 |
| 12 | [COSL-海能Work会议签到H5-终版评审.html](file:///Users/alexander/work/Projects/cosl/prototype/前端原型/COSL-海能Work会议签到H5-终版评审.html) | 独立的 P10 海能 Work 专属会议签到 H5 终版离线 HTML（对齐 `cosl-oc-h5-sys-develop` 范式二弧形渐变头 + 悬浮白卡，支持 `?state=ready\|signed\|invite_blocked\|closed\|not_invited` 五态及一键签到）。 |
| 13 | [COSL-轻审批流-PC端演示原型.html](file:///Users/alexander/work/Projects/cosl/prototype/前端原型/COSL-轻审批流-PC端演示原型.html) | 独立的 M5 轻审批流 PC 端演示离线 HTML（已全面对齐 `@lbtg/sys` `Admin.vue` / `CPage` / `coslBlue.css` / `hasPermission`，覆盖 P14 3 步零代码模板设计器、P15 发起审批动态路径预览与 P16 审批中心）。 |
| 14 | [COSL-轻审批流-海能Work审批H5-演示原型.html](file:///Users/alexander/work/Projects/cosl/prototype/前端原型/COSL-轻审批流-海能Work审批H5-演示原型.html) | 独立的 P17 海能 Work 轻审批处理 H5 离线 HTML（对齐 `@lbtg-h5/sys` 范式一与 Vant 4 规范，支持 `?state=pending\|countersign\|approved\|rejected` 四态展示与底部意见 Sheet 一键同意/驳回）。 |

---

## 2. 本次终版收口的关键修正与定案口径

相比早期 `设计文档/后端设计/01–05` 和分散的 `评审样板/`，终版已统一以下设计口径：

| 主题 | 原先问题 / 冲突 | 终版最终定案 |
|---|---|---|
| **接口路径与风格** | 混用 `/page/{p}/{s}` 与 `/{p}/{s}`、混用 `POST /save`；同前缀下混用主档 ID / 版本 ID / 尝试 ID。 | 对齐 `cosl-oc-sys` 标准风格：分页统一 `GET /{res}/{pageNum}/{pageSize}`，普通会增改统一 `POST/PUT /meeting`；拆清版本/主档/尝试路径（如 `/scoreSheet/version/{versionId}`、`/scoreSheet/{sheetId}/versions`、`/signatureAttempt/{attemptId}/...`）。 |
| **主键与 JSON 类型** | `04` 要求所有 ID 转字符串，而 `cosl-oc-sys` 用 15 位雪花 `Long`（JS 安全整数内）且无全局转字符串配置。 | 业务主键/外键统一使用 **15 位雪花 `Long`（OpenAPI `integer/int64`）**，与 `sys` 用户/角色/附件接口兼容；仅外部引用编号使用 `String`。 |
| **Flowable 同事务** | `FlowableConfig` 独立数据源导致事务不确定。 | 假设正式部署 `cosl_oc_sys` 与 `cosl_oc_flowable` 共用同一物理 MySQL 实例/数据源，命中 `FlowableCommandTransaction` 同源分支；结论推进方法严禁 `@DS` 切独立连接池，且调用无登录态服务端推进接口。 |
| **PDF 预览拦截** | 客户 `axios.js` 拦截 `application/pdf` 会强制下载，无法在 P07 页内 `inline` 预览。 | `GET /reviewWorkTask/{taskId}/scoreFile` 返回短期受保护预览 URL 或前端预览使用独立请求绕过 `handleFileDownload` 自动下载分支；下载动作继续走 `cAxiosDownload`。 |
| **P03 评分表范围** | `03` 表有 `scope_payload`，P03 样板无适用范围。 | **不带适用业务/阶段**：评分表为通用 100 分制维度模板，适用业务/阶段仅由 P04 评审规则维护。 |
| **是否必签分支** | P05 原型未放控件，P06/P07 原型未演示免签态。 | **保留 `signatureRequired` 开关**（P05 默认 `true` 必签，可选 `false` 免签）。免签轮次个人 PDF 就绪即计完成，不建签署尝试、不进 P11、不催办签字。 |
| **组长指定规则** | P09 弹窗缺组长选择与最低人数校验。 | P09 开评时：冻结规则含「组长通过」条件则**必填**；不含时**选填**（仅作现场标记，不参与计算）。同步校验已签到受邀人数 `>= minExpertCount`。 |
| **更正审批口径** | 未明确提交后未签前是否免审批。 | **统一走更正审批**：只要专家正式提交（冻结修订），结论前无论是否签字均须本人申请更正、组织人在 P06 审批，不限次数；轮次取消时待审更正置 `VOID`。 |
| **结论前分数可见性** | P06 样板在评分中对组织人提前露出分数。 | **结论形成前隐藏逐人分数与意见**：所有人（含组织人）在出结论前仅看进度；仅更正审批可见申请原因；正式结论形成后，授权组织人可查看并导出逐人明细，只读角色仍仅看汇总结论。 |
| **P08/P09 与会议签到（P10）** | 早期依赖外部签到同步，缺自主发起与手机签到页；原 P10 认证页已取消。 | 彻底移除外部签到同步逻辑与 `refreshAttendance`，新增自建「**Web P09 发起/催签/关签（模板 1021 推卡）+ 海能 Work P10 H5 一键签到**」（普通会与评审会均支持，Web 端不可代签）。评审会仅**已接受邀请专家**可签到，P09 发起打分时校验 `meetingVersion` 并同事务自动结束签到。 |
| **P11 / P13 签章管理** | 原型仅 1 个失败态，未体现连续 3 次门槛；缺少君子签实名认证留痕。 | 签章管理下分设**认证记录（P13）**与**签署记录（P11）**：P07 签前两步核验（仅固定运营商三要素），脱敏记录落 `sys_sign_auth_record`（零明文、签后清 Redis），P13 仅查/刷新不代发；P11 拆分双状态，仅连续失败 3 次后向运维开放补归档。 |

---

## 3. Apifox 导入与原型走查说明

1. **导入 Apifox**：在 Apifox 项目中点击「导入数据 → OpenAPI / Swagger」，选择 [openapi-3.0.json](file:///Users/alexander/work/Projects/cosl/docs/终版技术评审设计/openapi-3.0.json)（或 `Apifox导入包/1-接口文档/` 无模型纯接口版）即可生成全量接口与模型；文档正文可直接复制 [01-前端开发设计评审.md](file:///Users/alexander/work/Projects/cosl/docs/终版技术评审设计/01-前端开发设计评审.md) 与 [02-后端开发设计评审.md](file:///Users/alexander/work/Projects/cosl/docs/终版技术评审设计/02-后端开发设计评审.md)。
2. **离线原型走查**：直接用 Chrome 或海油浏览器双击打开 `prototype/前端原型/` 下的五份 `.html` 文件（或运行 `python3 -m http.server 4173 --directory prototype/前端原型` 本地预览），**无需后端、无需登录、严格断网零公网 CDN 运行**：
   - PC 端全模块推荐走查顺序：`流程定义管理（P01/P02）` → `评分表管理（P03）` → `评审规则管理（P04 试算）` → `立项评审发起（P05）` → `统一评审查询（P06 结论前隐藏分数 vs 结论后可见）` → `会议管理（P08 签到状态列 / P09 发起签到、催签、关闭与发起打分自动关签）` → `认证记录（P13 脱敏查询与状态同步）` → `签署记录（P11 连续 3 次失败门槛补归档）` → `轻审批流管理（P14 3 步零代码设计器与 Flowable 编译预览 → P15 动态表单与实时路径匹配 → P16 四视图审批、撤回、复制重提与手机 H5 预览）`。
   - 移动端 H5：打开 `COSL-海能Work专家评分H5-终版评审.html`（P07）、`COSL-海能Work会议签到H5-终版评审.html`（P10，支持 `?state=ready|signed|invite_blocked|closed|not_invited` 切换五种签到态）与 `COSL-轻审批流-海能Work审批H5-演示原型.html`（P17，支持 `?state=pending|countersign|approved|rejected` 四态与底部意见 Sheet 同意/驳回）。
