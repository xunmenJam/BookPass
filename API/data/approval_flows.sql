-- 审批流程定义表（只追加：每行一个版本，最新 = 当前生效）
CREATE TABLE IF NOT EXISTS approval_flows (
  id int(11) NOT NULL AUTO_INCREMENT,
  version int(11) NOT NULL DEFAULT 1 COMMENT '版本号（递增）',
  flow_json mediumtext NOT NULL COMMENT '流程定义 {nodes:[{id,type,position,data}],edges:[{id,source,target,data}]}',
  node_count tinyint(3) NOT NULL DEFAULT 0 COMMENT '节点总数（含开始结束）',
  remark varchar(255) NOT NULL DEFAULT '' COMMENT '备注',
  created_ts int(10) unsigned NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  KEY idx_version (version)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='审批流程定义版本表';

-- 审批单快照流程版本 + 当前节点（引擎推进用）
ALTER TABLE visitor_records
  ADD flow_version int(11) NOT NULL DEFAULT 0 COMMENT '创建时审批流程版本快照（0=未启用流程）',
  ADD current_node varchar(32) NOT NULL DEFAULT '' COMMENT '当前流程节点ID（start/end 或空）';
