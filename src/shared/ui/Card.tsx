import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/shared/lib/cn";

export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
    return <div className={cn("rounded-xl border border-slate-200 bg-white shadow-xs", className)} {...rest} />;
}

export function CardHeader({
    title,
    description,
    action,
    className,
}: {
    title: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    className?: string;
}) {
    return (
        <div className={cn("flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4", className)}>
            <div className="min-w-0">
                <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
                {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
            </div>
            {action}
        </div>
    );
}

export function PageHeader({
    title,
    description,
    actions,
    eyebrow,
}: {
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    eyebrow?: ReactNode;
}) {
    return (
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
                {eyebrow && <div className="mb-1 text-xs font-medium text-slate-500">{eyebrow}</div>}
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
                {description && <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>}
            </div>
            {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
    );
}

export function StatCard({
    label,
    value,
    icon,
    hint,
    tone = "slate",
    loading,
}: {
    label: string;
    value: ReactNode;
    icon?: ReactNode;
    hint?: ReactNode;
    tone?: "slate" | "brand" | "amber" | "emerald" | "rose" | "violet" | "sky";
    loading?: boolean;
}) {
    const tones = {
        slate: "bg-slate-100 text-slate-600",
        brand: "bg-brand-50 text-brand-600",
        amber: "bg-amber-50 text-amber-600",
        emerald: "bg-emerald-50 text-emerald-600",
        rose: "bg-rose-50 text-rose-600",
        violet: "bg-violet-50 text-violet-600",
        sky: "bg-sky-50 text-sky-600",
    };
    return (
        <Card className="p-5">
            <div className="flex items-start justify-between gap-3">
                <p className="text-sm font-medium text-slate-500">{label}</p>
                {icon && <span className={cn("rounded-lg p-2 [&>svg]:size-4", tones[tone])}>{icon}</span>}
            </div>
            {loading ? (
                <div className="mt-3 h-8 w-20 animate-pulse rounded bg-slate-100" />
            ) : (
                <p className="mt-2 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">{value}</p>
            )}
            {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
        </Card>
    );
}
