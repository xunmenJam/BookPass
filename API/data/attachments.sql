# Host: localhost  (Version: 5.5.53)
# Date: 2026-05-25 17:52:35
# Generator: MySQL-Front 5.3  (Build 4.234)

/*!40101 SET NAMES utf8 */;

#
# Structure for table "attachments"
#

CREATE TABLE `attachments` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备编号',
  `type` varchar(50) NOT NULL DEFAULT '' COMMENT '附件类型',
  `relate_id` bigint(20) NOT NULL DEFAULT '0' COMMENT '关联ID',
  `content` text COMMENT '附件正文（字符串或URL）',
  `sort` int(11) NOT NULL DEFAULT '0' COMMENT '排序值',
  `created_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '创建时间',
  `description` varchar(64) DEFAULT '' COMMENT '说明',
  PRIMARY KEY (`id`,`device_sn`),
  KEY `idx_relate` (`relate_id`),
  KEY `idx_type` (`type`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='附件管理表';
