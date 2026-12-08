import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, GitBranch, Plus, Scale } from "lucide-react";
import { useAllLevels, useAllRules, useWorkflows } from "@/shared/api/queries";
import { useAuth } from "@/shared/auth/useAuth";
import { ActiveBadge, Badge, Button, Card, EmptyState, ErrorState, PageHeader, SearchInput, Skeleton } from "@/shared/ui";
import { TemplateBuilderModal } from "./WorkflowForms";

export default function WorkflowsPage() {
    const { isAdmin } = useAuth();
    const workflows = useWorkflows();
    const levels = useAllLevels();
    const rules = useAllRules();
    const [search, setSearch] = useState("");
    const [creating, setCreating] = useState(false);

    const list = useMemo(() => {
        const q = search.trim().toLowerCase();
        return (workflows.data ?? [])
            .filter((w) => !q || w.name.toLowerCase().includes(q) || w.category?.toLowerCase().includes(q))
            .sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.name.localeCompare(b.name));
    }, [workflows.data, search]);

    return (
        <>
            <PageHeader
                title="Workflows"
                description={
                    isAdmin
                        ? "Approval chains used to route requests. Changes apply to new requests and to the next level of requests already in flight."
                        : "The approval chains your requests follow."
                }
                actions={
                    <>
                        <SearchInput value={search} onChange={setSearch} placeholder="Search workflows…" className="w-56" />
                        {isAdmin && (
                            <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
                                New workflow
                            </Button>
                        )}
                    </>
                }
            />

            {workflows.isLoading ? (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {[0, 1, 2].map((i) => (
                        <Skeleton key={i} className="h-52 rounded-xl" />
                    ))}
                </div>
            ) : workflows.isError ? (
                <Card>
                    <ErrorState error={workflows.error} onRetry={() => workflows.refetch()} />
                </Card>
            ) : list.length === 0 ? (
                <Card>
                    <EmptyState
                        icon={<GitBranch />}
                        title={search ? "No matching workflows" : "No workflows yet"}
                        description={isAdmin ? "Create a workflow to start routing requests." : "An administrator needs to set up a workflow first."}
                        action={
                            isAdmin && (
                                <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
                                    New workflow
                                </Button>
                            )
                        }
                    />
                </Card>
            ) : (
                <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
                    {list.map((w) => {
                        const wl = (levels.data ?? []).filter((l) => l.workflowDefinitionId === w.id && l.isActive).sort((a, b) => a.stepOrder - b.stepOrder);
                        const wr = (rules.data ?? []).filter((r) => r.workflowDefinitionId === w.id && r.isActive);
                        return (
                            <Link key={w.id} to={`/workflows/${w.id}`} className="group">
                                <Card className="flex h-full flex-col p-5 transition group-hover:border-brand-200 group-hover:shadow-md">
                                    <div className="flex items-start justify-between gap-3">
                                        <span className="rounded-lg bg-brand-50 p-2 text-brand-600">
                                            <GitBranch className="size-4" />
                                        </span>
                                        <div className="flex gap-1.5">
                                            {w.category && <Badge>{w.category}</Badge>}
                                            {!w.isActive && <ActiveBadge active={false} />}
                                        </div>
                                    </div>
                                    <h3 className="mt-4 font-semibold text-slate-900">{w.name}</h3>
                                    <p className="mt-1 line-clamp-2 text-sm text-slate-500">{w.description || "No description."}</p>
                                    <ol className="mt-4 flex-1 space-y-1.5">
                                        {wl.map((l) => (
                                            <li key={l.id} className="flex items-center gap-2 text-sm">
                                                <span className="flex size-5 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600">{l.stepOrder}</span>
                                                <span className="truncate text-slate-700">{l.stepName}</span>
                                                <span className="truncate text-xs text-slate-400">· {l.roleName}</span>
                                            </li>
                                        ))}
                                        {levels.isSuccess && wl.length === 0 && <li className="text-sm text-amber-700">No active levels: requests can't be submitted.</li>}
                                    </ol>
                                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500">
                                        <span className="flex items-center gap-1.5">
                                            <Scale className="size-3.5" /> {wr.length} routing rule{wr.length === 1 ? "" : "s"}
                                        </span>
                                        <span className="flex items-center gap-1 font-medium text-brand-600 opacity-0 transition group-hover:opacity-100">
                                            Open <ArrowRight className="size-3.5" />
                                        </span>
                                    </div>
                                </Card>
                            </Link>
                        );
                    })}
                </div>
            )}

            {isAdmin && <TemplateBuilderModal open={creating} onClose={() => setCreating(false)} />}
        </>
    );
}
