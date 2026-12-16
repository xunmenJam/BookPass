-- 车辆通行记录表（vehicle_access_logs）：车辆放行单核验/登记通行流水
-- 放行/拒绝均留痕；verify_result 1=拒绝 2=放行（位移约定：反面在前）
-- order_type 1=来访车辆 2=员工车辆 0=登记时单号不存在
CREATE TABLE IF NOT EXISTS `vehicle_access_logs` (
  `id` BIGINT(20) NOT NULL AUTO_INCREMENT,
  `order_no` VARCHAR(32) NOT NULL DEFAULT '' COMMENT '车辆放行单号(VP开头,空=单号不存在)',
  `order_type` TINYINT(4) NOT NULL DEFAULT '1' COMMENT '1来访车辆 2员工车辆 0=单不存在',
  `plate_no` VARCHAR(16) NOT NULL DEFAULT '' COMMENT '车牌快照',
  `vehicle_type` VARCHAR(32) NOT NULL DEFAULT '' COMMENT '车型快照',
  `vehicle_color` VARCHAR(16) NOT NULL DEFAULT '' COMMENT '颜色快照',
  `driver_name` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '驾驶人快照',
  `driver_phone` VARCHAR(32) NOT NULL DEFAULT '' COMMENT '驾驶人电话快照',
  `companion_count` TINYINT(3) UNSIGNED NOT NULL DEFAULT '0' COMMENT '随车人数快照',
  `region_id` BIGINT(20) NOT NULL DEFAULT '0',
  `region_name` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '来访区域快照',
  `direction` TINYINT(4) NOT NULL DEFAULT '1' COMMENT '通行方向 1进场 2离场',
  `pass_ts` INT(10) UNSIGNED NOT NULL DEFAULT '0' COMMENT '通行时间戳',
  `verify_result` TINYINT(4) NOT NULL DEFAULT '2' COMMENT '核验结果 1拒绝 2放行',
  `device_sn` VARCHAR(32) NOT NULL DEFAULT '' COMMENT '设备序列号(可空)',
  `remark` VARCHAR(255) NOT NULL DEFAULT '' COMMENT '备注(拒绝原因)',
  `created_ts` INT(10) UNSIGNED NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `idx_order_no` (`order_no`),
  KEY `idx_plate_no` (`plate_no`),
  KEY `idx_pass_ts` (`pass_ts`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='车辆通行记录表';
