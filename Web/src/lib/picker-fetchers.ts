import type { PickerRecord, PickerSearch } from "@/components/popup-picker";
import { Http, TokenData } from "@/lib/http";

interface PickerListResponse {
	code: number;
	list?: Record<string, unknown>[];
}

async function fetchTable(url: string, search: PickerSearch): Promise<Record<string, unknown>[]> {
	const res = await Http.Post<PickerListResponse>(url, TokenData({
		page: { current: 1, pageSize: 500 },
		filter: {
			like: search.like ?? {},
			where: search.where ?? {},
			sort: search.sort ?? {},
		},
	}));
	return res.code === 1 ? (res.list ?? []) : [];
}

export async function fetchOrgPicker(search: PickerSearch): Promise<PickerRecord[]> {
	const list = await fetchTable("/admin/org_list", search);
	return list.map((o) => ({
		...o,
		id: Number(o.id),
		org_name: String(o.org_name ?? ""),
	}));
}

export async function fetchRegionPicker(search: PickerSearch): Promise<PickerRecord[]> {
	const list = await fetchTable("/admin/region_list", search);
	return list.map((o) => ({
		...o,
		id: Number(o.id),
		region_name: String(o.region_name ?? ""),
	}));
}

export async function fetchAdminPicker(search: PickerSearch): Promise<PickerRecord[]> {
	const list = await fetchTable("/admin/manage_list", search);
	return list.map((o) => ({
		...o,
		id: Number(o.id),
		loginid: String(o.loginid ?? ""),
		rem: String(o.rem ?? ""),
	}));
}

export async function fetchEmployeePicker(search: PickerSearch): Promise<PickerRecord[]> {
	const list = await fetchTable("/admin/employee_list", search);
	return list.map((o) => ({
		...o,
		id: Number(o.id),
		name: String(o.name ?? ""),
	}));
}

export async function fetchPersonPassPicker(search: PickerSearch): Promise<PickerRecord[]> {
	const list = await fetchTable("/admin/pass_list", search);
	return list.map((o) => ({
		...o,
		id: Number(o.id),
		order_no: String(o.order_no ?? ""),
		person_name: String(o.person_name ?? ""),
	}));
}

export async function fetchApprovalTestPicker(search: PickerSearch): Promise<PickerRecord[]> {
	const list = await fetchTable("/admin/approval_list", search);
	return list.map((o) => ({
		...o,
		id: Number(o.id),
		visitor_name: String(o.visitor_name ?? ""),
		visitor_type: String(o.visitor_type ?? ""),
		region_name: String(o.region_name ?? ""),
		status_text: ["", "待审", "已通过", "", "已驳回"][Number(o.status) || 0] || "-",
	}));
}

export async function fetchApprovalPicker(search: PickerSearch): Promise<PickerRecord[]> {
	const list = await fetchTable("/admin/approval_list", {
		...search,
		where: { ...search.where, status: "2" },
	});
	return list.map((o) => ({
		...o,
		id: Number(o.id),
		visitor_name: String(o.visitor_name ?? ""),
		visitor_phone: String(o.visitor_phone ?? ""),
		region_name: String(o.region_name ?? ""),
	}));
}
