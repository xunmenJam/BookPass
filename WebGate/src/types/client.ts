export type RegionItem = {
  id: string | number;
  region_name: string;
  region_code: string;
  need_audit: string | number;
  description: string;
  position: string;
  icon?: string;
  visitor_types: string[];
  visit_reasons: string[];
};

export type FieldDef = {
  key: string;
  label: string;
  type: string;
  required?: boolean | string;
  placeholder?: string;
  options?: { label: string; value: string }[];
  default_value?: string;
  description?: string;
};

export type AttachItem = {
  id: string | number;
  content: string;
  description: string;
};

export type RegionDetail = {
  id: string | number;
  region_name: string;
  region_code: string;
  need_audit: string | number;
  description: string;
  position: string;
  visitor_types: string[];
  visit_reasons: string[];
  custom_fields: FieldDef[];
  companion_enabled: string | number;
  companion_fields: FieldDef[];
  host_enabled: string | number;
  agreements: AttachItem[];
  videos: AttachItem[];
};

export type HostEmp = {
  id: string;
  name: string;
  mobile: string;
  org_id: string;
  org_name: string;
};

export type ApprovalLog = {
  result: string;
  remark: string;
  auditor_name: string;
  created_ts: string;
};

export type ApprovalItem = {
  id: string | number;
  region_name: string;
  visit_reason: string;
  resv_visit_ts: string;
  resv_depart_ts: string;
  status: string;
  created_ts: string;
  logs: ApprovalLog[];
};

export type ApprovalDetail = {
  id: string | number;
  region_name: string;
  visit_reason: string;
  resv_visit_ts: string;
  resv_depart_ts: string;
  entry_ts: string | null;
  exit_ts: string | null;
  status: string;
  created_ts: string;
  visitor_name: string;
  visitor_phone: string;
  host_name: string | null;
  host_mobile: string | null;
  host_org_name: string | null;
  id_type: string | null;
  id_number: string | null;
  companion_count: string;
  companions: Record<string, unknown>[];
  form_items: { label: string; value: string }[];
  logs: ApprovalLog[];
};

export type PassItem = {
  id: string | number;
  kind: "walk" | "vehicle";
  order_no: string;
  person_name: string;
  person_phone: string;
  plate_no: string;
  driver_name: string;
  driver_phone: string;
  region_name: string;
  valid_start_ts: string;
  valid_end_ts: string;
  valid: string;
  reason: string;
  created_ts: string;
};
