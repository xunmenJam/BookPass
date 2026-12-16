import { ArrowLeft, type LucideIcon } from "lucide-react";
import { useNavigate } from "react-router-dom";

export function PageHeading({
  title,
  subtitle,
  icon: Icon,
  back = false,
}: {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  back?: boolean;
}) {
  const navigate = useNavigate();
  return (
    <div className="mb-6">
      <div className="flex items-center gap-3">
        {back && (
          <button
            type="button"
            aria-label="返回"
            onClick={() => navigate(-1)}
            className="surface flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <ArrowLeft className="size-5" strokeWidth={1.6} aria-hidden="true" />
          </button>
        )}
        {Icon && (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-primary/12 text-primary">
            <Icon className="size-5" strokeWidth={1.6} aria-hidden="true" />
          </span>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-semibold tracking-[-0.025em] md:text-3xl">{title}</h1>
          {subtitle && <p className="mt-1 truncate text-sm text-muted-foreground">{subtitle}</p>}
        </div>
      </div>
    </div>
  );
}
