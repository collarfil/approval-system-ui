import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    AlertCircle,
    ArrowRight,
    ArrowUpRight,
    CheckCircle2,
    ClipboardCheck,
    Clock,
    FileText,
    GitBranch,
    Plus,
    Timer,
    Users,
    XCircle,
} from "lucide-react";
import { useApprovalTime, useByStatus, useMyQueue, useMyRequests, useSummary, useTrend } from "@/shared/api/queries";
import { EDITABLE, IN_FLIGHT } from "@/shared/api/types";
import { useAuth } from "@/shared/auth/useAuth";
import { formatHours, formatMoney, formatNumber, humanize, timeAgo } from "@/shared/lib/format";
import { Avatar, Button, ButtonLink, Card, CardHeader, EmptyState, Skeleton, StatCard, StatusBadge, Tabs } from "@/shared/ui";
import { BarList, TrendChart, fillDays } from "@/shared/ui/Charts";
import RequestFormModal from "@/features/requests/RequestFormModal";

function greeting() {
    const h = new Date().getHours();
    return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function DashboardPage() {
    const { user, isAdmin } = useAuth();
    const navigate = useNavigate();
    const [creating, setCreating] = useState(false);
    const [days, setDays] = useState<"7" | "30" | "90">("30");

    const queue = useMyQueue();
    const mine = useMyRequests();
    const summary = useSummary();
    const trend = useTrend(Number(days));
    const byStatus = useByStatus();
    const time = useApprovalTime();

    const my = useMemo(() => {
        const list = mine.data ?? [];
        return {
            open: list.filter((r) => IN_FLIGHT.includes(r.status)).length,
            attention: list.filter((r) => EDITABLE.includes(r.status)).length,
            approved: list.filter((r) => r.status === "Approved").length,
            recent: [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5),
            returned: list.filter((r) => r.status === "ReturnedForRevision"),
        };
    }, [mine.data]);

    const queueTop = useMemo(
        () => [...(queue.data ?? [])].sort((a, b) => (a.assignedAt ?? a.createdAt).localeCompare(b.assignedAt ?? b.createdAt)).slice(0, 5),
        [queue.data],
    );
    const trendData = useMemo(() => fillDays(trend.data ?? [], Number(days)), [trend.data, days]);
    const trendTotal = trendData.reduce((s, p) => s + p.count, 0);
    const s = summary.data;

    return (
        <>
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-sm text-slate-500">{new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</p>
                    <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
                        {greeting()}, {user?.fullName.split(" ")[0]}
                    </h1>
                </div>
                <div className="flex gap-2">
                    <ButtonLink to="/approvals" variant="secondary" icon={<ClipboardCheck className="size-4" />}>
                        Review queue
                    </ButtonLink>
                    <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
                        New request
                    </Button>
                </div>
            </div>

            {my.returned.length > 0 && (
                <Link
                    to={`/requests/${my.returned[0].id}`}
                    className="mb-6 flex items-center gap-3 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-900 hover:bg-orange-100/70"
                >
                    <AlertCircle className="size-4 shrink-0" />
                    <span className="flex-1">
                        <span className="font-semibold">{my.returned.length === 1 ? "A request was" : `${my.returned.length} requests were`} returned to you for changes.</span>{" "}
                        Update and resubmit {my.returned.length === 1 ? `“${my.returned[0].title}”` : "them"} to continue.
                    </span>
                    <ArrowRight className="size-4" />
                </Link>
            )}

            {/* Personal */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Awaiting my decision" value={queue.data?.length ?? 0} loading={queue.isLoading} icon={<ClipboardCheck />} tone="brand" hint="In your approval queue" />
                <StatCard label="My open requests" value={my.open} loading={mine.isLoading} icon={<Clock />} tone="sky" hint="Moving through approval" />
                <StatCard label="Needs my attention" value={my.attention} loading={mine.isLoading} icon={<AlertCircle />} tone="amber" hint="Drafts and returned requests" />
                <StatCard label="My approved requests" value={my.approved} loading={mine.isLoading} icon={<CheckCircle2 />} tone="emerald" hint={`of ${mine.data?.length ?? 0} raised`} />
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-3">
                <Card className="xl:col-span-2">
                    <CardHeader
                        title="Waiting for your decision"
                        description="Oldest first"
                        action={
                            <Link to="/approvals" className="text-sm font-medium text-brand-600 hover:text-brand-700">
                                View all
                            </Link>
                        }
                    />
                    {queue.isLoading ? (
                        <div className="space-y-3 p-5">
                            {[0, 1, 2].map((i) => (
                                <Skeleton key={i} className="h-12" />
                            ))}
                        </div>
                    ) : queueTop.length === 0 ? (
                        <EmptyState icon={<CheckCircle2 />} title="You're all caught up" description="No requests are waiting for your decision." />
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {queueTop.map((q) => (
                                <li key={q.approvalStepId}>
                                    <button onClick={() => navigate(`/requests/${q.requestId}`)} className="flex w-full items-center gap-4 px-5 py-3.5 text-left hover:bg-slate-50">
                                        <Avatar name={q.requestedByName} />
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium text-slate-900">{q.title}</p>
                                            <p className="truncate text-xs text-slate-500">
                                                {q.requestedByName} · Level {q.stepOrder} · {q.stepName}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-sm font-semibold tabular-nums">{formatMoney(q.amount)}</p>
                                            <p className="text-xs text-slate-500">{timeAgo(q.assignedAt ?? q.createdAt)}</p>
                                        </div>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>

                <Card>
                    <CardHeader
                        title="My recent requests"
                        action={
                            <Link to="/requests" className="text-sm font-medium text-brand-600 hover:text-brand-700">
                                View all
                            </Link>
                        }
                    />
                    {mine.isLoading ? (
                        <div className="space-y-3 p-5">
                            {[0, 1, 2].map((i) => (
                                <Skeleton key={i} className="h-10" />
                            ))}
                        </div>
                    ) : my.recent.length === 0 ? (
                        <EmptyState
                            icon={<FileText />}
                            title="No requests yet"
                            action={
                                <Button size="sm" icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
                                    New request
                                </Button>
                            }
                        />
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {my.recent.map((r) => (
                                <li key={r.id}>
                                    <Link to={`/requests/${r.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50">
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium text-slate-900">{r.title}</p>
                                            <p className="text-xs text-slate-500">
                                                {formatMoney(r.amount)} · {timeAgo(r.createdAt)}
                                            </p>
                                        </div>
                                        <StatusBadge status={r.status} />
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>
            </div>

            {/* Organisation */}
            <div className="mb-4 mt-10 flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">Organisation overview</h2>
                <Link to="/reports" className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700">
                    Full reports <ArrowRight className="size-4" />
                </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Total requests" value={formatNumber(s?.totalRequests ?? 0)} loading={summary.isLoading} icon={<FileText />} />
                <StatCard label="Pending approval steps" value={formatNumber(s?.pendingApprovalSteps ?? 0)} loading={summary.isLoading} icon={<Clock />} tone="amber" />
                <StatCard
                    label="Approved"
                    value={formatNumber(s?.approvedRequests ?? 0)}
                    loading={summary.isLoading}
                    icon={<CheckCircle2 />}
                    tone="emerald"
                    hint={s?.totalRequests ? `${Math.round((s.approvedRequests / s.totalRequests) * 100)}% of all requests` : undefined}
                />
                <StatCard
                    label="Rejected · Escalated"
                    value={
                        <span className="flex items-baseline gap-2">
                            {formatNumber(s?.rejectedRequests ?? 0)}
                            <span className="text-lg text-slate-400">·</span>
                            {formatNumber(s?.escalatedRequests ?? 0)}
                        </span>
                    }
                    loading={summary.isLoading}
                    icon={<XCircle />}
                    tone="rose"
                />
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-3">
                <Card className="flex flex-col xl:col-span-2">
                    <CardHeader
                        title="Request volume"
                        description={`${formatNumber(trendTotal)} requests created in the last ${days} days`}
                        action={
                            <Tabs
                                value={days}
                                onChange={setDays}
                                tabs={[
                                    { value: "7", label: "7d" },
                                    { value: "30", label: "30d" },
                                    { value: "90", label: "90d" },
                                ]}
                            />
                        }
                    />
                    <div className="min-h-[260px] flex-1 px-3 pb-4 pt-5">{trend.isLoading ? <Skeleton className="mx-2 h-full" /> : <TrendChart data={trendData} height="100%" />}</div>
                </Card>
                <div className="space-y-6">
                    <Card>
                        <CardHeader title="Requests by status" />
                        <div className="p-5">
                            {byStatus.isLoading ? (
                                <Skeleton className="h-40" />
                            ) : (
                                <BarList
                                    items={[...(byStatus.data ?? [])]
                                        .sort((a, b) => b.count - a.count)
                                        .map((x) => ({ key: x.status, title: humanize(x.status), label: <StatusBadge status={x.status} />, value: x.count }))}
                                />
                            )}
                        </div>
                    </Card>
                    <Card className="p-5">
                        <div className="flex items-center gap-3">
                            <span className="rounded-lg bg-violet-50 p-2 text-violet-600">
                                <Timer className="size-4" />
                            </span>
                            <div>
                                <p className="text-sm font-medium text-slate-500">Average time to decision</p>
                                <p className="text-2xl font-semibold tracking-tight">{time.isLoading ? "…" : formatHours(time.data?.averageHours ?? 0)}</p>
                            </div>
                        </div>
                        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm">
                            <div>
                                <p className="text-xs text-slate-500">Fastest</p>
                                <p className="font-medium">{formatHours(time.data?.minHours ?? 0)}</p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500">Slowest</p>
                                <p className="font-medium">{formatHours(time.data?.maxHours ?? 0)}</p>
                            </div>
                        </div>
                    </Card>
                </div>
            </div>

            {isAdmin && s && (
                <Card className="mt-6">
                    <CardHeader title="System configuration" description="Administrator view" />
                    <div className="grid grid-cols-2 divide-x divide-y divide-slate-100 sm:grid-cols-4 sm:divide-y-0">
                        {[
                            { label: "Active users", value: s.totalUsers, to: "/users", icon: <Users className="size-4" /> },
                            { label: "Departments", value: s.totalDepartments, to: "/departments", icon: <ArrowUpRight className="size-4" /> },
                            { label: "Roles", value: s.totalRoles, to: "/roles", icon: <ArrowUpRight className="size-4" /> },
                            { label: "Active workflows", value: `${s.activeWorkflowDefinitions}/${s.totalWorkflowDefinitions}`, to: "/workflows", icon: <GitBranch className="size-4" /> },
                        ].map((x) => (
                            <Link key={x.label} to={x.to} className="group flex items-center justify-between px-5 py-4 hover:bg-slate-50">
                                <div>
                                    <p className="text-xs text-slate-500">{x.label}</p>
                                    <p className="text-xl font-semibold tabular-nums">{x.value}</p>
                                </div>
                                <span className="text-slate-300 group-hover:text-brand-600">{x.icon}</span>
                            </Link>
                        ))}
                    </div>
                </Card>
            )}

            <RequestFormModal open={creating} onClose={() => setCreating(false)} />
        </>
    );
}
