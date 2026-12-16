import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck, Info, TriangleAlert, X } from "lucide-react";
import { setErrorHandler } from "@/lib/http";

type ToastKind = "info" | "success" | "warning" | "failure";
type Toast = { id: number; msg: string; kind: ToastKind };

const ToastContext = createContext<(msg: string, kind?: ToastKind) => void>(() => {});

const icons = {
  info: Info,
  success: CircleCheck,
  warning: TriangleAlert,
  failure: CircleAlert,
};

const tone: Record<ToastKind, string> = {
  info: "text-foreground",
  success: "text-success",
  warning: "text-warning",
  failure: "text-destructive",
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  const show = useCallback((msg: string, kind: ToastKind = "info") => {
    const id = ++seq.current;
    setToasts((list) => [...list, { id, msg, kind }]);
    window.setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3200);
  }, []);

  useEffect(() => {
    setErrorHandler((msg) => show(msg, "failure"));
    return () => setErrorHandler(() => {});
  }, [show]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => {
          const Icon = icons[t.kind];
          return (
            <div
              key={t.id}
              role="status"
              className="surface-raised pointer-events-auto flex max-w-sm items-center gap-2.5 rounded-[var(--radius-control)] bg-card/95 px-4 py-2.5 text-sm shadow-lg backdrop-blur-xl"
            >
              <Icon className={`size-4 shrink-0 ${tone[t.kind]}`} strokeWidth={1.8} aria-hidden="true" />
              <span className="text-balance">{t.msg}</span>
              <button
                type="button"
                aria-label="关闭提示"
                onClick={() => setToasts((list) => list.filter((x) => x.id !== t.id))}
                className="ml-1 shrink-0 rounded-[var(--radius-control)] p-1 text-muted-foreground outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <X className="size-3.5" strokeWidth={1.8} aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
