import type { ReactNode } from "react";
import {
    AlertTriangle,
    ArrowUpRight,
    Ban,
    CheckCircle2,
    CircleDashed,
    Clock,
    FilePen,
    RotateCcw,
    Shuffle,
    XCircle,
} from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { humanize } from "@/shared/lib/format";

type Tone = "slate" | "brand" | "amber" | "emerald" | "rose" | "violet" | "sky" | "orange";

const tones: Record<Tone, string> = {
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
    brand: "bg-brand-50 text-brand-700 ring-brand-200",
    amber: "bg-amber-50 text-amber-800 ring-amber-200",
    emerald: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    rose: "bg-rose-50 text-rose-700 ring-rose-200",
    violet: "bg-violet-50 text-violet-700 ring-violet-200",
    sky: "bg-sky-50 text-sky-700 ring-sky-200",
    orange: "bg-orange-50 text-orange-700 ring-orange-200",
};

export function Badge({ tone = "slate", icon, children, className }: { tone?: Tone; icon?: ReactNode; children: ReactNode; className?: string }) {
    return (
        <span
            className={cn(
                "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset [&>svg]:size-3",
                tones[tone],
                className,
            )}
        >
            {icon}
            {children}
        </span>
    );
}

/** Status is never conveyed by color alone: each badge carries an icon and a label. */
const statusStyles: Record<string, { tone: Tone; icon: ReactNode; label?: string }> = {
    Draft: { tone: "slate", icon: <FilePen /> },
    Pending: { tone: "amber", icon: <Clock /> },
    InProgress: { tone: "sky", icon: <CircleDashed />, label: "In progress" },
    Approved: { tone: "emerald", icon: <CheckCircle2 /> },
    Rejected: { tone: "rose", icon: <XCircle /> },
    Escalated: { tone: "violet", icon: <ArrowUpRight /> },
    Cancelled: { tone: "slate", icon: <Ban /> },
    ReturnedForRevision: { tone: "orange", icon: <RotateCcw />, label: "Returned" },
    Returned: { tone: "orange", icon: <RotateCcw /> },
    Reassigned: { tone: "slate", icon: <Shuffle /> },
    Skipped: { tone: "slate", icon: <CircleDashed /> },
    Waiting: { tone: "slate", icon: <Clock /> },
};

export function StatusBadge({ status, className }: { status?: string | null; className?: string }) {
    const s: { tone: Tone; icon: ReactNode; label?: string } = (status && statusStyles[status]) || { tone: "slate", icon: <AlertTriangle /> };
    return (
        <Badge tone={s.tone} icon={s.icon} className={className}>
            {s.label ?? humanize(status)}
        </Badge>
    );
}

export function ActiveBadge({ active }: { active: boolean }) {
    return active ? (
        <Badge tone="emerald" icon={<CheckCircle2 />}>
            Active
        </Badge>
    ) : (
        <Badge tone="slate" icon={<Ban />}>
            Inactive
        </Badge>
    );
}
