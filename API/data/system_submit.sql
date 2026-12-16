# Host: localhost  (Version: 5.5.53)
# Date: 2026-06-11
# Generator: MySQL-Front 5.3  (Build 4.234)

/*!40101 SET NAMES utf8 */;

#
# Structure for table "system_submit"
#

DROP TABLE IF EXISTS `system_submit`;
CREATE TABLE `system_submit` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `target` varchar(255) NOT NULL DEFAULT '' COMMENT '目标URL',
  `event_ids` text NOT NULL COMMENT '订阅事件ID列表，多个以逗号分隔',
  `enabled` tinyint(1) NOT NULL DEFAULT '0' COMMENT '启用状态：0禁用，1启用',
  `remark` text COMMENT '备注说明',
  `secret` varchar(64) NOT NULL DEFAULT '' COMMENT '签名密钥',
  `created_ts` int(11) unsigned NOT NULL DEFAULT '0' COMMENT '创建时间',
  PRIMARY KEY (`id`),
  KEY `idx_enabled` (`enabled`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='系统事件订阅投递配置表，将事件投递到目标URL';
