# 后端开发设计文档
## 1. 基础信息
- 设计时间：2026-3-31 14:34:41
- 设计人：王超杰
- 需求描述：作业试验业务：施工实验委托单、施工实验单、施工任务清单增加驳回功能
- 评定时间：2026-3-31 14:34:46

## 2. 接口设计

:::tip[]
可直接截图apifox文档
:::

![image.png](https://api.apifox.com/api/v1/projects/7551544/resources/637538/image-preview)
### 作业实验任务单分页(原接口改动)
:::tip[]
针对改动字段进行说明
:::
- 作业实验任务单添加数据状态字段xxx

### 驳回记录信息查询(新接口)
:::tip[]
截图示意下在apifox哪里
:::
假装是截图

### 数据状态修改(新接口)
:::tip[]
截图示意下在apifox哪里
:::
假装是截图

## 3. 数据库设计
```sql
-- 写上所有数据库要调整的语句，表/数据/索引 变更，加好备注
USE cosl_oc_lims;

-- 1) 作业实验任务单表增加数据状态字段
ALTER TABLE lims_operation_test_experiment_task
ADD COLUMN data_status INT NOT NULL DEFAULT 10 COMMENT '数据状态:10-UNSUBMITTED-未提交,20-SUBMITTED-已提交,30-APPROVED-已通过,40-REJECTED-已驳回,50-COMPLETED-已完成';


-- 2) 新建：作业实验任务单驳回记录表
CREATE TABLE lims_operation_test_experiment_task_reject_record (
    id BIGINT NOT NULL COMMENT '主键ID',
    commission_id BIGINT NOT NULL COMMENT '委托单ID',
    experiment_id BIGINT NOT NULL COMMENT '实验单ID',
    task_id BIGINT NOT NULL COMMENT '任务单ID',
    audit_time DATETIME NOT NULL COMMENT '审核时间',
    content VARCHAR(1000) DEFAULT NULL COMMENT '内容',
    operator_id BIGINT NOT NULL COMMENT '操作人',
    PRIMARY KEY (id),
    KEY idx_task_id (task_id)
) COMMENT='作业实验任务单驳回记录表';
```

## 4. 代码设计
### 承接方报告审核逻辑修改
#### 核心逻辑
- 承接方添加驳回操作，驳回时需要驳回选中的实验单，实验单状态返回到节点提交报告，未选中的报告状态不变
### 委托方报告审核逻辑修改
#### 核心逻辑
- 委托方添加驳回操作，驳回时将该委托单的流程返回承接方审核报告节点中去
- 委托方审核通过时，需要修改该委托单对应的子流程的状态修改为结束，任务单的数据状态修改为已完成

## 5. 流程设计
<Steps>
  <Step title="改前流程图">
    ![image.png](https://api.apifox.com/api/v1/projects/7551544/resources/637273/image-preview)

  </Step>
  <Step title="改后流程图">
      作业实验子流程中的报告审核操作删除，在子流程提交报告后，等待主流程委托方审核通过后子流程状态修改为结束
    ![image.png](https://api.apifox.com/api/v1/projects/7551544/resources/637284/image-preview)

  </Step>
</Steps>


## 6. 旧数据兼容性处理
### 6.1 表/索引/字段/变更处理
```sql
写个更新语句，把旧数据刷过来
```
### 6.2 流程变更处理
#### 旧流程数据如何处理
一顿描述
## 7. 疑问说明

:::warning[]
用于记录开发设计过程中仍存在的问题，有问题还要在评审时确认的问题
:::

1. 委托方和承接方的驳回信息是否记录到任务单驳回记录表中？是否需要在任务单查看驳回记录的时候需要能看到？
2. 任务单是否展示审核通过按钮，还是只展示驳回，提交报告默认没有驳回的就是通过？
3. 实验实施页面也需要添加任务单驳回、驳回记录查看等按钮吧
   1. 老数据兼容性问题待考虑详细，（1）由于流程图的修改原来的数据会不会影响导致无法继续进行（2）子流程中删除审核报告节点，主流程中添加审核报告节点，原来的数据在审核报告的节点会不会有问题