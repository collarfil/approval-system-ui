import type { ReactNode } from "react";
import { AlertCircle, Inbox, Loader2 } from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { getErrorMessage } from "@/shared/api/http";
import { Button } from "./Button";

export function Spinner({ className }: { className?: string }) {
    return <Loader2 className={cn("size-5 animate-spin text-slate-400", className)} />;
}

export function PageLoader() {
    return (
        <div className="flex min-h-[40vh] items-center justify-center">
            <Spinner className="size-6" />
        </div>
    );
}

export function Skeleton({ className }: { className?: string }) {
    return <div className={cn("animate-pulse rounded-md bg-slate-100", className)} />;
}

export function SkeletonRows({ rows = 5 }: { rows?: number }) {
    return (
        <div className="space-y-3 p-5">
            {Array.from({ length: rows }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
            ))}
        </div>
    );
}

export function EmptyState({
    icon,
    title,
    description,
    action,
    className,
}: {
    icon?: ReactNode;
    title: string;
    description?: ReactNode;
    action?: ReactNode;
    className?: string;
}) {
    return (
        <div className={cn("flex flex-col items-center justify-center px-6 py-14 text-center", className)}>
            <div className="mb-3 rounded-full bg-slate-100 p-3 text-slate-400 [&>svg]:size-6">{icon ?? <Inbox />}</div>
            <p className="text-sm font-semibold text-slate-900">{title}</p>
            {description && <p className="mt-1 max-w-sm text-sm text-slate-500">{description}</p>}
            {action && <div className="mt-4">{action}</div>}
        </div>
    );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
    return (
        <EmptyState
            icon={<AlertCircle className="text-rose-500" />}
            title="Could not load this data"
            description={getErrorMessage(error)}
            action={
                onRetry && (
                    <Button variant="secondary" size="sm" onClick={onRetry}>
                        Try again
                    </Button>
                )
            }
        />
    );
}

export function Avatar({ name, className }: { name?: string | null; className?: string }) {
    const text = (name ?? "?")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]!.toUpperCase())
        .join("");
    // Stable tint per name.
    const palette = ["bg-brand-100 text-brand-700", "bg-sky-100 text-sky-700", "bg-emerald-100 text-emerald-700", "bg-amber-100 text-amber-800", "bg-violet-100 text-violet-700", "bg-rose-100 text-rose-700"];
    const idx = [...(name ?? "")].reduce((a, c) => a + c.charCodeAt(0), 0) % palette.length;
    return (
        <span className={cn("inline-flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold", palette[idx], className)}>
            {text || "?"}
        </span>
    );
}
