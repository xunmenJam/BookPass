# Host: localhost  (Version: 5.5.53)
# Date: 2026-05-30 09:59:29
# Generator: MySQL-Front 5.3  (Build 4.234)

/*!40101 SET NAMES utf8 */;

#
# Structure for table "_config"
#

DROP TABLE IF EXISTS `_config`;
CREATE TABLE `_config` (
  `vkey` varchar(18) NOT NULL DEFAULT '',
  `vconfig` varchar(64) DEFAULT NULL,
  PRIMARY KEY (`vkey`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COMMENT='系统配置';

# Structure for table "_session"
#

DROP TABLE IF EXISTS `_session`;
CREATE TABLE `_session` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `token` varchar(32) DEFAULT NULL,
  `expired` int(11) DEFAULT '0',
  `carry` text COMMENT '携带数据',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=34 DEFAULT CHARSET=utf8 COMMENT='登陆TOKEN缓存';

# Structure for table "access_passes"
#

DROP TABLE IF EXISTS `access_passes`;
CREATE TABLE `access_passes` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备名，同步冲突处理',
  `pass_no` varchar(50) NOT NULL COMMENT '通行证编号(唯一，用于生成二维码内容)',
  `visitor_record_id` bigint(20) NOT NULL COMMENT '关联访客记录ID',
  `vehicle_appointment_id` bigint(20) DEFAULT NULL COMMENT '关联车辆预约ID(可选)',
  `pass_type` tinyint(4) DEFAULT '1' COMMENT '1-人行, 2-车行, 3-人车合一',
  `auth_type` varchar(20) DEFAULT 'QRCODE' COMMENT '授权类型：QRCODE, FACE, CARD, PIN',
  `valid_start_ts` int(10) unsigned NOT NULL COMMENT '有效期开始时间',
  `valid_end_ts` int(10) unsigned NOT NULL COMMENT '有效期结束时间',
  `max_usage` int(11) DEFAULT '1' COMMENT '允许进出次数：-1无限制, 1单次',
  `used_count` int(11) DEFAULT '0' COMMENT '已使用次数',
  `status` tinyint(4) DEFAULT '1' COMMENT '1-待生效, 2-生效中, 3-已失效, 4-已作废',
  `qr_code_path` varchar(255) DEFAULT NULL COMMENT '二维码图片路径',
  `created_ts` int(10) unsigned NOT NULL COMMENT '创建时间',
  PRIMARY KEY (`id`,`device_sn`),
  UNIQUE KEY `idx_pass_no` (`pass_no`),
  KEY `idx_visitor_record` (`visitor_record_id`),
  KEY `idx_vehicle_appointment` (`vehicle_appointment_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='进出通行证授权表';

#
# Data for table "access_passes"
#

#
# Structure for table "api_auth"
#

DROP TABLE IF EXISTS `api_auth`;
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

#
# Data for table "api_auth"
#

#
# Structure for table "attachments"
#

DROP TABLE IF EXISTS `attachments`;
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

#
# Data for table "attachments"
#

#
# Structure for table "backup_logs"
#

DROP TABLE IF EXISTS `backup_logs`;
CREATE TABLE `backup_logs` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `backup_name` varchar(100) DEFAULT NULL COMMENT '备份名称',
  `file_path` varchar(500) DEFAULT NULL COMMENT '保存位置',
  `backup_type` tinyint(4) DEFAULT NULL COMMENT '1-自动, 2-手动',
  `status` tinyint(3) DEFAULT '1' COMMENT '状态',
  `created_ts` int(10) unsigned NOT NULL COMMENT '备份时间戳',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='备份日志';

#
# Data for table "backup_logs"
#

#
# Structure for table "devices"
#

DROP TABLE IF EXISTS `devices`;
CREATE TABLE `devices` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备名，防止多设备同步冲突',
  `device_name` varchar(100) DEFAULT NULL COMMENT '设备名称',
  `device_type` varchar(20) DEFAULT '' COMMENT '设备类型',
  `serial_number` varchar(100) DEFAULT NULL COMMENT '序列号',
  `os_version` varchar(50) DEFAULT NULL COMMENT '系统版本',
  `status` tinyint(3) DEFAULT '0' COMMENT '当前状态',
  `last_heartbeat` int(10) unsigned DEFAULT '0' COMMENT '最后在线时间戳',
  `created_ts` int(11) unsigned NOT NULL DEFAULT '0' COMMENT '注册时间戳',
  PRIMARY KEY (`id`,`device_sn`),
  UNIQUE KEY `serial_number` (`serial_number`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COMMENT='设备';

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
  PRIMARY KEY (`id`,`device_sn`),
  KEY `idx_org` (`org_id`),
  KEY `idx_mobile` (`mobile`)
) ENGINE=InnoDB AUTO_INCREMENT=30 DEFAULT CHARSET=utf8mb4 COMMENT='员工数据表';

# Structure for table "events"
#

DROP TABLE IF EXISTS `events`;
CREATE TABLE `events` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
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
  PRIMARY KEY (`id`,`device_sn`),
  KEY `idx_pass_id` (`pass_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='事件流水记录，通行事件，系统事件，预约事件等等';

#
# Data for table "events"
#

#
# Structure for table "item_distribution"
#

DROP TABLE IF EXISTS `item_distribution`;
CREATE TABLE `item_distribution` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备名，防止多设备同步冲突',
  `visitor_record_id` bigint(20) NOT NULL DEFAULT '0' COMMENT '访客记录ID',
  `item_name` varchar(100) NOT NULL DEFAULT '' COMMENT '物品名称',
  `item_sn` varchar(100) DEFAULT NULL COMMENT '物品编号',
  `distribute_ts` int(11) DEFAULT '0' COMMENT '派发时间戳',
  `return_ts` int(11) DEFAULT '0' COMMENT '归还时间戳',
  `status` tinyint(4) DEFAULT '1' COMMENT '1-领用中, 2-已归还',
  `driver_name` varchar(50) DEFAULT '本人' COMMENT '领用人名称',
  `driver_phone` varchar(20) DEFAULT NULL COMMENT '领用人电话',
  `operator_id` bigint(20) DEFAULT NULL COMMENT '操作员ID',
  `created_ts` int(10) unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`,`device_sn`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COMMENT='物品派发记录';

# Structure for table "items"
#

DROP TABLE IF EXISTS `items`;
CREATE TABLE `items` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备名，防止多设备同步冲突',
  `name` varchar(255) NOT NULL DEFAULT '' COMMENT '物品名',
  `num` int(11) DEFAULT '0' COMMENT '0不限数量. 大与0为固定数量',
  `isuse` int(11) DEFAULT '0' COMMENT '已用数量',
  PRIMARY KEY (`id`,`device_sn`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COMMENT='物品列表';

#
# Data for table "items"
#

#
# Structure for table "langlib"
#

DROP TABLE IF EXISTS `langlib`;
CREATE TABLE `langlib` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备名，同步冲突处理',
  `vkey` varchar(64) NOT NULL DEFAULT '' COMMENT '调用Key (例如: welcome_msg, access_denied)',
  `lang_code` varchar(10) NOT NULL DEFAULT 'zh-CN' COMMENT '语言/国家代码 (如: zh-CN, en-US, vi-VN)',
  `vtext` text COMMENT '语言正文/翻译内容内容',
  `audio_path` varchar(128) DEFAULT NULL COMMENT '音频文件存放位置/URL',
  `version` varchar(12) DEFAULT '1.0' COMMENT '版本号，用于前端缓存更新',
  `status` tinyint(4) DEFAULT '1' COMMENT '1-启用, 0-禁用',
  `created_ts` int(10) unsigned NOT NULL COMMENT '创建时间',
  PRIMARY KEY (`id`,`device_sn`),
  UNIQUE KEY `idx_key_lang` (`vkey`,`lang_code`,`device_sn`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='多语言及音频资源库';

#
# Data for table "langlib"
#

#
# Structure for table "manage"
#

DROP TABLE IF EXISTS `manage`;
CREATE TABLE `manage` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备名，防止多设备同步冲突',
  `loginid` varchar(255) DEFAULT NULL COMMENT '帐户',
  `loginpass` varchar(255) DEFAULT NULL COMMENT '登陆密码',
  `rem` text COMMENT '备注',
  `permission` varchar(255) DEFAULT NULL COMMENT '权限',
  PRIMARY KEY (`id`,`device_sn`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 ROW_FORMAT=COMPACT COMMENT='用户表';

# Structure for table "notification_queue"
#

DROP TABLE IF EXISTS `notification_queue`;
CREATE TABLE `notification_queue` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备名，防止多设备同步冲突',
  `receiver` varchar(100) DEFAULT NULL COMMENT '接收方',
  `content` text COMMENT '发送内容',
  `created_ts` int(10) unsigned NOT NULL COMMENT '创建时间戳',
  `employees` varchar(32) DEFAULT NULL COMMENT '员工ID',
  `devices` varchar(32) DEFAULT NULL COMMENT '设备ID',
  `visitor` varchar(32) DEFAULT NULL COMMENT '访客ID',
  `org` varchar(32) DEFAULT NULL COMMENT '部门ID',
  `vehicle` varchar(32) DEFAULT NULL COMMENT '车辆ID',
  PRIMARY KEY (`id`,`device_sn`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='消息缓冲池';

#
# Data for table "notification_queue"
#

#
# Structure for table "org_structure"
#

DROP TABLE IF EXISTS `org_structure`;
CREATE TABLE `org_structure` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备名，防止多设备同步冲突',
  `parent_id` bigint(20) NOT NULL DEFAULT '0' COMMENT '上级ID',
  `org_type` varchar(20) DEFAULT 'DEPT' COMMENT '类型：COMPANY, DEPT, GROUP, AREA',
  `org_name` varchar(100) NOT NULL COMMENT '机构名称',
  `org_code` varchar(50) DEFAULT NULL COMMENT '机构编码',
  `location` varchar(255) DEFAULT NULL COMMENT '位置',
  `description` text COMMENT '简介',
  `contact_person` varchar(50) DEFAULT NULL COMMENT '联系人',
  `contact_phone` varchar(20) DEFAULT NULL COMMENT '联系电话',
  `address` varchar(255) DEFAULT NULL COMMENT '地址',
  `longitude` decimal(10,7) DEFAULT NULL COMMENT '经度',
  `latitude` decimal(10,7) DEFAULT NULL COMMENT '纬度',
  `sort_order` int(11) DEFAULT '0' COMMENT '排序',
  `created_ts` int(10) unsigned NOT NULL COMMENT '创建时间戳',
  PRIMARY KEY (`id`,`device_sn`),
  KEY `idx_parent` (`parent_id`),
  KEY `org_code` (`org_code`)
) ENGINE=InnoDB AUTO_INCREMENT=16 DEFAULT CHARSET=utf8mb4 COMMENT='组织架构表';

# Structure for table "users"
#

DROP TABLE IF EXISTS `users`;
CREATE TABLE `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备名，防止多设备同步冲突',
  `name` varchar(32) DEFAULT NULL COMMENT '登陆名',
  `password` varchar(32) DEFAULT NULL COMMENT '登陆密码',
  `mobile` varchar(20) DEFAULT NULL COMMENT '手机号',
  `wx_openid` varchar(128) DEFAULT NULL COMMENT '微信ID',
  `nickname` varchar(18) DEFAULT NULL COMMENT '昵称',
  `login_count` int(11) DEFAULT '0' COMMENT '登录次数',
  `last_login_ip` varchar(45) DEFAULT NULL COMMENT '最后登录IP',
  `last_login_ts` int(10) unsigned DEFAULT '0' COMMENT '最后登录时间戳',
  `cache` text COMMENT '缓存',
  PRIMARY KEY (`id`,`device_sn`),
  KEY `mobile` (`mobile`),
  KEY `wx_openid` (`wx_openid`),
  KEY `name` (`name`)
) ENGINE=MyISAM AUTO_INCREMENT=3 DEFAULT CHARSET=utf8 COMMENT='用户';

# Structure for table "vehicle_appointments"
#

DROP TABLE IF EXISTS `vehicle_appointments`;
CREATE TABLE `vehicle_appointments` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备名，防止多设备同步冲突',
  `plate_number` varchar(20) NOT NULL DEFAULT '' COMMENT '车牌号',
  `driver_name` varchar(50) DEFAULT '本人' COMMENT '司机名称',
  `driver_phone` varchar(20) DEFAULT NULL COMMENT '司机电话',
  `entry_ts` int(11) DEFAULT '0' COMMENT '预计入场时间戳',
  `exit_ts` int(11) DEFAULT '0' COMMENT '预计离场时间戳',
  `status` tinyint(3) DEFAULT '0' COMMENT '状态',
  `visitor_record_id` bigint(20) NOT NULL DEFAULT '0' COMMENT '访客记录ID',
  `created_ts` int(10) unsigned NOT NULL DEFAULT '0',
  `user_id` int(11) unsigned DEFAULT '0' COMMENT '用户id',
  `region_id` int(11) DEFAULT '0' COMMENT '被访区域',
  `host_emp_id` bigint(20) DEFAULT '0' COMMENT '被访人ID',
  PRIMARY KEY (`id`,`device_sn`),
  KEY `idx_plate` (`plate_number`),
  KEY `visitor_record_id` (`visitor_record_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COMMENT='车辆来访';

# Structure for table "visitor_records"
#

DROP TABLE IF EXISTS `visitor_records`;
CREATE TABLE `visitor_records` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备名，防止多设备同步冲突',
  `visitor_name` varchar(50) NOT NULL DEFAULT '' COMMENT '访客名',
  `visitor_phone` varchar(20) NOT NULL DEFAULT '' COMMENT '访客电话',
  `visitor_type` char(16) DEFAULT '一般事务' COMMENT '访客类型',
  `host_emp_id` bigint(20) DEFAULT NULL COMMENT '被访人ID',
  `visit_reason` varchar(255) DEFAULT NULL COMMENT '来访事由',
  `resv_visit_ts` int(11) unsigned DEFAULT '0' COMMENT '预约到访时间戳',
  `resv_depart_ts` int(11) unsigned DEFAULT '0' COMMENT '预约离场时间戳',
  `entry_ts` int(10) unsigned DEFAULT '0' COMMENT '实际入场时间戳',
  `exit_ts` int(10) unsigned DEFAULT '0' COMMENT '实际离场时间戳',
  `source` tinyint(4) DEFAULT NULL COMMENT '1-自主预约, 2-员工邀约',
  `status` tinyint(4) DEFAULT '0' COMMENT '0-待审批, 1-已预约, 2-已进场, 3-已离场',
  `form_data` text COMMENT '动态表单数据',
  `created_ts` int(10) unsigned NOT NULL COMMENT '记录创建时间戳',
  `index` int(11) DEFAULT '0' COMMENT '0=来访人、ID=随访人',
  `region_id` int(11) DEFAULT '0' COMMENT '被访区域',
  `user_id` int(11) unsigned DEFAULT '0' COMMENT '用户id',
  PRIMARY KEY (`id`,`device_sn`),
  KEY `idx_phone` (`visitor_phone`),
  KEY `idx_host` (`host_emp_id`)
) ENGINE=InnoDB AUTO_INCREMENT=102 DEFAULT CHARSET=utf8mb4 COMMENT='访客记录表';

# Structure for table "visitor_region"
#

DROP TABLE IF EXISTS `visitor_region`;
CREATE TABLE `visitor_region` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备名，防止多设备同步冲突',
  `region_name` varchar(50) NOT NULL DEFAULT '' COMMENT '类型名称',
  `need_audit` tinyint(3) DEFAULT '1' COMMENT '是否需要审核 0=不需要/1=需要',
  `custom_fields` text COMMENT '自定义表单JSON',
  `created_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '创建时间',
  `region_code` varchar(16) DEFAULT NULL COMMENT '来访区域编码',
  `description` text COMMENT '区域简介说明',
  `sort_order` tinyint(3) DEFAULT '0' COMMENT '排序',
  `icon` varchar(255) DEFAULT NULL COMMENT '图标',
  `position` varchar(128) DEFAULT NULL COMMENT '导航坐标',
  PRIMARY KEY (`id`,`device_sn`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COMMENT='访客类型';

# Structure for table "v_visitor_records"
#

DROP VIEW IF EXISTS `v_visitor_records`;
CREATE VIEW `v_visitor_records` AS 
  select `visitor_records`.`id` AS `id`,`visitor_records`.`device_sn` AS `device_sn`,`visitor_records`.`visitor_name` AS `visitor_name`,`visitor_records`.`visitor_phone` AS `visitor_phone`,`visitor_records`.`visitor_type` AS `visitor_type`,`visitor_records`.`host_emp_id` AS `host_emp_id`,`visitor_records`.`visit_reason` AS `visit_reason`,`visitor_records`.`resv_visit_ts` AS `resv_visit_ts`,`visitor_records`.`resv_depart_ts` AS `resv_depart_ts`,`visitor_records`.`entry_ts` AS `entry_ts`,`visitor_records`.`exit_ts` AS `exit_ts`,`visitor_records`.`source` AS `source`,`visitor_records`.`status` AS `status`,`visitor_records`.`form_data` AS `form_data`,`visitor_records`.`created_ts` AS `created_ts`,`visitor_records`.`index` AS `index`,`visitor_records`.`region_id` AS `region_id`,`visitor_records`.`user_id` AS `user_id`,`visitor_region`.`region_name` AS `region_name`,`visitor_region`.`region_code` AS `region_code`,`employees`.`name` AS `name`,`employees`.`mobile` AS `mobile`,`employees`.`gender` AS `gender`,`org_structure`.`org_name` AS `org_name`,`org_structure`.`org_code` AS `org_code`,`employees`.`org_id` AS `org_id`,`visitor_region`.`custom_fields` AS `custom_fields`,`users`.`name` AS `user_name` from ((((`visitor_records` join `visitor_region` on((`visitor_records`.`region_id` = `visitor_region`.`id`))) join `employees` on((`visitor_records`.`host_emp_id` = `employees`.`id`))) join `org_structure` on((`employees`.`org_id` = `org_structure`.`id`))) join `users` on((`visitor_records`.`user_id` = `users`.`id`)));
