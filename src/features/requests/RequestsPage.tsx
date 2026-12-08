import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Plus } from "lucide-react";
import { useMyRequests, useRequests } from "@/shared/api/queries";
import type { ApprovalRequest, RequestStatus } from "@/shared/api/types";
import { useAuth } from "@/shared/auth/useAuth";
import { formatDate, formatMoney, timeAgo } from "@/shared/lib/format";
import { cn } from "@/shared/lib/cn";
import { Button, Card, DataTable, EmptyState, ErrorState, PageHeader, SearchInput, SkeletonRows, StatusBadge, Tabs, type Column } from "@/shared/ui";
import RequestFormModal from "./RequestFormModal";

type Scope = "mine" | "all";
const filters: { value: "all" | RequestStatus | "open"; label: string }[] = [
    { value: "all", label: "All" },
    { value: "open", label: "Awaiting approval" },
    { value: "Draft", label: "Drafts" },
    { value: "ReturnedForRevision", label: "Returned" },
    { value: "Approved", label: "Approved" },
    { value: "Rejected", label: "Rejected" },
    { value: "Cancelled", label: "Cancelled" },
];
const OPEN: RequestStatus[] = ["Pending", "InProgress", "Escalated"];

export default function RequestsPage() {
    const navigate = useNavigate();
    const { isAdmin } = useAuth();
    const [scope, setScope] = useState<Scope>("mine");
    const [status, setStatus] = useState<(typeof filters)[number]["value"]>("all");
    const [search, setSearch] = useState("");
    const [creating, setCreating] = useState(false);

    const mine = useMyRequests();
    const all = useRequests(scope === "all");
    const query = scope === "mine" ? mine : all;

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();
        return (query.data ?? [])
            .filter((r) => (status === "all" ? true : status === "open" ? OPEN.includes(r.status) : r.status === status))
            .filter(
                (r) =>
                    !q ||
                    r.title?.toLowerCase().includes(q) ||
                    r.workflowDefinitionName?.toLowerCase().includes(q) ||
                    r.requestedByName?.toLowerCase().includes(q),
            )
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }, [query.data, status, search]);

    const counts = useMemo(() => {
        const data = query.data ?? [];
        return {
            open: data.filter((r) => OPEN.includes(r.status)).length,
            Draft: data.filter((r) => r.status === "Draft").length,
            ReturnedForRevision: data.filter((r) => r.status === "ReturnedForRevision").length,
        } as Record<string, number>;
    }, [query.data]);

    const columns: Column<ApprovalRequest>[] = [
        {
            key: "title",
            header: "Request",
            cell: (r) => (
                <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{r.title}</p>
                    <p className="truncate text-xs text-slate-500">{r.workflowDefinitionName}</p>
                </div>
            ),
        },
        ...(scope === "all"
            ? [{ key: "by", header: "Requester", hideBelow: "md" as const, cell: (r: ApprovalRequest) => r.requestedByName ?? "—" }]
            : []),
        { key: "amount", header: "Amount", className: "text-right tabular-nums", cell: (r) => <span className="font-medium">{formatMoney(r.amount)}</span> },
        { key: "status", header: "Status", cell: (r) => <StatusBadge status={r.status} /> },
        {
            key: "cycle",
            header: "Cycle",
            hideBelow: "lg",
            cell: (r) => (r.submissionCycle > 1 ? <span className="text-xs text-slate-500">Resubmitted ×{r.submissionCycle - 1}</span> : <span className="text-slate-300">—</span>),
        },
        {
            key: "created",
            header: "Created",
            hideBelow: "sm",
            cell: (r) => (
                <span title={formatDate(r.createdAt)} className="text-slate-500">
                    {timeAgo(r.createdAt)}
                </span>
            ),
        },
    ];

    return (
        <>
            <PageHeader
                title="Requests"
                description="Raise new requests and follow them through every approval level."
                actions={
                    <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
                        New request
                    </Button>
                }
            />

            <Card>
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
                    <Tabs
                        value={scope}
                        onChange={setScope}
                        tabs={[
                            { value: "mine", label: "My requests", count: mine.data?.length },
                            { value: "all", label: isAdmin ? "All requests" : "Involving me" },
                        ]}
                    />
                    <SearchInput value={search} onChange={setSearch} placeholder="Search title, workflow, requester…" className="lg:w-72" />
                </div>
                <div className="scroll-thin flex gap-1.5 overflow-x-auto border-b border-slate-100 px-4 py-2.5">
                    {filters.map((f) => (
                        <button
                            key={f.value}
                            onClick={() => setStatus(f.value)}
                            className={cn(
                                "whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium transition",
                                status === f.value ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100",
                            )}
                        >
                            {f.label}
                            {!!counts[f.value] && <span className="ml-1.5 opacity-70">{counts[f.value]}</span>}
                        </button>
                    ))}
                </div>
                {query.isLoading ? (
                    <SkeletonRows />
                ) : query.isError ? (
                    <ErrorState error={query.error} onRetry={() => query.refetch()} />
                ) : (
                    <DataTable
                        columns={columns}
                        rows={rows}
                        rowKey={(r) => r.id}
                        onRowClick={(r) => navigate(`/requests/${r.id}`)}
                        empty={
                            <EmptyState
                                icon={<FileText />}
                                title={search || status !== "all" ? "No matching requests" : "No requests yet"}
                                description={
                                    search || status !== "all"
                                        ? "Try a different filter or search term."
                                        : "Raise your first request. It will be routed automatically through the workflow's approval levels."
                                }
                                action={
                                    !search &&
                                    status === "all" && (
                                        <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
                                            New request
                                        </Button>
                                    )
                                }
                            />
                        }
                    />
                )}
            </Card>

            <RequestFormModal open={creating} onClose={() => setCreating(false)} />
        </>
    );
}
