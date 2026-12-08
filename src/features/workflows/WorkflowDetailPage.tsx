import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Building2, Pencil, Plus, Power, Scale, Trash2, Users } from "lucide-react";
import { api } from "@/shared/api/api";
import { useApiMutation, useWorkflow } from "@/shared/api/queries";
import type { WorkflowLevel, WorkflowRule } from "@/shared/api/types";
import { useAuth } from "@/shared/auth/useAuth";
import { formatMoney } from "@/shared/lib/format";
import { ActiveBadge, Badge, Button, Card, CardHeader, ConfirmDialog, EmptyState, ErrorState, IconButton, PageLoader } from "@/shared/ui";
import { DefinitionModal, LevelModal, RuleModal } from "./WorkflowForms";

const WF = [["workflows"]];

export default function WorkflowDetailPage() {
    const { id = "" } = useParams();
    const { isAdmin } = useAuth();
    const query = useWorkflow(id);

    const [editingDef, setEditingDef] = useState(false);
    const [level, setLevel] = useState<WorkflowLevel | null | undefined>(undefined);
    const [rule, setRule] = useState<WorkflowRule | null | undefined>(undefined);
    const [confirm, setConfirm] = useState<{ kind: "level" | "rule" | "workflow"; id: string; label: string } | null>(null);

    const remove = useApiMutation({
        fn: (c: NonNullable<typeof confirm>) =>
            c.kind === "level" ? api.workflows.removeLevel(c.id) : c.kind === "rule" ? api.workflows.removeRule(c.id) : api.workflows.remove(c.id),
        invalidate: WF,
        success: (_, c) => (c.kind === "workflow" ? "Workflow deactivated" : `${c.kind === "level" ? "Level" : "Rule"} removed`),
        onSuccess: () => setConfirm(null),
    });

    if (query.isLoading) return <PageLoader />;
    if (query.isError || !query.data) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;

    const w = query.data;
    const levels = [...(w.levels ?? [])].sort((a, b) => a.stepOrder - b.stepOrder);
    const rules = [...(w.rules ?? [])].sort((a, b) => (a.stepOrder ?? 0) - (b.stepOrder ?? 0) || Number(b.value) - Number(a.value));
    const nextOrder = (levels[levels.length - 1]?.stepOrder ?? 0) + 1;

    return (
        <>
            <Link to="/workflows" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900">
                <ArrowLeft className="size-4" /> Workflows
            </Link>
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="text-2xl font-semibold tracking-tight">{w.name}</h1>
                        {w.category && <Badge>{w.category}</Badge>}
                        <ActiveBadge active={w.isActive} />
                    </div>
                    <p className="mt-1 max-w-2xl text-sm text-slate-500">{w.description || "No description."}</p>
                </div>
                {isAdmin && (
                    <div className="flex gap-2">
                        <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setEditingDef(true)}>
                            Edit
                        </Button>
                        {w.isActive && (
                            <Button
                                variant="ghost"
                                className="text-rose-600 hover:bg-rose-50"
                                icon={<Power className="size-4" />}
                                onClick={() => setConfirm({ kind: "workflow", id: w.id, label: w.name })}
                            >
                                Deactivate
                            </Button>
                        )}
                    </div>
                )}
            </div>

            <div className="grid gap-6 xl:grid-cols-5">
                <Card className="xl:col-span-3">
                    <CardHeader
                        title="Approval levels"
                        description="Requests move through these levels in order"
                        action={
                            isAdmin && (
                                <Button size="sm" variant="secondary" icon={<Plus className="size-4" />} onClick={() => setLevel(null)}>
                                    Add level
                                </Button>
                            )
                        }
                    />
                    {levels.length === 0 ? (
                        <EmptyState title="No levels" description="Add at least one active level so requests can be submitted." />
                    ) : (
                        <ol className="p-5">
                            {levels.map((l, i) => (
                                <li key={l.id} className="relative flex gap-4 pb-5 last:pb-0">
                                    {i < levels.length - 1 && <span className="absolute left-[15px] top-9 h-[calc(100%-2.25rem)] w-0.5 bg-slate-200" />}
                                    <span className="relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white">
                                        {l.stepOrder}
                                    </span>
                                    <div className="flex min-w-0 flex-1 items-start justify-between gap-3 rounded-xl border border-slate-200 p-4">
                                        <div className="min-w-0">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <p className="font-semibold text-slate-900">{l.stepName}</p>
                                                {!l.isActive && <ActiveBadge active={false} />}
                                            </div>
                                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-600">
                                                <span className="flex items-center gap-1.5">
                                                    <Users className="size-3.5 text-slate-400" /> {l.roleName}
                                                </span>
                                                {l.requireSameDepartment && (
                                                    <span className="flex items-center gap-1.5">
                                                        <Building2 className="size-3.5 text-slate-400" /> Same department
                                                    </span>
                                                )}
                                                <span className="text-slate-500">Escalates to {l.escalationRoleName ?? "next level's role"}</span>
                                            </div>
                                        </div>
                                        {isAdmin && (
                                            <div className="flex shrink-0">
                                                <IconButton label="Edit level" onClick={() => setLevel(l)}>
                                                    <Pencil className="size-4" />
                                                </IconButton>
                                                <IconButton label="Remove level" onClick={() => setConfirm({ kind: "level", id: l.id, label: l.stepName ?? "" })}>
                                                    <Trash2 className="size-4" />
                                                </IconButton>
                                            </div>
                                        )}
                                    </div>
                                </li>
                            ))}
                        </ol>
                    )}
                </Card>

                <Card className="xl:col-span-2">
                    <CardHeader
                        title="Routing rules"
                        description="Override a level's role based on the amount"
                        action={
                            isAdmin && (
                                <Button size="sm" variant="secondary" icon={<Plus className="size-4" />} onClick={() => setRule(null)}>
                                    Add rule
                                </Button>
                            )
                        }
                    />
                    {rules.length === 0 ? (
                        <EmptyState icon={<Scale />} title="No rules" description="Every level uses its own role, whatever the amount." />
                    ) : (
                        <ul className="divide-y divide-slate-100">
                            {rules.map((r) => (
                                <li key={r.id} className="flex items-start gap-3 px-5 py-4">
                                    <span className="mt-0.5 rounded-lg bg-violet-50 p-1.5 text-violet-600">
                                        <Scale className="size-4" />
                                    </span>
                                    <div className="min-w-0 flex-1 text-sm">
                                        <p className="text-slate-900">
                                            If <span className="font-medium">{r.fieldName ?? "Amount"}</span> {r.operator}{" "}
                                            <span className="font-semibold">{Number.isNaN(Number(r.value)) ? r.value : formatMoney(Number(r.value))}</span>
                                        </p>
                                        <p className="mt-0.5 text-slate-600">
                                            → <span className="font-medium">{r.targetRoleName}</span>{" "}
                                            <span className="text-slate-500">{r.stepOrder ? `at level ${r.stepOrder}` : "at every level"}</span>
                                        </p>
                                        {!r.isActive && <ActiveBadge active={false} />}
                                    </div>
                                    {isAdmin && (
                                        <div className="flex shrink-0">
                                            <IconButton label="Edit rule" onClick={() => setRule(r)}>
                                                <Pencil className="size-4" />
                                            </IconButton>
                                            <IconButton label="Remove rule" onClick={() => setConfirm({ kind: "rule", id: r.id, label: `${r.operator} ${r.value}` })}>
                                                <Trash2 className="size-4" />
                                            </IconButton>
                                        </div>
                                    )}
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>
            </div>

            {isAdmin && (
                <>
                    <DefinitionModal open={editingDef} onClose={() => setEditingDef(false)} workflow={w} />
                    <LevelModal open={level !== undefined} onClose={() => setLevel(undefined)} workflowId={w.id} level={level} nextOrder={nextOrder} />
                    <RuleModal open={rule !== undefined} onClose={() => setRule(undefined)} workflowId={w.id} rule={rule} levels={levels} />
                    <ConfirmDialog
                        open={!!confirm}
                        onClose={() => setConfirm(null)}
                        onConfirm={() => confirm && remove.mutate(confirm)}
                        loading={remove.isPending}
                        title={confirm?.kind === "workflow" ? "Deactivate workflow?" : `Remove ${confirm?.kind}?`}
                        confirmLabel={confirm?.kind === "workflow" ? "Deactivate" : "Remove"}
                        message={
                            confirm?.kind === "workflow"
                                ? "New requests can't use this workflow. Requests already in flight continue. You can reactivate it from Edit."
                                : `“${confirm?.label}” will no longer apply to new routing decisions.`
                        }
                    />
                </>
            )}
        </>
    );
}
