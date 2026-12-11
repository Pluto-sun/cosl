# COSL 客户参考源码地图

核查范围为 `/Users/alexander/work/Projects/cosl_客户仓库/开发交接资料/cosl-oc`。下文所有以 `cosl-oc-` 开头的文件路径均相对此目录。依据为本地构建清单、配置、公共组件及 Quartz 任务和用户反馈两个样本。用于团队接管、页面开发、Apifox 接口设计和数据库设计。结论来自静态核查，运行环境与业务联调状态见第四节。

## 1. 仓库总览与技术栈

| 本地子目录 | 形态及用途 | 版本与核查入口 |
| --- | --- | --- |
| `cosl-oc-sys/` | 后端系统基座，承载会话、菜单权限、公共附件、流程、作业调度及生成器。Git HEAD `ffac968` | `cosl-oc-sys/pom.xml` 声明 Spring Boot、Spring Security、Spring Data JPA、QueryDSL、Redis、Flowable、Quartz、Spring Integration MQTT、MySQL 与 Kingbase 驱动。父 POM `com.cosl.oc:cosl-oc-parent:1.2.0`。AWS SDK for Java S3 `1.12.743` 为显式版本。`cosl-oc-sys/.gitlab-ci.yml` 声明 Maven `3.9.8`、Temurin JDK `17`。 |
| `cosl-oc-owp/` | OWP 业务后端模板，含启动类、配置和测试入口。Git HEAD `9e0b469` | `cosl-oc-owp/pom.xml` 同用父 POM `1.2.0`，依赖 sys、common，开发 profile 使用 `develop-latest-SNAPSHOT`。`cosl-oc-owp/.gitlab-ci.yml` 同用 Maven `3.9.8`、JDK `17`。 |
| `cosl-oc-ui-sys-develop/` | PC 管理端系统基座 `@lbtg/sys` | `cosl-oc-ui-sys-develop/package.json` 与 `cosl-oc-ui-sys-develop/package-lock.json` 核对为 Vue `3.5.13`、Vue Router `4.0.16`、Vuex `4.1.0`、Vite `6.4.3`、Element Plus `2.8.2`、Axios `1.6.0`、Naive UI `2.44.1`（锁定）。`cosl-oc-ui-sys-develop/.gitlab-ci.yml` 使用 `node:22-alpine`。 |
| `cosl-oc-h5-sys-develop/` | H5 系统基座 `@lbtg-h5/sys`，含可参考移动页面 | `cosl-oc-h5-sys-develop/package.json` 与 `cosl-oc-h5-sys-develop/package-lock.json` 核对为 Vue `3.5.13`、Vue Router `4.0.16`、Vuex `4.1.0`、Vite `6.4.3`、Vant `4.9.19`、Element Plus `2.8.2`、Axios `1.6.0`、Tailwind CSS `3.4.17`（锁定）。`cosl-oc-h5-sys-develop/.gitlab-ci.yml` 使用 `node:22-alpine`。 |
| `cosl-oc-h5-owp-develop/` | OWP H5 空业务模板，依赖私有基座，无现成 OWP 业务页面 | `cosl-oc-h5-owp-develop/package.json` 声明 `@lbtg-h5/owp`、`@lbtg-h5/sys`、`@lbtg-h5/common` 均为 `1.0.0`，Vue `3.5.13`、Element Plus `2.8.2`、Axios `1.6.0`，Vite `^5.3.5`、Vant `^4.9.19`、Tailwind CSS `^3.4.0` 为版本范围。本地未提供锁文件。`cosl-oc-h5-owp-develop/.gitlab-ci.yml` 使用 `node:22-alpine`。 |
| `cosl-oc-h5-owp/` | Git 仓库占位，HEAD `41f8659`，工作目录仅有 README | `cosl-oc-h5-owp/README.md`。 |
| `cosl-oc-docs/` | 客户开发文档站。Git HEAD `cb7a91f` | `cosl-oc-docs/package.json` 和 `cosl-oc-docs/pnpm-lock.yaml`，VitePress `1.6.4`、Vue `3.5.34`（锁定）。 |

共核查 7 个交接子目录，其中 4 个带独立 Git 元数据，另有 3 个开发快照。客户文档 `cosl-oc-docs/docs/backend/index.md` 标注 Spring Boot 3。当前交接目录及本机默认 Maven 缓存未找到父 POM，Spring Boot、Spring Data JPA、Hibernate、QueryDSL 及驱动小版本需以客户环境的有效 POM 和依赖树为准。前端交接入口使用 Vite。CI 镜像给出了 JDK 和 Node 主版本，未固定补丁号。

## 2. 后端架构与接口规范

### 模块与落点

依赖方向是 OWP 业务模块依赖 sys 和 common。当前交接材料含 sys 源码，common 由 Maven 工件提供。新增 OWP 业务优先在客户 OWP 分支的 `com.cosl.oc.owp.app.<业务域>` 下按 `controller`、`service`、`repository`、`entity`、`dto`、`vo` 分层。实际包名建议以 OWP 模板和客户约定为准。启动类扫描 `com.cosl.oc` 下的组件、实体及 JPA Repository；现有 OWP 控制器是连通性样例。按系统基座 Quartz 模块核对分层和接口习惯。

- OWP 入口与模板。 `cosl-oc-owp/src/main/java/com/cosl/oc/owp/OwpApp.java`、`cosl-oc-owp/src/main/java/com/cosl/oc/owp/app/template/controller/TemplateController.java`
- 模块约定与分层。 `cosl-oc-docs/docs/backend/code-standard/repo-architecture.md`、`cosl-oc-docs/docs/backend/code-standard/code-standard.md`

### 返回、异常与分页

| 场景 | 契约 | 客户仓库精确路径 |
| --- | --- | --- |
| 成功 | 样本直接返回分页对象、数组或详情 VO，写接口可返回空响应体。Apifox 按各接口的实际 HTTP 状态及响应体定义成功示例。 | `cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/quartzjob/controller/SysQuartzJobController.java` |
| 失败 | 业务抛 `AppException`，全局处理输出 `code`、`message`、`errors`（可为空或包含校验明细）。校验失败样例的 HTTP 状态为 `400`，部分构造器仍写入 body `code: 500`，应逐接口区分两者。 | `cosl-oc-sys/src/main/java/com/cosl/oc/sys/config/RestExceptionHandler.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/model/RestErrorVo.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/exception/AppException.java` |
| 分页 | 逻辑接口示例 `GET /sys/quartzJob/1/10`。路径参数 `pageNum` 从 1 起，`pageSize` 为每页条数，查询条件走 query 参数绑定 VO。空页示例 `{"pageNum":1,"total":0,"results":[]}`，`offset` 和 `limit` 在服务端使用。 | `cosl-oc-sys/src/main/java/com/cosl/oc/sys/model/PageC.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/quartzjob/controller/SysQuartzJobController.java` |

### 登录与数据权限

浏览器业务请求使用 `Authorization: Bearer <token>`。JWT 过滤器验证凭据及 Redis 会话，并建立 Spring Security 上下文，续期可返回 `X-Access-Token`。前端从路由元数据传 `resourceId` 和 `menuId`，后端按资源与菜单关联应用数据权限。用户反馈样本在分页和列表显式调用 `dataPermissionService.applyDataPermission(queryVo, request)`。前端 `hasPermission('UPDATE')` 用于控制按钮显示。已检查的样本及安全配置中未找到通用的业务权限注解范式。参数校验沿用 `@Validated`、`@Valid`，两者用于请求参数校验。

- 会话及 HTTP 认证。 `cosl-oc-sys/src/main/java/com/cosl/oc/sys/config/WebSecurityConfig.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/jwt/JwtAuthenticationFilter.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/jwt/JwtUtil.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/jwt/JwtProperties.java`
- 当前用户通过 `AuthUtils#getLoginUser()` 获取，角色取 `currentRole`，组织取 `orgs`。空间优先取用户 `spaceId`，`querySpaceIdList()` 在用户空间缺失时从所属组织取空间。独立租户、厂区上下文工具和厂区与空间的映射在核查范围内未得到证实。 `cosl-oc-sys/src/main/java/com/cosl/oc/sys/utils/AuthUtils.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/vo/login/LoginUserVo.java`
- 数据权限实现与控制器示例。 `cosl-oc-sys/src/main/java/com/cosl/oc/sys/service/DataPermissionServiceImpl.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/userfeedback/controller/SysUserFeedbackController.java`

### 数据库与 ORM

客户设计规范用小写蛇形表名及业务前缀，例 `sys_quartz_job`、`common_inventory_stocktaking_order`。主键 `id` 为 `bigint`，规范要求 15 位雪花 ID。一般业务表约定审计字段 `create_by`、`create_date`、`update_by`、`update_date`，以及归属范围字段 `spatial_ids`、`org_ids`、`user_ids`，关系表例外。Quartz 实体直接声明审计字段，附件实体另有 `isDeleted`。文档与样本未建立通用基类，也未显示 `create_time`、`del_flag`、`tenant_id` 为统一字段。字典状态字段规范采用 `tinyint` 并在注释标明枚举值，能建立外键的字段按文档添加约束。文档字段表与 DDL 示例在归属字段可空性和 `update_date` 默认值上不一致。

JPA 实体通过 `@Table` 绑定表及 catalog，QueryDSL 自定义 Repository 以 Q 类和 `JPAQueryFactory` 投影 DTO，Service 通过查询 DTO 构造 Predicate，分页分别取总数与当前页数据。Controller 在入参、DTO 和响应 VO 之间转换，写入风格以同模块的 `insertOrUpdate` 和事务边界为参考。

- 库表和字段规范。 `cosl-oc-docs/docs/backend/guide/数据库设计v1.md`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/config/SnowflakeIdGenerator.java`
- 实体与查询样本。 `cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/quartzjob/entity/SysQuartzJob.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/quartzjob/repository/SysQuartzJobCustomRepositoryImpl.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/quartzjob/service/SysQuartzJobServiceImpl.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/attachments/entity/SysAttachments.java`

## 3. 前端架构与视觉规范

| 查阅场景 | 实现及开发落点 | 客户仓库精确路径 |
| --- | --- | --- |
| PC 路由与菜单 | Vue Router history 模式，登录后的角色菜单和资源信息组装为路由树。页面由 `import.meta.glob` 收集并按菜单的组件路径解析，宿主可合并跨模块组件注册表。业务页面开发需同步配置菜单、组件路径和按钮权限。PC OWP 业务包的本地源码未随此次交接提供。 | `cosl-oc-ui-sys-develop/src/router/index.js`、`cosl-oc-ui-sys-develop/src/utils/route.js`、`cosl-oc-ui-sys-develop/src/utils/moduleRoutes.js`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/menu/controller/SysMenuController.java` |
| 请求与异常 | 拦截器附会话与菜单头。客户端对适用的非 GET/POST 方法改用 POST 并附 `X-HTTP-Method-Override`，服务端过滤器还原。普通响应经封装提取 `response.data`，表单和文件用 multipart，下载用 Blob 与响应头文件名，错误文案经清洗和去重后由 `ElMessage.error` 提示。Apifox 路径须按实际接入网关核对前缀和传输方法。 | `cosl-oc-ui-sys-develop/src/api/axios.js`、`cosl-oc-ui-sys-develop/vite.config.js`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/interceptor/HttpMethodOverrideFilter.java` |
| 主题与布局 | PC 管理壳以侧边菜单、工作区和嵌套路由出口组织。运行入口导入全局 SCSS/CSS 和主题样式，`coslBlue` 的 `--el-color-primary` 为 `#065798`。页面沿用已有 CSS 变量和主题继承，实际默认主题由宿主配置及用户状态决定。 | `cosl-oc-ui-sys-develop/src/runtime.js`、`cosl-oc-ui-sys-develop/src/assets/styles/base.scss`、`cosl-oc-ui-sys-develop/src/assets/styles/themes/coslBlue.css`、`cosl-oc-ui-sys-develop/src/views/admin/Admin.vue` |
| PC 列表和弹窗表单 | 以新版系统 Quartz 页为标杆。列表以 `CPage` 消费 `total/results`，操作栏使用 `hasPermission`，新增与编辑在可拖拽弹窗加载独立表单组件，成功后关闭并刷新。API 文件对应同一后端控制器，含 CRUD、导入和导出。 | `cosl-oc-ui-sys-develop/src/views/cosl-oc-sys/quartzJob/SysQuartzJobPage.vue`、`cosl-oc-ui-sys-develop/src/views/cosl-oc-sys/quartzJob/SysQuartzJobInsert.vue`、`cosl-oc-ui-sys-develop/src/views/cosl-oc-sys/quartzJob/SysQuartzJobUpdate.vue`、`cosl-oc-ui-sys-develop/src/components/CPage.vue`、`cosl-oc-ui-sys-develop/src/api/cosl-oc-sys/quartzJob/sysQuartzJob.js` |
| H5 页面和适配 | 用户反馈页可参考 Vant 布局、列表操作与移动端主题变量。H5 通过 viewport、Vant、Tailwind/PostCSS 适配；OWP 模板调用 sys 的 `bootstrap` 并注册 common/owp 模块，业务页面按菜单组件约定接入。 | `cosl-oc-h5-sys-develop/src/views/sys/userFeedback/SysUserFeedbackPage.vue`、`cosl-oc-h5-sys-develop/src/views/layout/Layout.vue`、`cosl-oc-h5-sys-develop/index.html`、`cosl-oc-h5-sys-develop/postcss.config.js`、`cosl-oc-h5-owp-develop/src/main.js`、`cosl-oc-h5-owp-develop/src/router/index.js` |
| 生成器 | 管理端生成页配置 Java、Vue 和 API 模板，后端 `/genCode` 提供生成与预览。页面结构可核对 FreeMarker 模板并用实际 Quartz 页验证交互。 | `cosl-oc-ui-sys-develop/src/views/sys/genCode/GenCode.vue`、`cosl-oc-ui-sys-develop/src/views/sys/genCode/GenVue.vue`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/autogen/GenCodeController.java`、`cosl-oc-sys/src/main/resources/templates/vue/page.ftl` |

## 4. 工业与特殊对接机制

| 能力 | 当前机制 | 客户仓库精确路径 |
| --- | --- | --- |
| 字典 | `sys_dict_type` 以类型 `code` 标识，`sys_dict_detail` 以 `typeId` 关联，明细有 `code`、`name`、`seq`。前端通过 `useDictionary` 读取或注册模块字典，以 `CDictText` 等组件显示。 | `cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/dicttype/entity/SysDictType.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/dictdetail/entity/SysDictDetail.java`、`cosl-oc-ui-sys-develop/src/composables/useDictionary.js`、`cosl-oc-ui-sys-develop/src/components/CDictText.vue` |
| 附件 | 上传接收 `file`、`fileType`、`fileName`，服务端校验后写入 S3 兼容对象存储，登记 `sys_attachments`，返回 `id`、`url`。前端从公共上传组件接入。 | `cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/FileController.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/config/OssConfig.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/service/OssService.java`、`cosl-oc-ui-sys-develop/src/components/CFileUploader.vue` |
| 定时作业 | Quartz 管理服务负责调度。扫描服务识别 `@ScheduledTask`，执行器衔接 Quartz，管理控制器提供可用任务、执行、暂停和恢复。 | `cosl-oc-sys/src/main/java/com/cosl/oc/sys/service/QuartzManagerService.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/service/ScheduledTaskScanService.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/annotation/ScheduledTask.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/quartz/QuartzJobExecutor.java` |
| WebSocket | Spring WebSocket/STOMP，应用前缀 `/app`，代理目的地使用 `/queue` 和 `/topic`，消息服务负责推送。PC 有公共连接封装。 | `cosl-oc-sys/src/main/java/com/cosl/oc/sys/config/WebSocketConfig.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/websocket/WebSocketMessageService.java`、`cosl-oc-ui-sys-develop/src/composables/useWebSocket.js` |
| MQTT | Spring Integration 与 Paho 配置入站、出站通道，注册器识别 `@MqttListener`，网关提供发送入口。 | `cosl-oc-sys/src/main/java/com/cosl/oc/sys/config/MqttConfig.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/config/MqttListenerRegistrar.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/annotation/MqttListener.java`、`cosl-oc-sys/src/main/java/com/cosl/oc/sys/mqtt/MqttGateway.java` |
| 扫码与打印 | 扫码适配 uni-app WebView 消息桥与 `uni.scanCode`，另有手机扫码封装。打印实现将页面内容放入 iframe 后调用浏览器打印，可查打印容器。 | `cosl-oc-h5-sys-develop/src/composables/useScan.js`、`cosl-oc-h5-sys-develop/src/composables/phone/useQRScanner.js`、`cosl-oc-h5-sys-develop/src/composables/usePrint.js`、`cosl-oc-h5-sys-develop/src/components/PrintWrapper.vue` |

评审时需要结合客户环境核实的事项如下。

- **依赖及部署**。在客户可解析私有父 POM 的环境核对有效 POM、依赖树与实际运行镜像。确认 OWP 的数据库产品与版本、库名及表前缀、归属字段可空性、审计默认值和逻辑删除规则。本地 OWP 配置出现 MySQL 驱动和方言，客户目标实例尚未核实。 `cosl-oc-owp/src/main/resources/application.yml`
- **Apifox 契约**。以目标网关确认路径前缀、方法覆盖要求、错误 HTTP 状态与 body 字段。以客户角色样例核对空间、组织、厂区及租户的业务映射和隔离边界。
- **UI 与特殊能力**。PC OWP 业务包缺少本地样本，H5 OWP 当前为空模板。主题外观、真实接口、文件访问、MQTT、扫码桥与打印设备均未运行验证。

## 5. 关键参考文件速查表

| 查阅场景 | 客户仓库精确路径 | 说明 |
| --- | --- | --- |
| OWP 后端开发入口 | `cosl-oc-owp/src/main/java/com/cosl/oc/owp/OwpApp.java` | 启动、扫描包及 JPA 装配。 |
| API 编排 | `cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/quartzjob/controller/SysQuartzJobController.java` | 分页、列表、详情、写入与 Excel 接口。 |
| 统一错误 | `cosl-oc-sys/src/main/java/com/cosl/oc/sys/config/RestExceptionHandler.java` | HTTP 状态与错误体映射。 |
| 数据范围 | `cosl-oc-sys/src/main/java/com/cosl/oc/sys/service/DataPermissionServiceImpl.java` | 角色菜单资源、数据权限应用入口。 |
| 建表规范 | `cosl-oc-docs/docs/backend/guide/数据库设计v1.md` | 前缀、主键、公共字段、字典列及外键。 |
| 前端请求 | `cosl-oc-ui-sys-develop/src/api/axios.js` | 会话头、错误提示、表单与下载。 |
| PC 页面 | `cosl-oc-ui-sys-develop/src/views/cosl-oc-sys/quartzJob/SysQuartzJobPage.vue` | 查询栏、列表、按钮权限和表单弹窗。 |
| H5 页面 | `cosl-oc-h5-sys-develop/src/views/sys/userFeedback/SysUserFeedbackPage.vue` | 移动列表、主题变量及行操作。 |
| H5 业务模块接入 | `cosl-oc-h5-owp-develop/src/index.js` | 模块入口及宿主注册。 |
| 文件上传 | `cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/FileController.java` | 上传参数、对象存储和附件记录。 |
