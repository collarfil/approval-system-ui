import { useMemo, useState } from "react";
import { Download, Timer } from "lucide-react";
import { useApprovalTime, useByDepartment, useByStatus, useSummary, useTrend, useUserActivity } from "@/shared/api/queries";
import type { UserActivity } from "@/shared/api/types";
import { formatHours, formatNumber, humanize } from "@/shared/lib/format";
import { Avatar, Button, Card, CardHeader, DataTable, PageHeader, Skeleton, StatCard, StatusBadge, Tabs, type Column } from "@/shared/ui";
import { BarList, TrendChart, fillDays } from "@/shared/ui/Charts";

function downloadCsv(name: string, rows: (string | number)[][]) {
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: name });
    a.click();
    URL.revokeObjectURL(url);
}

export default function ReportsPage() {
    const [days, setDays] = useState<"7" | "30" | "90" | "365">("30");
    const summary = useSummary();
    const trend = useTrend(Number(days));
    const byStatus = useByStatus();
    const byDept = useByDepartment();
    const time = useApprovalTime();
    const activity = useUserActivity();

    const trendData = useMemo(() => fillDays(trend.data ?? [], Number(days)), [trend.data, days]);
    const activityRows = useMemo(
        () => [...(activity.data ?? [])].sort((a, b) => b.approvalCount + b.requestCount - (a.approvalCount + a.requestCount)),
        [activity.data],
    );
    const s = summary.data;
    const decided = (s?.approvedRequests ?? 0) + (s?.rejectedRequests ?? 0);

    const columns: Column<UserActivity>[] = [
        {
            key: "user",
            header: "Person",
            cell: (u) => (
                <span className="flex items-center gap-2.5">
                    <Avatar name={u.userName} className="size-7 text-[11px]" />
                    <span className="font-medium text-slate-900">{u.userName}</span>
                </span>
            ),
        },
        { key: "req", header: "Requests raised", className: "text-right tabular-nums", cell: (u) => formatNumber(u.requestCount) },
        { key: "appr", header: "Approvals given", className: "text-right tabular-nums", cell: (u) => formatNumber(u.approvalCount) },
    ];

    return (
        <>
            <PageHeader
                title="Reports"
                description="Request volume, outcomes and approval speed across the organisation."
                actions={
                    <Button
                        variant="secondary"
                        icon={<Download className="size-4" />}
                        onClick={() =>
                            downloadCsv(`request-trend-${days}d.csv`, [["Date", "Requests"], ...trendData.map((p) => [p.date, p.count])])
                        }
                    >
                        Export trend CSV
                    </Button>
                }
            />

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard label="Total requests" value={formatNumber(s?.totalRequests ?? 0)} loading={summary.isLoading} />
                <StatCard
                    label="Approval rate"
                    value={decided ? `${Math.round(((s?.approvedRequests ?? 0) / decided) * 100)}%` : "—"}
                    loading={summary.isLoading}
                    hint={`${formatNumber(s?.approvedRequests ?? 0)} approved, ${formatNumber(s?.rejectedRequests ?? 0)} rejected`}
                />
                <StatCard label="In flight" value={formatNumber(s?.pendingApprovalSteps ?? 0)} loading={summary.isLoading} hint="Approval steps awaiting a decision" />
                <StatCard label="Escalated" value={formatNumber(s?.escalatedRequests ?? 0)} loading={summary.isLoading} hint="Currently with a higher authority" />
            </div>

            <Card className="mt-6">
                <CardHeader
                    title="Requests created per day"
                    description={`${formatNumber(trendData.reduce((a, p) => a + p.count, 0))} in the selected period`}
                    action={
                        <Tabs
                            value={days}
                            onChange={setDays}
                            tabs={[
                                { value: "7", label: "7d" },
                                { value: "30", label: "30d" },
                                { value: "90", label: "90d" },
                                { value: "365", label: "1y" },
                            ]}
                        />
                    }
                />
                <div className="px-3 pb-4 pt-5">{trend.isLoading ? <Skeleton className="mx-2 h-[300px]" /> : <TrendChart data={trendData} height={300} />}</div>
            </Card>

            <div className="mt-6 grid gap-6 lg:grid-cols-3">
                <Card>
                    <CardHeader title="By status" />
                    <div className="p-5">
                        {byStatus.isLoading ? (
                            <Skeleton className="h-48" />
                        ) : (
                            <BarList
                                items={[...(byStatus.data ?? [])]
                                    .sort((a, b) => b.count - a.count)
                                    .map((x) => ({ key: x.status, title: humanize(x.status), label: <StatusBadge status={x.status} />, value: x.count }))}
                            />
                        )}
                    </div>
                </Card>
                <Card>
                    <CardHeader title="By department" description="Requester's department" />
                    <div className="p-5">
                        {byDept.isLoading ? (
                            <Skeleton className="h-48" />
                        ) : (
                            <BarList items={[...(byDept.data ?? [])].sort((a, b) => b.count - a.count).map((x) => ({ key: x.department, label: x.department, value: x.count }))} />
                        )}
                    </div>
                </Card>
                <Card>
                    <CardHeader title="Time to decision" description="From request creation to each approval (API rounds to 0.1 h)" />
                    <div className="p-5">
                        <div className="flex items-center gap-3">
                            <span className="rounded-lg bg-violet-50 p-2.5 text-violet-600">
                                <Timer className="size-5" />
                            </span>
                            <div>
                                <p className="text-xs text-slate-500">Average</p>
                                <p className="text-3xl font-semibold tracking-tight">{time.isLoading ? "…" : formatHours(time.data?.averageHours ?? 0)}</p>
                            </div>
                        </div>
                        <dl className="mt-6 space-y-3 text-sm">
                            <div className="flex justify-between border-b border-slate-100 pb-3">
                                <dt className="text-slate-500">Fastest</dt>
                                <dd className="font-medium">{formatHours(time.data?.minHours ?? 0)}</dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-slate-500">Slowest</dt>
                                <dd className="font-medium">{formatHours(time.data?.maxHours ?? 0)}</dd>
                            </div>
                        </dl>
                    </div>
                </Card>
            </div>

            <Card className="mt-6">
                <CardHeader
                    title="People activity"
                    description="Requests raised and approvals given per person"
                    action={
                        <Button
                            size="sm"
                            variant="ghost"
                            icon={<Download className="size-4" />}
                            onClick={() =>
                                downloadCsv("user-activity.csv", [["Person", "Requests raised", "Approvals given"], ...activityRows.map((u) => [u.userName, u.requestCount, u.approvalCount])])
                            }
                        >
                            CSV
                        </Button>
                    }
                />
                {activity.isLoading ? <Skeleton className="m-5 h-40" /> : <DataTable columns={columns} rows={activityRows} rowKey={(u) => u.userId} />}
            </Card>
        </>
    );
}
