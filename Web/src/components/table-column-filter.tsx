import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react"
import type { Column, ColumnFiltersState, FilterFn } from "@tanstack/react-table"
import { ArrowDownWideNarrow, ArrowUpNarrowWide, ListFilter } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { cn } from "cn"

const ExclusiveFilterContext = createContext<{
  openId: string | null
  setOpenId: (id: string | null) => void
  toggle: (id: string) => void
} | null>(null)

export function TableColumnFilterGroup({ children }: { children: ReactNode }) {
  const [openId, setOpenIdState] = useState<string | null>(null)
      const openIdRef = useRef<string | null>(null)
  const setOpenId = useCallback((id: string | null) => {
    openIdRef.current = id
    setOpenIdState(id)
  }, [])
  const toggle = useCallback(
    (id: string) => setOpenId(openIdRef.current === id ? null : id),
    [setOpenId],
  )
  return (
    <ExclusiveFilterContext.Provider value={{ openId, setOpenId, toggle }}>
      {children}
    </ExclusiveFilterContext.Provider>
  )
}

export type ColumnFilterValue = {
  like?: string
  where?: string
}

export type FilterOption = { label: string; value: string }

type TableColumnFilterProps = {
  column: Column<any, any>
  filterProp?: string
  checkboxOptions?: FilterOption[]
  radioOptions?: FilterOption[]
}

declare module "@tanstack/react-table" {
    interface ColumnMeta<TData extends unknown, TValue> {
    filterProp?: string
    checkboxOptions?: FilterOption[]
    radioOptions?: FilterOption[]
  }
}

export const multiFilter: FilterFn<any> = (row, columnId, filterValue) => {
  if (!filterValue) return true
  const { like, where } = filterValue as ColumnFilterValue
  const raw = row.getValue(columnId)
  const s = raw == null ? "" : String(raw)

  if (like && !s.toLowerCase().includes(like.toLowerCase())) return false

  if (where) {
    if (where.startsWith("#")) {
            const m = /^#(\d+)#(\d+)$/.exec(where)
      if (m) {
        const t = Date.parse(s)
        if (Number.isNaN(t)) return false
        const sec = t / 1000
        if (sec < Number(m[1]) || sec > Number(m[2]) + 86399) return false
      }
    } else {
      const arr = where.split(",").filter(Boolean)
      if (arr.length > 0 && !arr.includes(s)) return false
    }
  }
  return true
}

export function assembleSearch(
  columnFilters: ColumnFiltersState,
  sorting: { id: string; desc: boolean }[] = [],
): {
  like: Record<string, string>
  where: Record<string, string>
  sort: Record<string, string>
} {
  const like: Record<string, string> = {}
  const where: Record<string, string> = {}
  for (const f of columnFilters) {
    const v = f.value as ColumnFilterValue | undefined
    if (!v) continue
    if (v.like) like[f.id] = v.like
    if (v.where) where[f.id] = v.where
  }
  const sort: Record<string, string> = {}
  for (const s of sorting) sort[s.id] = s.desc ? "desc" : "asc"
  return { like, where, sort }
}

const tsToDateInput = (sec: number) =>
  new Date(sec * 1000).toISOString().slice(0, 10)

const dateInputToTs = (v: string) =>
  v ? Math.floor(Date.parse(v) / 1000) : 0

export function TableColumnFilter({
  column,
  filterProp = "text|",
  checkboxOptions,
  radioOptions,
}: TableColumnFilterProps) {
  const has = (tag: string) => filterProp.includes(tag + "|")

    const init = (column.getFilterValue() ?? {}) as ColumnFilterValue
  const [like, setLike] = useState(init.like ?? "")
  const [where, setWhere] = useState(init.where ?? "")

  const sorted = column.getIsSorted() 
  const fv = column.getFilterValue() as ColumnFilterValue | undefined
  const active = !!(fv?.like || fv?.where)

    const setSort = (dir: "asc" | "desc") => {
    if (sorted === dir) column.clearSorting()
    else column.toggleSorting(dir === "desc")
  }

    const apply = (next: ColumnFilterValue) => {
    const empty = !next.like && !next.where
    column.setFilterValue(empty ? undefined : next)
  }

  const applyLike = (v: string) => apply({ like: v.trim(), where })

  const applyWhere = (v: string) => {
    setWhere(v)
    apply({ like, where: v })
  }

  const toggleEnum = (value: string) => {
    const arr = where && !where.startsWith("#") ? where.split(",").filter(Boolean) : []
    const next = arr.includes(value)
      ? arr.filter((x) => x !== value)
      : [...arr, value]
    applyWhere(next.join(","))
  }

  const applyDate = (from: string, to: string) => {
    if (!from && !to) {
      applyWhere("")
      return
    }
    const a = dateInputToTs(from) || 0
    const b = dateInputToTs(to) || Math.floor(Date.now() / 1000)
    applyWhere(`#${a}#${b}`)
  }

  const reset = () => {
    setLike("")
    setWhere("")
    column.setFilterValue(undefined)
    column.clearSorting()
  }

    const dateRange = (() => {
    if (!where.startsWith("#")) return { from: "", to: "" }
    const m = /^#(\d+)#(\d+)$/.exec(where)
    if (!m) return { from: "", to: "" }
    return { from: tsToDateInput(Number(m[1])), to: tsToDateInput(Number(m[2])) }
  })()

  const quickRanges = [
    {
      label: "今日",
      get: () => {
        const t = new Date()
        return [tsToDateInput(Math.floor(t.getTime() / 1000)), tsToDateInput(Math.floor(t.getTime() / 1000))]
      },
    },
    {
      label: "近7天",
      get: () => {
        const to = new Date()
        const from = new Date(to.getTime() - 6 * 86400_000)
        return [tsToDateInput(Math.floor(from.getTime() / 1000)), tsToDateInput(Math.floor(to.getTime() / 1000))]
      },
    },
    {
      label: "本月",
      get: () => {
        const now = new Date()
        const from = new Date(now.getFullYear(), now.getMonth(), 1)
        return [tsToDateInput(Math.floor(from.getTime() / 1000)), tsToDateInput(Math.floor(now.getTime() / 1000))]
      },
    },
  ]

  const icon = active ? (
    <ListFilter className="size-3.5 text-green-600" />
  ) : sorted === "asc" ? (
    <ArrowUpNarrowWide className="size-3.5 text-blue-600" />
  ) : sorted === "desc" ? (
    <ArrowDownWideNarrow className="size-3.5 text-blue-600" />
  ) : (
    <ListFilter className="size-3.5 text-muted-foreground/50" />
  )

    const group = useContext(ExclusiveFilterContext)
  const [selfOpen, setSelfOpen] = useState(false)
  const open = group ? group.openId === column.id : selfOpen
  const handleOpenChange = (o: boolean) => {
    if (group) group.setOpenId(o ? column.id : null)
    else setSelfOpen(o)
  }

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label="筛选"
          className="size-6 p-0 hover:bg-muted"
          onClick={(e) => {
            e.stopPropagation()
                                    if (group) group.toggle(column.id)
          }}
        >
          {icon}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align="start"
        className="w-56 p-0"
                        onOpenAutoFocus={(e) => e.preventDefault()}
                        onCloseAutoFocus={(e) => e.preventDefault()}
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        { }
        {has("sort") && (
          <div className="border-b p-3">
            <div className="mb-2 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
              排序
            </div>
            <button
              type="button"
              className="flex w-full cursor-pointer items-center justify-between rounded-sm px-1 py-2 text-sm hover:bg-muted"
              onClick={() => setSort("asc")}
            >
              <span>升序</span>
              <ArrowUpNarrowWide
                className={cn("size-4", sorted === "asc" ? "text-green-600" : "text-foreground")}
              />
            </button>
            <button
              type="button"
              className="mt-1 flex w-full cursor-pointer items-center justify-between rounded-sm px-1 py-2 text-sm hover:bg-muted"
              onClick={() => setSort("desc")}
            >
              <span>降序</span>
              <ArrowDownWideNarrow
                className={cn("size-4", sorted === "desc" ? "text-green-600" : "text-foreground")}
              />
            </button>
          </div>
        )}

        { }
        {has("checkbox") && checkboxOptions && checkboxOptions.length > 0 && (
          <div className="max-h-40 overflow-y-auto border-b p-3">
            <div className="mb-2 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
              筛选
            </div>
            <div className="flex flex-col gap-2">
              {checkboxOptions.map((opt) => {
                const checked =
                  where.split(",").filter(Boolean).includes(opt.value)
                return (
                  <label
                    key={opt.value}
                    className="flex cursor-pointer items-center gap-2 text-sm"
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => toggleEnum(opt.value)}
                    />
                    {opt.label}
                  </label>
                )
              })}
            </div>
          </div>
        )}

        { }
        {has("radio") && radioOptions && radioOptions.length > 0 && (
          <div className="max-h-40 overflow-y-auto border-b p-3">
            <div className="mb-2 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
              筛选
            </div>
            <RadioGroup
              value={where}
              onValueChange={(v) => applyWhere(v)}
              className="gap-2"
            >
              {radioOptions.map((opt) => (
                <label
                  key={opt.value}
                  className="flex cursor-pointer items-center gap-2 text-sm"
                >
                  <RadioGroupItem value={opt.value} />
                  {opt.label}
                </label>
              ))}
            </RadioGroup>
          </div>
        )}

        { }
        {has("date") && (
          <div className="border-b p-3">
            <div className="mb-2 text-[11px] font-bold tracking-wider text-muted-foreground uppercase">
              时间区间
            </div>
            <div className="space-y-2">
              <Input
                type="date"
                value={dateRange.from}
                onChange={(e) => applyDate(e.target.value, dateRange.to)}
                className="bg-background"
              />
              <Input
                type="date"
                value={dateRange.to}
                onChange={(e) => applyDate(dateRange.from, e.target.value)}
                className="bg-background"
              />
            </div>
            <div className="mt-3 flex gap-2">
              {quickRanges.map((q) => (
                <button
                  key={q.label}
                  type="button"
                  className="cursor-pointer rounded bg-muted px-2 py-1 text-[10px] hover:bg-accent"
                  onClick={() => {
                    const [f, t] = q.get()
                    applyDate(f, t)
                  }}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        )}

        { }
        {has("text") && (
          <div className="p-3 pb-0">
            <Input
              placeholder="搜索…"
              value={like}
              onChange={(e) => setLike(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") applyLike(like)
              }}
              className="bg-background"
            />
          </div>
        )}

        { }
        <div className="flex gap-2 p-3">
          <Button
            size="sm"
            className="flex-1"
            onClick={() => applyLike(like)}
          >
            搜索
          </Button>
          <Button size="sm" variant="outline" className="flex-1" onClick={reset}>
            重置
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
