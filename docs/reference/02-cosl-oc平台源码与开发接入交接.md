# cosl oc 平台源码与开发接入交接

版本：2026年12月3日。用途：迁入新开发目录后，理解客户中台源码、模板工程、开发规范及现有系统接入方式。配套业务范围见《01 业务协同管理业务流程开发交接》。

## 1 当前已确认的结论

`cosl-oc-sys`是客户现有中台系统的系统管理模块源码，这是用户新取得并明确的信息。它承载用户、角色、组织、鉴权、数据权限、附件、Flowable、海能及代码生成等能力；这些能力应作为本项目业务模块的复用基础。

`cosl-oc-owp`是油化产品全过程管理后端模板，当前没有业务流程四模块实现。`cosl-oc-h5-owp`只有默认README，不能直接启动前端。正式业务开发还需取得客户前端基座或模块模板及父POM、common等依赖。

sys和OWP的CI明确使用 `maven:3.9.8-eclipse-temurin-17-alpine`，开发环境按JDK17与Maven3.9.8对齐。前端文档要求Node22+，推荐22。子POM未直接给出所有框架版本，Spring Boot、Flowable等准确版本需从父POM与最终依赖树确认，不能凭导入包推断小版本。

本文件基于本地文档与源码静态核查。没有构建、启动、连接客户数据库、调用生成接口或完成真实平台联调；已有target目录不作为可复现构建证据。

## 2 客户文件夹内容

| 目录 | 实际内容 | 用途及边界 |
| --- | --- | --- |
| cosl-oc-docs | VitePress文档站，170份Markdown、41张PNG、1份25页PDF；不计依赖/Git/IDE/编译目录 | 规范、前端组件和组合函数、安装注册及团队工作要求；多处引用客户Windows路径，引用路径不是已交付源码 |
| cosl-oc-sys | 系统核心，主代码与测试合计1421个Java文件，另有配置和26个生成模板 | 现有中台管理与公共能力实现，建议优先通过已有Service/基座/API复用 |
| cosl-oc-owp | 3个Java文件：启动类、接口文档配置、TemplateController，另有POM和配置 | 新业务后端起点，测试接口为 `/template/test`；不等于已完成业务 |
| cosl-oc-h5-owp | 只有GitLab默认README | 尚无package.json、路由、页面及构建配置 |

文档描述还包括sys → common → lims → bmop的依赖方向，以及PC/H5的sys/common基座和聚合宿主；这些其他工程没有完整交付到当前四目录。OWP的直接依赖是sys和common，不能将文档中的bmop自动认定为OWP最终部署宿主。

四目录为独立Git仓库。12月2日检查时文档、sys、OWP在develop，H5在main；sys和OWP存在POM、配置等本地未提交修改。迁移时必须重新核对状态，不能因复制目录而认为工作区干净。不要清理原有修改或把已有配置当作通用默认值。

## 3 工具链 依赖与启动边界

| 项目 | 已核查内容 | 新目录需要做的事 |
| --- | --- | --- |
| JDK/Maven | 两个后端CI均为JDK17、Maven3.9.8 | 使用一致工具链，核实java/mvn实际指向 |
| 父工程 | `com.cosl.oc:cosl-oc-parent:1.2.0` | 从客户私服获取或索取父工程，确认完整版本约束 |
| OWP依赖 | sys/common，develop默认引用develop-latest-SNAPSHOT | 获取授权私服和可复现版本组合，不能只依赖浮动版本而不记录基线 |
| Node/npm | Node22+；新增依赖需沟通并入私服 | 获得私服地址/凭证与实际前端package.json、lockfile |
| 数据访问 | Spring Data JPA + QueryDSL；动态数据源 | 明确OWP数据源及数据库产品/版本/模式 |
| 公共服务 | 配置涉及Redis、消息组件、OSS等 | 取得脱敏开发配置与哪些组件必须启用的说明 |
| 本地配置 | OWP默认profile为vpn，sys为dev，默认端口均8888 | 先核对连接目标与隔离，再运行；不要默认同时启动两模块 |
| 打包 | OWP普通JAR排除OwpApp.class和yml/yaml | 确认作为宿主依赖包还是独立服务，以及实际启动工程 |

OWP启动类对整个 `com.cosl.oc` 进行组件、实体、Repository扫描，业务Bean名称与公共类需避免冲突。公共能力不应反向依赖本项目业务包。

OWP README提供的编译命令为 `mvn -s settings-haiyou.xml clean compile -Dmaven.test.skip=true -U -T 2C`。它跳过测试，只是原文编译示例；新目录须先确认settings中的私服/凭证与配置目标，再按实际验证要求执行。CI有构件deploy步骤，不应把它当作只读验证命令执行。

## 4 后端开发规范

统一包前缀 `com.cosl.oc`，按 `app.{domain}` 分域，控制层、Service/ServiceImpl、Repository分层。Entity、Dto、Vo、QueryDto分离，Controller不直接返回实体，业务编排与事务集中Service。

查询采用JPA/QueryDSL，条件集中在getPredicate，分页沿用路径参数和PageC；关联数据批量查询后组装，避免N+1；统计优先数据库聚合。字段改动同步Entity、Dto、Vo、QueryDto、Predicate及相应导入导出。

接口使用@Validated、@Valid及约束注解，补@Operation/@Tag。业务异常抛AppException，由RestExceptionHandler统一处理，不把数据库异常原文返回前端。不要假定所有历史接口都采用统一的成功响应外壳，具体契约按Controller和ApiFox核对。

主表加关系表、批量导入、关系先删后增等操作明确事务和回滚。增量更新推荐忽略空值复制 `SysConstant.COPY_OPTIONS_IGNORE_NULL`，主动清空字段的行为需要单独约定。密码、token、密钥等不写日志，关键安全操作保留审计。

白名单在平台配置项维护，不在业务代码硬编码放行。业务查询按资源API、菜单及数据范围接入平台，不重写账号或权限体系。前后端接口先约定JSON，ApiFox作为协作记录；前端Mock与后端真实发布状态明确区分。

## 5 数据库规范及尚存差异

表名以模块前缀开头，现有规范举例sys/common/lims；本项目OWP前缀和库名需客户确认。主键统一id、bigint，复用公共15位雪花ID生成器，避免自行替换生成策略。

非关系表规范列出org_ids、user_ids、spatial_ids及create_by/create_date/update_by/update_date；字典值用tinyint，在注释中明确编码、枚举和含义；可建立外键的关联字段按客户规范处理。

需要注意：范围字段表标为必填，SQL片段却允许NULL；示例DDL含特定数据库扩展语法，而配置使用MySQL驱动/方言，POM还包含Kingbase驱动。应取得实际数据库及DDL基线，不直接复制示例执行，也不能由驱动依赖推断客户必用哪种数据库。本次未找到随源码交付的SQL初始化脚本，需要索取建库、基础数据、升级和回滚材料。

## 6 前端代码生成能力

**已确认有真正的页面代码生成器，位于sys的app/autogen，不只是模板文件。** 基于FreeMarker处理API数据与配置，生成列表、新增、修改、详情Vue页面及API JS。页面使用客户现有CPage等组件和交互习惯，适合生成CRUD骨架，不会自动实现评审规则、流程等待、签章或权限策略等完整业务。

| 方法与路径 | 作用 | 入口位置 |
| --- | --- | --- |
| POST /genCode/previewVueCodeTemplate | 在内存生成并返回Vue和API代码预览 | GenCodeController.java约798行 |
| POST /genCode/vue/download | 调用预览结果，打包ZIP下载 | 同文件约853行 |
| POST /genCode/vueCodeTemplate | 生成Vue页面并写入指定目录 | 同文件约743行 |
| POST /genCode/genApiCode | 生成API调用代码 | 同文件约939行 |
| POST /genCode/apiInfo | 获取API描述数据 | 同文件约728行 |
| POST /genCode/java 和 /java/download | 后端代码生成与下载 | 同文件约109/161行 |

相对sys根目录的核心文件：

- `src/main/java/com/cosl/oc/sys/app/autogen/GenCodeController.java`
- `src/main/java/com/cosl/oc/sys/app/autogen/GenCodeServiceImpl.java`
- `src/main/java/com/cosl/oc/sys/app/autogen/vo/OneKeyGenVueVo.java`
- `src/main/resources/templates/vue/page.ftl`、insert.ftl、update.ftl、detail.ftl
- `src/main/resources/templates/js/api.ftl`

OneKeyGenVueVo包含apiData、resourceName、API和页面文件名/目录、各页面目标路径、字典信息、genType、dictSql和rfmSql等。普通一键生成方法根据page/insert/update/detail方法名选对应模板。虽然目录另有_app模板，当前核查的一键方法选择普通模板，移动端生成如何启用需另查实际入口，不将文件存在当作移动链路已完成。

写文件生成由后端进程执行，目标目录不是自动指向浏览器用户电脑。vueCodeTemplate在genType=1时会执行传入的字典及资源相关SQL，使用前必须核对数据库目标和SQL。建议先预览或下载审查，然后放进实际前端工程编译联调；不要直接运行写库/写目录模式验证能力。此处是实现约束，并非本次已执行生成。

生成配置实体GenVueConfig对应gen_vue_config，保存模板和代码等信息；使用管理页面还依赖前端入口、权限及初始化数据，当前未拿到相应前端源码，不能给出已验证的UI菜单路径。

## 7 用户 角色与流程定义的关联

### 7.1 用户管理与查询接口

sys有用户管理、角色管理、组织岗位和用户角色关联，主要数据为sys_user、sys_role、sys_user_role。以下路径为Controller映射，实际网关可能添加前缀。

| 需求 | 方法与路径 | 说明 |
| --- | --- | --- |
| 用户列表 | GET /sysUser | 支持账号、昵称、组织等条件 |
| 用户分页 | GET /sysUser/{pageNum}/{pageSize} | 适合人员选择页面 |
| 用户详情 | GET /sysUser/{id} | 查指定用户及相关信息 |
| 角色列表 | GET /sysRole | 用于流程角色选择；名称、编码等条件见QuerySysRoleVo |
| 角色分页 | GET /sysRole/{pageNum}/{pageSize} | 分页实现会补充关联用户等信息 |
| 角色详情 | GET /sysRole/{id} | 查询角色并补充关联用户列表 |
| 用户角色 | GET /sysUserRole?userId=... | 返回用户角色关系，可继续查询角色详情 |
| 角色用户关系 | GET /sysUserRole?roleId=... | 返回关系记录，不是直接返回所有用户详情 |
| 当前登录用户 | GET /sys/info | LoginUserVo，具体出站字段按当前实现 |

同模块后端可注入SysUserService、SysRoleService、SysUserRoleService查询；SysService另提供 `listSysRoleDtoByUserId(Long userId)`。平台角色列表返回实际id/name/code，客户环境有哪些角色必须查真实数据，源码不提供可当作业务定案的角色清单。

核心位置为sys的 `app/user/controller/SysUserController.java`、`app/role/controller/SysRoleController.java`、`app/userrole/controller/SysUserRoleController.java`及各自service、dto、vo。

### 7.2 流程使用角色code

当前FlowableProcessService以candidateGroups作为角色编码集合，并按QuerySysRoleDto.codes查询角色；办理前校验候选用户ID或候选角色编码。用户角色关系用roleId，BPMN候选组应按当前平台约定使用code，不能混为一个标识。

设计页选择时显示name，保留id和code的映射。具体设计器写入BPMN的结构以平台实际保存结果验证；运行时还支持候选用户和已指定处理人，不能将所有节点一律转成角色任务。

任务办理校验会检查存在、挂起、登录用户、指定处理人及候选身份。roleMergeEnabled影响当前角色还是多角色参与；源码保留未配置候选身份的历史开放任务兼容分支，不应据此新建无候选人的敏感审批节点。关键实现位于 `app/flowable/service/FlowableProcessService.java`约401行及898行附近。

登录角色与业务专家身份也不完全等同。专家主数据及本轮实际名单仍由相应业务模块管理，不能用“所有具有专家角色的用户”自动替代本轮应评审名单。

## 8 前端基座与模块安装

客户文档给出PC为Vue3+Element Plus，H5为Vue3+Element Plus+Vant4，App壳为uniapp/plus runtime。PC复用@lbtg/sys，H5复用@lbtg-h5/sys。业务工程支持独立开发，最后以npm包接入聚合宿主。

模块通过install注册路由、视图组件映射和store，公共组件/组合函数使用重导出，避免复制客户基座源码。H5推荐startDefaultMobileApp完成启动与宿主环境识别。文档示例有旧包名、@/路径和不同导出方式，落地须核对实际安装版本的入口。

可优先复用CPage/CInsert/CUpdate/CDetail、用户组织选择、useUser、useDictionary、文件上传预览、useWorkflow、流程日志和签名相关组件。但BPMN设计器文档明确未从@lbtg/sys导出；本项目既然要调用平台设计页，应取得合法接入方式，而非假定import bpmn即可。签名图片/手写签名组件也不等于已接入第三方电子签章。

前端文档工具入口在 `cosl-oc-docs/docs/frontend/sys`，H5在h5-sys，公共业务在common/h5-common。不要在未获得前端工程前自定一套不兼容的平台组件和权限交互。

## 9 鉴权 数据权限和HTTP协议

普通业务复用WebSecurityConfig、JwtAuthenticationFilter和JWT+Redis会话，刷新有黑名单及并发锁，强制下线涉及会话撤销。另有cnoocau统一认证/用户同步实现，但是否启用及正式回调配置需客户确认。

数据权限关联角色、菜单、资源及API。请求传resourceId/menuId，查询入口调用DataPermissionService.applyDataPermission，QueryDto承接组织/区域/用户集合，getPredicate应用过滤。按钮权限、列表数据、详情、导出、附件和办理权限分别验证。

applyDataPermission在缺资源或权限功能关闭等分支会返回false，并非每次都自动拒绝。业务必须明确返回值处理、资源配置及空范围语义，禁止只调用方法就认定已隔离；测试缺头、无菜单、空范围、多角色和跨组织。

HttpMethodOverrideFilter仅允许原生GET/POST，其他PUT/DELETE/PATCH通过X-HTTP-Method-Override转换，WebSocket有例外。前端request虽有put/del封装，需验证实际版本已做转换；OPTIONS跨域预检也受原始方法限制，按网关和同源代理方案联调。

外部系统另有/open/**，通过X-Open-Key、X-Open-Secret校验应用状态、接口方法/路径授权并记调用日志。它与JWT页面接口、海能回调不同，不因为Spring Security配置permitAll就等于没有专门鉴权。新增对外接口需明确应用授权、数据范围和协议。

## 10 附件 工作流与签章能力边界

附件采用sys_attachments和sys_attachments_rel关联业务；删除、替换同步处理关系与回显。OssService和文件安全工具已存在，资料同时提到OSS/MinIO，实际存储、访问鉴权、预览及容量格式需明确，不从前端模板默认值推断最终限制。

Flowable有定义管理、启动与任务办理、日志、变量和流程图等服务，核心入口为app/flowable。本项目调用平台流程能力，评审计分及结论留在本业务服务，再对特定等待节点回传。精确流程启动契约、部署版本以及模型接入样例需客户提供或进一步核查，不凭模板接口推断已有OWP业务流程。

当前已查材料不足以证明正式第三方签章接口已实现。用户签名、签署状态展示或前端签名组件，只能作为已有体验和身份复用的线索；独立签章模块仍需正式服务商、接口、回调、签后文件和测试环境。

## 11 海能Work待办与通知

sys的完整README是当前重点对接说明。业务通常新增自己的XxxHnworkListener，继承AbstractHnworkFlowableProcessHandler，提供supportProcessKeys、节点消息策略、buildStartParam/buildTodoActions和onActionCallback；公共监听、发送、回调与消息落库由sys负责。

简版《集成海能消息.md》仅18行，示例handle(FlowableProcessEvent)与当前抽象接口不同，不能直接照抄编译。不要为各业务重复写飞书HTTP或回调Controller，也不要为消息接入直接修改FlowableProcessService。

| 节点类型 | 推送与同步 | 办理方式 |
| --- | --- | --- |
| A 快捷办理 | 发1008并同步审批中心待办 | 卡片快捷提交/同意/拒绝，办理后改卡和同步已办 |
| B 需填表/选人/签署 | 同样发1008并同步待办，按钮列表为空 | 进入系统办理后仍需按taskId回写已办 |
| C 自动处理/等待等 | 创建和完成都跳过推送 | 不能出现创建已推而完成未清理 |

流程启动1005、待办1008、结束通知1021区分；主动通知用sendCustomNotify。回调统一POST /sys/hnwork/callback，message_id反查任务，回调user_id按系统登录名解释，发消息的open_id另有sys_hnwork_user映射。审批中心以一个Flowable任务一条外部实例同步，实例与任务标识及状态分别处理。

详情路径用SysHnworkDetailUrlService和sys_hnwork_detail_url配置生成，避免写死菜单。配置可指独立详情或列表；落到列表的入口，PC/H5用useHnworkQueryFilters处理source=hnwork、业务ID等筛选并停留列表，不自动弹详情。

当前HnworkSystemEnum仅SYS/COMMON/LIMS/HRIS/WMS，没有OWP，不能识别的业务编码默认LIMS。OWP是否独立审批分组及如何扩展需平台维护方确认。真实回调、跳转和hnwork参数配置在实际启动模块；只改业务依赖包配置不一定生效。

重要边界：以上是待办与通知实现，不能证明本项目会议签到已经有现成接口；签到仍需独立协议。旧待办不一定包含新版回调上下文，应使用部署后新建待办联调。

## 12 协作 测试与发布规范

普通功能从develop建分支，功能/缺陷分支按姓名、需求/任务或缺陷编号命名；多个仓库分别MR。常规流转develop→release→main，依赖构件先于宿主发布。前端文档有develope拼写，hotfix路径也与后端图示有差异，统一由客户指定本项目规则。

客户要求ApiFox先设计JSON、评审后开发，后端自测后发布7070并标已发布，前端统一在7070联调。文档另列PC7070/8080/9090和H5对应7071/8081/9091，实际域名、网关及端口用途需确认；应用8888不直接等同共享联调入口。

任务用禅道管理，前端自测视频为主要证据，上线测试强制海油浏览器。冲突核对责任人及最新代码，不盲目接受一方。发布交付包括接口、DDL及回滚、依赖版本、权限/流程/附件回归和业务验证证据。CI中skipTests不代表测试完成。

## 13 平板网络和数据限制

25页PDF描述初始化、内网、安装及安全管理。日常仅使用指定内网，不私接公网热点或未批准代理/VPN；限制云同步、敏感数据导出、录音录像与未授权应用/外设；系统更新由企业管理。

初始化演示出现外网激活、初始弱口令和浏览器安装，与日常安全条款有差异，应按客户现行设备管理策略执行，不把演示当长期授权。对会议录音、外部AI、手机文件下载和签署页面访问，应确认网络与安全条件。新开发机的网络配置与客户受管平板的操作权限分开处理。

## 14 开工前需补齐的条件

| 优先级 | 事项 | 输出或通过条件 |
| --- | --- | --- |
| P0 | OWP独立服务/构件及实际宿主、PC/H5交付范围 | 部署边界和实际启动仓库 |
| P0 | 父POM、common、前端基座、私服和批准版本 | 干净环境可解析依赖，不依赖原target |
| P0 | 测试数据库、DDL及基础数据、脱敏配置、网络授权 | 明确隔离，不误连共享或生产数据 |
| P0 | 角色菜单资源及数据权限初始化 | 普通账号的列表/详情/办理权限能验证 |
| P1 | 设计页嵌入、保存/发布/版本/启动样例 | 本模块新建模型保存后重新打开、启动可追踪 |
| P1 | OWP海能业务编码/审批分组、用户映射、跳转和回调 | 新待办发出、办理和已办回写完整验证 |
| P1 | 签到、专家、文档、第三方签章、转写与AI接口 | 文档、账号、负责人、测试服务及失败样例 |
| P1 | 请求方法转换、同源/跨域、附件存储及预览 | 真实请求在客户网关下通过 |
| P2 | 分支规则、共享环境、提测和发布交付清单 | 客户指定责任人及验收方式 |

这些与业务文档B01—B14共同构成开工问题清单。平台字段、角色编码、阈值和外部协议需获取实际依据，不能由开发者用演示值补全。

## 15 新目录迁移与最小验证

建议将两份交接文档放docs，原型和估算/需求材料放reference，客户四个仓库按实际开发约定组织。先由用户确定新目录，本次没有创建新的开发仓库、复制凭证或改Git远端。

应携带源码、POM、CI和必要资源；node_modules和target不作为依赖交付方式。若保留Git历史，则完整迁移各仓库并核对本地修改；若导入新仓库，则先约定历史和远端策略。Maven settings及application可能含内网地址和凭证，配置经受控方式另行准备，不把客户密钥放进公开仓库或交接正文。

最小验证建议：核对JDK17/Maven与依赖 → 用批准配置启动模板 → 用户/角色列表 → 一个菜单资源及受限业务查询 → 文件上传回显 → 打开中台设计页保存重开 → 启动一条带候选角色的流程并办理 → 业务评审等待和结果回传 → 海能消息闭环。签章、签到及AI按独立接口分别验证，不以消息通道通过代替其他功能通过。

前端页面先参考生成器输出及客户组件，确认基座和路径后再落盘。接口、主表关系、权限拒绝、幂等与异常补偿是有状态协同业务的验证重点，不只做页面截图。

## 16 源码及规范导航

所有路径相对迁入后的cosl-oc目录；行号为本次核查参考，后续修改后可能变化。

| 内容 | 路径 |
| --- | --- |
| JDK/Maven依据 | cosl-oc-sys/.gitlab-ci.yml:7；cosl-oc-owp/.gitlab-ci.yml:7 |
| 依赖及打包 | cosl-oc-owp/pom.xml；cosl-oc-sys/pom.xml |
| OWP启动与示例 | cosl-oc-owp/src/main/java/com/cosl/oc/owp/OwpApp.java及app/template/controller/TemplateController.java |
| 页面生成 | cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/autogen/GenCodeController.java:743、798、853 |
| 用户/角色/关系 | sys源码的app/user/controller/SysUserController.java:186；app/role/controller/SysRoleController.java:207、299；app/userrole/controller/SysUserRoleController.java:80 |
| 当前登录用户 | sys源码的app/SysController.java:511；app/SysService.java |
| 流程角色校验 | sys源码的app/flowable/service/FlowableProcessService.java:401、898 |
| 数据权限 | sys源码的service/DataPermissionServiceImpl.java:97 |
| HTTP方法约束 | sys源码的interceptor/HttpMethodOverrideFilter.java |
| 开放接口 | sys源码的openapp/auth/OpenAuthService.java和OpenAuthFilter.java |
| 海能完整说明 | cosl-oc-sys/README.md |
| 海能抽象接口与分组 | sys源码的app/hnwork/listener/AbstractHnworkFlowableProcessHandler.java；app/hnwork/enums/HnworkSystemEnum.java |
| 架构与规范 | cosl-oc-docs/docs/backend/code-standard下repo-architecture、code-standard、common-feature-dev、module-linkage、git-collaboration、dev-checklist-template文档 |
| 数据库规范 | cosl-oc-docs/docs/backend/guide/数据库设计v1.md |
| 前端规范 | cosl-oc-docs/docs/frontend/work/work-rules.md和git-repo.md |
| 前端安装与导出 | cosl-oc-docs/docs/frontend/common/core、h5-common/core、h5-sys/core、sys/components和sys/utils |
| 平板安全规范 | cosl-oc-docs/docs/frontend/work/pad网络配置与使用要求.pdf，重点9—11页 |

表中“sys源码”统一指 `cosl-oc-sys/src/main/java/com/cosl/oc/sys/`。旧outputs/开发准备梳理中的资料索引含170份文档入口，但其绝对路径只适用于原目录；本文件用相对路径确保迁移后仍可定位。
