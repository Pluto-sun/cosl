# COSL 业务协同管理 · 全局 ER 图与索引设计说明

> **编制日期**：2026-12-11  
> **对应 DDL**：[03-数据库建表与回滚脚本.sql](file:///Users/alexander/work/Projects/cosl/docs/终版技术评审设计/03-数据库建表与回滚脚本.sql)（共 35 张表 + 15 组 `sys_dict_*` 字典初始化 SQL）  
> **命名与字段基线**：全表主键 `id BIGINT(20)`（15 位 `SnowflakeIdGenerator`）；除 4 张 `_rel` 关联表保留精简审计字段外，其余 31 张业务表统一包含 `org_ids`、`user_ids`、`spatial_ids`、`create_by`、`create_date`、`update_by`、`update_date` 7 项公共字段。

---

## 一、核心业务 ER 图（Mermaid `erDiagram`）

### 1.1 M2 评分表、评审规则与评审执行主线（P03–P07 / P09）

```mermaid
erDiagram
    sys_score_sheet ||--o{ sys_score_sheet_version : "sheet_id"
    sys_score_sheet_version ||--o{ sys_score_sheet_item : "sheet_version_id"
    sys_review_rule ||--o{ sys_review_rule_version : "rule_id"

    sys_review_active ||--o{ sys_review_round : "review_group_id"
    sys_score_sheet_version ||--o{ sys_review_round : "score_sheet_version_id"
    sys_review_rule_version ||--o{ sys_review_round : "rule_version_id"

    sys_review_round ||--o{ sys_review_invitee_rel : "round_id"
    sys_review_round ||--o{ sys_review_material_rel : "round_id"
    sys_review_round ||--o{ sys_review_work_task : "round_id"
    sys_review_round ||--o| sys_review_result : "round_id (UK)"

    sys_review_work_task ||--o| sys_review_score_draft : "task_id (UK)"
    sys_review_work_task ||--o{ sys_review_score_submission : "task_id"
    sys_review_score_submission ||--o{ sys_review_score_item_rel : "submission_id"
    sys_score_sheet_item ||--o{ sys_review_score_item_rel : "sheet_item_version_id"
    sys_review_score_submission ||--o| sys_review_score_file : "submission_id (UK)"
    sys_review_score_submission ||--o{ sys_review_correction : "submission_id"

    sys_score_sheet {
        bigint id PK
        varchar code UK
        bigint active_version_id
        bigint draft_version_id
    }
    sys_score_sheet_version {
        bigint id PK
        bigint sheet_id FK
        int version_no
        decimal total_points
        tinyint conclusion_mode
        tinyint state
    }
    sys_review_rule_version {
        bigint id PK
        bigint rule_id FK
        varchar biz_type
        varchar stage_code
        int min_experts
        tinyint defer_enabled
        tinyint state
    }
    sys_review_active {
        bigint id PK
        varchar biz_type
        bigint biz_id
        varchar stage_code
        bigint active_round_id
    }
    sys_review_round {
        bigint id PK
        bigint review_group_id FK
        int round_no
        tinyint signature_required
        tinyint state
        int version
    }
    sys_review_work_task {
        bigint id PK
        bigint round_id FK
        bigint expert_id
        bigint attendance_id FK
        bigint active_submission_id
        tinyint state
    }
    sys_review_result {
        bigint id PK
        bigint round_id UK
        varchar result_code UK
        tinyint conclusion
        int defer_count
    }
```

### 1.2 M3 会议管理、自建签到与 M4 电子签章（P07–P11 / P13）

```mermaid
erDiagram
    sys_meeting_topic ||--o{ sys_meeting : "topic_id (普通会1..N)"
    sys_review_round ||--o| sys_meeting : "round_id (UK, 评审会)"
    sys_meeting ||--o{ sys_meeting_attendee_rel : "meeting_id"
    sys_meeting ||--o{ sys_meeting_attendance : "meeting_id"
    sys_meeting ||--o{ sys_meeting_checkin_push_log : "meeting_id"
    sys_meeting ||--o{ sys_meeting_content : "meeting_id"
    sys_meeting ||--o{ sys_meeting_minutes_job : "meeting_id"
    sys_meeting_content ||--o{ sys_meeting_minutes_job : "content_id"
    sys_meeting ||--o{ sys_meeting_minutes : "meeting_id"

    sys_review_score_file ||--o{ sys_sign_auth_record : "trigger_score_file_id"
    sys_review_score_file ||--o{ sys_sign_attempt : "score_file_id"
    sys_sign_attempt ||--o| sys_sign_archive_job : "attempt_id (UK)"
    sys_sign_attempt ||--o| sys_sign_archive : "attempt_id (UK)"
    sys_review_score_file ||--o| sys_sign_archive : "score_file_id (UK)"

    sys_meeting_topic {
        bigint id PK
        varchar title
        int planned_count
        bigint organizer_id
        tinyint state
        int version
    }
    sys_meeting {
        bigint id PK
        bigint topic_id FK
        int session_no
        tinyint is_extra
        bigint round_id UK
        tinyint type
        tinyint state
        tinyint check_in_state
        int version
    }
    sys_meeting_attendance {
        bigint id PK
        bigint meeting_id FK
        bigint user_id
        timestamp signed_at
    }
    sys_sign_auth_record {
        bigint id PK
        varchar record_no UK
        bigint user_id
        varchar id_card_mask
        varchar mobile_mask
        varchar auth_serial_no
        tinyint auth_state
    }
    sys_sign_attempt {
        bigint id PK
        bigint score_file_id FK
        int attempt_no
        varchar provider_task_ref
        tinyint signature_state
    }
    sys_sign_archive_job {
        bigint id PK
        bigint attempt_id UK
        tinyint job_state
        int auto_retry_fail_count
        timestamp lease_until
    }
    sys_sign_archive {
        bigint id PK
        bigint score_file_id UK
        bigint attempt_id UK
        bigint signed_attachment_id
    }
```

### 1.3 M5 轻审批流专题（P14 / P15 / P16）

```mermaid
erDiagram
    sys_light_approval_template ||--o{ sys_light_approval_template_ver : "template_id"
    sys_light_approval_template ||--o{ sys_light_approval_instance : "template_id"
    sys_light_approval_template_ver ||--o{ sys_light_approval_instance : "template_version_id (版本冻结)"
    sys_light_approval_instance ||--o{ sys_light_approval_task_record : "instance_id"
    sys_light_approval_instance ||--o{ sys_light_approval_cc_record : "instance_id"

    sys_light_approval_template {
        bigint id PK
        varchar code UK
        varchar name
        varchar form_id
        tinyint category
        tinyint visibility_scope
        bigint active_version_id
        bigint draft_version_id
        tinyint state
    }
    sys_light_approval_template_ver {
        bigint id PK
        bigint template_id FK
        int version_no
        varchar form_id
        json flow_tree_json
        varchar flowable_process_key
        varchar flowable_proc_def_id
        tinyint state
    }
    sys_light_approval_instance {
        bigint id PK
        varchar instance_no UK
        bigint template_id FK
        bigint template_version_id FK
        varchar form_id
        varchar form_data_id UK
        varchar flowable_proc_inst_id UK
        bigint applicant_id
        bigint copied_from_instance_id
        tinyint state
        int version
    }
    sys_light_approval_task_record {
        bigint id PK
        bigint instance_id FK
        varchar node_key
        varchar flowable_task_id
        tinyint multi_mode
        bigint assignee_id
        tinyint action
        tinyint source_channel
    }
    sys_light_approval_cc_record {
        bigint id PK
        bigint instance_id FK
        varchar node_key
        bigint cc_user_id
        tinyint read_state
        tinyint notify_status
    }
```

---

## 二、核心唯一约束与高频查询索引设计

| 业务域 | 表名 | 索引名 | 索引列 | 设计目的（防重 / 查询优化） |
|---|---|---|---|---|
| **M2 评审** | `sys_review_active` | `uk_review_active_biz` | `(biz_type, biz_id, stage_code)` | 唯一标识来源业务在某阶段的评审分组与活动槽位，防止并发重复发起两轮 |
| **M2 评审** | `sys_review_work_task` | `uk_task_round_expert` | `(round_id, expert_id)` | 保证每轮每位锁定专家仅有一条评分任务 |
| **M2 评审** | `sys_review_score_submission` | `uk_sub_task_rev` | `(task_id, revision_no)` | 保障更正重提修订号单调唯一，支持版本追溯 |
| **M3 主题** | `sys_meeting` | `uk_meeting_topic_session` | `(topic_id, session_no)` | 保障同一普通会议主题下子会议场次序号唯一（STAGE/REVIEW 为 NULL 不冲突） |
| **M3 主题** | `sys_meeting` | `idx_meeting_topic_state` | `(topic_id, state)` | 加速按主题实时聚合 `actualCount`（统计进行中+已结束，剔除已取消） |
| **M3 签到** | `sys_meeting_attendance` | `uk_att_meeting_user` | `(meeting_id, user_id)` | H5 本人一键签到幂等防重落库 |
| **M4 签章** | `sys_sign_auth_record` | `uk_auth_provider_serial` | `(provider_code, auth_serial_no)` | 君子签实名认证回调幂等路由 |
| **M4 签章** | `sys_sign_archive_job` | `uk_archive_job_attempt` | `(attempt_id)` | 一次签署尝试至多对应一个归档重试作业，精确计数 3 次门槛 |
| **M4 签章** | `sys_sign_archive` | `uk_archive_score_file` | `(score_file_id)` | 保障每份个人评分 PDF 仅有一份唯一有效签后归档件 |
| **M5 轻审批** | `sys_light_approval_template` | `uk_la_tpl_code` | `(code)` | 模板编码全局唯一 |
| **M5 轻审批** | `sys_light_approval_template_ver` | `uk_la_tpl_ver` | `(template_id, version_no)` | 模板版本冻结隔离与递增防冲突 |
| **M5 轻审批** | `sys_light_approval_instance` | `uk_la_inst_form_data` | `(form_id, form_data_id)` | 保障客户零代码平台单条表单数据与轻审批实例一一绑定（零表单数据快照） |
| **M5 轻审批** | `sys_light_approval_instance` | `idx_la_inst_applicant` | `(applicant_id, state, submitted_at)` | 加速 P16「我发起的」页签按状态与时间倒序分页 |
| **M5 轻审批** | `sys_light_approval_task_record` | `idx_la_task_assignee` | `(assignee_id, action, create_date)` | 加速 P16「待我审批 / 我已审批」毫秒级分页查询 |
| **M5 轻审批** | `sys_light_approval_cc_record` | `idx_la_cc_user` | `(cc_user_id, read_state, create_date)` | 加速 P16「抄送给我」及未读角标统计 |
| **共用支撑** | `sys_owp_idempotency_record` | `uk_idemp_key` | `(action_code, target_key, request_key)` | 全局写操作与外部回调统一防重幂等 |
