-- 访客用户表：访客端账号（账密注册 + 微信/支付宝 openid 免登）
-- openid 唯一（NULL 可重复=账密注册用户无 openid）；phone 普通索引（允许重复空串）
CREATE TABLE IF NOT EXISTS `visitor_users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `openid` VARCHAR(64) DEFAULT NULL COMMENT '微信/支付宝 openid（免登用户标识）',
  `openid_type` TINYINT NOT NULL DEFAULT 0 COMMENT '0无 1微信 2支付宝',
  `phone` VARCHAR(20) NOT NULL DEFAULT '' COMMENT '手机号',
  `password` VARCHAR(64) NOT NULL DEFAULT '' COMMENT '密码 md5',
  `name` VARCHAR(32) NOT NULL DEFAULT '' COMMENT '姓名',
  `created_ts` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '注册时间',
  `last_login_ts` INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '最后登录时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_openid` (`openid`),
  KEY `idx_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='访客用户';
