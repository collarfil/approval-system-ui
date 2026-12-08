import { useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Save, Send } from "lucide-react";
import { api } from "@/shared/api/api";
import { useApiMutation, useWorkflows, WORKFLOW_SIDE_EFFECTS } from "@/shared/api/queries";
import type { ApprovalRequest } from "@/shared/api/types";
import { Button, Field, Input, Modal, Select, Textarea } from "@/shared/ui";

const schema = z.object({
    workflowDefinitionId: z.string().min(1, "Choose a workflow"),
    title: z.string().trim().min(3, "Give the request a short title").max(200),
    description: z.string().max(4000).optional(),
    amount: z.number({ error: "Enter an amount (use 0 if not applicable)" }).min(0, "Amount cannot be negative"),
});
type FormData = z.infer<typeof schema>;

/** Create a request (draft or submit now), or edit a Draft / ReturnedForRevision one. */
export default function RequestFormModal({
    open,
    onClose,
    request,
}: {
    open: boolean;
    onClose: () => void;
    request?: ApprovalRequest | null;
}) {
    const navigate = useNavigate();
    const workflows = useWorkflows();
    const editing = !!request;
    const active = useMemo(() => (workflows.data ?? []).filter((w) => w.isActive), [workflows.data]);

    const {
        register,
        handleSubmit,
        reset,
        watch,
        formState: { errors },
    } = useForm<FormData>({ resolver: zodResolver(schema) });

    useEffect(() => {
        if (!open) return;
        reset(
            request
                ? { workflowDefinitionId: request.workflowDefinitionId, title: request.title, description: request.description ?? "", amount: request.amount }
                : { workflowDefinitionId: "", title: "", description: "", amount: undefined as unknown as number },
        );
    }, [open, request, reset]);

    const selected = active.find((w) => w.id === watch("workflowDefinitionId"));

    const create = useApiMutation({
        fn: (vars: FormData & { submitImmediately: boolean }) => api.requests.create(vars),
        invalidate: WORKFLOW_SIDE_EFFECTS,
        success: (r) => (r.status === "Draft" ? "Draft saved" : `Submitted. Waiting on ${r.currentStep?.assignedToName ?? "level 1"}`),
        onSuccess: (r) => {
            onClose();
            navigate(`/requests/${r.id}`);
        },
    });

    const update = useApiMutation({
        fn: (vars: FormData) =>
            api.requests.update(request!.id, {
                title: vars.title,
                description: vars.description,
                amount: vars.amount,
                rowVersion: request!.rowVersion,
            }),
        invalidate: WORKFLOW_SIDE_EFFECTS,
        success: "Changes saved",
        onSuccess: onClose,
    });

    const busy = create.isPending || update.isPending;

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="lg"
            title={editing ? "Edit request" : "New request"}
            description={
                editing
                    ? "You can edit a request while it's a draft or has been returned to you."
                    : "Save as a draft to finish later, or submit now to start the approval chain."
            }
            footer={
                editing ? (
                    <>
                        <Button variant="secondary" onClick={onClose}>
                            Cancel
                        </Button>
                        <Button icon={<Save className="size-4" />} loading={update.isPending} onClick={handleSubmit((d) => update.mutate(d))}>
                            Save changes
                        </Button>
                    </>
                ) : (
                    <>
                        <Button variant="secondary" onClick={onClose} className="mr-auto">
                            Cancel
                        </Button>
                        <Button
                            variant="secondary"
                            icon={<Save className="size-4" />}
                            disabled={busy}
                            onClick={handleSubmit((d) => create.mutate({ ...d, submitImmediately: false }))}
                        >
                            Save draft
                        </Button>
                        <Button
                            icon={<Send className="size-4" />}
                            loading={create.isPending}
                            onClick={handleSubmit((d) => create.mutate({ ...d, submitImmediately: true }))}
                        >
                            Submit for approval
                        </Button>
                    </>
                )
            }
        >
            <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
                <Field
                    label="Workflow"
                    required
                    error={errors.workflowDefinitionId?.message}
                    hint={editing ? "The workflow can't be changed after creation." : selected?.description ?? undefined}
                >
                    <Select disabled={editing} invalid={!!errors.workflowDefinitionId} {...register("workflowDefinitionId")}>
                        <option value="">{workflows.isLoading ? "Loading workflows…" : "Select a workflow"}</option>
                        {editing && request && <option value={request.workflowDefinitionId}>{request.workflowDefinitionName}</option>}
                        {!editing &&
                            active.map((w) => (
                                <option key={w.id} value={w.id}>
                                    {w.name}
                                    {w.category ? ` · ${w.category}` : ""}
                                </option>
                            ))}
                    </Select>
                </Field>
                <Field label="Title" required error={errors.title?.message}>
                    <Input placeholder="e.g. 5 laptops for the analytics team" invalid={!!errors.title} {...register("title")} />
                </Field>
                <Field label="Amount (₦)" required error={errors.amount?.message} hint="Routing rules use the amount. Enter 0 if it doesn't apply, for example for leave.">
                    <Input
                        type="number"
                        inputMode="decimal"
                        min={0}
                        step="0.01"
                        placeholder="0.00"
                        invalid={!!errors.amount}
                        {...register("amount", { valueAsNumber: true })}
                    />
                </Field>
                <Field label="Description" error={errors.description?.message}>
                    <Textarea rows={4} placeholder="Context, justification, dates, vendors…" {...register("description")} />
                </Field>
            </form>
        </Modal>
    );
}
