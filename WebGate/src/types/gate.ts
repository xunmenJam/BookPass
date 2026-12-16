export type GateFeatures = {
  qrcode: boolean;
  idcard: boolean;
  face: boolean;
  method: "any" | "all";
};

export const defaultFeatures: GateFeatures = {
  qrcode: true,
  idcard: true,
  face: true,
  method: "any",
};

export type CheckListRow = {
  id: string | number;
  visitor_name: string;
  visitor_phone: string;
  visit_reason: string;
  visitor_type: string;
  resv_visit_ts: string;
  resv_depart_ts: string;
  entry_ts: string;
  exit_ts: string;
  status: string;
  raw_status: string;
  pass_kind: string;
  pass_status: string;
  pass_valid_start_ts: string;
  pass_valid_end_ts: string;
  region_id: string;
  region_name: string;
  host_name: string;
  host_department: string;
  companion_count: string;
  created_ts: string;
};

export type VerifyResult = CheckListRow & {
  order_no: string;
  kind: string;
  plate_no: string;
  valid: string;
  reason: string;
  valid_start_ts: string;
  valid_end_ts: string;
  records: CheckListRow[];
};

export type VisitorRecord = {
  id: string | number;
  visitor_name: string;
  visitor_phone: string;
  id_type: string;
  id_number: string;
  visit_reason: string;
  resv_visit_ts: string;
  resv_depart_ts: string;
  entry_ts: string;
  exit_ts: string;
  status: string;
  source: string;
  region_name: string;
  region_code: string;
  host_name: string;
  host_department: string;
  org_name: string;
  created_ts: string;
  form_data: string;
  custom_fields: string;
};

export type AreaItem = {
  id: string | number;
  region_name: string;
  need_audit: string;
  custom_fields: string | FieldDef[];
};

export type FieldDef = {
  key: string;
  label: string;
  type: string;
  required?: boolean | string;
  placeholder?: string;
  options?: { label: string; value: string }[];
  default_value?: string;
};

export type EmployeeItem = { id: number; name: string; org_name: string };
