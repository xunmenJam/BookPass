# Host: localhost  (Version: 5.5.53)
# Date: 2026-06-09 14:51:52
# Generator: MySQL-Front 5.3  (Build 4.234)

/*!40101 SET NAMES utf8 */;

#
# Structure for table "events"
#

DROP TABLE IF EXISTS `events`;
CREATE TABLE `events` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `event_name` varchar(32) DEFAULT '未知事件' COMMENT '事件名',
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '产生记录的设备编号',
  `pass_id` bigint(20) NOT NULL COMMENT '关联通行证ID',
  `direction` tinyint(3) DEFAULT '0' COMMENT '0-未知事件,1-入场,2-出场,3-审批通过,4-审批不通过,5-超时进入,6-超时离开',
  `location` varchar(100) DEFAULT NULL COMMENT '位置信息',
  `capture_img` varchar(255) DEFAULT NULL COMMENT '照片图集',
  `mode` tinyint(3) DEFAULT '0' COMMENT '模式: 0系统，10员工，20预约，30车辆预约',
  `description` text COMMENT '事件说明',
  `created_ts` int(11) unsigned NOT NULL DEFAULT '0' COMMENT '事件发生时间',
  `visitor_id` int(11) NOT NULL DEFAULT '0' COMMENT '预约单ID',
  `vehicle_id` int(11) NOT NULL DEFAULT '0' COMMENT '车辆预约ID',
  `employee_id` int(11) DEFAULT '0' COMMENT '员工ID',
  `_data` text COMMENT '事件相关数据',
  `_reply` text COMMENT '回复数据',
  `submit` int(11) DEFAULT '0' COMMENT '0=不投递,1=等待投递,2=已投递,3=投递失败,4=已回收,5=归档结束',
  PRIMARY KEY (`id`,`device_sn`),
  KEY `idx_pass_id` (`pass_id`),
  KEY `event_name` (`event_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='事件流水记录，通行事件，系统事件，预约事件等等';
