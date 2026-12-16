import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export type ComboItem = { text: string; search: string };

export function ComboInput({
  value,
  onChange,
  items,
  placeholder = "输入搜索或自定义",
}: {
  value: string;
  onChange: (value: string) => void;
  items: ComboItem[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [pos, setPos] = useState({ top: 0, left: 0, width: 0, openUp: false });
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 50);
    return items.filter((it) => it.search.toLowerCase().includes(q)).slice(0, 50);
  }, [items, query]);

  const place = useCallback(() => {
    const el = trigger.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const below = window.innerHeight - r.bottom;
    const openUp = below < 260 && r.top > below;
    const width = Math.max(r.width, 240);
    const top = openUp ? r.top - 8 : r.bottom + 4;
    const left = Math.min(Math.max(8, r.left), Math.max(8, window.innerWidth - width - 8));
    setPos({ top, left, width, openUp });
  }, []);

  useEffect(() => {
    if (!open) return;
    place();
    searchRef.current?.focus({ preventScroll: true });
    const close = (e: Event) => {
      const t = e.target as Node;
      if (!trigger.current?.contains(t) && !panel.current?.contains(t)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    let raf = 0;
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(place); };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", onKey);
    window.addEventListener("resize", onScroll);
    window.addEventListener("scroll", onScroll, true);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", onKey);
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("scroll", onScroll, true);
    };
  }, [open, place]);

  const panelStyle: React.CSSProperties = {
    position: "fixed",
    top: pos.openUp ? undefined : pos.top,
    bottom: pos.openUp ? window.innerHeight - pos.top : undefined,
    left: pos.left,
    width: pos.width,
    zIndex: 80,
  };

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-label="选择或输入"
        aria-expanded={open}
        onClick={() => { setOpen((v) => !v); setQuery(""); }}
        className="field-surface flex h-10 w-full items-center gap-2 rounded-[var(--radius-control)] border border-transparent px-3 py-2 text-left text-sm"
      >
        <span className={`min-w-0 flex-1 truncate ${value ? "" : "text-muted-foreground"}`}>{value || placeholder}</span>
        <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.6} aria-hidden="true" />
      </button>
      {open && createPortal(
        <div ref={panel} style={panelStyle} className="surface-raised animate-enter overflow-hidden rounded-[var(--radius-control)] border border-border/40 bg-popover p-1.5">
          <div className="relative mb-1.5">
            <Search className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" strokeWidth={1.6} aria-hidden="true" />
            <Input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索名称或手机号"
              className="h-9 pl-8"
            />
          </div>
          <div className="max-h-56 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="px-2 py-3 text-center text-xs text-muted-foreground">无匹配项，可直接输入自定义值</p>
            ) : (
              filtered.map((it, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => { onChange(it.text); setOpen(false); }}
                  className="flex w-full items-center gap-2 rounded-[var(--radius-control)] px-2 py-2 text-left text-sm hover:bg-muted/70 focus-visible:bg-muted/70"
                >
                  <span className="min-w-0 flex-1 truncate">{it.text}</span>
                  {value === it.text && <Check className="size-4 shrink-0 text-primary" strokeWidth={1.8} aria-hidden="true" />}
                </button>
              ))
            )}
          </div>
          {query.trim() && (
            <button
              type="button"
              onClick={() => { onChange(query.trim()); setOpen(false); }}
              className="mt-1 w-full rounded-[var(--radius-control)] bg-primary/8 px-2 py-2 text-center text-sm font-medium text-primary"
            >
              使用自定义值「{query.trim()}」
            </button>
          )}
        </div>,
        document.body
      )}
    </>
  );
}
