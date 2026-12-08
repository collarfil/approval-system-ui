import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ScrollText } from "lucide-react";
import { useAuditLogs, useLookups } from "@/shared/api/queries";
import type { AuditLog } from "@/shared/api/types";
import { formatDateTime, timeAgo } from "@/shared/lib/format";
import { Avatar, Badge, Card, DataTable, EmptyState, ErrorState, PageHeader, SearchInput, Select, SkeletonRows, type Column } from "@/shared/ui";

const actionTone = (a: string) => {
    const x = a.toLowerCase();
    if (x.includes("approved") || x.includes("completed")) return "emerald" as const;
    if (x.includes("reject") || x.includes("cancel")) return "rose" as const;
    if (x.includes("escalat")) return "violet" as const;
    if (x.includes("return")) return "orange" as const;
    if (x.includes("assign")) return "sky" as const;
    if (x.includes("submit")) return "brand" as const;
    return "slate" as const;
};

export default function AuditLogPage() {
    const query = useAuditLogs();
    const { userName } = useLookups();
    const [search, setSearch] = useState("");
    const [action, setAction] = useState("");
    const [entity, setEntity] = useState("");

    const actions = useMemo(() => [...new Set((query.data ?? []).map((l) => l.action))].sort(), [query.data]);
    const entities = useMemo(() => [...new Set((query.data ?? []).map((l) => l.entityName))].sort(), [query.data]);

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();
        return (query.data ?? [])
            .filter((l) => !action || l.action === action)
            .filter((l) => !entity || l.entityName === entity)
            .filter((l) => !q || `${l.newValue} ${l.oldValue} ${userName(l.performedById)} ${l.entityId}`.toLowerCase().includes(q))
            .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    }, [query.data, search, action, entity, userName]);

    const columns: Column<AuditLog>[] = [
        {
            key: "when",
            header: "When",
            className: "whitespace-nowrap",
            cell: (l) => (
                <span title={formatDateTime(l.timestamp)} className="text-slate-500">
                    {timeAgo(l.timestamp)}
                </span>
            ),
        },
        {
            key: "who",
            header: "Performed by",
            hideBelow: "md",
            cell: (l) => (
                <span className="flex items-center gap-2">
                    <Avatar name={userName(l.performedById)} className="size-6 text-[10px]" />
                    <span className="whitespace-nowrap">{userName(l.performedById)}</span>
                </span>
            ),
        },
        { key: "action", header: "Action", cell: (l) => <Badge tone={actionTone(l.action)}>{l.action}</Badge> },
        {
            key: "entity",
            header: "Record",
            hideBelow: "lg",
            cell: (l) =>
                l.entityName === "Request" ? (
                    <Link to={`/requests/${l.entityId}`} className="text-brand-600 hover:underline">
                        Request
                    </Link>
                ) : (
                    l.entityName
                ),
        },
        {
            key: "detail",
            header: "Detail",
            cell: (l) => (
                <div className="max-w-md">
                    <p className="text-sm text-slate-700">{l.newValue || "—"}</p>
                    {l.oldValue && <p className="text-xs text-slate-400">was: {l.oldValue}</p>}
                </div>
            ),
        },
    ];

    return (
        <>
            <PageHeader title="Audit log" description="An append-only record of every workflow action, newest first." />
            <Card>
                <div className="flex flex-col gap-2 border-b border-slate-100 p-4 sm:flex-row sm:justify-end">
                    <Select value={entity} onChange={(e) => setEntity(e.target.value)} className="h-9 sm:w-40">
                        <option value="">All records</option>
                        {entities.map((a) => (
                            <option key={a}>{a}</option>
                        ))}
                    </Select>
                    <Select value={action} onChange={(e) => setAction(e.target.value)} className="h-9 sm:w-48">
                        <option value="">All actions</option>
                        {actions.map((a) => (
                            <option key={a}>{a}</option>
                        ))}
                    </Select>
                    <SearchInput value={search} onChange={setSearch} placeholder="Search detail or person…" className="sm:w-64" />
                </div>
                {query.isLoading ? (
                    <SkeletonRows />
                ) : query.isError ? (
                    <ErrorState error={query.error} onRetry={() => query.refetch()} />
                ) : (
                    <DataTable columns={columns} rows={rows} rowKey={(l) => l.id} pageSize={20} empty={<EmptyState icon={<ScrollText />} title="No audit entries match" />} />
                )}
            </Card>
        </>
    );
}
