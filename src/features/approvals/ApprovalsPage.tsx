import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ClipboardCheck, Clock, ExternalLink } from "lucide-react";
import { useMyQueue, useQueueFor, useUsers } from "@/shared/api/queries";
import type { ApprovalAction, PendingApproval } from "@/shared/api/types";
import { useAuth } from "@/shared/auth/useAuth";
import { cn } from "@/shared/lib/cn";
import { formatMoney, timeAgo } from "@/shared/lib/format";
import { Avatar, Button, Card, EmptyState, ErrorState, PageHeader, SearchInput, Select, SkeletonRows, StatusBadge } from "@/shared/ui";
import { ApprovalActionModal, actionButtons, type ActionTarget } from "./ApprovalActionModal";

const hoursSince = (iso?: string | null) => (iso ? (Date.now() - new Date(iso).getTime()) / 36e5 : 0);

function QueueItem({ item, readOnly, onAct }: { item: PendingApproval; readOnly: boolean; onAct: (a: ApprovalAction) => void }) {
    const age = hoursSince(item.assignedAt ?? item.createdAt);
    return (
        <li className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
            <div className="flex min-w-0 flex-1 gap-4">
                <Avatar name={item.requestedByName} className="size-10 text-sm" />
                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <Link to={`/requests/${item.requestId}`} className="truncate font-semibold text-slate-900 hover:text-brand-600">
                            {item.title}
                        </Link>
                        <StatusBadge status={item.status} />
                    </div>
                    <p className="mt-0.5 text-sm text-slate-500">
                        {item.requestedByName} · Level {item.stepOrder} · {item.stepName}
                    </p>
                    {item.description && <p className="mt-1.5 line-clamp-1 text-sm text-slate-600">{item.description}</p>}
                </div>
            </div>
            <div className="flex shrink-0 items-center gap-6 lg:w-44 lg:justify-end">
                <div className="lg:text-right">
                    <p className="text-lg font-semibold tabular-nums text-slate-900">{formatMoney(item.amount)}</p>
                    <p className={cn("flex items-center gap-1 text-xs lg:justify-end", age > 48 ? "font-medium text-amber-700" : "text-slate-500")}>
                        <Clock className="size-3" /> waiting {timeAgo(item.assignedAt ?? item.createdAt).replace(" ago", "")}
                    </p>
                </div>
            </div>
            <div className="flex flex-wrap gap-2 lg:flex-nowrap lg:justify-end">
                {readOnly ? (
                    <Link to={`/requests/${item.requestId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline">
                        Open <ExternalLink className="size-3.5" />
                    </Link>
                ) : (
                    actionButtons.map((b) => (
                        <Button key={b.action} size="sm" variant={b.variant} icon={b.icon} onClick={() => onAct(b.action)}>
                            {b.label}
                        </Button>
                    ))
                )}
            </div>
        </li>
    );
}

export default function ApprovalsPage() {
    const { isAdmin, user } = useAuth();
    const [viewing, setViewing] = useState<string>("");
    const [search, setSearch] = useState("");
    const [pending, setPending] = useState<{ action: ApprovalAction; target: ActionTarget } | null>(null);

    const mine = useMyQueue();
    const other = useQueueFor(viewing || null);
    const users = useUsers();
    const query = viewing ? other : mine;
    const readOnly = !!viewing && viewing !== user?.id;

    const items = useMemo(() => {
        const q = search.trim().toLowerCase();
        return (query.data ?? [])
            .filter((i) => !q || i.title?.toLowerCase().includes(q) || i.requestedByName?.toLowerCase().includes(q))
            .sort((a, b) => (a.assignedAt ?? a.createdAt).localeCompare(b.assignedAt ?? b.createdAt));
    }, [query.data, search]);

    const total = items.reduce((s, i) => s + i.amount, 0);
    const overdue = items.filter((i) => hoursSince(i.assignedAt ?? i.createdAt) > 48).length;

    return (
        <>
            <PageHeader
                title="Approvals"
                description="Requests waiting for a decision, oldest first. Only the current level's assignee can act."
                actions={
                    isAdmin && (
                        <Select value={viewing} onChange={(e) => setViewing(e.target.value)} className="w-64">
                            <option value="">My queue</option>
                            {(users.data ?? [])
                                .filter((u) => u.isActive && u.id !== user?.id)
                                .sort((a, b) => a.firstName.localeCompare(b.firstName))
                                .map((u) => (
                                    <option key={u.id} value={u.id}>
                                        Queue of {u.firstName} {u.lastName}
                                    </option>
                                ))}
                        </Select>
                    )
                }
            />

            <div className="mb-6 grid gap-4 sm:grid-cols-3">
                <Card className="p-4">
                    <p className="text-xs font-medium text-slate-500">Waiting</p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums">{items.length}</p>
                </Card>
                <Card className="p-4">
                    <p className="text-xs font-medium text-slate-500">Total value</p>
                    <p className="mt-1 text-2xl font-semibold tabular-nums">{formatMoney(total)}</p>
                </Card>
                <Card className="p-4">
                    <p className="text-xs font-medium text-slate-500">Waiting over 48 hours</p>
                    <p className={cn("mt-1 text-2xl font-semibold tabular-nums", overdue && "text-amber-700")}>{overdue}</p>
                </Card>
            </div>

            <Card>
                <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-4">
                    <p className="text-sm font-semibold">{readOnly ? "Read-only view of another person's queue" : "Your queue"}</p>
                    <SearchInput value={search} onChange={setSearch} placeholder="Search…" className="w-56" />
                </div>
                {query.isLoading ? (
                    <SkeletonRows rows={4} />
                ) : query.isError ? (
                    <ErrorState error={query.error} onRetry={() => query.refetch()} />
                ) : items.length === 0 ? (
                    <EmptyState
                        icon={<ClipboardCheck />}
                        title={search ? "No matches" : "You're all caught up"}
                        description={search ? "Try a different search." : "Nothing is waiting for a decision right now."}
                    />
                ) : (
                    <ul className="divide-y divide-slate-100">
                        {items.map((item) => (
                            <QueueItem
                                key={item.approvalStepId}
                                item={item}
                                readOnly={readOnly}
                                onAct={(action) =>
                                    setPending({
                                        action,
                                        target: {
                                            requestId: item.requestId,
                                            title: item.title,
                                            amount: item.amount,
                                            rowVersion: item.rowVersion,
                                            stepName: item.stepName,
                                            stepOrder: item.stepOrder,
                                            requestedByName: item.requestedByName,
                                        },
                                    })
                                }
                            />
                        ))}
                    </ul>
                )}
            </Card>

            <ApprovalActionModal action={pending?.action ?? null} target={pending?.target ?? null} onClose={() => setPending(null)} />
        </>
    );
}
