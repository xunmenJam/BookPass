# Host: localhost  (Version: 5.5.53)
# Date: 2026-06-11 01:03:09
# Generator: MySQL-Front 5.3  (Build 4.234)

/*!40101 SET NAMES utf8 */;

#
# Structure for table "_data_pool"
#

DROP TABLE IF EXISTS `_data_pool`;
CREATE TABLE `_data_pool` (
  `key` varchar(255) NOT NULL DEFAULT '' COMMENT 'key',
  `val` varchar(255) DEFAULT NULL COMMENT '值',
  `typ` tinyint(1) DEFAULT '0' COMMENT '数据类型：1=sms,2=二维码',
  `uid` int(11) DEFAULT '0' COMMENT '关联用户',
  `eid` int(11) DEFAULT '0' COMMENT '关联员工',
  `expired` int(11) DEFAULT '0' COMMENT '过期时间',
  PRIMARY KEY (`key`),
  KEY `uid` (`uid`),
  KEY `eid` (`eid`),
  KEY `typ` (`typ`),
  KEY `expired` (`expired`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8 COMMENT='数据池';
