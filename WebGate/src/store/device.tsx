import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { defaultFeatures, type GateFeatures } from "@/types/gate";

const SN_KEY = "gate_device_sn";
const CONFIG_KEY = "gate_device_config";

export type DeviceConfig = {
  device_name: string;
  device_type: string;
  bound_areas: string;
  os_version: string;
  features: GateFeatures;
};

type DeviceState = {
  sn: string;
  config: DeviceConfig | null;
  setSn: (sn: string) => void;
  setConfig: (config: DeviceConfig | null) => void;
  clear: () => void;
};

const emptyConfig: DeviceConfig = {
  device_name: "",
  device_type: "",
  bound_areas: "",
  os_version: "",
  features: defaultFeatures,
};

function normalizeFeatures(value: unknown): GateFeatures {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const enabled = (v: unknown) => !(v === false || v === "0" || v === 0 || v === "false");
  return {
    qrcode: raw.qrcode === undefined ? true : enabled(raw.qrcode),
    idcard: raw.idcard === undefined ? true : enabled(raw.idcard),
    face: raw.face === undefined ? true : enabled(raw.face),
    method: raw.method === "all" ? "all" : "any",
  };
}

function normalizeConfig(value: unknown): DeviceConfig | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  return {
    device_name: String(raw.device_name ?? ""),
    device_type: String(raw.device_type ?? ""),
    bound_areas: String(raw.bound_areas ?? ""),
    os_version: String(raw.os_version ?? ""),
    features: normalizeFeatures(raw.features),
  };
}

function readSn(): string {
  return localStorage.getItem(SN_KEY) ?? "";
}

function readConfig(): DeviceConfig | null {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    return raw ? normalizeConfig(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

const DeviceContext = createContext<DeviceState | null>(null);

export function DeviceStore() {
  const [sn, setSnState] = useState(readSn);
  const [config, setConfigState] = useState<DeviceConfig | null>(readConfig);

  const setSn = useCallback((value: string) => {
    const next = value.trim();
    localStorage.setItem(SN_KEY, next);
    setSnState(next);
  }, []);

  const setConfig = useCallback((value: DeviceConfig | null) => {
    const next = normalizeConfig(value);
    if (next) localStorage.setItem(CONFIG_KEY, JSON.stringify(next));
    else localStorage.removeItem(CONFIG_KEY);
    setConfigState(next);
  }, []);

  const clear = useCallback(() => {
    localStorage.removeItem(SN_KEY);
    localStorage.removeItem(CONFIG_KEY);
    setSnState("");
    setConfigState(null);
  }, []);

  return useMemo(() => ({ sn, config, setSn, setConfig, clear, emptyConfig }), [sn, config, setSn, setConfig, clear]);
}

export function DeviceProvider({ children }: { children: ReactNode }) {
  const value = DeviceStore();
  return <DeviceContext.Provider value={value}>{children}</DeviceContext.Provider>;
}

export function useDevice(): DeviceState {
  const ctx = useContext(DeviceContext);
  if (!ctx) throw new Error("DeviceProvider missing");
  return ctx;
}

export function useFeatures(): GateFeatures {
  const { config } = useDevice();
  return config?.features ?? defaultFeatures;
}

export function initialSn(): string {
  const saved = readSn();
  if (saved) return saved;
  const generated = `WEB-${crypto.randomUUID().replace(/-/g, "").slice(0, 16).toUpperCase()}`;
  localStorage.setItem(SN_KEY, generated);
  return generated;
}
