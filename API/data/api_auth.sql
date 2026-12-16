# Host: localhost  (Version: 5.5.53)
# Date: 2026-05-25 10:57:29
# Generator: MySQL-Front 5.3  (Build 4.234)

/*!40101 SET NAMES utf8 */;

#
# Structure for table "api_auth"
#

CREATE TABLE `api_auth` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备编号',
  `api_key` varchar(64) NOT NULL DEFAULT '' COMMENT 'API Token',
  `power` text COMMENT '权限分配JSON',
  `start_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '生效开始时间',
  `end_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '失效结束时间',
  `status` tinyint(4) NOT NULL DEFAULT '0' COMMENT '状态: 0待启用/1启用中/2已过期/3已禁用',
  `created_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '创建时间',
  `ip_whitelist` text COMMENT 'IP白名单',
  `api_name` varchar(50) DEFAULT NULL COMMENT '接口名称',
  PRIMARY KEY (`id`,`device_sn`),
  UNIQUE KEY `uk_token` (`api_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='API Token管理表';
