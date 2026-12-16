# Host: localhost  (Version: 5.5.53)
# Date: 2026-06-08 17:50:08
# Generator: MySQL-Front 5.3  (Build 4.234)

/*!40101 SET NAMES utf8 */;

#
# Structure for table "employees"
#

DROP TABLE IF EXISTS `employees`;
CREATE TABLE `employees` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备名，防止多设备同步冲突',
  `org_id` bigint(20) NOT NULL COMMENT '所属组织ID',
  `emp_no` varchar(50) DEFAULT NULL COMMENT '工号',
  `name` varchar(50) NOT NULL COMMENT '姓名',
  `mobile` varchar(20) NOT NULL COMMENT '手机号',
  `id_card` varchar(50) DEFAULT NULL COMMENT '证件号',
  `gender` tinyint(4) DEFAULT '0' COMMENT '0-未知, 1-男, 2-女',
  `avatar` varchar(255) DEFAULT NULL COMMENT '头像路径',
  `auth_data` longtext COMMENT '特征值(人脸/指纹)',
  `status` tinyint(4) DEFAULT '0' COMMENT '0-待审核, 1-在职, 2-离职, 3-驳回',
  `audit_remark` varchar(255) DEFAULT NULL COMMENT '审核备注',
  `audit_ts` int(10) unsigned DEFAULT '0' COMMENT '审核时间戳',
  `created_ts` int(10) unsigned NOT NULL COMMENT '创建时间戳',
  `attribute` text COMMENT '扩展属性JSON字符串格式',
  `password` varchar(64) DEFAULT NULL COMMENT '员工登陆密码',
  `login_count` int(11) DEFAULT '0' COMMENT '登陆次数',
  `last_login_ts` varchar(16) DEFAULT NULL COMMENT '登陆时间',
  `last_login_ip` varchar(32) DEFAULT NULL COMMENT '登陆IP',
  PRIMARY KEY (`id`,`device_sn`),
  KEY `idx_org` (`org_id`),
  KEY `idx_mobile` (`mobile`)
) ENGINE=InnoDB AUTO_INCREMENT=30 DEFAULT CHARSET=utf8mb4 COMMENT='员工数据表';
