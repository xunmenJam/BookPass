# Host: localhost  (Version: 5.5.53)
# Date: 2026-06-20
# Generator: MySQL-Front 5.3  (Build 4.234)

/*!40101 SET NAMES utf8 */;

#
# Structure for table "roles"
#

DROP TABLE IF EXISTS `roles`;
CREATE TABLE `roles` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL COMMENT '角色名称',
  `description` varchar(255) DEFAULT NULL COMMENT '角色描述',
  `power` varchar(255) DEFAULT '0' COMMENT '权限JSON',
  `sort` int(11) DEFAULT '0' COMMENT '排序（从小到大）',
  `status` tinyint(4) DEFAULT '1' COMMENT '状态 1-启用, 0-禁用',
  `created_ts` int(10) unsigned NOT NULL COMMENT '创建时间戳',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COMMENT='角色表';

#
# Data for table "roles"
#

INSERT INTO `roles` VALUES
(1, '超级管理员', '系统最高权限，所有操作不受限制', '', 40, 1, 1781945548),
(2, '普通员工', '基础权限，日常办公操作', '', 10, 1, 1781945548),
(3, '审核员', '拥有审核相关操作权限', '', 20, 1, 1781945548),
(4, '部门管理员', '管理本部门人员与数据', '', 30, 1, 1781945548);
