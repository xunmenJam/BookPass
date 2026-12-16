-- 车辆放行单表
-- 与 release_orders（人员放行单）对齐：order_no 唯一、快照字段、status 位移枚举（1=停用 2=有效）、
-- 有效期动态判断不落库过期状态。
-- 随车人员双列设计：
--   companion_pass_ids 关联人员放行单（JSON数组，元素为 release_orders.id）——走审批的随车人员
--   companion_json     免关联直接记录（JSON数组 [{name,phone,id_card}]）——无需审批的随车人员
-- 是否要求随车人员必须走审批：后续在系统设置中增加开关，此处仅预留两列。
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS vehicle_release_orders (
  id BIGINT NOT NULL AUTO_INCREMENT,
  order_no VARCHAR(32) NOT NULL COMMENT '车辆放行单号 VP+ymd+随机4位',
  order_type TINYINT NOT NULL DEFAULT 1 COMMENT '类型 1=来访车辆 2=员工车辆',
  plate_no VARCHAR(16) NOT NULL DEFAULT '' COMMENT '车牌号',
  vehicle_type VARCHAR(20) NOT NULL DEFAULT '' COMMENT '车型(轿车/货车/面包车等)',
  vehicle_color VARCHAR(16) NOT NULL DEFAULT '' COMMENT '车辆颜色',
  visitor_record_id BIGINT NOT NULL DEFAULT 0 COMMENT '关联审批单ID(来访车辆随审批自动生成,0=无)',
  emp_id BIGINT NOT NULL DEFAULT 0 COMMENT '关联员工users.id(员工车辆)',
  driver_name VARCHAR(64) NOT NULL DEFAULT '' COMMENT '驾驶人姓名快照',
  driver_phone VARCHAR(32) NOT NULL DEFAULT '' COMMENT '驾驶人电话快照',
  companion_pass_ids TEXT COMMENT '随车人员-关联人员放行单JSON数组[release_orders.id]',
  companion_json TEXT COMMENT '随车人员-免关联直接记录JSON数组[{name,phone,id_card}]',
  region_id BIGINT NOT NULL DEFAULT 0 COMMENT '来访区域ID快照',
  region_name VARCHAR(64) NOT NULL DEFAULT '' COMMENT '来访区域名称快照',
  valid_start_ts INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '有效期起(时间戳)',
  valid_end_ts INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '有效期止(时间戳)',
  status TINYINT NOT NULL DEFAULT 2 COMMENT '状态 1=停用 2=有效(过期为动态判断不落库)',
  remark VARCHAR(255) NOT NULL DEFAULT '',
  created_ts INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY idx_order_no (order_no),
  KEY idx_plate_no (plate_no),
  KEY idx_order_type (order_type),
  KEY idx_visitor_record (visitor_record_id),
  KEY idx_emp (emp_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='车辆放行单';
