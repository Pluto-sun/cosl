-- ============================================================================
-- COSL 业务协同管理子模块（工程 cosl-oc-owp -> 落库 cosl_oc_sys）终版数据库建表与回滚脚本（评审稿）
-- 目标数据库：cosl_oc_sys（MySQL 8.0，字符集 utf8mb4 / 排序规则 utf8mb4_0900_ai_ci；V1.2 已定案落库 cosl_oc_sys、表前缀统一 sys_）
-- 规范基线：cosl-oc-docs/docs/backend/guide/数据库设计v1.md & cosl-oc-sys
-- 命名规则：系统支撑模块表统一以 sys_ 开头（通用技术留痕表用 sys_owp_*）；4 张关联表以 _rel 结尾
-- 重要声明：本脚本为技术评审用 DDL 草案，未在任何真实数据库执行；评审通过后随变更单实施。
-- 主键规则：全表主键统一为 id BIGINT(20) NOT NULL（客户 15 位 SnowflakeIdGenerator）
-- 枚举规则：状态/枚举列统一 TINYINT(4)，注释遵循 "描述:1-ENUM-含义,2-ENUM-含义"
-- ============================================================================

USE `cosl_oc_sys`;

-- ============================================================================
-- 一、M2 评分表与评审规则配置（P03 / P04）
-- ============================================================================

-- 1. 评分表主档（通用 100 分制模板，不含适用业务范围）
CREATE TABLE `sys_score_sheet` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `code` VARCHAR(64) NOT NULL COMMENT '评分表唯一编码',
  `active_version_id` BIGINT(20) DEFAULT NULL COMMENT '当前已发布可选版本ID',
  `draft_version_id` BIGINT(20) DEFAULT NULL COMMENT '当前唯一草稿版本ID(确保同主档至多1份草稿)',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_score_sheet_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='评分表主档表';

-- 2. 评分表版本表
CREATE TABLE `sys_score_sheet_version` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `sheet_id` BIGINT(20) NOT NULL COMMENT '评分表主档ID',
  `version_no` INT NOT NULL COMMENT '版本号(从1递增)',
  `based_on_version_id` BIGINT(20) DEFAULT NULL COMMENT '派生基线版本ID',
  `name` VARCHAR(120) NOT NULL COMMENT '评分表名称',
  `total_points` DECIMAL(5,2) NOT NULL DEFAULT 100.00 COMMENT '分值合计(发布时强制等于100.00)',
  `conclusion_mode` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '个人结论方案:1-PASS_FAIL-通过/不通过,2-PASS_FAIL_DEFER-通过/不通过/暂缓',
  `state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '版本状态:1-DRAFT-草稿,2-PUBLISHED-已发布,3-DISABLED-已停用,4-SUPERSEDED-历史版本',
  `revision_lock` INT NOT NULL DEFAULT 1 COMMENT '编辑并发乐观锁版本',
  `published_by` BIGINT(20) DEFAULT NULL COMMENT '发布人ID',
  `published_at` TIMESTAMP NULL DEFAULT NULL COMMENT '发布时间',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_score_sheet_ver` (`sheet_id`, `version_no`),
  KEY `idx_score_sheet_ver_state` (`state`),
  CONSTRAINT `fk_ss_ver_sheet` FOREIGN KEY (`sheet_id`) REFERENCES `sys_score_sheet` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='评分表版本表';

-- 3. 评分表维度分项表
CREATE TABLE `sys_score_sheet_item` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `sheet_version_id` BIGINT(20) NOT NULL COMMENT '所属评分表版本ID',
  `item_key` VARCHAR(64) NOT NULL COMMENT '评分项编码(同版本内唯一)',
  `label` VARCHAR(120) NOT NULL COMMENT '评分项名称',
  `description` VARCHAR(500) DEFAULT NULL COMMENT '评分标准说明',
  `max_points` DECIMAL(5,2) NOT NULL COMMENT '最高分值(0<max_points<=100)',
  `sort_no` INT NOT NULL COMMENT '显示排序号',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_ss_item_key` (`sheet_version_id`, `item_key`),
  KEY `idx_ss_item_sort` (`sheet_version_id`, `sort_no`),
  CONSTRAINT `fk_ss_item_ver` FOREIGN KEY (`sheet_version_id`) REFERENCES `sys_score_sheet_version` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='评分表分项明细表';

-- 4. 评审规则主档
CREATE TABLE `sys_review_rule` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `code` VARCHAR(64) NOT NULL COMMENT '评审规则唯一编码',
  `active_version_id` BIGINT(20) DEFAULT NULL COMMENT '当前已发布可选版本ID',
  `draft_version_id` BIGINT(20) DEFAULT NULL COMMENT '当前唯一草稿版本ID(确保同主档至多1份草稿)',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_review_rule_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='评审规则主档表';

-- 5. 评审规则版本表
CREATE TABLE `sys_review_rule_version` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `rule_id` BIGINT(20) NOT NULL COMMENT '规则主档ID',
  `version_no` INT NOT NULL COMMENT '版本号(从1递增)',
  `based_on_version_id` BIGINT(20) DEFAULT NULL COMMENT '派生基线版本ID',
  `name` VARCHAR(120) NOT NULL COMMENT '评审规则名称',
  `biz_type` VARCHAR(64) NOT NULL COMMENT '适用业务类型编码(如RESEARCH/TECH_SUPPORT)',
  `stage_code` VARCHAR(64) NOT NULL COMMENT '适用业务阶段编码(如INIT/ACCEPT/PLAN)',
  `min_experts` INT NOT NULL DEFAULT 1 COMMENT '开评最少已签到专家人数',
  `group_operator` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '条件组间逻辑:1-AND-全部满足,2-OR-任一满足',
  `groups_payload` JSON NOT NULL COMMENT '结构化条件组与精确阈值JSON(白名单条件类型与运算符)',
  `requires_leader` TINYINT(4) NOT NULL DEFAULT 0 COMMENT '是否含组长条件:0-NO-否,1-YES-是',
  `defer_enabled` TINYINT(4) NOT NULL DEFAULT 0 COMMENT '是否启用暂缓判定:0-NO-不启用,1-YES-启用',
  `defer_operator` TINYINT(4) DEFAULT NULL COMMENT '暂缓比例运算符:1-GT-大于,2-GTE-大于等于',
  `defer_threshold` DECIMAL(5,2) DEFAULT NULL COMMENT '暂缓比例阈值(百分比,0-100)',
  `state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '版本状态:1-DRAFT-草稿,2-PUBLISHED-已发布,3-DISABLED-已停用,4-SUPERSEDED-历史版本',
  `revision_lock` INT NOT NULL DEFAULT 1 COMMENT '编辑并发乐观锁版本',
  `published_by` BIGINT(20) DEFAULT NULL COMMENT '发布人ID',
  `published_at` TIMESTAMP NULL DEFAULT NULL COMMENT '发布时间',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_review_rule_ver` (`rule_id`, `version_no`),
  KEY `idx_rule_scope_state` (`biz_type`, `stage_code`, `state`),
  CONSTRAINT `fk_rr_ver_rule` FOREIGN KEY (`rule_id`) REFERENCES `sys_review_rule` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='评审规则版本表';

-- ============================================================================
-- 二、M2 评审主线与 M3 会议管理核心表（P05 / P06 / P08 / P09 / P10）
-- ============================================================================

-- 6. 业务阶段评审活动槽表（用于 P06 聚合标识与并发串行锁）
CREATE TABLE `sys_review_active` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID(复用为P06列表reviewGroupId)',
  `biz_type` VARCHAR(64) NOT NULL COMMENT '来源业务类型编码',
  `biz_id` BIGINT(20) NOT NULL COMMENT '来源业务记录ID',
  `stage_code` VARCHAR(64) NOT NULL COMMENT '来源业务环节编码',
  `biz_reference` VARCHAR(64) NOT NULL COMMENT '来源业务展示编号',
  `biz_title` VARCHAR(200) NOT NULL COMMENT '来源业务名称快照',
  `active_round_id` BIGINT(20) DEFAULT NULL COMMENT '当前进行中轮次ID(结轮或取消后置NULL,不删除本行)',
  `last_round_no` INT NOT NULL DEFAULT 0 COMMENT '已分配最大轮次号',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_review_active_biz` (`biz_type`, `biz_id`, `stage_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='业务阶段评审活动槽与聚合分组表';

-- 7. 评审轮次表
CREATE TABLE `sys_review_round` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `review_group_id` BIGINT(20) NOT NULL COMMENT '所属活动槽分组ID',
  `biz_type` VARCHAR(64) NOT NULL COMMENT '来源业务类型编码',
  `biz_id` BIGINT(20) NOT NULL COMMENT '来源业务记录ID',
  `stage_code` VARCHAR(64) NOT NULL COMMENT '来源业务环节编码',
  `round_no` INT NOT NULL COMMENT '评审轮次号',
  `state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '轮次状态:1-READY-准备中,2-SCORING-评分中,3-CORRECTION-更正待处理,4-CLOSED-已出结论,5-CANCELLED-已取消',
  `version` INT NOT NULL DEFAULT 1 COMMENT '乐观锁版本号',
  `score_sheet_version_id` BIGINT(20) NOT NULL COMMENT '冻结的评分表版本ID',
  `rule_version_id` BIGINT(20) NOT NULL COMMENT '冻结的评审规则版本ID',
  `initiator_id` BIGINT(20) NOT NULL COMMENT '发起人用户ID(引用sys_user.id，服务层校验)',
  `initiator_name` VARCHAR(64) NOT NULL COMMENT '发起人姓名快照',
  `organizer_id` BIGINT(20) NOT NULL COMMENT '评审组织人用户ID(引用sys_user.id，服务层校验)',
  `organizer_name` VARCHAR(64) NOT NULL COMMENT '评审组织人姓名快照',
  `signature_required` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '是否要求个人评分表签字:0-NO-免签,1-YES-必签',
  `process_instance_ref` VARCHAR(64) DEFAULT NULL COMMENT '客户Flowable流程实例ID',
  `wait_ref` VARCHAR(64) DEFAULT NULL COMMENT '客户Flowable精确等待执行ID(executionId/taskId)',
  `opened_at` TIMESTAMP NULL DEFAULT NULL COMMENT '发起打分锁定时间',
  `closed_at` TIMESTAMP NULL DEFAULT NULL COMMENT '形成正式结论时间',
  `cancelled_by` BIGINT(20) DEFAULT NULL COMMENT '取消操作人ID',
  `cancelled_at` TIMESTAMP NULL DEFAULT NULL COMMENT '取消时间',
  `cancel_reason` VARCHAR(500) DEFAULT NULL COMMENT '取消原因',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_round_biz_no` (`biz_type`, `biz_id`, `stage_code`, `round_no`),
  KEY `idx_round_group_no` (`review_group_id`, `round_no`),
  KEY `idx_round_state` (`state`),
  CONSTRAINT `fk_round_group` FOREIGN KEY (`review_group_id`) REFERENCES `sys_review_active` (`id`),
  CONSTRAINT `fk_round_sheet_ver` FOREIGN KEY (`score_sheet_version_id`) REFERENCES `sys_score_sheet_version` (`id`),
  CONSTRAINT `fk_round_rule_ver` FOREIGN KEY (`rule_version_id`) REFERENCES `sys_review_rule_version` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='评审轮次主表';

-- 8. 评审受邀专家快照关联表（关系表）
CREATE TABLE `sys_review_invitee_rel` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `round_id` BIGINT(20) NOT NULL COMMENT '评审轮次ID',
  `expert_id` BIGINT(20) NOT NULL COMMENT '专家用户ID(引用sys_user.id，服务层校验)',
  `expert_name` VARCHAR(64) NOT NULL COMMENT '专家姓名快照',
  `expert_dept` VARCHAR(120) DEFAULT NULL COMMENT '专家单位/专业快照',
  `response` TINYINT(4) NOT NULL DEFAULT 0 COMMENT '邀请答复状态:0-PENDING-未回复,1-ACCEPTED-已接受,2-DECLINED-已拒绝',
  `responded_at` TIMESTAMP NULL DEFAULT NULL COMMENT '答复时间',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_invitee_round_expert` (`round_id`, `expert_id`),
  CONSTRAINT `fk_invitee_round` FOREIGN KEY (`round_id`) REFERENCES `sys_review_round` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='评审轮次受邀专家与答复关联表';

-- 9. 评审冻结材料引用关联表（关系表）
CREATE TABLE `sys_review_material_rel` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `round_id` BIGINT(20) NOT NULL COMMENT '评审轮次ID',
  `attachment_version_id` BIGINT(20) NOT NULL COMMENT '平台附件版本ID(引用sys_attachments.id，服务层校验)',
  `material_name` VARCHAR(200) NOT NULL COMMENT '材料显示名称快照',
  `version_label` VARCHAR(32) NOT NULL COMMENT '材料版本标签快照',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_material_round_att` (`round_id`, `attachment_version_id`),
  CONSTRAINT `fk_material_round` FOREIGN KEY (`round_id`) REFERENCES `sys_review_round` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='评审轮次冻结材料版本引用关联表';

-- 10a. 普通会议主题主表（父级，仅 NORMAL 普通会采用「主题+子会议 1..N」两级结构；STAGE/REVIEW 保持单场）
CREATE TABLE `sys_meeting_topic` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `title` VARCHAR(120) NOT NULL COMMENT '会议主题名称(如XXX需求讨论会)',
  `biz_type` VARCHAR(64) DEFAULT NULL COMMENT '关联业务类型编码(可选)',
  `biz_id` BIGINT(20) DEFAULT NULL COMMENT '关联业务或项目ID(可选)',
  `biz_title` VARCHAR(200) DEFAULT NULL COMMENT '关联业务或项目名称快照',
  `description` VARCHAR(500) DEFAULT NULL COMMENT '主题目标与议题说明',
  `planned_count` INT NOT NULL DEFAULT 1 COMMENT '计划开会次数(>=1;点击追加会议时同步+1)',
  `organizer_id` BIGINT(20) NOT NULL COMMENT '主题发起人/组织人ID(引用sys_user.id，服务层校验)',
  `organizer_name` VARCHAR(64) NOT NULL COMMENT '主题发起人/组织人姓名快照',
  `state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '主题状态:1-ACTIVE-进行中,2-ENDED-已结束,3-CANCELLED-已取消(不自动结束，仅手动结束)',
  `ended_at` TIMESTAMP NULL DEFAULT NULL COMMENT '手动结束时间',
  `cancel_reason` VARCHAR(500) DEFAULT NULL COMMENT '取消原因',
  `version` INT NOT NULL DEFAULT 1 COMMENT '乐观锁版本号',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_mt_topic_state_org` (`state`, `organizer_id`, `create_date`),
  KEY `idx_mt_topic_biz` (`biz_type`, `biz_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='普通会议主题主表';

-- 10. 会议主表（普通会子场次 / 阶段会单场 / 评审会单场）
CREATE TABLE `sys_meeting` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `meeting_type` TINYINT(4) NOT NULL COMMENT '会议类型:1-NORMAL-普通会议,2-STAGE-阶段会,3-REVIEW-评审会',
  `topic_id` BIGINT(20) DEFAULT NULL COMMENT '所属普通会议主题ID(仅NORMAL子会议非空;STAGE/REVIEW为NULL)',
  `session_no` INT DEFAULT NULL COMMENT '主题内场次序号(从1递增，仅NORMAL子会议非空)',
  `is_extra` TINYINT(4) NOT NULL DEFAULT 0 COMMENT '是否追加场次:0-NO-原计划内,1-YES-追加会议',
  `round_id` BIGINT(20) DEFAULT NULL COMMENT '关联评审轮次ID(仅评审会非空且唯一)',
  `biz_type` VARCHAR(64) DEFAULT NULL COMMENT '关联业务类型编码',
  `biz_id` BIGINT(20) DEFAULT NULL COMMENT '关联业务记录ID',
  `biz_title` VARCHAR(200) DEFAULT NULL COMMENT '关联业务名称快照',
  `stage_code` VARCHAR(64) DEFAULT NULL COMMENT '关联业务阶段编码',
  `stage_name` VARCHAR(100) DEFAULT NULL COMMENT '关联业务阶段名称快照',
  `title` VARCHAR(120) NOT NULL COMMENT '会议主题名称',
  `start_at` TIMESTAMP NOT NULL COMMENT '计划开始时间',
  `end_at` TIMESTAMP NOT NULL COMMENT '计划结束时间',
  `room_no` VARCHAR(30) DEFAULT NULL COMMENT '会议室房间号(手填文本)',
  `organizer_id` BIGINT(20) NOT NULL COMMENT '会议组织人ID(引用sys_user.id，服务层校验)',
  `organizer_name` VARCHAR(64) NOT NULL COMMENT '会议组织人姓名快照',
  `state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '会议状态:1-PLANNED-未开始,2-RUNNING-进行中,3-ENDED-已结束,4-CANCELED-已取消',
  `check_in_state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '签到状态:1-NOT_STARTED-未发起签到,2-OPEN-签到进行中,3-CLOSED-签到已结束',
  `check_in_opened_at` TIMESTAMP NULL DEFAULT NULL COMMENT '签到开启时间',
  `check_in_opened_by` BIGINT(20) DEFAULT NULL COMMENT '签到开启人ID(引用sys_user.id，服务层校验)',
  `check_in_closed_at` TIMESTAMP NULL DEFAULT NULL COMMENT '签到结束时间',
  `check_in_closed_by` BIGINT(20) DEFAULT NULL COMMENT '签到结束操作人ID(引用sys_user.id，服务层校验)',
  `check_in_close_reason` TINYINT(4) DEFAULT NULL COMMENT '签到结束原因:1-MANUAL-组织人手动结束,2-SCORING_OPENED-发起打分自动结束,3-MEETING_ENDED-会议结束自动关闭,4-MEETING_CANCELED-会议/轮次取消自动关闭',
  `check_in_remind_count` INT NOT NULL DEFAULT 0 COMMENT '累计催签次数',
  `check_in_last_reminded_at` TIMESTAMP NULL DEFAULT NULL COMMENT '最近一次催签时间(用于60秒防刷冷却)',
  `ended_at` TIMESTAMP NULL DEFAULT NULL COMMENT '实际结束时间',
  `cancel_reason` VARCHAR(500) DEFAULT NULL COMMENT '取消原因',
  `version` INT NOT NULL DEFAULT 1 COMMENT '乐观锁版本号',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_meeting_round` (`round_id`),
  UNIQUE KEY `uk_meeting_topic_session` (`topic_id`, `session_no`),
  KEY `idx_meeting_topic_state` (`topic_id`, `state`),
  KEY `idx_meeting_type_state` (`meeting_type`, `state`),
  KEY `idx_meeting_checkin_state` (`check_in_state`),
  KEY `idx_meeting_start` (`start_at`),
  CONSTRAINT `fk_meeting_round` FOREIGN KEY (`round_id`) REFERENCES `sys_review_round` (`id`),
  CONSTRAINT `fk_meeting_topic` FOREIGN KEY (`topic_id`) REFERENCES `sys_meeting_topic` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='会议管理主表';

-- 11. 普通会议参会人员关联表（关系表）
CREATE TABLE `sys_meeting_attendee_rel` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `meeting_id` BIGINT(20) NOT NULL COMMENT '会议ID',
  `user_id` BIGINT(20) NOT NULL COMMENT '参会用户ID(引用sys_user.id，服务层校验)',
  `user_name` VARCHAR(64) NOT NULL COMMENT '参会用户姓名快照',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_meeting_attendee` (`meeting_id`, `user_id`),
  CONSTRAINT `fk_attendee_meeting` FOREIGN KEY (`meeting_id`) REFERENCES `sys_meeting` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='普通会议参会人员关联表';

-- 12. 会议签到记录表（自建海能 Work H5 一键签到）
CREATE TABLE `sys_meeting_attendance` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `meeting_id` BIGINT(20) NOT NULL COMMENT '会议ID',
  `user_id` BIGINT(20) NOT NULL COMMENT '签到人用户ID(引用sys_user.id，服务层校验)',
  `user_name` VARCHAR(64) NOT NULL COMMENT '签到人姓名快照',
  `invite_role` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '参会角色:1-EXPERT-评审专家,2-ATTENDEE-普通参会人',
  `check_in_channel` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '签到渠道:1-HNWORK_H5-海能Work H5签到',
  `signed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '成功签到时间',
  `request_id` VARCHAR(64) NOT NULL COMMENT '客户端幂等请求键',
  `client_ip` VARCHAR(64) DEFAULT NULL COMMENT '签到请求来源IP',
  `user_agent` VARCHAR(500) DEFAULT NULL COMMENT '海能Work H5终端标识',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_att_meeting_user` (`meeting_id`, `user_id`),
  KEY `idx_att_meeting_time` (`meeting_id`, `signed_at`),
  CONSTRAINT `fk_att_meeting` FOREIGN KEY (`meeting_id`) REFERENCES `sys_meeting` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='会议签到记录表';

-- 13. 海能 Work 签到卡片推送留痕表
CREATE TABLE `sys_meeting_checkin_push_log` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `meeting_id` BIGINT(20) NOT NULL COMMENT '会议ID',
  `batch_no` VARCHAR(64) NOT NULL COMMENT '推送批次号(关联一次发起或催签动作)',
  `push_type` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '推送类型:1-OPEN_PUSH-发起签到推送,2-REMIND_PUSH-催签补推',
  `receiver_user_id` BIGINT(20) NOT NULL COMMENT '接收人系统用户ID(引用sys_user.id，服务层校验)',
  `receiver_user_name` VARCHAR(64) NOT NULL COMMENT '接收人姓名快照',
  `detail_url` VARCHAR(255) NOT NULL COMMENT '海能Work卡片跳转H5路径(/owp/meetingCheckIn?source=hnwork&id={meetingId})',
  `push_state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '推送状态:1-SUCCESS-成功,2-FAILED-失败',
  `hnwork_message_id` VARCHAR(128) DEFAULT NULL COMMENT '海能Work返回的消息ID',
  `fail_reason` VARCHAR(500) DEFAULT NULL COMMENT '失败原因描述',
  `pushed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发送时间',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_push_meeting_batch` (`meeting_id`, `batch_no`),
  KEY `idx_push_meeting_user` (`meeting_id`, `receiver_user_id`),
  CONSTRAINT `fk_push_log_meeting` FOREIGN KEY (`meeting_id`) REFERENCES `sys_meeting` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='海能Work签到卡片推送留痕表';

-- 14. 会议源文本快照表
CREATE TABLE `sys_meeting_content` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `meeting_id` BIGINT(20) NOT NULL COMMENT '会议ID',
  `source_type` TINYINT(4) NOT NULL COMMENT '文本来源:1-INLINE_TEXT-手工录入,2-TEXT_FILE-文本文件导入',
  `source_attachment_id` BIGINT(20) DEFAULT NULL COMMENT '导入源文本附件ID(引用sys_attachments.id，服务层校验)',
  `normalized_text` MEDIUMTEXT NOT NULL COMMENT '标准化文本正文快照',
  `digest` VARCHAR(128) NOT NULL COMMENT '文本内容SHA256摘要',
  `source_by` BIGINT(20) NOT NULL COMMENT '录入/导入人ID',
  `source_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '录入/导入时间',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_content_meeting_at` (`meeting_id`, `source_at`),
  CONSTRAINT `fk_content_meeting` FOREIGN KEY (`meeting_id`) REFERENCES `sys_meeting` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='会议纪要源文本快照表';

-- 15. 会议文本纪要生成作业表
CREATE TABLE `sys_meeting_minutes_job` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `meeting_id` BIGINT(20) NOT NULL COMMENT '会议ID',
  `content_id` BIGINT(20) NOT NULL COMMENT '源文本快照ID',
  `request_key` VARCHAR(64) NOT NULL COMMENT '幂等请求键',
  `state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '作业状态:1-QUEUED-排队中,2-RUNNING-生成中,3-DRAFT_READY-草稿就绪,4-CONFIRMED-已转正式版,5-FAILED-生成失败',
  `draft_text` MEDIUMTEXT DEFAULT NULL COMMENT 'AI生成的纪要草稿正文',
  `revision_lock` INT NOT NULL DEFAULT 1 COMMENT '草稿编辑并发版本',
  `provider_ref` VARCHAR(128) DEFAULT NULL COMMENT '外部AI作业引用',
  `failure_code` VARCHAR(64) DEFAULT NULL COMMENT '脱敏失败提示码',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_min_job_req` (`meeting_id`, `request_key`),
  KEY `idx_min_job_state` (`state`, `create_date`),
  CONSTRAINT `fk_min_job_meeting` FOREIGN KEY (`meeting_id`) REFERENCES `sys_meeting` (`id`),
  CONSTRAINT `fk_min_job_content` FOREIGN KEY (`content_id`) REFERENCES `sys_meeting_content` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='会议纪要模拟AI生成作业表';

-- 16. 正式会议纪要版本表
CREATE TABLE `sys_meeting_minutes` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `meeting_id` BIGINT(20) NOT NULL COMMENT '会议ID',
  `version_no` INT NOT NULL COMMENT '正式纪要版本号(同会从1递增)',
  `source_kind` TINYINT(4) NOT NULL COMMENT '纪要来源:1-IMPORTED-成品导入,2-CONFIRMED-文本确认',
  `source_job_id` BIGINT(20) DEFAULT NULL COMMENT '来源生成作业ID(文本确认时非空且唯一)',
  `attachment_id` BIGINT(20) DEFAULT NULL COMMENT '成品附件ID(成品导入时非空,引用sys_attachments.id，服务层校验)',
  `confirmed_text` MEDIUMTEXT DEFAULT NULL COMMENT '人工确认纪要正文(文本确认时非空)',
  `title` VARCHAR(200) NOT NULL COMMENT '纪要标题',
  `confirmed_by` BIGINT(20) NOT NULL COMMENT '确认/导入人ID',
  `confirmed_by_name` VARCHAR(64) NOT NULL COMMENT '确认/导入人姓名快照',
  `confirmed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '确认/导入时间',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_minutes_meeting_ver` (`meeting_id`, `version_no`),
  UNIQUE KEY `uk_minutes_source_job` (`source_job_id`),
  CONSTRAINT `fk_minutes_meeting` FOREIGN KEY (`meeting_id`) REFERENCES `sys_meeting` (`id`),
  CONSTRAINT `fk_minutes_job` FOREIGN KEY (`source_job_id`) REFERENCES `sys_meeting_minutes_job` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='正式会议纪要版本表';

-- ============================================================================
-- 三、M2 专家个人评分、PDF、更正与结论表（P07 / P06）
-- ============================================================================

-- 17. 锁定参评专家任务表（一人一轮一任务）
CREATE TABLE `sys_review_work_task` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `round_id` BIGINT(20) NOT NULL COMMENT '评审轮次ID',
  `expert_id` BIGINT(20) NOT NULL COMMENT '专家用户ID(引用sys_user.id，服务层校验)',
  `expert_name` VARCHAR(64) NOT NULL COMMENT '专家姓名快照',
  `leader_flag` TINYINT(4) NOT NULL DEFAULT 0 COMMENT '是否组长:0-NO-普通专家,1-YES-评审组长',
  `attendance_id` BIGINT(20) NOT NULL COMMENT '锁定入围所依据的签到记录ID',
  `active_submission_id` BIGINT(20) DEFAULT NULL COMMENT '当前有效正式提交ID',
  `state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '评分任务状态:1-TODO-未提交,2-DRAFT-草稿中,3-SUBMITTED-已提交,4-RETURNED-已退回重评,5-VOID-已作废',
  `version` INT NOT NULL DEFAULT 1 COMMENT '乐观锁版本号',
  `work_task_ref` VARCHAR(128) DEFAULT NULL COMMENT '海能Work外部待办任务引用',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_task_round_expert` (`round_id`, `expert_id`),
  KEY `idx_task_work_ref` (`work_task_ref`),
  CONSTRAINT `fk_task_round` FOREIGN KEY (`round_id`) REFERENCES `sys_review_round` (`id`),
  CONSTRAINT `fk_task_attendance` FOREIGN KEY (`attendance_id`) REFERENCES `sys_meeting_attendance` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='锁定名单专家个人评分任务表';

-- 18. 个人评分可编辑草稿表
CREATE TABLE `sys_review_score_draft` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `task_id` BIGINT(20) NOT NULL COMMENT '所属评分任务ID',
  `version` INT NOT NULL DEFAULT 1 COMMENT '草稿乐观锁版本',
  `items_payload` JSON DEFAULT NULL COMMENT '分项评分草稿JSON(不参与正式计算)',
  `opinion` VARCHAR(2000) DEFAULT NULL COMMENT '评审意见草稿',
  `vote` TINYINT(4) DEFAULT NULL COMMENT '个人结论草稿:1-PASS-通过,2-FAIL-不通过,3-DEFER-暂缓',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_draft_task` (`task_id`),
  CONSTRAINT `fk_draft_task` FOREIGN KEY (`task_id`) REFERENCES `sys_review_work_task` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='专家个人评分可编辑草稿表';

-- 19. 不可变正式评分提交修订表
CREATE TABLE `sys_review_score_submission` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `task_id` BIGINT(20) NOT NULL COMMENT '所属评分任务ID',
  `revision_no` INT NOT NULL COMMENT '修订号(从1递增,只增不改)',
  `total_score` DECIMAL(5,2) NOT NULL COMMENT '服务端精确复算的个人总分',
  `opinion` VARCHAR(2000) NOT NULL COMMENT '正式评审意见(去空白非空)',
  `vote` TINYINT(4) NOT NULL COMMENT '独立个人结论:1-PASS-通过,2-FAIL-不通过,3-DEFER-暂缓',
  `state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '修订有效性:1-EFFECTIVE-当前有效,2-VOID-更正作废或取消作废',
  `submitted_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '正式提交时间',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_sub_task_rev` (`task_id`, `revision_no`),
  CONSTRAINT `fk_sub_task` FOREIGN KEY (`task_id`) REFERENCES `sys_review_work_task` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='专家正式评分提交不可变修订表';

-- 20. 正式提交的分项得分关联表（关系表）
CREATE TABLE `sys_review_score_item_rel` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `submission_id` BIGINT(20) NOT NULL COMMENT '所属正式提交ID',
  `sheet_item_version_id` BIGINT(20) NOT NULL COMMENT '冻结评分表条目ID',
  `score` DECIMAL(5,2) NOT NULL COMMENT '该项实际得分(0分合法)',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_score_item_sub` (`submission_id`, `sheet_item_version_id`),
  CONSTRAINT `fk_sitem_sub` FOREIGN KEY (`submission_id`) REFERENCES `sys_review_score_submission` (`id`),
  CONSTRAINT `fk_sitem_sheet_item` FOREIGN KEY (`sheet_item_version_id`) REFERENCES `sys_score_sheet_item` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='正式评分提交分项得分关联表';

-- 21. 个人未签评分 PDF 文件元数据表
CREATE TABLE `sys_review_score_file` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID(scoreFileId)',
  `round_id` BIGINT(20) NOT NULL COMMENT '所属轮次ID',
  `task_id` BIGINT(20) NOT NULL COMMENT '所属评分任务ID',
  `submission_id` BIGINT(20) NOT NULL COMMENT '所属评分修订ID',
  `expert_id` BIGINT(20) NOT NULL COMMENT '专家用户ID(引用sys_user.id，服务层校验)',
  `attachment_id` BIGINT(20) DEFAULT NULL COMMENT '未签PDF附件ID(引用sys_attachments.id，服务层校验,生成中可空)',
  `digest` VARCHAR(128) DEFAULT NULL COMMENT '未签PDF文件SHA256摘要',
  `template_ref` VARCHAR(64) NOT NULL COMMENT 'PDF渲染模板版本',
  `sign_anchor` VARCHAR(64) NOT NULL COMMENT '预留签字锚点标识',
  `file_state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '未签文件状态:1-PREPARING-后台生成中,2-READY-已就绪,3-VOID-已失效',
  `gen_fail_count` INT NOT NULL DEFAULT 0 COMMENT '后台生成内部重试失败次数(不暴露给业务重试)',
  `ready_at` TIMESTAMP NULL DEFAULT NULL COMMENT 'PDF就绪时间',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_score_file_sub` (`submission_id`),
  KEY `idx_score_file_round_expert` (`round_id`, `expert_id`),
  CONSTRAINT `fk_sfile_round` FOREIGN KEY (`round_id`) REFERENCES `sys_review_round` (`id`),
  CONSTRAINT `fk_sfile_task` FOREIGN KEY (`task_id`) REFERENCES `sys_review_work_task` (`id`),
  CONSTRAINT `fk_sfile_sub` FOREIGN KEY (`submission_id`) REFERENCES `sys_review_score_submission` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='个人待签与免签评分PDF文件表';

-- 22. 评分更正申请与审批留痕表
CREATE TABLE `sys_review_correction` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `round_id` BIGINT(20) NOT NULL COMMENT '所属轮次ID',
  `task_id` BIGINT(20) NOT NULL COMMENT '所属评分任务ID',
  `submission_id` BIGINT(20) NOT NULL COMMENT '申请更正的目标提交ID',
  `request_reason` VARCHAR(2000) NOT NULL COMMENT '专家申请更正原因',
  `state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '审批状态:1-PENDING-待审批,2-APPROVED-已批准,3-REJECTED-已驳回,4-VOID-轮次取消作废',
  `decider_id` BIGINT(20) DEFAULT NULL COMMENT '审批人ID',
  `decider_name` VARCHAR(64) DEFAULT NULL COMMENT '审批人姓名快照',
  `decision_reason` VARCHAR(500) DEFAULT NULL COMMENT '审批意见',
  `decided_at` TIMESTAMP NULL DEFAULT NULL COMMENT '审批时间',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_corr_task_state` (`task_id`, `state`),
  KEY `idx_corr_round` (`round_id`),
  CONSTRAINT `fk_corr_round` FOREIGN KEY (`round_id`) REFERENCES `sys_review_round` (`id`),
  CONSTRAINT `fk_corr_task` FOREIGN KEY (`task_id`) REFERENCES `sys_review_work_task` (`id`),
  CONSTRAINT `fk_corr_sub` FOREIGN KEY (`submission_id`) REFERENCES `sys_review_score_submission` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='专家评分更正申请与审批表';

-- 23. 评审正式结论与计算依据快照表
CREATE TABLE `sys_review_result` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `round_id` BIGINT(20) NOT NULL COMMENT '所属轮次ID',
  `result_code` VARCHAR(64) NOT NULL COMMENT '正式结论编号',
  `conclusion` TINYINT(4) NOT NULL COMMENT '正式评审结论:1-PASS-通过,2-FAIL-不通过,3-DEFER-暂缓',
  `rule_version_id` BIGINT(20) NOT NULL COMMENT '冻结评审规则版本ID',
  `score_sum` DECIMAL(16,2) NOT NULL COMMENT '所有锁定专家未舍入原始总分之和',
  `roster_count` INT NOT NULL COMMENT '锁定参评专家分母人数',
  `pass_count` INT NOT NULL COMMENT '独立个人通过票数',
  `defer_count` INT NOT NULL DEFAULT 0 COMMENT '独立个人暂缓票数',
  `evaluation_snapshot` JSON NOT NULL COMMENT '条件组与逐条件精确命中快照及有效文件引用',
  `decided_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '形成正式结论时间',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_result_round` (`round_id`),
  UNIQUE KEY `uk_result_code` (`result_code`),
  CONSTRAINT `fk_result_round` FOREIGN KEY (`round_id`) REFERENCES `sys_review_round` (`id`),
  CONSTRAINT `fk_result_rule_ver` FOREIGN KEY (`rule_version_id`) REFERENCES `sys_review_rule_version` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='评审正式结论与计算证据快照表';

-- ============================================================================
-- 四、M4 电子签章、验签归档与重试调度表（P07 / P11）
-- ============================================================================

-- 24. 个人实名认证记录表（前置君子签运营商三要素认证过程留痕，零明文证件留存）
CREATE TABLE `sys_sign_auth_record` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `record_no` VARCHAR(64) NOT NULL COMMENT '认证记录业务编号(如AUTH-1301)',
  `user_id` BIGINT(20) NOT NULL COMMENT '专家用户ID(引用sys_user.id，服务层校验)',
  `expert_name` VARCHAR(64) NOT NULL COMMENT '专家姓名(展示与校验快照)',
  `id_card_mask` VARCHAR(32) NOT NULL COMMENT '身份证号脱敏掩码(如110***********1234,严禁存明文)',
  `mobile_mask` VARCHAR(20) DEFAULT NULL COMMENT '认证手机号脱敏掩码(如138****8000,严禁存明文)',
  `trigger_round_id` BIGINT(20) DEFAULT NULL COMMENT '触发本次认证的评审轮次ID',
  `trigger_score_file_id` BIGINT(20) DEFAULT NULL COMMENT '触发本次认证的个人评分PDF文件ID',
  `provider_code` VARCHAR(32) NOT NULL DEFAULT 'JUNZIQIAN' COMMENT '第三方签章认证服务商编码',
  `auth_type` TINYINT(4) NOT NULL DEFAULT 3 COMMENT '认证方式:3-CARRIER_THREE_FACTOR-运营商三要素',
  `link_type` TINYINT(4) NOT NULL DEFAULT 0 COMMENT '链接类型:0-AUTH_ONLY-仅认证并申领证书,1-AUTH_AND_GRANT-认证及授权,2-GRANT_ONLY-仅授权',
  `auth_serial_no` VARCHAR(128) DEFAULT NULL COMMENT '君子签实名认证流水号(用于主动查证)',
  `auth_link` VARCHAR(512) DEFAULT NULL COMMENT '君子签认证页面长链接(有效期7天)',
  `auth_state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '认证状态:1-PENDING-待认证,2-AUTHENTICATING-认证中,3-PASSED-认证通过,4-FAILED-认证不通过,5-EXPIRED-链接或证书已过期',
  `cert_sn` VARCHAR(128) DEFAULT NULL COMMENT '数字证书序列号/标识',
  `cert_algorithm` TINYINT(4) DEFAULT NULL COMMENT '证书算法:1-RSA-RSA,2-SM2-国密',
  `cert_type` TINYINT(4) DEFAULT NULL COMMENT '证书类型:1-LOCAL_CERT-落地证书,2-HALF_CERT-半证书',
  `cert_expire_time` TIMESTAMP NULL DEFAULT NULL COMMENT '数字证书过期时间',
  `initiated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '发起认证时间',
  `authenticated_at` TIMESTAMP NULL DEFAULT NULL COMMENT '认证通过或证书下发完成时间',
  `last_sync_at` TIMESTAMP NULL DEFAULT NULL COMMENT '最近一次向君子签主动查证时间',
  `fail_code` VARCHAR(64) DEFAULT NULL COMMENT '脱敏失败编码',
  `fail_reason` VARCHAR(500) DEFAULT NULL COMMENT '脱敏失败说明',
  `version` INT NOT NULL DEFAULT 1 COMMENT '乐观锁版本号',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_auth_record_no` (`record_no`),
  UNIQUE KEY `uk_auth_serial_no` (`provider_code`, `auth_serial_no`),
  KEY `idx_auth_user_state` (`user_id`, `auth_state`),
  KEY `idx_auth_init_time` (`initiated_at`),
  CONSTRAINT `fk_auth_rec_round` FOREIGN KEY (`trigger_round_id`) REFERENCES `sys_review_round` (`id`),
  CONSTRAINT `fk_auth_rec_sfile` FOREIGN KEY (`trigger_score_file_id`) REFERENCES `sys_review_score_file` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='个人实名认证与证书过程记录表';

-- 25. 签署尝试记录表（同一未签PDF可因失败多次重试）
CREATE TABLE `sys_sign_attempt` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID(attemptId)',
  `score_file_id` BIGINT(20) NOT NULL COMMENT '待签个人评分PDF文件ID',
  `attempt_no` INT NOT NULL COMMENT '同文件签署尝试序号(从1递增)',
  `provider_code` VARCHAR(32) NOT NULL COMMENT '第三方签章服务商编码',
  `provider_task_ref` VARCHAR(128) DEFAULT NULL COMMENT '第三方签署任务原单号',
  `signature_state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '签署状态:1-IN_PROGRESS-处理中,2-UNKNOWN-结果待确认,3-FAILED-签署失败,4-SIGNED-已核验签署,5-VOID-已失效',
  `confirmed_digest` VARCHAR(128) NOT NULL COMMENT '专家确认待签PDF时锁定的原文摘要',
  `file_confirmed_at` TIMESTAMP NOT NULL COMMENT '专家点击确认文件无误时间',
  `signed_at` TIMESTAMP NULL DEFAULT NULL COMMENT '第三方确认签署成功时间',
  `failure_code` VARCHAR(64) DEFAULT NULL COMMENT '脱敏失败原因编码',
  `failure_message` VARCHAR(255) DEFAULT NULL COMMENT '脱敏失败说明',
  `version` INT NOT NULL DEFAULT 1 COMMENT '乐观锁版本号',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_sign_attempt_no` (`score_file_id`, `attempt_no`),
  UNIQUE KEY `uk_sign_provider_ref` (`provider_code`, `provider_task_ref`),
  CONSTRAINT `fk_attempt_sfile` FOREIGN KEY (`score_file_id`) REFERENCES `sys_review_score_file` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='个人评分PDF第三方签署尝试表';

-- 26. 签后归档调度作业表（控制连续3次自动重试失败门槛）
CREATE TABLE `sys_sign_archive_job` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `attempt_id` BIGINT(20) NOT NULL COMMENT '已核验签署尝试ID',
  `job_state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '作业状态:1-QUEUED-待执行,2-RUNNING-归档中,3-NEED_SUPPORT-3次失败待人工补归档,4-COMPLETED-已完成,5-CANCELLED-已作废',
  `auto_retry_fail_count` INT NOT NULL DEFAULT 0 COMMENT '后台自动重试失败次数(>=3才开放人工补归档)',
  `last_reason_code` VARCHAR(64) DEFAULT NULL COMMENT '最近一次取件/验签/存储失败码',
  `last_reason_message` VARCHAR(255) DEFAULT NULL COMMENT '脱敏失败说明',
  `next_run_at` TIMESTAMP NULL DEFAULT NULL COMMENT '下次自动重试调度时间',
  `lease_until` TIMESTAMP NULL DEFAULT NULL COMMENT '分布式执行租约截止时间',
  `last_manual_operator_id` BIGINT(20) DEFAULT NULL COMMENT '最近一次手动补归档运维人员ID',
  `last_manual_at` TIMESTAMP NULL DEFAULT NULL COMMENT '最近一次手动补归档触发时间',
  `version` INT NOT NULL DEFAULT 1 COMMENT '乐观锁版本号',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_archive_job_attempt` (`attempt_id`),
  KEY `idx_archive_job_sched` (`job_state`, `next_run_at`),
  CONSTRAINT `fk_ajob_attempt` FOREIGN KEY (`attempt_id`) REFERENCES `sys_sign_attempt` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='签后文件归档恢复与3次重试作业表';

-- 27. 唯一有效签后归档文件表（P06完成计数与P11下载唯一数据源）
CREATE TABLE `sys_sign_archive` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `score_file_id` BIGINT(20) NOT NULL COMMENT '原待签个人评分文件ID',
  `attempt_id` BIGINT(20) NOT NULL COMMENT '成功签署尝试ID',
  `signed_attachment_id` BIGINT(20) NOT NULL COMMENT '签后PDF附件ID(引用sys_attachments.id，服务层校验)',
  `signed_digest` VARCHAR(128) NOT NULL COMMENT '签后PDF文件SHA256摘要',
  `verification_ref` VARCHAR(128) NOT NULL COMMENT '第三方验签凭据引用',
  `state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '归档有效性:1-VALID-有效归档,2-VOID-更正或取消作废',
  `archived_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '归档完成时间',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_archive_score_file` (`score_file_id`),
  UNIQUE KEY `uk_archive_attempt` (`attempt_id`),
  CONSTRAINT `fk_archive_sfile` FOREIGN KEY (`score_file_id`) REFERENCES `sys_review_score_file` (`id`),
  CONSTRAINT `fk_archive_attempt` FOREIGN KEY (`attempt_id`) REFERENCES `sys_sign_attempt` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='个人评分签后有效归档记录表';

-- ============================================================================
-- 五、共用技术留痕表（模拟通知留痕 & 关键写操作幂等）
-- ============================================================================

-- 28. 手动通知/催办模拟留痕表
CREATE TABLE `sys_owp_notification_record` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `scene` TINYINT(4) NOT NULL COMMENT '通知场景:1-EXPERT_INVITE-专家邀请预览,2-SCORE_REMIND-评分催办,3-SIGN_REMIND-签字催办,4-SCORE_OPEN_NOTIFY-开评自动打分通知',
  `target_type` TINYINT(4) NOT NULL COMMENT '目标类型:1-MEETING-会议,2-REVIEW_ROUND-评审轮次',
  `target_id` BIGINT(20) NOT NULL COMMENT '目标会议或轮次ID',
  `request_key` VARCHAR(64) NOT NULL COMMENT '幂等请求键',
  `recipient_count` INT NOT NULL DEFAULT 0 COMMENT '计算出的受众人数',
  `delivery_state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '发送状态:1-SIMULATED_NOT_SENT-模拟未发送,2-SENT-已真实发送,3-FAILED-发送失败',
  `trigger_by` BIGINT(20) NOT NULL COMMENT '触发人ID',
  `trigger_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '触发时间',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_notify_req` (`scene`, `target_type`, `target_id`, `request_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='专家通知与催办留痕表';

-- 29. 关键写操作与外部回调幂等记录表
CREATE TABLE `sys_owp_idempotency_record` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `action_code` VARCHAR(64) NOT NULL COMMENT '动作编码(如ROUND_LAUNCH/OPEN_SCORING/SIGN)',
  `target_key` VARCHAR(64) NOT NULL COMMENT '业务目标键',
  `request_key` VARCHAR(64) NOT NULL COMMENT '客户端requestId或外部eventId',
  `request_digest` VARCHAR(128) NOT NULL COMMENT '请求负载SHA256摘要(防同键异内容重放)',
  `response_snapshot` JSON DEFAULT NULL COMMENT '首次成功响应快照',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_idemp_key` (`action_code`, `target_key`, `request_key`),
  KEY `idx_idemp_created` (`create_date`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='关键写操作与外部回调幂等记录表';

-- ============================================================================
-- 六、M5 轻审批流专题（P14 模板管理 / P15 发起审批 / P16 审批中心 & H5 审批）
-- ============================================================================

-- 30. 轻审批模板主档表（V1.4：绑定客户零代码平台已发布表单 form_id，不存表单结构快照）
CREATE TABLE `sys_light_approval_template` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `code` VARCHAR(64) NOT NULL COMMENT '模板唯一编码(如LAB_MATERIAL)',
  `name` VARCHAR(120) NOT NULL COMMENT '审批模板名称',
  `category` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '模板分类:1-MATERIAL-物资与采购,2-ADMIN_SEAL-行政与用印,3-EXPENSE_TRAVEL-费用与差旅,4-GENERAL-综合请示',
  `form_id` VARCHAR(64) NOT NULL COMMENT '绑定的客户零代码平台已发布表单ID',
  `form_name` VARCHAR(120) DEFAULT NULL COMMENT '绑定的零代码表单名称冗余(便于列表展示)',
  `icon_color` VARCHAR(16) NOT NULL DEFAULT '#065798' COMMENT '图标主题色(对齐coslBlue)',
  `description` VARCHAR(500) DEFAULT NULL COMMENT '模板用途与填报说明',
  `visibility_scope` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '可见发起范围:1-ALL-全员可见,2-DEPT-指定部门,3-ROLE-指定角色',
  `visibility_org_ids` JSON DEFAULT NULL COMMENT '可见部门ID数组(scope=2时必填)',
  `visibility_role_codes` JSON DEFAULT NULL COMMENT '可见角色code数组(scope=3时必填)',
  `active_version_id` BIGINT(20) DEFAULT NULL COMMENT '当前已发布版本ID',
  `draft_version_id` BIGINT(20) DEFAULT NULL COMMENT '当前唯一草稿版本ID(同主档至多1份草稿)',
  `state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '模板主档状态:1-DRAFT-草稿,2-PUBLISHED-已发布,3-DISABLED-已停用',
  `sort_no` INT NOT NULL DEFAULT 100 COMMENT '展示排序号',
  `revision_lock` INT NOT NULL DEFAULT 1 COMMENT '编辑并发乐观锁版本',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_la_tpl_code` (`code`),
  KEY `idx_la_tpl_form` (`form_id`),
  KEY `idx_la_tpl_state_cat` (`state`, `category`, `sort_no`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='轻审批模板主档表';

-- 31. 轻审批模板版本表（绑定零代码表单ID、冻结流程树JSON与Flowable部署映射；不存表单结构快照）
CREATE TABLE `sys_light_approval_template_ver` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `template_id` BIGINT(20) NOT NULL COMMENT '模板主档ID',
  `version_no` INT NOT NULL COMMENT '版本号(从1递增)',
  `based_on_version_id` BIGINT(20) DEFAULT NULL COMMENT '派生基线版本ID',
  `form_id` VARCHAR(64) NOT NULL COMMENT '该版本绑定的客户零代码平台已发布表单ID(零代码侧已锁不可修改)',
  `form_name` VARCHAR(120) DEFAULT NULL COMMENT '绑定的零代码表单名称冗余',
  `flow_tree_json` JSON NOT NULL COMMENT '仿钉钉纵向审批流程树JSON(条件分支仅支持所绑表单必填的金额/单选字段)',
  `compiled_bpmn_summary` JSON DEFAULT NULL COMMENT 'BpmnModel编译预览节点摘要JSON',
  `flowable_process_key` VARCHAR(128) DEFAULT NULL COMMENT '编译后Flowable流程定义Key(如light_lab_material_v2)',
  `flowable_deployment_id` VARCHAR(64) DEFAULT NULL COMMENT 'Flowable部署ID(发布时写入)',
  `flowable_proc_def_id` VARCHAR(64) DEFAULT NULL COMMENT 'Flowable流程定义ID(发布时写入)',
  `state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '版本状态:1-DRAFT-草稿,2-PUBLISHED-已发布,3-DISABLED-已停用,4-SUPERSEDED-历史版本',
  `revision_lock` INT NOT NULL DEFAULT 1 COMMENT '编辑并发乐观锁版本',
  `published_by` BIGINT(20) DEFAULT NULL COMMENT '发布人ID',
  `published_at` TIMESTAMP NULL DEFAULT NULL COMMENT '发布时间',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_la_tpl_ver` (`template_id`, `version_no`),
  KEY `idx_la_tpl_ver_form` (`form_id`),
  KEY `idx_la_tpl_ver_state` (`state`),
  KEY `idx_la_tpl_ver_procdef` (`flowable_proc_def_id`),
  CONSTRAINT `fk_la_ver_tpl` FOREIGN KEY (`template_id`) REFERENCES `sys_light_approval_template` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='轻审批模板版本表';

-- 32. 轻审批单实例表（V1.4：仅存流程状态与 form_id + form_data_id 绑定关系，表单数据由零代码平台持久化）
CREATE TABLE `sys_light_approval_instance` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `instance_no` VARCHAR(32) NOT NULL COMMENT '审批单号(如AP-20261210-001)',
  `template_id` BIGINT(20) NOT NULL COMMENT '所属模板主档ID',
  `template_version_id` BIGINT(20) NOT NULL COMMENT '提交时绑定的模板流程版本ID',
  `template_name_snapshot` VARCHAR(120) NOT NULL COMMENT '提交时模板名称快照',
  `form_id` VARCHAR(64) NOT NULL COMMENT '关联客户零代码平台表单ID',
  `form_data_id` VARCHAR(64) NOT NULL COMMENT '客户零代码平台保存表单数据返回的记录ID',
  `flowable_proc_inst_id` VARCHAR(64) DEFAULT NULL COMMENT '关联Flowable流程实例ID',
  `applicant_id` BIGINT(20) NOT NULL COMMENT '发起人ID(sys_user.id)',
  `applicant_name` VARCHAR(64) NOT NULL COMMENT '发起人姓名快照',
  `applicant_dept_id` BIGINT(20) DEFAULT NULL COMMENT '发起人部门ID(sys_org.id)',
  `applicant_dept_name` VARCHAR(120) DEFAULT NULL COMMENT '发起人部门名称快照',
  `copied_from_instance_id` BIGINT(20) DEFAULT NULL COMMENT '复制并重新发起的来源审批单ID',
  `state` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '审批单状态:1-IN_PROGRESS-审批中,2-APPROVED-已通过,3-REJECTED-已驳回,4-WITHDRAWN-已撤回',
  `current_node_title` VARCHAR(120) DEFAULT NULL COMMENT '当前流转节点标题冗余(便于列表展示)',
  `submitted_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '提交时间',
  `finished_at` TIMESTAMP NULL DEFAULT NULL COMMENT '办结时间(通过/驳回/撤回)',
  `version` INT NOT NULL DEFAULT 1 COMMENT '并发乐观锁版本',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_la_inst_no` (`instance_no`),
  UNIQUE KEY `uk_la_inst_proc` (`flowable_proc_inst_id`),
  UNIQUE KEY `uk_la_inst_form_data` (`form_id`, `form_data_id`),
  KEY `idx_la_inst_applicant` (`applicant_id`, `state`, `submitted_at`),
  KEY `idx_la_inst_tpl` (`template_id`, `state`),
  CONSTRAINT `fk_la_inst_tpl` FOREIGN KEY (`template_id`) REFERENCES `sys_light_approval_template` (`id`),
  CONSTRAINT `fk_la_inst_ver` FOREIGN KEY (`template_version_id`) REFERENCES `sys_light_approval_template_ver` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='轻审批单实例表';

-- 33. 轻审批节点任务与流转明细表（支撑PC/H5待办已办与审批轨迹）
CREATE TABLE `sys_light_approval_task_record` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `instance_id` BIGINT(20) NOT NULL COMMENT '所属审批单ID',
  `node_key` VARCHAR(64) NOT NULL COMMENT '流程树节点标识(nodeId)',
  `node_title` VARCHAR(120) NOT NULL COMMENT '节点名称',
  `flowable_task_id` VARCHAR(64) DEFAULT NULL COMMENT '对应Flowable任务ID',
  `multi_mode` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '多人审批方式:1-OR-或签,2-AND-会签',
  `assignee_id` BIGINT(20) NOT NULL COMMENT '审批人ID(sys_user.id)',
  `assignee_name` VARCHAR(64) NOT NULL COMMENT '审批人姓名快照',
  `action` TINYINT(4) NOT NULL DEFAULT 1 COMMENT '处理结果:1-PENDING-待审批,2-APPROVED-已同意,3-REJECTED-已驳回,4-CANCELED-已取消',
  `comment` VARCHAR(1000) DEFAULT NULL COMMENT '审批意见',
  `handled_at` TIMESTAMP NULL DEFAULT NULL COMMENT '实际处理时间',
  `source_channel` TINYINT(4) DEFAULT NULL COMMENT '处理端渠道:1-PC-管理端,2-H5-海能Work',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  KEY `idx_la_task_assignee` (`assignee_id`, `action`, `create_date`),
  KEY `idx_la_task_inst` (`instance_id`, `create_date`),
  KEY `idx_la_task_flowable` (`flowable_task_id`),
  CONSTRAINT `fk_la_task_inst` FOREIGN KEY (`instance_id`) REFERENCES `sys_light_approval_instance` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='轻审批节点任务与流转明细表';

-- 34. 轻审批抄送知会记录表（不阻塞流程流转）
CREATE TABLE `sys_light_approval_cc_record` (
  `id` BIGINT(20) NOT NULL COMMENT '主键ID',
  `instance_id` BIGINT(20) NOT NULL COMMENT '所属审批单ID',
  `node_key` VARCHAR(64) NOT NULL COMMENT '抄送节点标识(nodeId)',
  `node_title` VARCHAR(120) NOT NULL COMMENT '抄送节点名称',
  `cc_user_id` BIGINT(20) NOT NULL COMMENT '抄送接收人ID(sys_user.id)',
  `cc_user_name` VARCHAR(64) NOT NULL COMMENT '抄送接收人姓名快照',
  `read_state` TINYINT(4) NOT NULL DEFAULT 0 COMMENT '已读状态:0-UNREAD-未读,1-READ-已读',
  `read_at` TIMESTAMP NULL DEFAULT NULL COMMENT '首次查看时间',
  `notify_status` TINYINT(4) NOT NULL DEFAULT 0 COMMENT '海能知会推送状态:0-PENDING-待推送,1-SENT-已推送,2-FAILED-推送失败',
  `org_ids` TEXT DEFAULT NULL COMMENT '所属组织机构ID集合',
  `user_ids` TEXT DEFAULT NULL COMMENT '所属用户ID集合',
  `spatial_ids` TEXT DEFAULT NULL COMMENT '所属空间信息ID集合',
  `create_by` BIGINT(20) NOT NULL COMMENT '创建者ID',
  `create_date` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
  `update_by` BIGINT(20) DEFAULT NULL COMMENT '更新者ID',
  `update_date` TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_la_cc_inst_node_user` (`instance_id`, `node_key`, `cc_user_id`),
  KEY `idx_la_cc_user` (`cc_user_id`, `read_state`, `create_date`),
  CONSTRAINT `fk_la_cc_inst` FOREIGN KEY (`instance_id`) REFERENCES `sys_light_approval_instance` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci COMMENT='轻审批抄送知会记录表';

-- ============================================================================
-- 七、数据字典初始化 SQL 草案（对齐 cosl-oc-sys sys_dict_type / sys_dict_detail）
-- 说明：供前端 useDictionary / CDictText 与下拉筛选复用；ID 采用预留号段 910000000000xxx，实施时可按客户规范调整。
-- ============================================================================
INSERT INTO `sys_dict_type` (`id`, `code`, `name`, `seq`, `create_by`, `create_date`) VALUES
  (910000000000001, 'owp_score_sheet_conclusion_mode', 'OWP-评分表个人结论方案', 1, 1, CURRENT_TIMESTAMP),
  (910000000000002, 'owp_template_version_state',      'OWP-评分表与规则版本状态', 2, 1, CURRENT_TIMESTAMP),
  (910000000000003, 'owp_review_round_state',          'OWP-评审轮次状态', 3, 1, CURRENT_TIMESTAMP),
  (910000000000004, 'owp_review_conclusion',           'OWP-评审结论', 4, 1, CURRENT_TIMESTAMP),
  (910000000000005, 'owp_meeting_type',                'OWP-会议类型', 5, 1, CURRENT_TIMESTAMP),
  (910000000000006, 'owp_meeting_state',               'OWP-会议状态', 6, 1, CURRENT_TIMESTAMP),
  (910000000000007, 'owp_meeting_checkin_state',       'OWP-会议签到窗口状态', 7, 1, CURRENT_TIMESTAMP),
  (910000000000008, 'owp_signature_state',             'OWP-电子签署状态', 8, 1, CURRENT_TIMESTAMP),
  (910000000000009, 'owp_archive_state',               'OWP-签后归档状态', 9, 1, CURRENT_TIMESTAMP),
  (910000000000010, 'owp_sign_auth_state',             'OWP-实名认证状态', 10, 1, CURRENT_TIMESTAMP),
  (910000000000011, 'owp_light_approval_category',     'OWP-轻审批模板分类', 11, 1, CURRENT_TIMESTAMP),
  (910000000000012, 'owp_light_approval_tpl_state',    'OWP-轻审批模板状态', 12, 1, CURRENT_TIMESTAMP),
  (910000000000013, 'owp_light_approval_inst_state',   'OWP-轻审批单状态', 13, 1, CURRENT_TIMESTAMP),
  (910000000000014, 'owp_light_approval_task_action',  'OWP-轻审批任务动作', 14, 1, CURRENT_TIMESTAMP),
  (910000000000015, 'owp_meeting_topic_state',         'OWP-普通会议主题状态', 15, 1, CURRENT_TIMESTAMP);

INSERT INTO `sys_dict_detail` (`id`, `type_id`, `code`, `name`, `seq`, `create_by`, `create_date`) VALUES
  -- 1. 评分表个人结论方案
  (910000000001001, 910000000000001, 1, '通过/不通过', 1, 1, CURRENT_TIMESTAMP),
  (910000000001002, 910000000000001, 2, '通过/不通过/暂缓', 2, 1, CURRENT_TIMESTAMP),
  -- 2. 版本状态
  (910000000002001, 910000000000002, 1, '草稿', 1, 1, CURRENT_TIMESTAMP),
  (910000000002002, 910000000000002, 2, '已发布', 2, 1, CURRENT_TIMESTAMP),
  (910000000002003, 910000000000002, 3, '已停用', 3, 1, CURRENT_TIMESTAMP),
  (910000000002004, 910000000000002, 4, '历史版本', 4, 1, CURRENT_TIMESTAMP),
  -- 3. 评审轮次状态（对齐 sys_review_round.state 1..5）
  (910000000003001, 910000000000003, 1, '准备中', 1, 1, CURRENT_TIMESTAMP),
  (910000000003002, 910000000000003, 2, '评分中', 2, 1, CURRENT_TIMESTAMP),
  (910000000003003, 910000000000003, 3, '更正待处理', 3, 1, CURRENT_TIMESTAMP),
  (910000000003004, 910000000000003, 4, '已出结论', 4, 1, CURRENT_TIMESTAMP),
  (910000000003005, 910000000000003, 5, '已取消', 5, 1, CURRENT_TIMESTAMP),
  -- 4. 评审结论
  (910000000004001, 910000000000004, 1, '通过', 1, 1, CURRENT_TIMESTAMP),
  (910000000004002, 910000000000004, 2, '不通过', 2, 1, CURRENT_TIMESTAMP),
  (910000000004003, 910000000000004, 3, '暂缓', 3, 1, CURRENT_TIMESTAMP),
  -- 5. 会议类型
  (910000000005001, 910000000000005, 1, '普通会', 1, 1, CURRENT_TIMESTAMP),
  (910000000005002, 910000000000005, 2, '阶段会', 2, 1, CURRENT_TIMESTAMP),
  (910000000005003, 910000000000005, 3, '评审会', 3, 1, CURRENT_TIMESTAMP),
  -- 6. 会议状态
  (910000000006001, 910000000000006, 1, '待开始', 1, 1, CURRENT_TIMESTAMP),
  (910000000006002, 910000000000006, 2, '进行中', 2, 1, CURRENT_TIMESTAMP),
  (910000000006003, 910000000000006, 3, '已结束', 3, 1, CURRENT_TIMESTAMP),
  (910000000006004, 910000000000006, 4, '已取消', 4, 1, CURRENT_TIMESTAMP),
  -- 7. 会议签到窗口状态
  (910000000007001, 910000000000007, 1, '未开启', 1, 1, CURRENT_TIMESTAMP),
  (910000000007002, 910000000000007, 2, '签到中', 2, 1, CURRENT_TIMESTAMP),
  (910000000007003, 910000000000007, 3, '已结束', 3, 1, CURRENT_TIMESTAMP),
  -- 8. 电子签署状态
  (910000000008001, 910000000000008, 1, '处理中', 1, 1, CURRENT_TIMESTAMP),
  (910000000008002, 910000000000008, 2, '结果待确认', 2, 1, CURRENT_TIMESTAMP),
  (910000000008003, 910000000000008, 3, '签署失败', 3, 1, CURRENT_TIMESTAMP),
  (910000000008004, 910000000000008, 4, '已核验签署', 4, 1, CURRENT_TIMESTAMP),
  (910000000008005, 910000000000008, 5, '已失效', 5, 1, CURRENT_TIMESTAMP),
  -- 9. 签后归档状态
  (910000000009001, 910000000000009, 1, '待归档', 1, 1, CURRENT_TIMESTAMP),
  (910000000009002, 910000000000009, 2, '归档中', 2, 1, CURRENT_TIMESTAMP),
  (910000000009003, 910000000000009, 3, '待运维补归档', 3, 1, CURRENT_TIMESTAMP),
  (910000000009004, 910000000000009, 4, '已归档', 4, 1, CURRENT_TIMESTAMP),
  (910000000009005, 910000000000009, 5, '已失效', 5, 1, CURRENT_TIMESTAMP),
  -- 10. 实名认证状态（对齐 sys_sign_auth_record.auth_state & OpenAPI 1..5）
  (910000000010001, 910000000000010, 1, '待认证', 1, 1, CURRENT_TIMESTAMP),
  (910000000010002, 910000000000010, 2, '认证中', 2, 1, CURRENT_TIMESTAMP),
  (910000000010003, 910000000000010, 3, '认证通过', 3, 1, CURRENT_TIMESTAMP),
  (910000000010004, 910000000000010, 4, '认证不通过', 4, 1, CURRENT_TIMESTAMP),
  (910000000010005, 910000000000010, 5, '链接或证书已过期', 5, 1, CURRENT_TIMESTAMP),
  -- 11. 轻审批模板分类
  (910000000011001, 910000000000011, 1, '物资与采购', 1, 1, CURRENT_TIMESTAMP),
  (910000000011002, 910000000000011, 2, '行政与用印', 2, 1, CURRENT_TIMESTAMP),
  (910000000011003, 910000000000011, 3, '费用与差旅', 3, 1, CURRENT_TIMESTAMP),
  (910000000011004, 910000000000011, 4, '综合请示', 4, 1, CURRENT_TIMESTAMP),
  -- 12. 轻审批模板状态
  (910000000012001, 910000000000012, 1, '草稿', 1, 1, CURRENT_TIMESTAMP),
  (910000000012002, 910000000000012, 2, '已发布', 2, 1, CURRENT_TIMESTAMP),
  (910000000012003, 910000000000012, 3, '已停用', 3, 1, CURRENT_TIMESTAMP),
  -- 13. 轻审批单状态
  (910000000013001, 910000000000013, 1, '审批中', 1, 1, CURRENT_TIMESTAMP),
  (910000000013002, 910000000000013, 2, '已通过', 2, 1, CURRENT_TIMESTAMP),
  (910000000013003, 910000000000013, 3, '已驳回', 3, 1, CURRENT_TIMESTAMP),
  (910000000013004, 910000000000013, 4, '已撤回', 4, 1, CURRENT_TIMESTAMP),
  -- 14. 轻审批任务动作
  (910000000014001, 910000000000014, 1, '待审批', 1, 1, CURRENT_TIMESTAMP),
  (910000000014002, 910000000000014, 2, '已同意', 2, 1, CURRENT_TIMESTAMP),
  (910000000014003, 910000000000014, 3, '已驳回', 3, 1, CURRENT_TIMESTAMP),
  (910000000014004, 910000000000014, 4, '已取消', 4, 1, CURRENT_TIMESTAMP),
  -- 15. 普通会议主题状态（对齐 sys_meeting_topic.state 1..3）
  (910000000015001, 910000000000015, 1, '进行中', 1, 1, CURRENT_TIMESTAMP),
  (910000000015002, 910000000000015, 2, '已结束', 2, 1, CURRENT_TIMESTAMP),
  (910000000015003, 910000000000015, 3, '已取消', 3, 1, CURRENT_TIMESTAMP);

-- ============================================================================
-- 八、回滚脚本（按外键依赖严格逆序排列；默认注释保护，仅在回滚变更时取消注释执行）
-- ============================================================================
/*
USE `cosl_oc_sys`;
SET FOREIGN_KEY_CHECKS = 0;

DELETE FROM `sys_dict_detail` WHERE `type_id` BETWEEN 910000000000001 AND 910000000000015;
DELETE FROM `sys_dict_type`   WHERE `id`      BETWEEN 910000000000001 AND 910000000000015;

DROP TABLE IF EXISTS `sys_light_approval_cc_record`;
DROP TABLE IF EXISTS `sys_light_approval_task_record`;
DROP TABLE IF EXISTS `sys_light_approval_instance`;
DROP TABLE IF EXISTS `sys_light_approval_template_ver`;
DROP TABLE IF EXISTS `sys_light_approval_template`;

DROP TABLE IF EXISTS `sys_owp_idempotency_record`;
DROP TABLE IF EXISTS `sys_owp_notification_record`;
DROP TABLE IF EXISTS `sys_sign_auth_record`;
DROP TABLE IF EXISTS `sys_sign_archive`;
DROP TABLE IF EXISTS `sys_sign_archive_job`;
DROP TABLE IF EXISTS `sys_sign_attempt`;
DROP TABLE IF EXISTS `sys_review_result`;
DROP TABLE IF EXISTS `sys_review_correction`;
DROP TABLE IF EXISTS `sys_review_score_file`;
DROP TABLE IF EXISTS `sys_review_score_item_rel`;
DROP TABLE IF EXISTS `sys_review_score_submission`;
DROP TABLE IF EXISTS `sys_review_score_draft`;
DROP TABLE IF EXISTS `sys_review_work_task`;
DROP TABLE IF EXISTS `sys_meeting_minutes`;
DROP TABLE IF EXISTS `sys_meeting_minutes_job`;
DROP TABLE IF EXISTS `sys_meeting_content`;
DROP TABLE IF EXISTS `sys_meeting_checkin_push_log`;
DROP TABLE IF EXISTS `sys_meeting_attendance`;
DROP TABLE IF EXISTS `sys_meeting_attendee_rel`;
DROP TABLE IF EXISTS `sys_meeting`;
DROP TABLE IF EXISTS `sys_meeting_topic`;
DROP TABLE IF EXISTS `sys_review_material_rel`;
DROP TABLE IF EXISTS `sys_review_invitee_rel`;
DROP TABLE IF EXISTS `sys_review_round`;
DROP TABLE IF EXISTS `sys_review_active`;
DROP TABLE IF EXISTS `sys_review_rule_version`;
DROP TABLE IF EXISTS `sys_review_rule`;
DROP TABLE IF EXISTS `sys_score_sheet_item`;
DROP TABLE IF EXISTS `sys_score_sheet_version`;
DROP TABLE IF EXISTS `sys_score_sheet`;

SET FOREIGN_KEY_CHECKS = 1;
*/
