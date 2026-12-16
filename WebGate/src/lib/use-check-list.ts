import { useCallback, useEffect, useState } from "react";
import { post } from "@/lib/http";
import { useDevice } from "@/store/device";
import type { CheckListRow } from "@/types/gate";

export function useCheckList(mode: "checkin" | "checkout", auto = true) {
  const { sn } = useDevice();
  const [rows, setRows] = useState<CheckListRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await post<CheckListRow[]>("/api/employee_check_list", { mode, page: { current: 1, pageSize: 50 } }, sn);
    setRows(Array.isArray(res?.data) ? res.data : []);
    setTotal(res?.page?.total ?? 0);
    setLoading(false);
  }, [mode, sn]);

  useEffect(() => {
    if (auto) void load();
  }, [auto, load]);

  return { rows, total, loading, reload: load, setRows };
}
