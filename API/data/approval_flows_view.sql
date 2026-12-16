-- 重建视图：加 flow_version / current_node
DROP VIEW IF EXISTS v_visitor_records;
CREATE VIEW v_visitor_records AS
SELECT vr.id, vr.device_sn, vr.visitor_name, vr.visitor_phone, vr.id_type, vr.id_number,
       vr.visitor_type, vr.host_emp_id, vr.visit_reason,
       vr.resv_visit_ts, vr.resv_depart_ts, vr.entry_ts, vr.exit_ts,
       vr.source, vr.status, vr.form_data, vr.created_ts, `vr`.`index`,
       vr.region_id, vr.user_id, vr.flow_version, vr.current_node,
       vreg.region_name, vreg.region_code, vreg.custom_fields,
       e.name AS host_name, e.mobile AS host_mobile, e.org_id, os.org_name,
       COALESCE(CONVERT(u.name USING utf8mb4), vr.visitor_name) AS user_name,
       vr.companion_count, vr.vehicles_json, vr.avatar
FROM visitor_records vr
LEFT JOIN visitor_region vreg ON vr.region_id = vreg.id
LEFT JOIN users e ON vr.host_emp_id = e.id
LEFT JOIN org_structure os ON e.org_id = os.id
LEFT JOIN users u ON vr.user_id = u.id;
