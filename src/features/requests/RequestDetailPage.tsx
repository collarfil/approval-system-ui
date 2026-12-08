import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
    ArrowLeft,
    Ban,
    Building2,
    Calendar,
    CheckCircle2,
    CircleDot,
    Clock,
    Hash,
    Pencil,
    RotateCcw,
    Send,
    Shuffle,
    User as UserIcon,
} from "lucide-react";
import { api } from "@/shared/api/api";
import { useApiMutation, useRequest, useUserRoles, useUsers, useWorkflow, WORKFLOW_SIDE_EFFECTS } from "@/shared/api/queries";
import { EDITABLE, FINAL, IN_FLIGHT, type ApprovalAction, type ApprovalHistoryItem, type ApprovalRequest } from "@/shared/api/types";
import { useAuth } from "@/shared/auth/useAuth";
import { cn } from "@/shared/lib/cn";
import { formatDateTime, formatMoney, timeAgo } from "@/shared/lib/format";
import { Avatar, Button, Card, CardHeader, ErrorState, Field, Modal, PageLoader, Select, StatusBadge, Textarea } from "@/shared/ui";
import { ApprovalActionModal, actionButtons } from "@/features/approvals/ApprovalActionModal";
import RequestFormModal from "./RequestFormModal";

function DetailRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
    return (
        <div className="flex items-start gap-3 py-2.5">
            <span className="mt-0.5 text-slate-400 [&>svg]:size-4">{icon}</span>
            <div className="min-w-0 flex-1">
                <p className="text-xs text-slate-500">{label}</p>
                <div className="text-sm font-medium text-slate-900">{children}</div>
            </div>
        </div>
    );
}

/** Levels of the workflow with their state in the current submission cycle. */
function ProgressCard({ request }: { request: ApprovalRequest }) {
    const workflow = useWorkflow(request.workflowDefinitionId);
    const levels = (workflow.data?.levels ?? []).filter((l) => l.isActive).sort((a, b) => a.stepOrder - b.stepOrder);
    const cycleSteps = (request.approvalHistory ?? []).filter((h) => h.cycle === request.submissionCycle);

    const stateOf = (order: number) => {
        const steps = cycleSteps.filter((s) => s.stepOrder === order).sort((a, b) => (a.assignedAt ?? "").localeCompare(b.assignedAt ?? ""));
        return steps[steps.length - 1];
    };

    return (
        <Card>
            <CardHeader title="Approval path" description={workflow.data ? `${workflow.data.name} · cycle ${Math.max(request.submissionCycle, 1)}` : undefined} />
            <ol className="p-5">
                {workflow.isLoading && <p className="text-sm text-slate-500">Loading workflow…</p>}
                {levels.map((level, i) => {
                    const step = stateOf(level.stepOrder);
                    const isCurrent = request.currentStep?.stepOrder === level.stepOrder && IN_FLIGHT.includes(request.status);
                    const done = step?.status === "Approved";
                    const failed = step?.status === "Rejected";
                    return (
                        <li key={level.id} className="relative flex gap-4 pb-6 last:pb-0">
                            {i < levels.length - 1 && <span className={cn("absolute left-[13px] top-8 h-[calc(100%-2rem)] w-0.5", done ? "bg-emerald-200" : "bg-slate-200")} />}
                            <span
                                className={cn(
                                    "relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold",
                                    done && "bg-emerald-100 text-emerald-700",
                                    failed && "bg-rose-100 text-rose-700",
                                    isCurrent && "bg-brand-600 text-white ring-4 ring-brand-100",
                                    !done && !failed && !isCurrent && "bg-slate-100 text-slate-500",
                                )}
                            >
                                {done ? <CheckCircle2 className="size-4" /> : level.stepOrder}
                            </span>
                            <div className="min-w-0 flex-1 pt-0.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <p className="text-sm font-semibold text-slate-900">{level.stepName}</p>
                                    {step?.status && <StatusBadge status={step.status} />}
                                    {isCurrent && !step?.status && <StatusBadge status="Pending" />}
                                </div>
                                <p className="mt-0.5 text-xs text-slate-500">
                                    {level.roleName}
                                    {level.requireSameDepartment && " · same department"}
                                    {level.escalationRoleName && ` · escalates to ${level.escalationRoleName}`}
                                </p>
                                {(isCurrent ? request.currentStep?.assignedToName : step?.assignedToName) && (
                                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600">
                                        <UserIcon className="size-3.5" /> {isCurrent ? request.currentStep?.assignedToName : step?.assignedToName}
                                        {step?.actionDate && <span className="text-slate-400">· {timeAgo(step.actionDate)}</span>}
                                    </p>
                                )}
                            </div>
                        </li>
                    );
                })}
                {!workflow.isLoading && levels.length === 0 && <p className="text-sm text-slate-500">This workflow has no active levels.</p>}
            </ol>
        </Card>
    );
}

const timelineIcon: Record<string, React.ReactNode> = {
    Approved: <CheckCircle2 className="text-emerald-600" />,
    Rejected: <Ban className="text-rose-600" />,
    Returned: <RotateCcw className="text-orange-600" />,
    Escalated: <Shuffle className="text-violet-600" />,
    Reassigned: <Shuffle className="text-slate-500" />,
    Cancelled: <Ban className="text-slate-500" />,
    Pending: <Clock className="text-amber-600" />,
};

function Timeline({ history, requester }: { history: ApprovalHistoryItem[]; requester: string | null }) {
    const cycles = useMemo(() => {
        const sorted = [...history].sort((a, b) => (b.actionDate ?? b.assignedAt ?? "").localeCompare(a.actionDate ?? a.assignedAt ?? ""));
        const map = new Map<number, ApprovalHistoryItem[]>();
        sorted.forEach((h) => map.set(h.cycle, [...(map.get(h.cycle) ?? []), h]));
        return [...map.entries()].sort((a, b) => b[0] - a[0]);
    }, [history]);

    if (!history.length) {
        return <p className="p-5 text-sm text-slate-500">No approval activity yet. Activity appears here once the request is submitted.</p>;
    }

    return (
        <div className="space-y-6 p-5">
            {cycles.map(([cycle, items]) => (
                <div key={cycle}>
                    {cycles.length > 1 && <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Submission cycle {cycle}</p>}
                    <ul className="space-y-4">
                        {items.map((h) => (
                            <li key={h.approvalStepId} className="flex gap-3">
                                <span className="mt-0.5 [&>svg]:size-4">{timelineIcon[h.status ?? ""] ?? <CircleDot className="text-slate-400" />}</span>
                                <div className="min-w-0 flex-1">
                                    <p className="text-sm text-slate-900">
                                        <span className="font-medium">{h.assignedToName}</span>{" "}
                                        <span className="text-slate-600">
                                            {h.status === "Pending" ? "is reviewing" : (h.status ?? "").toLowerCase()} level {h.stepOrder}
                                        </span>{" "}
                                        <span className="text-slate-500">({h.stepName})</span>
                                    </p>
                                    {h.comment && (
                                        <p className="mt-1.5 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700 ring-1 ring-slate-100">“{h.comment}”</p>
                                    )}
                                    <p className="mt-1 text-xs text-slate-400" title={formatDateTime(h.actionDate ?? h.assignedAt)}>
                                        {h.actionDate ? timeAgo(h.actionDate) : `Assigned ${timeAgo(h.assignedAt)}`}
                                    </p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
            <p className="flex items-center gap-2 text-xs text-slate-400">
                <Send className="size-3.5" /> Raised by {requester}
            </p>
        </div>
    );
}

function ReassignModal({ request, open, onClose }: { request: ApprovalRequest; open: boolean; onClose: () => void }) {
    const users = useUsers();
    const userRoles = useUserRoles(open);
    const workflow = useWorkflow(request.workflowDefinitionId);
    const [userId, setUserId] = useState("");
    const [reason, setReason] = useState("");
    const levelRoleId = workflow.data?.levels?.find((l) => l.stepOrder === request.currentStep?.stepOrder)?.roleId;
    const previousApprovers = new Set((request.approvalHistory ?? []).filter((h) => h.status === "Approved").map((h) => h.assignedToUserId));

    const candidates = (users.data ?? []).filter((u) => {
        if (!u.isActive || u.id === request.requestedById || u.id === request.currentStep?.assignedToUserId || previousApprovers.has(u.id)) return false;
        if (!levelRoleId || !userRoles.data) return true;
        return userRoles.data.some((ur) => ur.userId === u.id && ur.roleId === levelRoleId);
    });

    const mutation = useApiMutation({
        fn: () => api.approvals.reassign({ requestId: request.id, newApproverId: userId, reason: reason.trim(), rowVersion: request.rowVersion }),
        invalidate: WORKFLOW_SIDE_EFFECTS,
        success: (r) => r.message ?? "Reassigned",
        onSuccess: () => {
            setUserId("");
            setReason("");
            onClose();
        },
    });

    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Reassign current level"
            description="Move this level to another eligible approver, for example when the assignee is on leave."
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button disabled={!userId || reason.trim().length < 3} loading={mutation.isPending} onClick={() => mutation.mutate(undefined)}>
                        Reassign
                    </Button>
                </>
            }
        >
            <div className="space-y-4">
                <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
                    Currently with <span className="font-medium text-slate-900">{request.currentStep?.assignedToName}</span> at level {request.currentStep?.stepOrder} (
                    {request.currentStep?.stepName})
                </p>
                <Field label="New approver" required hint={levelRoleId ? "Only active holders of this level's role are listed." : undefined}>
                    <Select value={userId} onChange={(e) => setUserId(e.target.value)}>
                        <option value="">Select a person</option>
                        {candidates.map((u) => (
                            <option key={u.id} value={u.id}>
                                {u.firstName} {u.lastName} · {u.email}
                            </option>
                        ))}
                    </Select>
                </Field>
                <Field label="Reason" required>
                    <Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} placeholder="e.g. Femi is on annual leave until the 20th" />
                </Field>
            </div>
        </Modal>
    );
}

function CancelModal({ request, open, onClose, asRequester }: { request: ApprovalRequest; open: boolean; onClose: () => void; asRequester: boolean }) {
    const [reason, setReason] = useState("");
    const mutation = useApiMutation({
        fn: () => api.requests.cancel(request.id, reason.trim(), request.rowVersion),
        invalidate: WORKFLOW_SIDE_EFFECTS,
        success: asRequester ? "Request withdrawn" : "Request cancelled",
        onSuccess: onClose,
    });
    return (
        <Modal
            open={open}
            onClose={onClose}
            size="sm"
            title={asRequester ? "Withdraw request" : "Cancel request"}
            description="This is final. Any pending approval is cancelled and the request can't be resubmitted."
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Keep request
                    </Button>
                    <Button variant="danger" loading={mutation.isPending} onClick={() => mutation.mutate(undefined)}>
                        {asRequester ? "Withdraw" : "Cancel request"}
                    </Button>
                </>
            }
        >
            <Field label="Reason (optional)">
                <Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
            </Field>
        </Modal>
    );
}

export default function RequestDetailPage() {
    const { id = "" } = useParams();
    const { user, isAdmin } = useAuth();
    const query = useRequest(id);
    const [action, setAction] = useState<ApprovalAction | null>(null);
    const [editing, setEditing] = useState(false);
    const [reassigning, setReassigning] = useState(false);
    const [cancelling, setCancelling] = useState(false);

    const submit = useApiMutation({
        fn: (r: ApprovalRequest) => api.requests.submit(r.id, r.rowVersion),
        invalidate: WORKFLOW_SIDE_EFFECTS,
        success: (r) => `Submitted. Waiting on ${r.currentStep?.assignedToName ?? "level 1"}`,
    });

    if (query.isLoading) return <PageLoader />;
    if (query.isError || !query.data) return <ErrorState error={query.error} onRetry={() => query.refetch()} />;

    const r = query.data;
    const isRequester = r.requestedById === user?.id;
    const isAssignee = r.currentStep?.assignedToUserId === user?.id && IN_FLIGHT.includes(r.status);
    const editable = isRequester && EDITABLE.includes(r.status);
    const cancellable = (isRequester || isAdmin) && !FINAL.includes(r.status);
    const lastReturn = (r.approvalHistory ?? [])
        .filter((h) => h.status === "Returned")
        .sort((a, b) => (b.actionDate ?? "").localeCompare(a.actionDate ?? ""))[0];
    const decisionNote = FINAL.includes(r.status)
        ? (r.approvalHistory ?? []).filter((h) => h.actionDate && h.comment).sort((a, b) => (b.actionDate ?? "").localeCompare(a.actionDate ?? ""))[0]
        : undefined;

    return (
        <>
            <Link to="/requests" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900">
                <ArrowLeft className="size-4" /> Requests
            </Link>

            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-3">
                        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{r.title}</h1>
                        <StatusBadge status={r.status} />
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                        {r.workflowDefinitionName} · raised by {r.requestedByName} {timeAgo(r.createdAt)}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {editable && (
                        <>
                            <Button variant="secondary" icon={<Pencil className="size-4" />} onClick={() => setEditing(true)}>
                                Edit
                            </Button>
                            <Button icon={<Send className="size-4" />} loading={submit.isPending} onClick={() => submit.mutate(r)}>
                                {r.status === "Draft" ? "Submit" : "Resubmit"}
                            </Button>
                        </>
                    )}
                    {isAdmin && IN_FLIGHT.includes(r.status) && r.currentStep && (
                        <Button variant="secondary" icon={<Shuffle className="size-4" />} onClick={() => setReassigning(true)}>
                            Reassign
                        </Button>
                    )}
                    {cancellable && (
                        <Button variant="ghost" className="text-rose-600 hover:bg-rose-50 hover:text-rose-700" icon={<Ban className="size-4" />} onClick={() => setCancelling(true)}>
                            {isRequester ? "Withdraw" : "Cancel"}
                        </Button>
                    )}
                </div>
            </div>

            {isAssignee && (
                <div className="mb-6 flex flex-col gap-4 rounded-xl border border-brand-200 bg-brand-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <p className="text-sm font-semibold text-brand-900">Waiting for your decision</p>
                        <p className="text-sm text-brand-800/80">
                            Level {r.currentStep?.stepOrder} · {r.currentStep?.stepName}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        {actionButtons.map((b) => (
                            <Button key={b.action} size="sm" variant={b.variant} icon={b.icon} onClick={() => setAction(b.action)}>
                                {b.label}
                            </Button>
                        ))}
                    </div>
                </div>
            )}

            {r.status === "ReturnedForRevision" && lastReturn && (
                <div className="mb-6 rounded-xl border border-orange-200 bg-orange-50 p-4">
                    <p className="flex items-center gap-2 text-sm font-semibold text-orange-900">
                        <RotateCcw className="size-4" /> Returned for revision by {lastReturn.assignedToName}
                    </p>
                    {lastReturn.comment && <p className="mt-1 text-sm text-orange-900/80">“{lastReturn.comment}”</p>}
                    {isRequester && <p className="mt-2 text-xs text-orange-800">Edit the request, then resubmit it. Approval restarts at level 1.</p>}
                </div>
            )}

            {decisionNote && (
                <div className={cn("mb-6 rounded-xl border p-4", r.status === "Approved" ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-slate-50")}>
                    <p className="text-sm font-semibold text-slate-900">
                        Final decision by {decisionNote.assignedToName} · {formatDateTime(decisionNote.actionDate)}
                    </p>
                    <p className="mt-1 text-sm text-slate-700">“{decisionNote.comment}”</p>
                </div>
            )}

            <div className="grid gap-6 lg:grid-cols-3">
                <div className="space-y-6 lg:col-span-2">
                    <Card>
                        <div className="grid gap-6 p-5 sm:grid-cols-[1fr_auto]">
                            <div>
                                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Description</p>
                                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{r.description || "No description provided."}</p>
                            </div>
                            <div className="sm:text-right">
                                <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Amount</p>
                                <p className="mt-1 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">{formatMoney(r.amount)}</p>
                            </div>
                        </div>
                    </Card>
                    <Card>
                        <CardHeader title="Activity" description="Every decision recorded on this request" />
                        <Timeline history={r.approvalHistory ?? []} requester={r.requestedByName} />
                    </Card>
                </div>

                <div className="space-y-6">
                    {r.status !== "Draft" && <ProgressCard request={r} />}
                    <Card>
                        <CardHeader title="Details" />
                        <div className="divide-y divide-slate-100 px-5 py-1">
                            <DetailRow icon={<UserIcon />} label="Requester">
                                <span className="flex items-center gap-2">
                                    <Avatar name={r.requestedByName} className="size-6 text-[10px]" /> {r.requestedByName}
                                </span>
                            </DetailRow>
                            <DetailRow icon={<Building2 />} label="Workflow">
                                <Link to={`/workflows/${r.workflowDefinitionId}`} className="text-brand-600 hover:underline">
                                    {r.workflowDefinitionName}
                                </Link>
                            </DetailRow>
                            {r.currentStep && IN_FLIGHT.includes(r.status) && (
                                <DetailRow icon={<Clock />} label="Waiting on">
                                    {r.currentStep.assignedToName} <span className="font-normal text-slate-500">(level {r.currentStep.stepOrder})</span>
                                </DetailRow>
                            )}
                            <DetailRow icon={<Calendar />} label="Created">
                                {formatDateTime(r.createdAt)}
                            </DetailRow>
                            {r.submittedAt && (
                                <DetailRow icon={<Send />} label="Submitted">
                                    {formatDateTime(r.submittedAt)}
                                </DetailRow>
                            )}
                            {r.completedAt && (
                                <DetailRow icon={<CheckCircle2 />} label="Completed">
                                    {formatDateTime(r.completedAt)}
                                </DetailRow>
                            )}
                            <DetailRow icon={<Hash />} label="Submission cycle">
                                {r.submissionCycle || "Not submitted"}
                            </DetailRow>
                        </div>
                    </Card>
                </div>
            </div>

            <ApprovalActionModal
                action={action}
                target={{
                    requestId: r.id,
                    title: r.title,
                    amount: r.amount,
                    rowVersion: r.rowVersion,
                    stepName: r.currentStep?.stepName,
                    stepOrder: r.currentStep?.stepOrder,
                    requestedByName: r.requestedByName,
                }}
                onClose={() => setAction(null)}
            />
            <RequestFormModal open={editing} onClose={() => setEditing(false)} request={r} />
            {isAdmin && <ReassignModal request={r} open={reassigning} onClose={() => setReassigning(false)} />}
            <CancelModal request={r} open={cancelling} onClose={() => setCancelling(false)} asRequester={isRequester} />
        </>
    );
}
