import { useEffect, useState, type ReactNode } from "react";
import { ArrowUpRight, CheckCircle2, RotateCcw, XCircle } from "lucide-react";
import { api } from "@/shared/api/api";
import { useApiMutation, WORKFLOW_SIDE_EFFECTS } from "@/shared/api/queries";
import type { ApprovalAction } from "@/shared/api/types";
import { formatMoney } from "@/shared/lib/format";
import { Button, Field, Modal, Textarea } from "@/shared/ui";

export interface ActionTarget {
    requestId: string;
    title: string | null;
    amount: number;
    rowVersion: number;
    stepName?: string | null;
    stepOrder?: number;
    requestedByName?: string | null;
}

const config: Record<
    ApprovalAction,
    { title: string; verb: string; icon: ReactNode; variant: "success" | "danger" | "warning" | "primary"; field: string; placeholder: string; required: boolean; help: string }
> = {
    approve: {
        title: "Approve request",
        verb: "Approve",
        icon: <CheckCircle2 className="size-4" />,
        variant: "success",
        field: "Comment",
        placeholder: "Optional note for the requester and later approvers",
        required: false,
        help: "The request moves on to the next level, or completes if this is the last level.",
    },
    reject: {
        title: "Reject request",
        verb: "Reject",
        icon: <XCircle className="size-4" />,
        variant: "danger",
        field: "Reason for rejection",
        placeholder: "Explain why this request is being rejected",
        required: true,
        help: "Rejection is final. The requester will see your reason.",
    },
    return: {
        title: "Return for revision",
        verb: "Return to requester",
        icon: <RotateCcw className="size-4" />,
        variant: "warning",
        field: "What needs to change?",
        placeholder: "e.g. Attach the vendor quotation and split travel from accommodation",
        required: true,
        help: "The requester can edit and resubmit. Approval restarts from level 1.",
    },
    escalate: {
        title: "Escalate request",
        verb: "Escalate",
        icon: <ArrowUpRight className="size-4" />,
        variant: "primary",
        field: "Reason for escalation",
        placeholder: "Why does this need a higher authority?",
        required: true,
        help: "This level is handed to the configured escalation role, or to the next level's role.",
    },
};

export function ApprovalActionModal({
    action,
    target,
    onClose,
    onDone,
}: {
    action: ApprovalAction | null;
    target: ActionTarget | null;
    onClose: () => void;
    onDone?: () => void;
}) {
    const [text, setText] = useState("");
    const [error, setError] = useState<string>();

    useEffect(() => {
        setText("");
        setError(undefined);
    }, [action, target?.requestId]);

    const mutation = useApiMutation({
        fn: (vars: { action: ApprovalAction; requestId: string; rowVersion: number; text: string }) =>
            api.approvals.act(vars.action, {
                requestId: vars.requestId,
                rowVersion: vars.rowVersion,
                ...(vars.action === "approve" ? { comment: vars.text || undefined } : { reason: vars.text }),
            }),
        invalidate: WORKFLOW_SIDE_EFFECTS,
        success: (r) => r.message ?? "Done",
        onSuccess: () => {
            onClose();
            onDone?.();
        },
    });

    if (!action || !target) return null;
    const c = config[action];

    const submit = () => {
        const value = text.trim();
        if (c.required && value.length < 3) {
            setError("Please give at least 3 characters.");
            return;
        }
        mutation.mutate({ action, requestId: target.requestId, rowVersion: target.rowVersion, text: value });
    };

    return (
        <Modal
            open
            onClose={onClose}
            title={c.title}
            description={c.help}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button variant={c.variant} icon={c.icon} onClick={submit} loading={mutation.isPending}>
                        {c.verb}
                    </Button>
                </>
            }
        >
            <div className="mb-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                <p className="font-medium text-slate-900">{target.title}</p>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">{formatMoney(target.amount)}</span>
                    {target.requestedByName && <span>by {target.requestedByName}</span>}
                    {target.stepName && (
                        <span>
                            Level {target.stepOrder} · {target.stepName}
                        </span>
                    )}
                </div>
            </div>
            <Field label={c.field} required={c.required} error={error} hint={`${text.length}/500`}>
                <Textarea
                    autoFocus
                    rows={4}
                    maxLength={500}
                    value={text}
                    invalid={!!error}
                    placeholder={c.placeholder}
                    onChange={(e) => {
                        setText(e.target.value);
                        setError(undefined);
                    }}
                />
            </Field>
        </Modal>
    );
}

export const actionButtons: { action: ApprovalAction; label: string; variant: "success" | "secondary" | "danger"; icon: ReactNode }[] = [
    { action: "approve", label: "Approve", variant: "success", icon: <CheckCircle2 className="size-4" /> },
    { action: "return", label: "Return", variant: "secondary", icon: <RotateCcw className="size-4" /> },
    { action: "escalate", label: "Escalate", variant: "secondary", icon: <ArrowUpRight className="size-4" /> },
    { action: "reject", label: "Reject", variant: "danger", icon: <XCircle className="size-4" /> },
];
