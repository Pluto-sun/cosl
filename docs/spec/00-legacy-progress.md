# 前期工作梳理与资料沉淀报告（阶段一）

> **整理时间**：2026-12-10  
> **源工作目录**：`/Users/alexander/work/Projects/cosl_客户仓库`（**只读读取，原目录所有文件均完整保留，未做任何删除或修改**）  
> **目标工程**：`/Users/alexander/work/Projects/cosl`（COSL 业务协同管理子模块：`M1 流程管理复用`、`M2 评审流程管理`、`M3 会议管理`、`M4 签章管理`、`QA-01 测试宿主`，及待确认范围的 `轻审批流专题`）  
> **阶段定位**：阶段一单源梳理沉淀；待 `代码侦察员` 完成 `docs/spec/00-client-repo-map.md` 后，进入阶段二双源校验并生成 `01-prd.md` 与 `00-handover-brief.md`。

---

## 一、资产处置清单（保留迁移 / 丢弃归档 / 待确认删除）

### 1.1 保留并迁入新仓库的资产

| 源路径（相对 `/Users/alexander/work/Projects/cosl_客户仓库/`） | 新仓库目标路径（相对 `/Users/alexander/work/Projects/cosl/`） | 资产类别 | 处置说明 |
|---|---|---|---|
| `终版技术评审设计/Apifox导入包/`（含 `1-接口文档/`、`2-前端设计文档/` 及 36 张 PNG、`3-后端设计文档/`、`README.md`） | `docs/终版技术评审设计/Apifox导入包/` | 客户交付物（完整保留） | **完整保留目录名与全量文件**（76 个接口操作、0 `$ref` 纯接口 JSON、用例总表、10 份前端 MD + 36 张截图、10 份后端 MD）。 |
| `终版技术评审设计/01~05` 文档、`openapi-3.0.json`、`README.md` | `docs/终版技术评审设计/` | 终版技术评审基线 | 最新（2026-12-10）统一收口的前后端评审正文、29 张表 MySQL 8 DDL 与回滚脚本、验收清单、君子签 10 项对接说明及完整 Schema 版 OpenAPI。 |
| `终版技术评审设计/前端原型/`（5 份单文件离线 HTML） | `prototype/前端原型/` | 可复用静态原型（完整保留） | **完整保留全部 5 份离线 HTML**（PC 全模块、P07 专家评分 H5、P10 会议签到 H5、轻审批流 PC、轻审批流 H5）。 |
| `评审样板/终版一体化样板-客户基座/`（去噪后）<br>`评审样板/轻审批流专题原型-客户基座/`（去噪后） | `prototype/source/终版一体化样板-客户基座/`<br>`prototype/source/轻审批流专题原型-客户基座/` | 原型构建源码与脚本 | 仅保留 `src/`、`package.json`、`vite.config.mjs`、`build-html.mjs`、测试/截图/OpenAPI 生成脚本；**已剔除** `node_modules` 软链、`.render/` 构建产物及 `.DS_Store`。 |
| `开发交接资料/01-业务协同管理业务流程开发交接.md`<br>`开发交接资料/02-cosl-oc平台源码与开发接入交接.md`<br>`03-Codex客户规范开发记忆.md` | `docs/reference/` | 业务与平台规范基线 | 沉淀四模块边界、60 人天估算基线、平台接入约束及源码导航。 |
| `AGENTS.md` | `docs/reference/legacy-AGENTS.md` | 历史协作约束 | 重命名保留在 `reference/`，避免误覆盖新仓库根规则。 |
| `开发交接资料/前端评审demo.md`<br>`开发交接资料/后段评审demo.md` | `docs/reference/` | 客户评审文档模板 | 客户 Apifox 前后端评审文档编写模板参考。 |
| `轻审批流专题设计/01-轻审批流专题方案说明.md` | `docs/reference/01-轻审批流专题方案说明.md` | 专题拓展方案 | 零代码表单+仿钉钉流程树编译 Flowable 方案，待客户确认是否纳入本期范围。 |
| `设计文档/COSL-业务流程模块完整详细设计-V0.9.docx` 及 `.pdf` | `docs/reference/` | V0.9 完整详细设计基线 | 保留 V0.9 Word/PDF 作为早期全量业务细节追溯参考（最新技术口径以 `终版技术评审设计/` 为准）。 |
| `君子签文档（整理版）/`（159 份 MD + 目录 + `整理记录/`） | `docs/reference/君子签文档（整理版）/` | 第三方电子签章参考文档 | 已去噪的君子签 SaaS API 2.0 完整接口文档，供后续后端研发查证参数细节。 |

### 1.2 不迁入新仓库的资产（丢弃冗余/历史已取代/禁止复制源码）

| 源路径（相对 `/Users/alexander/work/Projects/cosl_客户仓库/`） | 处置状态 | 丢弃/不迁入原因 |
|---|---|---|
| `开发交接资料/cosl-oc/`（249 MB） | **禁止复制** | 客户平台参考源码，由 `代码侦察员` 只读分析输出 `docs/spec/00-client-repo-map.md`，严禁复制到新项目。 |
| `开发交接资料/业务流程开发交接资料/`（48 KB） | **丢弃（重复）** | 与 `开发交接资料/01-*.md`、`02-*.md` 字节完全一致的重复副本。 |
| `轻审批流专题设计/前端原型/*.html`（3.1 MB） | **丢弃（重复）** | MD5 校验与 `终版技术评审设计/前端原型/COSL-轻审批流-*.html` 完全一致，已由后者统一迁入 `prototype/前端原型/`。 |
| `会议签到增量设计/`（2.5 MB） | **已并入终版，不重复迁入** | 12-09 增量方案（P09 签到发起/催签/关签 + P10 H5 五态 + 8 张截图 + DDL）已于 12-10 全部合并进 `终版技术评审设计/`，且表前缀已由旧 `owp_*` 统一修正为 `sys_*`。 |
| `设计文档/后端设计/01~05*.md`（240 KB） | **已取代，丢弃** | 12-07~12-08 早期后端设计分稿，已被 `终版技术评审设计/02-后端开发设计评审.md` 与 `Apifox导入包/` 全面取代（其 `WF/RV/MT/SG/CM/QA` 功能编号映射已提炼至本文第二节）。 |
| `设计文档/build-v09.py`、`v09-print.css`、`v09-replacements.txt` | **丢弃（过程脚本）** | 生成 V0.9 Word/PDF 的一次性排版替换脚本。 |
| `设计变更/COSL-评审个人评分表签字-设计变更*.md` | **已取代，丢弃** | 12-04 变更提案（含两份几乎重复文件），已完全吸收进 V0.9 与 `终版技术评审设计/`。 |
| `评审样板/P03-P04-评审配置-客户基座/`、`P08-会议管理/`、`P08-会议管理-客户基座/`、`P09-会议详情/`（合计 ~306 MB） | **已取代，丢弃** | 早期分散样板及臃肿 `node_modules` 依赖目录，已被 `终版一体化样板-客户基座` 完全替代。 |
| 全仓库 `.DS_Store` 及样板 `.render/` 缓存目录 | **丢弃（系统垃圾）** | macOS 元数据与 Vite 构建临时输出，严禁带入新仓库。 |

### 1.3 `[待确认删除]` / 暂留原目录的资产

| 源路径（相对 `/Users/alexander/work/Projects/cosl_客户仓库/`） | 大小 | 标注状态 | 说明与建议 |
|---|---|---|---|
| `开发交接资料/附件5.1：技术规格书-油服油化科技产品全过.pdf` | 16 MB | **`[待确认删除]`（暂留原目录，未迁入）** | 招标/合同级全产品总规格书（非仅业务协同模块）。体积较大，建议保留在原目录备查，或确认是否需作为只读依据单独归档。 |
| `开发交接资料/业务流程子模块调研与需求分析报告分稿_V2模板对齐版.docx` | 632 KB | **`[待确认删除]`（暂留原目录，未迁入）** | 11-11 早期调研分稿，核心需求已沉淀至 V0.9 与 `01-业务协同管理业务流程开发交接.md`；如无需回溯原始调研逐字表述可归档删除。 |

---

## 二、已梳理业务知识（提炼自终版评审基线与交接资料）

### 2.1 模块划分与功能编号体系

业务协同管理子模块一期按 **4 个核心业务域 + 共用/测试域** 组织（早期 60 人天净估算基线对应一类业务、一条代表链路、一套表样、一家签章服务）：

| 模块域 | 涵盖页面 | 功能编号（源自后端功能点清单） | 核心定位与已确认边界 |
|---|---|---|---|
| **M1 业务流程管理** | P01 / P02 | `WF-01` 流程定义维护、`WF-02` 流程实例运行与查询（`WF-03` 适用业务绑定本期不建） | **完全复用客户 `cosl-oc-sys` 的 Flowable 能力与 `FlowablePage` 页面**；不在 OWP 另建分类树、模板表或设计器。 |
| **M2 评审流程管理** | P03 / P04 / P05 / P06 / P07 / P09(开评) | `RV-01` 评分表、`RV-02` 评审规则与试算、`RV-03` 发起评审会、`RV-04` 核对签到开评、`RV-05` 专家打分、`RV-06` 个人PDF准备、`RV-07` 更正审批、`RV-08` 轮次查询催办取消、`RV-09` 自动汇总与推进 | 核心业务闭环：从来源业务等待点发起，支持必签/免签双模式、多轮重审、更正审批、结论前脱敏及通过时同事务推进 Flowable。 |
| **M3 会议管理** | P08 / P09 / P10 | `MT-01` 列表详情、`MT-02` 普通会、`MT-03` 阶段会登记、`MT-04` 承接评审会、`MT-05` 通知专家、`MT-06` 自建海能 H5 签到、`MT-07` 成品纪要、`MT-08` 文本纪要与模拟 AI 草稿 | 三类会议严格隔离；**自建 Web 发起/催签/关签 + 海能 Work 模板 `1021` 推卡 + P10 H5 一键签到**（取代早期外部签到同步方案）。 |
| **M4 签章管理** | P07(签署) / P11 / P13 | `SG-01` 君子签三要素认证、`SG-02` 个人 PDF 发起签署、`SG-03` 查单与本人重试、`SG-04` 保全取件验签与 3 次自动重试归档、`SG-05` 签署记录查询导出 | 对接**君子签 SaaS API 2.0**；原 P10 手写认证页已废弃（P10 编号复用给会议签到 H5）；新增 **P13 认证记录**脱敏审计页。 |
| **共用与测试** | P12（测试用） | `CM-01` 身份权限、`CM-02` 附件审计、`CM-03` 外部适配隔离、`QA-01` 测试立项宿主 | P12 仅在 `dev\|test\|qa` Profile 启用，不进入生产菜单和生产 OpenAPI。 |
| **拓展专题（待定）** | 独立专题 | 轻审批流（模板管理 / 发起审批 / 审批中心 / H5 审批） | 采用「前端极简表单+仿钉钉流程树 JSON → 后端编译 Flowable `BpmnModel`」架构，暂未进入本期接口与 DDL。 |

### 2.2 已确认核心工业业务规则

1. **评分表与评审规则（P03 / P04）**
   - **单草稿状态机**：同一评分表或规则主档最多同时存在 **1 份草稿（`DRAFT`）**，已发布版（`PUBLISHED`）不可原地修改，只可派生新草稿或停用（`DISABLED`）。
   - **评分表范围解耦**：P03 评分表为通用 **100 分制** 维度模板，**不含适用业务/阶段字段**；发布时服务端强校验各维度分值之和精确等于 `100.00`；支持 1–30 项分项，每项可选填「评分标准」（≤500 字），个人结论方案二选一：`1-PASS_FAIL`（通过/不通过）或 `2-PASS_FAIL_DEFER`（通过/不通过/暂缓）。
   - **规则动态联动与精确计算**：P04 配置适用业务、适用阶段、最少专家数（1–30）、可选「暂缓判定」开关、组间/组内逻辑（`AND`/`OR`）。`UNANIMOUS`（全员通过）与 `LEADER`（组长通过）不显示运算符和阈值。试算与正式汇总共用 `ReviewRuleEvaluator`：
     - 若启用暂缓判定，**优先判定暂缓比例**（使用未舍入交叉乘法 `deferCount * 100 >(=) deferThreshold * lockedCount` → `DEFER`）；
     - 均分与比例比较均使用**未舍入原始值交叉乘法**，严禁使用界面四舍五入展示值；专家投「暂缓」不计入通过票；合法 `0` 分不视为缺项。
2. **发起评审会与跨领域选专家（P05）**
   - 不设独立新建菜单，必须从来源业务等待评审节点发起（同一 `bizType + bizId + stageCode` 同时至多一个未关闭活动轮次）。
   - **暂缓双向一致性校验**：含暂缓选项的评分表必须匹配含暂缓规则，否则阻断提交。
   - **必签/免签开关（`signatureRequired`）**：默认 `true`（必签），可选 `false`（免签）；一旦发起即在本轮冻结，不可修改。免签轮次在专家个人 PDF 生成就绪后即计完成，不产生签章尝试与 P11 记录、无催办签字。
   - 支持按专家领域（`expertDomains`）下拉筛选与关键字远程搜索（`experts`），切换领域保留已选跨领域专家，且总人数 ≥ `minExpertCount`。
   - 提交 `launch` 同事务创建评审轮次、冻结受邀名单与材料版本快照，并自动创建 **1 场关联评审会（`PLANNED`）**；建会不自动发通知或开评。
3. **自建会议签到与开评防竞态闭环（P08 / P09 / P10）**
   - **三类会议严格边界**：
     - `NORMAL`（普通会）：P08 增改、维护参会人、结束/取消；P09 可控签到、生成/导入纪要；结束或取消同事务自动关签。
     - `STAGE`（阶段会）：仅由来源业务节点登记（`POST /meeting/stageRecord`），落库即 `ENDED` 只读，禁止编辑/签到/AI 纪要，仅支持成品纪要。
     - `REVIEW`（评审会）：随 P05 创建、随 P09 开评置 `RUNNING`、随出结论置 `ENDED`、随 P06 取消置 `CANCELED`；P08/P09 不可手改或补人。
   - **自建签到机制**：组织人在 P09 点击【发起签到】向合格人员推海能 Work 模板 `1021` 卡片（`detailUrl = /owp/meetingCheckIn?source=hnwork&id={meetingId}`）；**评审会仅 `ACCEPTED`（已接受邀请）专家可接收卡片并签到**，普通会面向全体参会人；催签带 **60 秒冷却**；**Web 端严禁人工勾选或代签**；P10 H5 端禁止请求体传 `userId`，强制由 JWT 解析身份并按 `(meeting_id, user_id)` 幂等落库。
   - **防漏人开评与自动关签**：P09 预览开评（`scoringPreview`）返回实时 `meetingVersion`；确认开评（`openScoring`）按 `sys_review_round -> sys_meeting` 加锁校验 `meetingVersion` 未变、合格已签人数 ≥ `minExpertCount`、含「组长通过」条件时组长必填（否则选填）；同事务锁名单、自动关闭签到（`check_in_close_reason = SCORING_OPENED`，不可重开）、置会议为 `RUNNING` 并自动推一次打分通知。
4. **专家 H5 打分、更正审批与结论前脱敏（P06 / P07）**
   - 专家提交正式评分冻结修订（`revisionNo`），后台异步生成个人未签 PDF；PDF 生成异常由 Quartz 后台自动按原修订恢复，**前端不设人工重试生成按钮**；PDF 预览需规避客户 `axios.js` 对 `application/pdf` 的强制下载拦截（采用元数据预览 URL 或 `rawBlob: true`）。
   - **更正审批统一口径**：只要专家已正式提交，在正式结论形成前无论是否已签字或处于免签态，修改均须本人申请更正、组织人在 P06 审批（不限次数）；批准仅退回申请人并置其旧文件与签署失效，不影响其他专家已归档文件；轮次取消时待审更正置 `VOID`。
   - **结论前分数可见性红线**：`round.state !== CLOSED` 前，**所有人（含授权组织人）在 P06 均不可见逐人分数、个人结论与评审意见**，仅见完成进度与更正申请原因；`CLOSED` 后授权组织人可查看并导出完整 CSV，只读角色仍仅见汇总结论。
5. **君子签实名核验与 3 次自动重试归档（P07 / P11 / P13）**
   - **两步三要素认证与零明文红线**：
     - Step 1：输姓名 + 身份证号调 `authCheck`（`/v2/sign/cert/query`），有有效证书直接签发 `authSessionToken`；
     - Step 2：无证或过期时仅补输手机号调 `authStart`（固定运营商三要素 `authType="3"`，`linkType=0`），写脱敏记录到 `sys_sign_auth_record`（仅存掩码与流水号）。
     - 姓名/身份证/手机号明文仅绑定 `userId + taskId` 暂存 Redis **15 分钟**，调签后立即销毁，**数据库零明文落库**。
   - **签后保全与 3 次重试门槛**：严格等待君子签回调 `signStatus=3（已保全）` 后，Quartz 取件调 `validateContract` 验签并转存 `sys_attachments`；首次归档失败后指数退避自动重试最多 **3 次**；**仅当 `auto_retry_fail_count >= 3` 且具备独立运维权限时，P11 才开放【手动补归档】**（复用原 `attemptId`，不要求专家重签）；签署 `UNKNOWN` 状态先查原单（`queryResult`），仅明确失败（`SIGN_FAILED`）由专家本人在 Work 调 `retrySign`。
6. **同事务推进与不通过/暂缓重审（RV-09）**
   - 汇总触发后加行锁 `sys_review_active -> sys_review_round`，在单一物理 `@Transactional` 事务内完成：写 `sys_review_result` → 置 `sys_review_round = CLOSED` → 清空 `active_round_id` → 置 `sys_meeting = ENDED` → **仅结论为 `1-PASS` 时推进 Flowable 等待执行节点**；`2-FAIL` 或 `3-DEFER` 不推进引擎，停留在等待节点供业务方发起下一轮评审。

### 2.3 角色权限矩阵

| 业务角色 | 核心权限与操作边界 |
|---|---|
| **流程/规则管理员** | 维护 P01/P02（受 `sys` 数据范围约束）、P03 评分表、P04 评审规则（维护/发布/停用权限可分离）及试算。 |
| **业务经办人 / 发起人** | 从授权来源业务节点发起评审（P05）、二次评审、登记阶段会（`STAGE`）、取消未结轮次（P06）。 |
| **评审组织人 / 会议组织人** | 维护普通会（P08）、发起/催签/关签与核对开评（P09）、审批更正（P06）、催办评分/签字、导出结论明细、确认/导出会议纪要（P09）。 |
| **评审专家（含组长）** | 仅见本人受邀记录、授权材料、本人 H5 签到（P10）、本人评分与更正申请（P07）、本人实名认证与签署（P07）；**不可互看他人评分与文件**。 |
| **签章运维 / 管理员** | 查询脱敏认证记录与刷新同步状态（P13，不可代发）；查询签署记录、查未知原单、**连续 3 次自动归档失败后手动补归档**（P11，不可代签）。 |
| **管理只读查看人** | 按 `DataPermissionService` 数据范围查询 P06/P08/P11 汇总信息；不可见逐人分数、意见及更正原因，导出仅含汇总结论。 |

### 2.4 关键字段口径与数据库规范

- **目标库与前缀**：暂定落库 `cosl_oc_sys`（MySQL 8，`utf8mb4_0900_ai_ci`）；共 **29 张表**，统一 `sys_` 前缀（通用留痕/幂等表防撞名用 `sys_owp_notification_record`、`sys_owp_idempotency_record`；4 张关联表以 `_rel` 结尾：`sys_review_invitee_rel`、`sys_review_material_rel`、`sys_meeting_attendee_rel`、`sys_review_score_item_rel`）。
- **主键与字段**：主键统一 `id BIGINT(20) NOT NULL`，复用客户 15 位 `SnowflakeIdGenerator`（OpenAPI `integer/int64`）；仅外部流水号/引擎引用用 `String`；除 4 张 `_rel` 表精简保留 `create_by/create_date` 外，其余 25 张表均带 `org_ids`、`user_ids`、`spatial_ids`、`create_by`、`create_date`、`update_by`、`update_date`。
- **枚举与接口规范**：枚举列统一 `TINYINT(4)`（注释格式 `描述:1-ENUM-含义,...`）；分页统一 `GET /{resource}/{pageNum}/{pageSize}` 返回 `{ total, results }`；前端非 GET/POST 请求通过 `X-HTTP-Method-Override` 透传；所有写操作带 `requestId` 幂等键，并发更新带 `version` / `revision_lock`。

### 2.5 核心状态流转与术语表

- **关键状态机**：
  - 评分表/规则版本：`1-DRAFT` → `2-PUBLISHED` → `3-DISABLED` / `4-SUPERSEDED`（主档至多 1 份草稿）。
  - 会议签到窗口（`sys_meeting.check_in_state`）：`1-NOT_STARTED` → `2-OPEN` ⇄ `3-CLOSED(MANUAL)` → `3-CLOSED(LOCKED: SCORING_OPENED / MEETING_ENDED / MEETING_CANCELED)`。
  - 评审轮次（`sys_review_round.state`）：`1-READY` → `2-SCORING` ⇄ `3-CORRECTION` → `4-CLOSED`（或任一未结态 → `5-CANCELLED`）。
  - 专家任务（`sys_review_work_task.state`）：`1-TODO` → `2-DRAFT` → `3-SUBMITTED` ⇄ `4-RETURNED`（或轮次取消 → `5-VOID`）。
  - 个人签署与归档（`sys_sign_attempt` / `sys_sign_archive_job`）：`IN_PROGRESS` → `UNKNOWN` / `SIGN_FAILED` / `SIGN_SUCCESS` → 归档作业 `QUEUED` → `COMPLETED` / `AUTO_RETRYING(1~2)` / `NEED_SUPPORT(>=3次失败)`。
- **核心术语表**：
  - **海能 Work**：客户移动端协同宿主及消息推卡平台（模板 `1005` 启动、`1008` 待办、`1021` 通知/签到深链卡片）。
  - **君子签**：第三方电子签章 SaaS 服务商（SaaS API 2.0，运营商三要素 `authType="3"` 个人认证 + 文件签署 + 上链保全）。
  - **`@lbtg/sys` / `@lbtg-h5/sys`**：客户 PC 端（Vue 3 + Element Plus + `coslBlue`）与 H5 端（Vue 3 + Vant 4）前端基座 npm 包。
  - **必签 / 免签（`signatureRequired`）**：评审轮次级配置，决定专家提交评分 PDF 后是否强制经过君子签签署归档才计为完成。

---

## 三、已有原型盘点（已迁移至 `prototype/`）

所有可复用原型均已去噪迁入 `/Users/alexander/work/Projects/cosl/prototype/`：

### 3.1 静态离线交付原型（`prototype/前端原型/`，共 5 份单文件 HTML）

| 文件名 | 大小 | 覆盖页面与能力 | 当前完成度 |
|---|---|---|---|
| `COSL-业务协同管理-PC端全模块-终版评审.html` | 2.5 MB | 覆盖 **P01/P02**（流程管理复用展示）、**P03**（评分表管理）、**P04**（评审规则管理与试算）、**P05**（立项评审发起与跨领域选专家）、**P06**（统一评审查询与结论前脱敏）、**P08/P09**（会议管理、自建签到控制与开评联动）、**P13**（脱敏认证记录）、**P11**（签署记录与 3 次失败门槛补归档） | **终版已收口**，双层海油蓝导航对齐客户视觉，断网单文件可演示。 |
| `COSL-海能Work专家评分H5-终版评审.html` | 2.5 MB | 覆盖 **P07** 专家端 H5 全流程（邀请答复、跳转签到、评分填报、PDF 准备中、免签完成态、君子签两步三要素认证、查单/重试、更正申请） | **终版已收口**，对齐 `cosl-oc-h5-sys-develop` 范式一。 |
| `COSL-海能Work会议签到H5-终版评审.html` | 2.5 MB | 覆盖 **P10** 会议签到 H5（支持 `?state=ready\|signed\|invite_blocked\|closed\|not_invited` 五态切换与一键签到） | **终版已收口**，对齐 `cosl-oc-h5-sys-develop` 范式二（弧形渐变顶区+悬浮白卡）。 |
| `COSL-轻审批流-PC端演示原型.html` | 1.5 MB | 覆盖轻审批流专题 **3 个 PC 页面**（审批模板管理+3 步设计器、发起审批动态表单、审批中心+手机预览） | **专题演示可用**，含本地 Mock 状态流转。 |
| `COSL-轻审批流-海能Work审批H5-演示原型.html` | 1.5 MB | 覆盖轻审批流专题 **H5 审批页**（待我审批、会签、已归档/抄送只读、已驳回 4 态与底部意见 Sheet） | **专题演示可用**，手机视口演示可用。 |

### 3.2 原型 Vue 构建源码与脚本（`prototype/source/`）

- `prototype/source/终版一体化样板-客户基座/`：包含 19 个 `.vue` 页面组件、Mock 状态层（`round-mock.js`、`meeting-mock.js`、`auth-record-mock.js`、`signature-mock.js`、`rules.js` 等）、`build-html.mjs`、`gen-pure-openapi.mjs`、`capture-doc-shots.mjs` 与 `test-final.mjs`。
- `prototype/source/轻审批流专题原型-客户基座/`：包含 10 个 `.vue` 组件、`approval-store.js`、`build-html.mjs`、`verify-light-approval.mjs`。
- **注意（构建依赖缺口）**：两套源码的 `vite.config.mjs` 原先通过相对路径指向旧目录下的 `开发交接资料/cosl-oc/cosl-oc-ui-sys-develop/src` 且 `node_modules` 为本地软链。迁移后新仓库未包含 `cosl-oc` 源码与 `node_modules`，若需重新构建离线 HTML，须先在本地配置 `@` 指向客户 `@lbtg/sys` 基座或原只读基座目录并安装依赖。

### 3.3 仍缺少 / 未完成的页面与设计产出

1. **生产级 `GenVue` 生成骨架与真实宿主集成页**：现有 HTML 均为断网 Mock 原型，尚未在真实 `cosl-oc-owp` 前端工程通过 `GenVue/autogen` 生成标准页面并接入 `@lbtg/sys` / `@lbtg-h5/sys` 宿主路由与动态菜单。
2. **P01/P02 真实嵌入与 P12 测试宿主生产剔除**：P01/P02 需真实挂载客户 `FlowablePage`；P12 测试立项宿主仅用于 `dev/test/qa` 验证，正式生产需接入真实的科研立项/业务详情等待评审入口（当前 `P08` 关联项目接口亦待确认）。
3. **轻审批流专题后端与接口全套设计**：若客户评审决定将轻审批流纳入交付范围，尚缺其 OpenAPI 接口文档、前后端设计 MD、数据库建表 DDL 与 `Apifox` 导入包。
4. **Apifox 导入后补拍截图**：`docs/终版技术评审设计/Apifox导入包/3-后端设计文档/` 中共有 **12 处 `TODO` 截图占位符** 尚待导入 Apifox 后补齐。

---

## 四、未决问题清单（须在后续评审与源码比对中收口）

### 4.1 文档内部冲突与待补全项（可先内部核查）

| 编号 | 问题点 | 现状与歧义说明 |
|---|---|---|
| **Q-01** | **接口路径是否含 `/api` 前缀** | `openapi-3.0.json` 与 `02-后端开发设计评审.md` 路径无 `/api` 前缀（如 `/scoreSheet/...`、`/meetingCheckIn/...`），而 `Apifox导入包/3-后端设计文档/*.md` 部分正文写作 `/api/flowable/...`、`/api/meetingCheckIn/...`；需与 `cosl-oc` 真实 `context-path` / 网关前缀校验统一。 |
| **Q-02** | **历史绝对路径残留** | `docs/终版技术评审设计/README.md`、`05-君子签...md`、`Apifox导入包/README.md` 等正文内含少量指向旧目录 `/Users/alexander/work/Projects/cosl_copy/...` 的 Markdown 链接，且 `前端原型/` 已迁至 `prototype/前端原型/`（阶段二整理正式文档时需同步修正链接）。 |
| **Q-03** | **Apifox 后端文档 12 处截图待补** | 10 份后端文档各缺 1 处 Apifox 接口目录总览图，外加 `P01-P02` BPMN 设计器图与 `P06` 等待节点流转图，导入 Apifox 后需补图。 |
| **Q-04** | **轻审批流专题是否纳入本期** | 当前仅完成方案与演示原型，未确定归属本期还是二期；若纳入本期，需补充接口/DDL/前后端评审文档，并确认部门主管解析口径与海能卡片形式（`HnworkGlobalFlowableListener` vs 模板 `1021`）。 |

### 4.2 须结合客户源码（阶段二）及客户/平台方确认的问题

| 编号 | 问题点 | 影响范围 |
|---|---|---|
| **Q-05** | **Flowable 同物理数据源与同事务可行性（AC-08 阻塞项）** | `02-后端开发设计评审.md` 假设 `cosl_oc_sys` 与 `cosl_oc_flowable` 共用同一物理 MySQL 实例/数据源；需与 `00-client-repo-map.md` 核对客户 `FlowableConfig` 与多数据源机制，确认结论写库与引擎推进能否做到单事务双向回滚。 |
| **Q-06** | **目标数据库、表前缀与 `03` DDL 落地授权** | 终版拟在 `cosl_oc_sys` 建 29 张 `sys_` / `sys_owp_*` 表，与早期文档 `owp_` 前缀及 `数据库设计v1.md`（仅列 `sys/common/lims`）口径不同；需客户最终确认库名、表前缀、外键策略与 `org_ids/user_ids/spatial_ids` 空值语义。 |
| **Q-07** | **`cosl-oc-owp` 工程边界与私服依赖** | 需获取客户 Maven 私服地址与 `cosl-oc-parent:1.2.0`、`common`、`@lbtg/sys`、`@lbtg-h5/sys` 批准版本，并确认 OWP 是独立服务部署还是打 JAR 接入聚合宿主。 |
| **Q-08** | **海能 Work H5 免登、编码扩展与模板 `1021` 权限** | 需确认 Work 卡片跳转 H5 URL 免登/签名参数、`HnworkSystemEnum` 是否扩展 `OWP` 分组、模板 `1021` 推送及 `POST /sys/hnwork/callback` 在真实环境配置。 |
| **Q-09** | **P08 来源项目查询接口与专家领域适配接口** | P08 普通会关联项目下拉框待确认客户正式项目列表 API（`cosl-oc-ui-sys-develop` 仅见 `/limsResearchTopics`）；P05 `ExpertDirectoryAdapter` 对接的专家管理模块真实领域/专家接口待取得。 |
| **Q-10** | **`axios.js` PDF 预览与文件服务跨域策略** | 需确认 `GET /fileServer` 下载、P07 个人 PDF `inline` 预览（绕过 `handleFileDownload` 强制下载）在海油浏览器及客户网关下的 `Content-Disposition` 与 CORS 行为。 |
| **Q-11** | **君子签测试/生产账号与回调地址** | 需取得君子签沙箱/生产 `app_key`、`app_secret`、签章模板坐标/关键字规范及异步回调（`personal_user.auth.status` / `sign.status`）内网穿透/网关暴露方案。 |
| **Q-12** | **业务制度与排期未定项（承接原 B04~B14）** | 正式业务角色编码映射、不通过/暂缓重审是否默认沿用原专家与材料、邀请/签到超时自动提醒规则、AI 纪要内网服务接入（录音转写受平板规范限制暂未开放）及新增能力（签到/认证留痕/轻审批）对原 60 人天估算的复估。 |
