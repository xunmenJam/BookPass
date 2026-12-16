# Host: localhost  (Version: 5.5.53)
# Date: 2026-12-08 16:35:25
# Generator: MySQL-Front 5.3  (Build 4.234)

/*!40101 SET NAMES utf8 */;

#
# Structure for table "_config"
#

DROP TABLE IF EXISTS `_config`;
CREATE TABLE `_config` (
  `vkey` varchar(32) NOT NULL DEFAULT '',
  `vconfig` varchar(128) DEFAULT NULL,
  PRIMARY KEY (`vkey`)
) ENGINE=MyISAM DEFAULT CHARSET=utf8 COMMENT='系统配置';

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

# Structure for table "_session"
#

DROP TABLE IF EXISTS `_session`;
CREATE TABLE `_session` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `token` varchar(32) DEFAULT NULL,
  `expired` int(11) DEFAULT '0',
  `carry` text COMMENT '携带数据',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=338 DEFAULT CHARSET=utf8 COMMENT='登陆TOKEN缓存';

# Structure for table "access_logs"
#

DROP TABLE IF EXISTS `access_logs`;
CREATE TABLE `access_logs` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `order_no` varchar(32) NOT NULL DEFAULT '' COMMENT '???е??',
  `order_type` tinyint(4) NOT NULL DEFAULT '1' COMMENT '1?ÿ? 2Ա??(????)',
  `person_name` varchar(64) NOT NULL DEFAULT '',
  `person_phone` varchar(32) NOT NULL DEFAULT '',
  `region_id` bigint(20) NOT NULL DEFAULT '0',
  `region_name` varchar(64) NOT NULL DEFAULT '' COMMENT '?????????',
  `direction` tinyint(4) NOT NULL DEFAULT '1' COMMENT '???? 1???? 2?볡',
  `pass_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT 'ͨ??ʱ?',
  `verify_result` tinyint(4) NOT NULL DEFAULT '2' COMMENT '???????? 1?ܾ? 2???',
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT 'ͨ???豸(ѡ?',
  `remark` varchar(255) NOT NULL DEFAULT '',
  `created_ts` int(10) unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `idx_order_no` (`order_no`),
  KEY `idx_person` (`person_name`),
  KEY `idx_pass_ts` (`pass_ts`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COMMENT='ͨ?м?¼';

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
# Structure for table "approval_flows"
#

DROP TABLE IF EXISTS `approval_flows`;
CREATE TABLE `approval_flows` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `version` int(11) NOT NULL DEFAULT '1' COMMENT '版本号（递增）',
  `flow_json` mediumtext NOT NULL COMMENT '流程定义 {nodes:[{id,type,position,data}],edges:[{id,source,target,data}]}',
  `node_count` tinyint(3) NOT NULL DEFAULT '0' COMMENT '节点总数（含开始结束）',
  `remark` varchar(255) NOT NULL DEFAULT '' COMMENT '备注',
  `created_ts` int(10) unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `idx_version` (`version`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COMMENT='审批流程定义版本表';

# Structure for table "approval_logs"
#

DROP TABLE IF EXISTS `approval_logs`;
CREATE TABLE `approval_logs` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `visitor_record_id` bigint(20) NOT NULL DEFAULT '0' COMMENT '审批单ID',
  `auditor_id` int(11) NOT NULL DEFAULT '0' COMMENT '审批人ID(manage.id)',
  `result` tinyint(4) NOT NULL DEFAULT '0' COMMENT '审批结果位移：1=驳回 2=通过',
  `remark` varchar(255) NOT NULL DEFAULT '' COMMENT '审批备注',
  `created_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '审批时间',
  `node` varchar(32) NOT NULL DEFAULT '',
  PRIMARY KEY (`id`),
  KEY `idx_record` (`visitor_record_id`),
  KEY `idx_auditor` (`auditor_id`)
) ENGINE=InnoDB AUTO_INCREMENT=33 DEFAULT CHARSET=utf8mb4 COMMENT='通行审批流水';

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
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COMMENT='附件管理表';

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
  `bound_areas` varchar(255) NOT NULL DEFAULT '' COMMENT '绑定区域(逗号分隔的区域ID)',
  `device_config` text CHARACTER SET utf8mb4 COLLATE utf8mb4_bin COMMENT '设备独立配置(JSON)',
  `last_heartbeat` int(10) unsigned DEFAULT '0' COMMENT '最后在线时间戳',
  `created_ts` int(11) unsigned NOT NULL DEFAULT '0' COMMENT '注册时间戳',
  PRIMARY KEY (`id`,`device_sn`),
  UNIQUE KEY `serial_number` (`serial_number`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COMMENT='设备';

# Structure for table "events"
#

DROP TABLE IF EXISTS `events`;
CREATE TABLE `events` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `event_name` varchar(32) DEFAULT '未知事件' COMMENT '事件名',
  `ip` varchar(45) NOT NULL DEFAULT '' COMMENT '客户端IP',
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
  PRIMARY KEY (`id`),
  KEY `idx_pass_id` (`pass_id`),
  KEY `event_name` (`event_name`)
) ENGINE=InnoDB AUTO_INCREMENT=1517 DEFAULT CHARSET=utf8mb4 COMMENT='事件流水记录，通行事件，系统事件，预约事件等等';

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
  `loginid` varchar(255) DEFAULT NULL COMMENT '帐户',
  `loginpass` varchar(255) DEFAULT NULL COMMENT '登陆密码',
  `rem` text COMMENT '备注',
  `permission` varchar(255) DEFAULT NULL COMMENT '权限',
  PRIMARY KEY (`id`)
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

# Structure for table "release_orders"
#

DROP TABLE IF EXISTS `release_orders`;
CREATE TABLE `release_orders` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `order_no` varchar(32) NOT NULL COMMENT '???е???(Ψһ)',
  `order_type` tinyint(4) NOT NULL DEFAULT '1' COMMENT '?????? 1??ͨ?ÿ? 2?ڲ?Ա??',
  `visitor_record_id` bigint(20) NOT NULL DEFAULT '0' COMMENT '??????????ID(?ÿ??',
  `emp_id` bigint(20) NOT NULL DEFAULT '0' COMMENT '????Ա??users.id(Ա???',
  `person_name` varchar(64) NOT NULL DEFAULT '' COMMENT '??Ա???????',
  `person_phone` varchar(32) NOT NULL DEFAULT '' COMMENT '??Ա?绰???',
  `person_no` varchar(64) NOT NULL DEFAULT '' COMMENT '֤????/???ſ??',
  `region_id` bigint(20) NOT NULL DEFAULT '0' COMMENT '??ͨ?????',
  `region_name` varchar(64) NOT NULL DEFAULT '' COMMENT '?????????',
  `valid_start_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '??Ч?ڿ?ʼ',
  `valid_end_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '??Ч?ڽ???',
  `status` tinyint(4) NOT NULL DEFAULT '2' COMMENT '״̬ 1ͣ?? 2??Ч',
  `remark` varchar(255) NOT NULL DEFAULT '',
  `created_ts` int(10) unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_order_no` (`order_no`),
  KEY `idx_order_type` (`order_type`),
  KEY `idx_visitor_record` (`visitor_record_id`),
  KEY `idx_emp` (`emp_id`)
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COMMENT='???е?';

# Structure for table "roles"
#

DROP TABLE IF EXISTS `roles`;
CREATE TABLE `roles` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(50) NOT NULL DEFAULT '' COMMENT '角色名称',
  `description` varchar(255) DEFAULT NULL COMMENT '角色说明',
  `sort` int(11) DEFAULT '0' COMMENT '排序',
  `status` tinyint(3) DEFAULT '1' COMMENT '状态，0停用，1启用',
  `created_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '创建时间',
  `power` varchar(255) DEFAULT '0' COMMENT '0没有权限',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COMMENT='??ɫ?;

# Structure for table "system_submit"
#

DROP TABLE IF EXISTS `system_submit`;
CREATE TABLE `system_submit` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `target` varchar(255) NOT NULL DEFAULT '' COMMENT '目标URL',
  `event_ids` varchar(255) NOT NULL DEFAULT '' COMMENT '订阅事件ID列表(逗号分隔)',
  `enabled` tinyint(4) DEFAULT '0' COMMENT '0-禁用, 1-启用',
  `remark` varchar(255) DEFAULT '' COMMENT '备注说明',
  `secret` varchar(64) DEFAULT '' COMMENT '签名密钥',
  `created_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '创建时间',
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='系统事件投递订阅';

#
# Data for table "system_submit"
#

#
# Structure for table "user_profiles"
#

DROP TABLE IF EXISTS `user_profiles`;
CREATE TABLE `user_profiles` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL COMMENT '用户ID',
  `department` varchar(64) DEFAULT NULL COMMENT '部门',
  `position` varchar(64) DEFAULT NULL COMMENT '职位',
  `company` varchar(255) NOT NULL DEFAULT '' COMMENT '访客企业',
  `email` varchar(128) DEFAULT NULL COMMENT '电子邮箱',
  `created_ts` int(10) unsigned DEFAULT '0' COMMENT '创建时间',
  `updated_ts` int(10) unsigned DEFAULT '0' COMMENT '更新时间',
  `id_card` varchar(50) DEFAULT NULL COMMENT '身份证号',
  `gender` tinyint(3) DEFAULT '0' COMMENT '性别',
  `avatar` varchar(255) DEFAULT NULL COMMENT '头像图片地址',
  PRIMARY KEY (`id`),
  UNIQUE KEY `user_id` (`user_id`)
) ENGINE=MyISAM AUTO_INCREMENT=4 DEFAULT CHARSET=utf8 COMMENT='用户个人信息';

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
  `user_type` tinyint(3) NOT NULL DEFAULT '0' COMMENT '0-普通用户,1-员工用户',
  `org_id` bigint(20) NOT NULL DEFAULT '0' COMMENT '组织架构 ID',
  `emp_no` varchar(50) DEFAULT NULL COMMENT '工号',
  `avatar` varchar(255) DEFAULT NULL COMMENT '头像图片地址',
  `status` tinyint(3) DEFAULT '0' COMMENT '0-正常使用，1-停用',
  `audit_remark` varchar(255) DEFAULT NULL COMMENT '员工备注',
  `audit_ts` int(10) unsigned DEFAULT '0' COMMENT '入职时间',
  `attribute` text COMMENT '扩展属性 JSON格式',
  `created_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '创建时间',
  PRIMARY KEY (`id`,`device_sn`),
  KEY `mobile` (`mobile`),
  KEY `wx_openid` (`wx_openid`),
  KEY `name` (`name`),
  KEY `idx_user_type` (`user_type`),
  KEY `idx_org` (`org_id`)
) ENGINE=MyISAM AUTO_INCREMENT=29 DEFAULT CHARSET=utf8 COMMENT='用户';

# Structure for table "vehicle_access_logs"
#

DROP TABLE IF EXISTS `vehicle_access_logs`;
CREATE TABLE `vehicle_access_logs` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `order_no` varchar(32) NOT NULL DEFAULT '' COMMENT '车辆放行单号(VP开头,空=单号不存在)',
  `order_type` tinyint(4) NOT NULL DEFAULT '1' COMMENT '1来访车辆 2员工车辆 0=单不存在',
  `plate_no` varchar(16) NOT NULL DEFAULT '' COMMENT '车牌快照',
  `vehicle_type` varchar(32) NOT NULL DEFAULT '' COMMENT '车型快照',
  `vehicle_color` varchar(16) NOT NULL DEFAULT '' COMMENT '颜色快照',
  `driver_name` varchar(64) NOT NULL DEFAULT '' COMMENT '驾驶人快照',
  `driver_phone` varchar(32) NOT NULL DEFAULT '' COMMENT '驾驶人电话快照',
  `companion_count` tinyint(3) unsigned NOT NULL DEFAULT '0' COMMENT '随车人数快照',
  `region_id` bigint(20) NOT NULL DEFAULT '0',
  `region_name` varchar(64) NOT NULL DEFAULT '' COMMENT '来访区域快照',
  `direction` tinyint(4) NOT NULL DEFAULT '1' COMMENT '通行方向 1进场 2离场',
  `pass_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '通行时间戳',
  `verify_result` tinyint(4) NOT NULL DEFAULT '2' COMMENT '核验结果 1拒绝 2放行',
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备序列号(可空)',
  `remark` varchar(255) NOT NULL DEFAULT '' COMMENT '备注(拒绝原因)',
  `created_ts` int(10) unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `idx_order_no` (`order_no`),
  KEY `idx_plate_no` (`plate_no`),
  KEY `idx_pass_ts` (`pass_ts`)
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COMMENT='车辆通行记录表';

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

# Structure for table "vehicle_release_orders"
#

DROP TABLE IF EXISTS `vehicle_release_orders`;
CREATE TABLE `vehicle_release_orders` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `order_no` varchar(32) NOT NULL COMMENT '车辆放行单号 VP+ymd+随机4位',
  `order_type` tinyint(4) NOT NULL DEFAULT '1' COMMENT '类型 1=来访车辆 2=员工车辆',
  `plate_no` varchar(16) NOT NULL DEFAULT '' COMMENT '车牌号',
  `vehicle_type` varchar(20) NOT NULL DEFAULT '' COMMENT '车型(轿车/货车/面包车等)',
  `vehicle_color` varchar(16) NOT NULL DEFAULT '' COMMENT '车辆颜色',
  `visitor_record_id` bigint(20) NOT NULL DEFAULT '0' COMMENT '关联审批单ID(来访车辆随审批自动生成,0=无)',
  `emp_id` bigint(20) NOT NULL DEFAULT '0' COMMENT '关联员工users.id(员工车辆)',
  `driver_name` varchar(64) NOT NULL DEFAULT '' COMMENT '驾驶人姓名快照',
  `driver_phone` varchar(32) NOT NULL DEFAULT '' COMMENT '驾驶人电话快照',
  `companion_pass_ids` text COMMENT '随车人员-关联人员放行单JSON数组[release_orders.id]',
  `companion_json` text COMMENT '随车人员-免关联直接记录JSON数组[{name,phone,id_card}]',
  `region_id` bigint(20) NOT NULL DEFAULT '0' COMMENT '来访区域ID快照',
  `region_name` varchar(64) NOT NULL DEFAULT '' COMMENT '来访区域名称快照',
  `valid_start_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '有效期起(时间戳)',
  `valid_end_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '有效期止(时间戳)',
  `status` tinyint(4) NOT NULL DEFAULT '2' COMMENT '状态 1=停用 2=有效(过期为动态判断不落库)',
  `remark` varchar(255) NOT NULL DEFAULT '',
  `created_ts` int(10) unsigned NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_order_no` (`order_no`),
  KEY `idx_plate_no` (`plate_no`),
  KEY `idx_order_type` (`order_type`),
  KEY `idx_visitor_record` (`visitor_record_id`),
  KEY `idx_emp` (`emp_id`)
) ENGINE=InnoDB AUTO_INCREMENT=7 DEFAULT CHARSET=utf8mb4 COMMENT='车辆放行单';

# Structure for table "visitor_records"
#

DROP TABLE IF EXISTS `visitor_records`;
CREATE TABLE `visitor_records` (
  `id` bigint(20) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备名，防止多设备同步冲突',
  `visitor_name` varchar(50) NOT NULL DEFAULT '' COMMENT '访客名',
  `visitor_phone` varchar(20) NOT NULL DEFAULT '' COMMENT '访客电话',
  `id_type` varchar(32) NOT NULL DEFAULT '' COMMENT '证件类型',
  `id_number` varchar(64) NOT NULL DEFAULT '' COMMENT '证件号码',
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
  `companion_count` int(4) DEFAULT '0' COMMENT '随访人员数量',
  `vehicles_json` text COMMENT '随行车辆JSON数组(可多辆,可空)',
  `avatar` varchar(255) DEFAULT NULL COMMENT '头像图片地址',
  `flow_version` int(11) NOT NULL DEFAULT '0' COMMENT '创建时审批流程版本快照（0=未启用流程）',
  `current_node` varchar(32) NOT NULL DEFAULT '' COMMENT '当前流程节点ID（start/end 或空）',
  `cc_admins` varchar(255) NOT NULL DEFAULT '',
  `companion_data` text,
  PRIMARY KEY (`id`,`device_sn`),
  KEY `idx_phone` (`visitor_phone`),
  KEY `idx_host` (`host_emp_id`)
) ENGINE=InnoDB AUTO_INCREMENT=30 DEFAULT CHARSET=utf8mb4 COMMENT='访客记录表';

# Structure for table "visitor_region"
#

DROP TABLE IF EXISTS `visitor_region`;
CREATE TABLE `visitor_region` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `device_sn` varchar(32) NOT NULL DEFAULT '' COMMENT '设备名，防止多设备同步冲突',
  `region_name` varchar(50) NOT NULL DEFAULT '' COMMENT '类型名称',
  `need_audit` tinyint(3) DEFAULT '1' COMMENT '是否需要审核 0=不需要/1=需要',
  `custom_fields` text COMMENT '自定义表单JSON',
  `visitor_types` text COMMENT '预设访客类型 JSON数组',
  `visit_reasons` text COMMENT '预设来访事由 JSON数组',
  `created_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '创建时间',
  `region_code` varchar(16) DEFAULT NULL COMMENT '来访区域编码',
  `description` text COMMENT '区域简介说明',
  `sort_order` tinyint(3) DEFAULT '0' COMMENT '排序',
  `icon` varchar(255) DEFAULT NULL COMMENT '图标',
  `position` varchar(128) DEFAULT NULL COMMENT '导航坐标',
  `companion_enabled` tinyint(3) NOT NULL DEFAULT '0',
  `companion_fields` text,
  `host_enabled` tinyint(3) NOT NULL DEFAULT '1' COMMENT '被访人信息 1开启 2关闭',
  PRIMARY KEY (`id`,`device_sn`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COMMENT='访客类型';

# Structure for table "visitor_users"
#

DROP TABLE IF EXISTS `visitor_users`;
CREATE TABLE `visitor_users` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `openid` varchar(64) DEFAULT NULL COMMENT '微信/支付宝 openid（免登用户标识）',
  `openid_type` tinyint(4) NOT NULL DEFAULT '0' COMMENT '0无 1微信 2支付宝',
  `phone` varchar(20) NOT NULL DEFAULT '' COMMENT '手机号',
  `password` varchar(64) NOT NULL DEFAULT '' COMMENT '密码 md5',
  `name` varchar(32) NOT NULL DEFAULT '' COMMENT '姓名',
  `created_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '注册时间',
  `last_login_ts` int(10) unsigned NOT NULL DEFAULT '0' COMMENT '最后登录时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_openid` (`openid`),
  KEY `idx_phone` (`phone`)
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COMMENT='访客用户';

# Structure for table "v_users"
#

DROP VIEW IF EXISTS `v_users`;
CREATE VIEW `v_users` AS 
  select `u`.`id` AS `id`,`u`.`device_sn` AS `device_sn`,`u`.`name` AS `name`,`u`.`password` AS `password`,`u`.`mobile` AS `mobile`,`u`.`wx_openid` AS `wx_openid`,`u`.`nickname` AS `nickname`,`u`.`login_count` AS `login_count`,`u`.`last_login_ip` AS `last_login_ip`,`u`.`last_login_ts` AS `last_login_ts`,`u`.`user_type` AS `user_type`,`u`.`org_id` AS `org_id`,`u`.`emp_no` AS `emp_no`,`u`.`status` AS `status`,`u`.`audit_remark` AS `audit_remark`,`u`.`audit_ts` AS `audit_ts`,`u`.`attribute` AS `attribute`,`u`.`created_ts` AS `created_ts`,`p`.`department` AS `department`,`p`.`position` AS `position`,`p`.`company` AS `company`,`p`.`email` AS `email`,`p`.`updated_ts` AS `updated_ts`,`p`.`id_card` AS `id_card`,`p`.`gender` AS `gender`,`p`.`avatar` AS `avatar` from (`users` `u` left join `user_profiles` `p` on((`u`.`id` = `p`.`user_id`)));

#
# Structure for table "v_visitor_records"
#

DROP VIEW IF EXISTS `v_visitor_records`;
CREATE VIEW `v_visitor_records` AS 
  select `vr`.`id` AS `id`,`vr`.`device_sn` AS `device_sn`,`vr`.`visitor_name` AS `visitor_name`,`vr`.`visitor_phone` AS `visitor_phone`,`vr`.`id_type` AS `id_type`,`vr`.`id_number` AS `id_number`,`vr`.`visitor_type` AS `visitor_type`,`vr`.`host_emp_id` AS `host_emp_id`,`vr`.`visit_reason` AS `visit_reason`,`vr`.`resv_visit_ts` AS `resv_visit_ts`,`vr`.`resv_depart_ts` AS `resv_depart_ts`,`vr`.`entry_ts` AS `entry_ts`,`vr`.`exit_ts` AS `exit_ts`,`vr`.`source` AS `source`,`vr`.`status` AS `status`,`vr`.`form_data` AS `form_data`,`vr`.`created_ts` AS `created_ts`,`vr`.`index` AS `index`,`vr`.`region_id` AS `region_id`,`vr`.`user_id` AS `user_id`,`vr`.`flow_version` AS `flow_version`,`vr`.`current_node` AS `current_node`,`vr`.`cc_admins` AS `cc_admins`,`vreg`.`region_name` AS `region_name`,`vreg`.`region_code` AS `region_code`,`vreg`.`custom_fields` AS `custom_fields`,`e`.`name` AS `host_name`,`e`.`mobile` AS `host_mobile`,`e`.`org_id` AS `org_id`,`os`.`org_name` AS `org_name`,coalesce(convert(`u`.`name` using utf8mb4),`vr`.`visitor_name`) AS `user_name`,`vr`.`companion_count` AS `companion_count`,`vr`.`vehicles_json` AS `vehicles_json`,`vr`.`avatar` AS `avatar` from ((((`visitor_records` `vr` left join `visitor_region` `vreg` on((`vr`.`region_id` = `vreg`.`id`))) left join `users` `e` on((`vr`.`host_emp_id` = `e`.`id`))) left join `org_structure` `os` on((`e`.`org_id` = `os`.`id`))) left join `users` `u` on((`vr`.`user_id` = `u`.`id`)));
