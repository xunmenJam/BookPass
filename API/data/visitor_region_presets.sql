-- 来访区域预设：访客类型 / 来访事由（JSON 字符串数组，供 H5/小程序选择）
ALTER TABLE visitor_region
  ADD COLUMN visitor_types TEXT NULL COMMENT '预设访客类型 JSON数组' AFTER custom_fields,
  ADD COLUMN visit_reasons TEXT NULL COMMENT '预设来访事由 JSON数组' AFTER visitor_types;
