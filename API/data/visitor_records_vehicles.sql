-- 审批单（visitor_records）支持随行车辆：多辆或不填
-- vehicles_json: [{plate_no,vehicle_type,vehicle_color,driver_name,driver_phone}]
ALTER TABLE `visitor_records`
  ADD COLUMN `vehicles_json` TEXT NULL COMMENT '随行车辆JSON数组(可多辆,可空)' AFTER `companion_count`;

-- 重建视图补充 vehicles_json 列（原视图显式列名，需整体重建）
CREATE OR REPLACE VIEW `v_visitor_records` AS
select `vr`.`id` AS `id`,`vr`.`device_sn` AS `device_sn`,`vr`.`visitor_name` AS `visitor_name`,
`vr`.`visitor_phone` AS `visitor_phone`,`vr`.`id_type` AS `id_type`,`vr`.`id_number` AS `id_number`,
`vr`.`visitor_type` AS `visitor_type`,`vr`.`host_emp_id` AS `host_emp_id`,`vr`.`visit_reason` AS `visit_reason`,
`vr`.`resv_visit_ts` AS `resv_visit_ts`,`vr`.`resv_depart_ts` AS `resv_depart_ts`,`vr`.`entry_ts` AS `entry_ts`,
`vr`.`exit_ts` AS `exit_ts`,`vr`.`source` AS `source`,`vr`.`status` AS `status`,`vr`.`form_data` AS `form_data`,
`vr`.`created_ts` AS `created_ts`,`vr`.`index` AS `index`,`vr`.`region_id` AS `region_id`,`vr`.`user_id` AS `user_id`,
`vreg`.`region_name` AS `region_name`,`vreg`.`region_code` AS `region_code`,`vreg`.`custom_fields` AS `custom_fields`,
`e`.`name` AS `host_name`,`e`.`mobile` AS `host_mobile`,`e`.`org_id` AS `org_id`,`os`.`org_name` AS `org_name`,
coalesce(convert(`u`.`name` using utf8mb4),`vr`.`visitor_name`) AS `user_name`,
`vr`.`companion_count` AS `companion_count`,`vr`.`vehicles_json` AS `vehicles_json`,`vr`.`avatar` AS `avatar`
from ((((`visitor_records` `vr` left join `visitor_region` `vreg` on((`vr`.`region_id` = `vreg`.`id`)))
left join `users` `e` on((`vr`.`host_emp_id` = `e`.`id`)))
left join `org_structure` `os` on((`e`.`org_id` = `os`.`id`)))
left join `users` `u` on((`vr`.`user_id` = `u`.`id`)));
