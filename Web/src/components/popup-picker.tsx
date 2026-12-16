import { useEffect, useMemo, useState } from "react"
import type { ColumnDef, SortingState } from "@tanstack/react-table"
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"
import { Loader2 } from "lucide-react"

import {
  assembleSearch,
  multiFilter,
  TableColumnFilter,
  TableColumnFilterGroup,
} from "@/components/table-column-filter"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { cn } from "cn"

export type PickerKey = string | number
export type PickerRecord = { id: PickerKey } & Record<string, unknown>

export type PickerSearch = {
  like?: Record<string, string>
  where?: Record<string, string>
  sort?: Record<string, string>
}

type PopupPickerProps = {
    mode?: "single" | "multiple"
    value?: PickerKey | PickerKey[] | null
    records?: PickerRecord[]
    onChange?: (keys: PickerKey | PickerKey[] | null, records: PickerRecord[]) => void
    fetcher: (search: PickerSearch) => Promise<PickerRecord[]>
    displayFields?: string[]
    headers?: string[]
    displaySeparator?: string
  placeholder?: string
  title?: string
  description?: string
  className?: string
}

const labelOf = (r: PickerRecord, fields: string[], sep: string) =>
  fields
    .map((f) => (r[f] == null ? "" : String(r[f])))
    .filter(Boolean)
    .join(sep)

export function PopupPicker({
  mode = "single",
  value = null,
  records = [],
  onChange,
  fetcher,
  displayFields = ["name"],
  headers,
  displaySeparator = " - ",
  placeholder = "请选择",
  title = "选择",
  description,
  className,
}: PopupPickerProps) {
  const multiple = mode === "multiple"
  const [open, setOpen] = useState(false)
  const [list, setList] = useState<PickerRecord[]>([])
  const [loading, setLoading] = useState(false)
    const [picked, setPicked] = useState<string[]>([])
  const [sorting, setSorting] = useState<SortingState>([])

  const toKeys = (v: typeof value): string[] =>
    v == null ? [] : Array.isArray(v) ? v.map(String) : [String(v)]

    const columns = useMemo<ColumnDef<PickerRecord>[]>(() => {
    const cols: ColumnDef<PickerRecord>[] = displayFields.map((field, i) => ({
      id: field,
      accessorFn: (row) => row[field],
      header: headers?.[i] ?? field,
      filterFn: multiFilter,
      meta: { filterProp: "sort|text|" },
      cell: (info) => (info.getValue() == null ? "-" : String(info.getValue())),
    }))
    return cols
  }, [displayFields, headers])

  const table = useReactTable({
    data: list,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    filterFns: { multiFilter },
  })

    const columnFilters = table.getState().columnFilters
  const search = useMemo(
    () => assembleSearch(columnFilters, sorting),
    [columnFilters, sorting],
  )

  useEffect(() => {
    if (!open) return
    let alive = true
    setLoading(true)
    fetcher(search)
      .then((d) => {
        if (alive) setList(d)
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [open, search, fetcher])

    const handleOpenChange = (next: boolean) => {
    if (next) setPicked(toKeys(value))
    setOpen(next)
  }

  const toggle = (k: string) => {
    setPicked((prev) =>
      multiple
        ? prev.includes(k)
          ? prev.filter((x) => x !== k)
          : [...prev, k]
        : prev[0] === k
          ? []
          : [k],
    )
  }

  const confirm = () => {
        const byId = new Map<string, PickerRecord>()
    for (const r of [...records, ...list]) {
      if (picked.includes(String(r.id))) byId.set(String(r.id), r)
    }
    const merged = picked
      .map((k) => byId.get(k))
      .filter((r): r is PickerRecord => !!r)
        const keys = multiple ? merged.map((r) => r.id) : (merged[0]?.id ?? null)
    onChange?.(keys, merged)
    setOpen(false)
  }

  const display = records.length
    ? records.map((r) => labelOf(r, displayFields, displaySeparator)).join("、")
    : ""

  const rows = table.getRowModel().rows

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          className={cn("w-full justify-between font-normal", className)}
        >
          <span className={cn("truncate", !display && "text-muted-foreground")}>
            {display || placeholder}
          </span>
          <span className="ml-auto shrink-0 text-xs text-muted-foreground">
            {multiple && display ? `${records.length} 项` : ""}
          </span>
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>

        <div className="max-h-60 overflow-y-auto rounded-md border">
          <TableColumnFilterGroup>
            { }
            <table className="w-full caption-bottom text-xs">
            { }
            <TableHeader className="sticky top-0 z-10">
              {table.getHeaderGroups().map((hg) => (
                <TableRow key={hg.id}>
                  { }
                  <TableHead className="sticky top-0 z-10 w-10 bg-primary-tint" />
                  {hg.headers.map((header) => (
                    <TableHead key={header.id} className="sticky top-0 z-10 bg-primary-tint">
                      <div className="flex items-center gap-1">
                        {flexRender(header.column.columnDef.header, header.getContext())}
                        <TableColumnFilter
                          column={header.column}
                          filterProp={header.column.columnDef.meta?.filterProp}
                          checkboxOptions={header.column.columnDef.meta?.checkboxOptions}
                          radioOptions={header.column.columnDef.meta?.radioOptions}
                        />
                      </div>
                    </TableHead>
                  ))}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={displayFields.length + 1} className="h-24">
                    <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="size-4 animate-spin" /> 加载中…
                    </div>
                  </TableCell>
                </TableRow>
              ) : rows.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={displayFields.length + 1}
                    className="h-24 text-center text-muted-foreground"
                  >
                    暂无数据
                  </TableCell>
                </TableRow>
              ) : (
                rows.map((row) => {
                  const r = row.original
                  const key = String(r.id)
                  const checked = picked.includes(key)
                  return (
                    <TableRow
                      key={row.id}
                      data-state={checked ? "selected" : undefined}
                      className="cursor-pointer"
                      onClick={() => toggle(key)}
                    >
                      <TableCell className="w-10">
                        {multiple ? (
                          <Checkbox
                            checked={checked}
                            onCheckedChange={() => toggle(key)}
                            onClick={(e) => e.stopPropagation()}
                          />
                        ) : (
                                                                              <span
                            role="radio"
                            aria-checked={checked}
                            className={cn(
                              "flex size-4 items-center justify-center rounded-full border transition-colors",
                              checked ? "border-primary" : "border-input",
                            )}
                            onClick={(e) => e.stopPropagation()}
                          >
                            {checked && <span className="size-2 rounded-full bg-primary" />}
                          </span>
                        )}
                      </TableCell>
                      {row.getVisibleCells().map((cell) => (
                        <TableCell key={cell.id}>
                          {flexRender(cell.column.columnDef.cell, cell.getContext())}
                        </TableCell>
                      ))}
                    </TableRow>
                  )
                })
              )}
            </TableBody>
            </table>
          </TableColumnFilterGroup>
        </div>

        <DialogFooter className="items-center sm:justify-between">
          <span className="text-sm text-muted-foreground">
            已选 {picked.length} 项
          </span>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button onClick={confirm}>确定</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
