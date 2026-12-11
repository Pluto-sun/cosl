# Codex 客户规范开发记忆

更新日期：2026年12月4日。适用项目：中海油服油化科技产品全过程管理中的业务协同管理。用途：放入新开发目录，作为Codex的项目上下文与开发约束。

## 1 开发目标和规则优先级

本项目要求业务页面视觉、通用操作、前端代码来源、后端接口和数据库规则与客户中台一致。前端标准页面使用客户代码生成器产出，运行在客户前端基座中；复杂业务在生成代码及公共能力基础上扩展。后端沿用客户框架、对象分层、接口路径、分页、异常及权限机制；数据库沿用客户模块前缀、字段与主键规则。

本文件是项目约束，不是能力已验证的声明。已完成的是本地源码与文档核查；没有完成生成器、前端基座、后端和数据库的端到端启动验证。不得将“源码存在”“编译产物存在”“页面能打开”表述为真实业务已接通。

执行时遵循：当前用户明确要求和最新确认结论 → 当前适用的AGENTS.md及客户明确规范 → 本文件汇总 → 客户实际代码、模板及同类页面作为实现证据。遇到规范与实现冲突，记录差异，不将旧示例或历史代码静默提升为新规则。涉及业务语义、权限、数据库产品或公共接口的不明确事项先定位来源，仍无依据则保留问题并继续不依赖该结论的工作。

本文件只记录项目约束，不改变用户已有授权，也不要求对常规读代码、设计、生成预览和可逆修改重复请求许可。

## 2 新目录应准备的资料

以下路径相对项目根目录。如迁移后改了位置，在开发开始时更新映射。不要依赖原电脑绝对路径。

| 资料 | 路径 | 用途 |
| --- | --- | --- |
| 后端规范 | cosl-oc/cosl-oc-docs/docs/backend/code-standard/ | 架构、代码、联动、Git及需求自检 |
| 数据库规则 | cosl-oc/cosl-oc-docs/docs/backend/guide/数据库设计v1.md | 表名、ID、公共字段、枚举和外键 |
| 系统管理后端 | cosl-oc/cosl-oc-sys/ | 用户角色、权限、附件、Flowable、海能和生成引擎 |
| 业务后端模板 | cosl-oc/cosl-oc-owp/ | 新业务实现入口，实际宿主和部署方式需核实 |
| 前端基座源码 | cosl-oc/cosl-oc-ui-sys-develop/ | @lbtg/sys、公共组件、主题、请求和生成操作页 |
| 业务前端目录 | 待确定的OWP PC/H5工程 | 必须取得或按客户模块契约建立，不能误把sys基座当业务工程 |
| 业务交接 | 01-业务协同管理业务流程开发交接.md | 四模块、首期范围及未定规则 |
| 平台交接 | 02-cosl-oc平台源码与开发接入交接.md | 平台接入背景；其中早期“未取得PC基座”的结论由本文件更新 |

当前新发现的前端基座是PC Vue工程，不能据此认定H5基座、手机评分页和App壳均已具备。早期cosl-oc-h5-owp仅有README，开发前重新核对现状。

## 3 开始实现前的必要核查

1. 阅读本文件、业务交接及当前目录适用的AGENTS.md，核实真实路径、仓库、分支和未提交变更，保留用户已有修改。
2. 核对工具链及依赖：后端CI使用JDK17、Maven3.9.8；客户前端文档要求Node22+，推荐22。精确框架版本从父POM、package.json和锁文件核实。
3. 确认客户基座、生成器模板和线上参考页对应版本，形成版本清单。不要把package.json中的9.9.9或目录名develop视为线上版本证明。
4. 核对Maven/npm私服与批准版本，取得父POM和common等依赖。不要因安装困难擅自升级技术栈、替换客户组件或批量删除锁文件。
5. 检查application、Maven settings、npmrc及env连接目标，使用明确的开发环境。凭证不写入文档、日志或提交记录，发布脚本不作为普通验证命令。
6. 选定一个经客户认可的列表、表单或详情作为样板，记录布局、主题、按钮及权限行为，先走通一项完整CRUD，再批量铺开。

## 4 必须理解的前后端生成关系

生成操作链路如下：

```text
前端基座 src/views/sys/genCode/GenCode.vue
  加载“前端”页签 GenVue.vue
  用户选择接口并配置目录、名称、字典和菜单资源
  调用 src/api/sys/genCode/genCode.js
  请求后端 /genCode/... 接口
  后端 app/autogen/GenCodeController.java
  调用 GenCodeServiceImpl.java
  用 FreeMarker 模板生成 Vue 页面和 API JS
```

GenVue是生成配置和预览界面，不是独立的模板渲染引擎；基座也不是生成器生成的页面。生成页面复用基座中的组件和样式。

| 接口 | 作用 | 使用边界 |
| --- | --- | --- |
| POST /genCode/apiInfo | 获取后端API描述 | 核对文档地址、token和实际接口分组 |
| POST /genCode/previewVueCodeTemplate | 预览页面及API代码 | 首选的无落盘生成核查方式 |
| POST /genCode/vue/download | 下载生成ZIP | 用于导入业务工程并审查 |
| POST /genCode/vueCodeTemplate | 写入页面目标路径 | 后端进程执行，路径不是浏览器用户电脑路径 |
| POST /genCode/genApiCode | 生成API调用文件 | 同样核对后端进程的目标目录 |
| POST /genCode/java、/genCode/java/download | 生成后端骨架 | 按需求选用，不代表业务校验和权限自动完备 |

GenVue明确区分“只生成代码”和“代码加数据库SQL”。genType=1会执行字典/菜单资源相关SQL；genType=2不走该SQL执行分支，但仍会写文件。默认先预览或ZIP审查；执行写入前核对目标目录、覆盖范围和数据库环境，不能把SQL执行模式当成预览。

标准页面产物：列表查询Page、新增Insert、修改Update、详情Detail及API JS。生成器不能自动补齐评审算法、签署、流程等待和回传等业务实现。

## 5 前端代码来源与扩展约束

### 5.1 标准页面必须有真实生成来源

标准CRUD页面应由客户autogen实际生成，不以“AI照着模板手写”冒充客户生成。生成器暂不可用时，允许先设计接口、字段、路由和业务扩展方案；如需采用其他方式生成骨架，应明确说明差异，不能在交付中称其已由客户生成器生成。

保存必要生成依据：后端接口文档版本或快照、选中接口、生成配置、模板基线、生成时间、ZIP或原始输出。配置副本脱敏，不保存token。建议在项目docs中维护生成清单，记录哪些文件是原始骨架、哪些增加了业务逻辑。

生成后再适配模块导入、权限、字段、交互及业务逻辑。重新生成前比对文件，不能覆盖人工业务扩展而丢失功能；保留可复核的差异。重复出现的通用视觉差异优先做成业务使用的模板适配方案；修改共享sys模板前先核实影响，不把本业务需求扩散为所有模块的新规范。

### 5.2 复用客户前端基座

基座包名为@lbtg/sys。复用CPage、CInsert、CUpdate、CDetail、CImportData、useColumnConfig、useDictionary，以及客户的请求、认证和路由注册能力。核对src/index.js及components/composables导出，按当前工程实际路径引用。

客户模板使用@/components与@/composables等路径。在sys源码内对应文件已找到；在OWP业务工程中，@默认指业务自身src，不能假定会自动解析到sys。按包导出或客户推荐的重导出方式适配，不把基座实现逐份复制到业务目录。

基座通过runtime的bootstrap/createSysApp完成公共初始化，包括Element Plus、图标、工具函数等。使用基座的Vite预设和去重约定时，按实际版本核对；不要让多个Vue、路由、store或Element Plus实例并存。

## 6 视觉和操作一致性的实施方法

最终表现由“生成模板的结构与属性＋公共组件交互＋全局主题与管理框架＋平台配置”共同决定，不是只复制颜色。

| 层次 | 必须沿用的内容 | 核查位置 |
| --- | --- | --- |
| 管理框架 | 顶部、菜单、页签、用户区及系统入口 | src/views/admin/及其coslAdmin组件 |
| 全局能力 | 水印、悬浮功能及本地化等 | src/App.vue及平台设置 |
| 主题 | 字体、配色、圆角、控件尺寸和基础样式 | src/assets/styles/及themes/coslBlue.css |
| 页面骨架 | 工具栏、查询、分页、表单操作和详情 | CPage/CInsert/CUpdate/CDetail |
| 业务展示 | 字段顺序、列宽、按钮及复杂区域 | 生成模板和经客户选定的真实样板页 |

客户流程管理页面为src/views/sys/flowable/FlowablePage.vue，与提供的截图结构吻合：行内查询，预览/绿色修改/红色删除实体按钮，全屏设计器弹窗。当前page.ftl生成的是带图标的链接按钮，因此生成器原样输出不等于这个手写页面的精确表现。是否采用该页面样式，应由当前用户要求或确定的样板控制；不能假设所有客户页面都必须与它相同。

实施时先加载同版样式和客户主题，再在真实宿主运行生成样例。统一比对查询布局、表格边框/行高、按钮文字及颜色、空状态、弹窗尺寸和分页。不要新建一套独立主题、覆写全局CSS或由AI另做视觉风格。

通用操作复用基座：查询/重置、排序列配置、单条/批量删除确认、保存前校验、成功提示、列表刷新、加载状态和详情导航。业务页按真实组件的props、events、slot和Expose对接，不只照旧文档推断参数。

CPage的pageApiFunc当前按(pageNum,pageSize,query)调用，并读取res.total及res.results。新增修改成功后的关闭/保留、重置等语义以CInsert/CUpdate实际实现及生成模板处理一致为准。

权限并非组件出现即自动完备。CPage会结合route.meta.functionStatus、resourceCode和平台权限判断，相关路由未启用时部分前端权限分支会放行；必须正确配置菜单资源，并依靠后端校验敏感操作，不能只隐藏按钮。

## 7 后端代码和接口风格

包前缀统一com.cosl.oc，新增业务通常位于com.cosl.oc.owp.app.{domain}，实际模块和包划分按当前工程确认。按Controller、Service/ServiceImpl、Repository分层；Entity、Dto、Vo、QueryDto分离，业务编排、事务及状态校验放Service。

使用客户Spring Data JPA＋QueryDSL，复用get/list/page/detail、insertOrUpdate及getPredicate等模式。不要擅自换成MyBatis、另一套通用CRUD框架或自定义响应体系。客户生成器也有后端模板，可用来对齐骨架，再补业务规则与权限。

以下为典型形态，resource是占位名，不是最终路由：

| 操作 | Controller映射形态 |
| --- | --- |
| 列表 | GET /{resource} |
| 分页 | GET /{resource}/{pageNum}/{pageSize} |
| 详情 | GET /{resource}/{id} |
| 新增 | POST /{resource} |
| 修改 | PUT /{resource} |
| 删除 | DELETE /{resource}/{ids} |

资源根路径以客户生成配置和对应Controller为准，不能自行加/api/v1或改成另一套路由命名。业务动作可按客户已有同类接口增补，不将示例路由机械套用于所有操作。

Controller使用@Validated，入参@Valid/@NotNull等约束，补@Operation/@Tag。分页使用PageC，响应体与前端total/results读取保持一致。客户模板可能使用ResponseEntity，也有Controller直接返回VO；不要额外套一层自定义Result导致前端取值失配。错误沿用AppException、RestExceptionHandler和RestErrorVo，不返回数据库原始异常。

数据库字段变更同步Entity/Dto/Vo/QueryDto/Predicate及导入导出。查询条件集中getPredicate，关联数据批量查，避免N+1；复杂统计使用数据库聚合。主表/关系表更新、批量导入及先删后增关系放事务内；增量更新复用忽略空值策略，主动清空字段另定语义。

## 8 请求 鉴权和数据权限

API JS沿用客户cAxios/cAxiosForm/cAxiosDownload。实际请求封装在src/api/axios.js：自动传Bearer token、resourceId和menuId，并将非GET/POST转换为POST＋X-HTTP-Method-Override。后端HttpMethodOverrideFilter接受这一协议；Controller保留PUT/DELETE逻辑映射，不自行改坏双方约定。

菜单和资源必须联动：菜单组件映射、resourceCode、功能编码、API绑定、角色授权、数据范围和请求头应一致。采用客户路由注册和动态菜单能力，不能让新页面只在临时路由可打开却绕过真实菜单权限。

复用DataPermissionService.applyDataPermission与hasDataScopeByCode等公共方法，QueryDto承接dataPermissionOrgIds/dataPermissionRegionIds/dataPermissionUserIds，再由Predicate应用权限。该服务有返回false分支，空集合与禁用范围的语义需核实，不能只调用方法便认定已经隔离。

后端分别验证列表、详情、导出、附件、编辑删除和流程办理权限。原生GET/POST限制也影响跨域预检，网关/代理按真实环境验证。外部开放接口和海能回调有独立鉴权机制，不能与普通页面接口混为同一授权链。

## 9 数据库命名与模型规则

### 9.1 已有明确规则

- 按模块/数据库简称加业务含义命名表，使用下划线小写，客户已有示例为sys_tenant、common_inventory_stocktaking_order、lims_bidding_business_setting。
- 主键名统一id，bigint；复用客户公共15位雪花ID生成器，不自行采用UUID、自增或另一种截断逻辑。
- Java属性和SQL列名按客户实体映射对应，例如createBy对应create_by、reviewRoundId对应review_round_id；新增字段的具体名称在模型设计中统一。
- 非关系表按客户要求安排org_ids、user_ids、spatial_ids，以及create_by、create_date、update_by、update_date审计字段。关系表按实际规范与同类实体处理。
- 字典/枚举列按客户规范采用tinyint，注释包含中文描述、编码、英文枚举及含义，前后端和字典值一致。
- 具备条件的关联字段按客户要求建立外键；跨库及目标数据库支持情况另核实，不能一律省略。
- DDL、索引/约束、必要初始化及回滚与实体/API一并交付。

### 9.2 不能自行定案的事项

客户数据库文档只列sys/common/lims，没有确定本项目OWP库名、业务前缀和数据源。owp_*仅能作为设计候选，未确认前不能称作客户强制规范；也不能给每张表机械加完整数据库名。

公共范围字段在表格中标为必填，SQL片段却允许NULL；示例DDL有特定数据库扩展语法，配置和依赖又存在多种数据库线索。创建业务表前需取得目标数据库产品/版本/兼容模式、范围字段空值语义、审计类型/默认值和外键策略。未确定前可完成逻辑模型和DDL草案，不能将文档示例直接执行到实际环境。

枚举编码、字符串长度、精度、时区、索引命名等没有充分依据时，列入设计决策并核对客户实际样例，不编造“客户统一规定”。业务记录、评审轮次、用户/角色和文件标识分别引用对应主数据，避免用名称代替关联ID。

## 10 本项目业务边界与公共能力复用

范围为会议管理、业务流程模板管理、评审流程管理、签章管理。首期估算按一类业务、一条代表链路、一套评分表、一家签章服务，不因CRUD生成简单而自动扩大功能。

工作流引擎、模型和设计器由客户中台提供，本模块管理分类、业务适用、模型关联与调用，不另建引擎。设计器当前有角色选择，调用sysRole.list，显示name、以code写candidateGroups；用户角色关系仍用roleId。新增流程必须按实际设计器保存结果与后端校验验证。

评审从具体业务发起；邀请、实际参评、签到和有效提交分别管理；全员有效提交后计算结论，必签场景签署成功才有效；重审建立新轮次；结果回传绑定具体等待节点并防重复推进。正式算法和阈值不得取原型演示值。

专家主档、文档版本、通知、附件、身份、签章和海能按既有分工复用。海能待办消息接通不等于会议签到接口可用，手写签名组件不等于第三方电子签章。复杂业务由人工确认规则后实现，不宣称生成器自动完成。

## 11 Codex执行流程和阶段产物

1. **建立基线**：列出实际仓库/分支/版本、工具链、配置环境、待确认依赖及选定的客户样板。
2. **设计数据与契约**：形成实体/关系/枚举和接口清单，核对数据库前缀、分页响应、角色资源与验收条件。
3. **实现后端骨架**：用客户模板或真实同类模块对齐分层、接口和QueryDSL，补校验/权限/事务，再产出可供生成器读取的API描述。
4. **生成前端**：通过客户GenVue和后端autogen预览/下载标准页面与API，记录脱敏生成配置及来源；核对路径和文件覆盖。
5. **接入基座**：适配导入、样式、主题、路由、菜单、resourceCode和API，先走通CRUD，再统一处理模板差异。
6. **补业务实现**：按四模块需求实现流程、评审、会议、签章等，复用客户公共服务及组件，设置异常与幂等。
7. **运行验证**：与客户样板同环境对比，检查视觉/操作、真实接口/权限/数据库及复杂业务回归。根据实际改动选择有意义的测试，不以生成代码为由跳过权限和状态校验。
8. **交付证据**：说明改动、生成来源、验证结果和局限，提供DDL/回滚、接口、配置项及运行步骤；Git提交和发布遵循本次授权及项目规则，不从其他项目继承推送授权。

不得把静态阅读、AI自查、模拟响应、跳过测试的编译或已有target/node_modules视为端到端验收通过。真实环境暂不可用时，报告已完成范围和未验证链路，不编造成功结论。

## 12 Skill与规范如何约束AI

先检查新会话可用Skill，再读取并应用适用的SKILL.md，不假定本机所有Skill都已安装。

- 客户已有界面优先于通用美学偏好。使用frontend-design或适用UI审查Skill时，目标是沿用客户主题/组件和样板，不能为了“设计感”重做一套皮肤。
- 需求、接口、数据和交付文档采用适用的中文技术文档Skill，明确事实、假设和问题，不补造客户制度。
- 代码以真实模板、接口、基座和测试为依据。Skill是步骤与检查辅助，不取代编译运行、权限测试和客户确认。
- 把任务拆成“输入依据、可改范围、复用能力、阶段产物、验收方式”，保留每阶段人工判断，不让一次提示直接承担全部交付。

## 13 最小验收清单

- [ ] 标准Vue/API代码有客户生成器实际产物和脱敏生成依据。
- [ ] 公共组件、图标、样式和路由初始化正确，模板导入路径在业务工程可解析。
- [ ] 指定主题及同版基座中，查询、表格、按钮、弹窗和分页与选定样板一致。
- [ ] 查询重置、保存校验/刷新、删除确认、加载/异常提示等操作符合客户组件语义。
- [ ] API JS使用客户请求封装，分页total/results及方法转换与后端匹配。
- [ ] Controller、对象分层、QueryDSL、异常、事务及文档注解符合规范。
- [ ] 库表前缀、主键、公共字段、枚举、约束与目标数据库基线一致，DDL和回滚齐备。
- [ ] 菜单/资源/API/角色/数据范围联动，普通账号和越权、缺头、空范围场景有验证。
- [ ] 复杂业务覆盖轮次、必签、结果回传、重复请求和异常补偿，不以CRUD替代业务验收。
- [ ] 未验证事项和客户未定规则明确记录，原型/模拟与真实接通区别清楚。

## 14 关键源码导航

以下省略统一前缀cosl-oc/：

| 核查主题 | 路径 |
| --- | --- |
| 前端生成总入口 | cosl-oc-ui-sys-develop/src/views/sys/genCode/GenCode.vue |
| 前端生成配置操作页 | cosl-oc-ui-sys-develop/src/views/sys/genCode/GenVue.vue |
| 前端生成API | cosl-oc-ui-sys-develop/src/api/sys/genCode/genCode.js |
| 后端生成Controller/Service | cosl-oc-sys/src/main/java/com/cosl/oc/sys/app/autogen/ |
| Vue及JS模板 | cosl-oc-sys/src/main/resources/templates/vue/与templates/js/ |
| 后端Controller等模板 | cosl-oc-sys/src/main/resources/templates/java/ |
| 基座导出与启动 | cosl-oc-ui-sys-develop/src/index.js、src/runtime.js |
| 页面公共组件 | cosl-oc-ui-sys-develop/src/components/CPage.vue、CInsert.vue、CUpdate.vue、CDetail.vue |
| 请求与权限请求头 | cosl-oc-ui-sys-develop/src/api/axios.js |
| 真实截图样板 | cosl-oc-ui-sys-develop/src/views/sys/flowable/FlowablePage.vue |
| 蓝色主题 | cosl-oc-ui-sys-develop/src/assets/styles/themes/coslBlue.css |
| 管理框架 | cosl-oc-ui-sys-develop/src/views/admin/Admin.vue及coslAdmin/ |
| 模块路由 | cosl-oc-ui-sys-develop/src/utils/moduleRoutes.js |
| 流程角色配置 | cosl-oc-ui-sys-develop/src/components/bpmn/package/refactor/task/task-components/UserTask.vue |
| 数据权限 | cosl-oc-sys/src/main/java/com/cosl/oc/sys/service/DataPermissionServiceImpl.java |
| 后端代码规范 | cosl-oc-docs/docs/backend/code-standard/code-standard.md |
| 数据库规范 | cosl-oc-docs/docs/backend/guide/数据库设计v1.md |

## 15 放入新目录的方式

将本文件和两份交接文档放入docs，保留上表可访问的源码/资料。若需要每次Codex进入项目都自动知道阅读入口，可把下面这段合并到新项目已有AGENTS.md；不要覆盖原有规则。此处只是提供内容，本次没有修改项目根AGENTS.md。

```markdown
## 客户中台开发约束
开始本项目开发前，阅读 docs/03-Codex客户规范开发记忆.md，
以及同目录的01、02两份开发交接文档。
标准前端页面使用客户GenVue/autogen生成，并复用@lbtg/sys基座。
沿用客户页面、组件、主题、请求、后端接口及数据库规范。
不要擅自重做视觉体系、替换技术栈、改响应结构或编造业务规则。
源码与旧文档有差异时核对实际依据，未验证的能力不得宣称已接通。
```

如只临时交给Codex使用，可直接发送：

> 请先阅读docs/03-Codex客户规范开发记忆.md及其引用的业务交接资料，检查当前工程状态和适用AGENTS.md，再按客户生成器、前端基座、接口及数据库规则完成本次开发。先走通一个完整样例，再扩展其他功能。对不确定项记录依据和问题，不用演示值代替正式规则。
