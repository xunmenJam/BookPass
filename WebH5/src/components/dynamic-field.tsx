import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FieldDef } from "@/types/client";

function optionsOf(field: FieldDef): { label: string; value: string }[] {
  if (Array.isArray(field.options)) return field.options;
  return [];
}

export function DynamicField({
  field,
  value,
  onChange,
}: {
  field: FieldDef;
  value: string | boolean | string[];
  onChange: (value: string | boolean | string[]) => void;
}) {
  const type = String(field.type ?? "Input");
  const opts = optionsOf(field);

  if (type === "Switch") {
    return (
      <div className="flex items-center justify-between gap-4 py-2">
        <Label className="text-sm">{field.label}</Label>
        <Switch checked={Boolean(value)} onCheckedChange={(v) => onChange(v)} aria-label={field.label} />
      </div>
    );
  }

  if (type === "Radio" || (type === "Select" && opts.length > 0 && opts.length <= 4)) {
    return (
      <div className="form-stack space-y-2">
        <Label className="text-sm">{field.label}{field.required && <span className="ml-0.5 text-destructive">*</span>}</Label>
        <RadioGroup
          value={String(value ?? "")}
          onValueChange={(v) => onChange(v)}
          className="flex flex-wrap gap-x-5 gap-y-2"
        >
          {opts.map((o) => (
            <div key={o.value} className="flex items-center gap-2">
              <RadioGroupItem value={o.value} id={`${field.key}-${o.value}`} />
              <Label htmlFor={`${field.key}-${o.value}`} className="text-sm font-normal">{o.label}</Label>
            </div>
          ))}
        </RadioGroup>
      </div>
    );
  }

  if (type === "Select") {
    return (
      <div className="form-stack space-y-2">
        <Label className="text-sm" htmlFor={field.key}>{field.label}{field.required && <span className="ml-0.5 text-destructive">*</span>}</Label>
        <Select value={String(value ?? "")} onValueChange={(v) => onChange(v)}>
          <SelectTrigger id={field.key} className="w-full"><SelectValue placeholder={field.placeholder || "请选择"} /></SelectTrigger>
          <SelectContent>
            {opts.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
    );
  }

  if (type === "Checkbox" || type === "MultipleSelect") {
    const arr = Array.isArray(value) ? value : [];
    return (
      <div className="form-stack space-y-2">
        <Label className="text-sm">{field.label}{field.required && <span className="ml-0.5 text-destructive">*</span>}</Label>
        <div className="flex flex-wrap gap-x-5 gap-y-2">
          {opts.map((o) => {
            const on = arr.includes(o.value);
            return (
              <button
                key={o.value}
                type="button"
                aria-pressed={on}
                onClick={() => onChange(on ? arr.filter((v) => v !== o.value) : [...arr, o.value])}
                className={`flex items-center gap-2 rounded-[var(--radius-control)] px-2 py-1 text-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${on ? "text-primary" : "text-muted-foreground"}`}
              >
                <span className={`flex size-4 items-center justify-center rounded-[var(--radius-control)] border ${on ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}>
                  {on && <span className="size-1.5 rounded-[var(--radius-control)] bg-primary-foreground" aria-hidden="true" />}
                </span>
                {o.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (type === "Date") {
    return (
      <div className="form-stack space-y-2">
        <Label className="text-sm" htmlFor={field.key}>{field.label}{field.required && <span className="ml-0.5 text-destructive">*</span>}</Label>
        <Input id={field.key} type="date" value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
      </div>
    );
  }

  if (type === "TextArea") {
    return (
      <div className="form-stack space-y-2">
        <Label className="text-sm" htmlFor={field.key}>{field.label}{field.required && <span className="ml-0.5 text-destructive">*</span>}</Label>
        <Textarea id={field.key} placeholder={field.placeholder || "请输入"} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
      </div>
    );
  }

  if (type === "InputNumber") {
    return (
      <div className="form-stack space-y-2">
        <Label className="text-sm" htmlFor={field.key}>{field.label}{field.required && <span className="ml-0.5 text-destructive">*</span>}</Label>
        <Input id={field.key} type="number" inputMode="numeric" placeholder={field.placeholder || "请输入"} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
      </div>
    );
  }

  return (
    <div className="form-stack space-y-2">
      <Label className="text-sm" htmlFor={field.key}>{field.label}{field.required && <span className="ml-0.5 text-destructive">*</span>}</Label>
      <Input id={field.key} placeholder={field.placeholder || "请输入"} value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} />
      {field.description && <p className="text-xs text-muted-foreground">{field.description}</p>}
    </div>
  );
}
