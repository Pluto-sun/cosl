# COSL 业务协同管理 · 项目接管交接总览与冲突预警（阶段二）

> **编制日期**：2026-12-10  
> **交接来源**：[00-legacy-progress.md](file:///Users/alexander/work/Projects/cosl/docs/spec/00-legacy-progress.md)（前期工作区沉淀） × [00-client-repo-map.md](file:///Users/alexander/work/Projects/cosl/docs/spec/00-client-repo-map.md)（`cosl-oc` 客户源码静态地图）  
> **目标受众**：项目交付负责人 & 「01-需求与方案评审群」（`架构与数据设计师`、`前端原型与开发`）

---

## 一、接管成果与新仓库资产地图

已完成前期目录（`/Users/alexander/work/Projects/cosl_客户仓库`）的只读盘点与去噪迁移（原目录中 `Apifox导入包`、`终版技术评审设计/前端原型` 及全部文件零删除保留），当前 `/Users/alexander/work/Projects/cosl` 已就绪如下资产：

| 目录 | 用途与状态 | 关键文件 |
|---|---|---|
| `docs/spec/` | 核心交接与基线规格 | [00-client-repo-map.md](file:///Users/alexander/work/Projects/cosl/docs/spec/00-client-repo-map.md)、[00-legacy-progress.md](file:///Users/alexander/work/Projects/cosl/docs/spec/00-legacy-progress.md)、[01-prd.md](file:///Users/alexander/work/Projects/cosl/docs/spec/01-prd.md)、本文件 `00-handover-brief.md` |
| `docs/终版技术评审设计/` | **待客户评审及 Apifox 导入交付包（完整保留）** | [Apifox导入包/](file:///Users/alexander/work/Projects/cosl/docs/终版技术评审设计/Apifox导入包/README.md)（76 接口纯 JSON、10 前端 MD+36 图、10 后端 MD）、`01~05` 终版文档、`openapi-3.0.json` |
| `prototype/` | **已设计离线原型（完整保留）**与源码 | [prototype/前端原型/](file:///Users/alexander/work/Projects/cosl/prototype/前端原型)（5 份单文件 HTML）、[prototype/source/](file:///Users/alexander/work/Projects/cosl/prototype/source)（去噪 Vue 源码与构建脚本） |
| `docs/reference/` | 交接参考资料 | 01/02 交接文档、03 开发记忆、V0.9 详设、前后端评审 demo、轻审批流专题方案、`君子签文档（整理版）/` |

---

## 二、冲突与适配预警（前期设计 vs 客户源码规范）

> 下表逐条对照前期输出物与 `cosl-oc` 实际代码，明确**以哪边为准**及进入下阶段必须修正的差量。

| 编号 | 冲突 / 差异点 | 前期设计 / 原型现状 | 客户源码规范依据（`00-client-repo-map.md`） | 裁决结论（以哪边为准）与整改动作 |
|---|---|---|---|---|
| **C-01** | **错误响应体字段名冲突（高危）** | `openapi-3.0.json` 与 `Apifox导入包/1-接口文档` 的 `RestErrorVo` 及 `400/500` 示例均写为 **`{"status", "message", "errors"}`**。 | `cosl-oc-sys/.../RestErrorVo.java` 实际字段为 **`{"code", "message", "errors"}`**；且 `RestExceptionHandler` 对部分 400 校验异常仍可能写入 body `code: 500`。 | **以客户源码为准**。必须批量将 OpenAPI 与 Apifox 纯接口 JSON 中所有错误示例的 `status` 改为 `code`，并在文档中注明 HTTP 状态与 body `code` 的逐接口约定。 |
| **C-02** | **分页对象 `PageC` 缺少 `pageNum` 与 VO 命名错位（高危）** | 两份 OpenAPI 中 `PageScoreSheet` 等分页体仅定义 **`{ total, results }`**；且 `SignAuthRecordPageVo` 直接承载了 `{ total, results }` 分页外层。 | `cosl-oc-sys/.../PageC.java` 实际结构为 **`{ pageNum, total, results }`**（`offset/limit` 带 `@JsonIgnore`）。 | **以客户源码为准**。在 OpenAPI 分页包装结构补齐 `pageNum`；将 `SignAuthRecordPageVo` 拆清为分页容器 `PageSignAuthRecord` 与行对象 `SignAuthRecordPageVo`。 |
| **C-03** | **接口路径 `/api` 前缀不统一** | `openapi-3.0.json` 与 `02-后端开发设计评审.md` 无 `/api` 前缀（如 `/scoreSheet/...`），而 `Apifox导入包/3-后端设计文档/` 多处正文写为 `/api/flowable/...`、`/api/meetingCheckIn/...`。 | 客户 Controller（如 `SysQuartzJobController`）映射无硬编码 `/api`，实际前缀由网关/环境决定；`axios.js` 将非 `GET/POST` 转为 `POST + X-HTTP-Method-Override`。 | **以客户实际网关与 `cosl-oc-owp` 配置为准**。统一核对并清理 `3-后端设计文档/` 与 OpenAPI 的路径前缀差异，补充 Method Override 传输说明。 |
| **C-04** | **P08 会议分页接口缺失 `checkInState` 字段** | `01-前端开发设计评审.md` 明确 P08 列表需展示「签到状态」列，但两份 OpenAPI 的 `MeetingPageVo` 均未包含 `checkInState`。 | 前后端设计文档自洽性要求。 | **以业务设计为准补齐接口**。在 `MeetingPageVo` 及 `/meeting/{pageNum}/{pageSize}` 测试用例中补充 `checkInState` 字段。 |
| **C-05** | **定时任务调度体系未对齐 `@ScheduledTask`** | `02-后端开发设计评审.md` 设计以 Quartz 作业处理个人 PDF 异常恢复与签后 3 次重试归档。 | `cosl-oc-sys` 已有 `@ScheduledTask` 注解 + `ScheduledTaskScanService` + `QuartzManagerService` + `QuartzJobExecutor` 统一管理后台调度。 | **以客户源码机制为准**。后续后端编码不得另起原生 Quartz `JobDetail` 注册链路，须按 `@ScheduledTask` 规范接入，并核实 `sys_sign_archive_job` 是否复用 `sys_quartz_job`。 |
| **C-06** | **数据库目标库、表前缀与公共字段可空性未定** | `03-数据库建表与回滚脚本.sql` 暂定落库 `cosl_oc_sys`（29 张 `sys_` / `sys_owp_*` 表），审计字段用 `TIMESTAMP`，归属字段可 NULL。 | `数据库设计v1.md` 仅列 `sys/common/lims`，未定 OWP 库名与前缀；`cosl-oc-owp` 含 MySQL 与 Kingbase 双驱动clue；客户文档自身对 `org_ids/user_ids/spatial_ids` 可空性与 `update_date` 默认值存在内部矛盾。 | **待客户书面确认后定案（暂保留草案不执行）**。需客户明确库名（`cosl_oc_sys` 还是独立 `cosl_oc_owp`）、表前缀（`sys_` 还是 `owp_`）、数据库产品及公共字段可空性/逻辑删除约定。 |
| **C-07** | **轻审批流 PC 原型未复用 `@lbtg/sys` 视觉与组件体系** | `COSL-轻审批流-PC端演示原型.html`（`LightApprovalApp.vue`）采用自写 `.la-shell`/`.la-tab-pills` 样式，未用 `CPage` / `Admin.vue` / `coslBlue.css` / `hasPermission`，且设计器拟用 `vuedraggable`。 | PC 基座 `cosl-oc-ui-sys-develop` 要求标准列表/弹窗基于 `GenVue` + `CPage/CInsert/CUpdate/CDetail` + `hasPermission` + `coslBlue` 主题；且 PC OWP 业务包未随交接提供。 | **以客户 `@lbtg/sys` 规范为准**。若轻审批流纳入本期，须重构外壳复用 `CPage`、`hasPermission` 与 `coslBlue` 主题，并核查宿主是否已预装 `vuedraggable`。 |
| **C-08** | **H5 业务工程为空模板 & 原型未接通真实宿主路由/字典/附件** | P07/P10 离线原型已对齐 H5 范式一/二，但使用 `mock-transport.js` 与 `localStorage`；构建源码 `vite.config.mjs` 强依赖原目录 `cosl-oc-ui-sys-develop/src` 相对路径。 | `cosl-oc-h5-owp-develop` 仅含空模板和 `package.json`（依赖 `@lbtg-h5/owp`/`@lbtg-h5/sys`/`@lbtg-h5/common` `1.0.0`，无锁文件）；真实附件走 `FileController`/`CFileUploader`，字典走 `useDictionary`/`CDictText`，菜单路由走 `import.meta.glob`。 | **以客户基座包接入规范为准**。正式开发时不可直接搬运离线壳与 Mock；需用 `cosl-oc-h5-owp-develop` 的 `bootstrap` 接入 P07/P10 路由，补齐 `sys_dict_*` 字典 SQL，并验证 P07 预览 PDF 绕过 `axios.js` 强下载分支。 |
| **C-09** | **Flowable 同源事务假设尚未被客户源码实证（阻塞项）** | `02-后端开发设计评审.md` 假设 `cosl_oc_sys` 与 `cosl_oc_flowable` 共用同一物理 MySQL 实例/数据源，严禁切 `@DS`，以支撑结论写库与推进同事务。 | `00-client-repo-map.md` 与 `01-COSL后端功能点清单.md` 均提示客户环境实际数据源配置与 `FlowableCommandTransaction` 独立连接分支尚未运行验证。 | **列为 P0 联调阻塞项（AC-08）**。在目标环境实测前，不可宣称单事务双向回滚已接通。 |

---

## 三、待客户与平台方确认的阻塞清单（开工前必清）

1. **环境与依赖（P0）**：客户 Maven 私服及 `cosl-oc-parent:1.2.0`、`common`、`@lbtg/sys`、`@lbtg-h5/sys`、`@lbtg-h5/owp` 批准版本与锁文件；PC OWP 业务工程仓库获取；`cosl-oc-owp` 部署形态（独立服务 vs 聚合宿主依赖）。
2. **数据库与事务（P0）**：目标数据库产品（MySQL 8 vs Kingbase）、库名与表前缀（`sys_` vs `owp_`）、归属字段可空性、`cosl_oc_sys` 与 `cosl_oc_flowable` 是否同源同实例（AC-08）。
3. **外部与平台对接（P1）**：
   - 海能 Work：OWP 在 `HnworkSystemEnum` 的编码扩展、模板 `1021` 推送权限、H5 免登参数；
   - 客户中台：P08 关联项目列表真实 API、P05 专家领域/专家查询真实 API、`fileServer` 跨域与预览策略、网关路径前缀；
   - 君子签：沙箱/生产商户配置、签章定位规则、内网穿透回调地址；
   - 业务范围：是否将「轻审批流专题」纳入本期交付及对应人天排期复估。

---

## 四、下一步派单指引（面向「01-需求与方案评审群」）

> 进入 **「01-需求与方案评审群」** 后，请按以下精确分工向对应角色派单，先补齐评审交付缺口再正式发版评审：

### 4.1 给 `架构与数据设计师` 的派单任务
- **输入基线**：`docs/spec/01-prd.md`、`docs/spec/00-handover-brief.md`、`docs/spec/00-client-repo-map.md`、`docs/终版技术评审设计/02-后端开发设计评审.md`、`03-数据库建表与回滚脚本.sql`、`openapi-3.0.json`。
- **需补齐的具体缺口**：
  1. **修正接口契约与客户源码对齐**：将 `openapi-3.0.json` 与 `Apifox导入包/1-接口文档/COSL-业务协同管理-纯接口文档-带测试用例.openapi.json` 中的 `RestErrorVo.status` 统一改为 **`code`**；在全部 `Page*` 分页体中补齐 **`pageNum`** 并修正 `SignAuthRecordPageVo` 命名；在 `MeetingPageVo` 中补齐 **`checkInState`**；统一 `Apifox导入包/3-后端设计文档/` 与 OpenAPI 的路径前缀（去掉或统一网关 `/api` 说明）并补充 `X-HTTP-Method-Override` 与时间格式规范。
  2. **对齐 `@ScheduledTask` 与字典初始化方案**：核查 `cosl-oc-sys` 的 `@ScheduledTask` 机制并更新 PDF 恢复与签后 3 次重试的后端设计；梳理需前端 `useDictionary`/`CDictText` 展示的枚举项，补充 `sys_dict_type` / `sys_dict_detail` 初始化 SQL 草案。
  3. **轻审批流专题设计补全（若客户确认纳入本期）**：基于 `docs/reference/01-轻审批流专题方案说明.md`，设计其数据库表（模板、表单 Schema、流程树 JSON、实例快照）、OpenAPI 接口契约及与 `BpmnModel` 编译器的对接方案，并补齐对应的 Apifox 导入文档。
  4. **协助客户核查清单**：输出《目标环境核查表》，在取得客户真实环境后优先验证 Flowable 同源事务（AC-08）及表前缀定案。

### 4.2 给 `前端原型与开发` 的派单任务
- **输入基线**：`docs/spec/01-prd.md`、`docs/spec/00-handover-brief.md`、`docs/spec/00-client-repo-map.md`、`docs/终版技术评审设计/01-前端开发设计评审.md`、`prototype/前端原型/`、`prototype/source/`。
- **需补齐的具体缺口**：
  1. **轻审批流 PC 原型基座视觉对齐（若纳入本期）**：将 `prototype/source/轻审批流专题原型-客户基座` 中自定义 `.la-shell` 样式改造为对齐 `Admin.vue` / `CPage` / `coslBlue.css` 视觉基线（与主模块 PC 原型一致），并核查 `vuedraggable` 依赖边界与 H5 端 `@lbtg-h5/sys` 规范对齐。
  2. **核查并对齐 `MeetingPageVo` 等前端字段**：同步检查 P08 会议列表「签到状态」字段、错误体 `code` 解析及 `PageC`（`pageNum/total/results`）消费逻辑，确保与修正后的 OpenAPI 一致。
  3. **准备真实工程接入映射方案**：基于 `cosl-oc-ui-sys-develop`（`GenVue`、`CPage/CInsert/CUpdate/CDetail`、`hasPermission`、`useDictionary`、`CFileUploader`）与 `cosl-oc-h5-owp-develop`（`bootstrap` 模块注册），整理《OWP 前后端联调与页面生成映射清单》，明确哪些页面走 `/genCode` 生成骨架、哪些复杂页面手写扩展，以及 P07 预览 PDF 绕过 `axios.js` 强下载的具体封装。
  4. **同步更新原型构建路径**：修复 `prototype/source/*/vite.config.mjs` 的基座别名引用策略，确保无需在本地复制 `cosl-oc` 源码即可通过配置或客户 npm 包复现构建。

### 4.3 给用户的交付动作提醒（非代码侧）
1. **Apifox 导入与 12 处截图补拍**：按 [Apifox导入包/README.md](file:///Users/alexander/work/Projects/cosl/docs/终版技术评审设计/Apifox导入包/README.md) 导入修正后的纯接口 JSON（待 `架构与数据设计师` 改完 `code`/`pageNum`/`checkInState` 后导入更佳），在 Apifox 截取目录总览与 BPMN 流程图，补全 `3-后端设计文档/` 中 12 处 `TODO` 占位符即可交付客户评审。
2. **拍板轻审批流范围与索取客户环境条件**：确认轻审批流是否纳入本期，并向客户索取私服/父 POM、`cosl-oc-owp` 宿主方式、目标库/前缀、海能与君子签联调配置。
