import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { api } from "@/shared/api/api";
import { useApiMutation, useRoles } from "@/shared/api/queries";
import type { LevelInput, RuleInput, WorkflowDefinition, WorkflowLevel, WorkflowRule } from "@/shared/api/types";
import { Button, Checkbox, Field, IconButton, Input, Modal, Select, Textarea } from "@/shared/ui";

export const CATEGORIES = ["Finance", "Purchase", "HR", "Medical", "IT", "Operations", "General"];
export const OPERATORS = [">", ">=", "<", "<=", "=", "!="];
const WF = [["workflows"]];

function RoleSelect({ value, onChange, allowNone, placeholder = "Select a role" }: { value: string; onChange: (v: string) => void; allowNone?: string; placeholder?: string }) {
    const roles = useRoles();
    return (
        <Select value={value} onChange={(e) => onChange(e.target.value)}>
            <option value="">{allowNone ?? placeholder}</option>
            {(roles.data ?? [])
                .filter((r) => r.isActive)
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((r) => (
                    <option key={r.id} value={r.id}>
                        {r.name}
                    </option>
                ))}
        </Select>
    );
}

// ---------- Definition ----------
export function DefinitionModal({ open, onClose, workflow }: { open: boolean; onClose: () => void; workflow: WorkflowDefinition }) {
    const [form, setForm] = useState({ name: "", category: "", description: "", isActive: true });
    useEffect(() => {
        if (open) setForm({ name: workflow.name, category: workflow.category ?? "", description: workflow.description ?? "", isActive: workflow.isActive });
    }, [open, workflow]);
    const mutation = useApiMutation({
        fn: () => api.workflows.update(workflow.id, { ...form, name: form.name.trim() }),
        invalidate: WF,
        success: "Workflow updated",
        onSuccess: onClose,
    });
    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Edit workflow"
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button disabled={!form.name.trim()} loading={mutation.isPending} onClick={() => mutation.mutate(undefined)}>
                        Save
                    </Button>
                </>
            }
        >
            <div className="space-y-4">
                <Field label="Name" required>
                    <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </Field>
                <Field label="Category">
                    <Input list="wf-categories" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
                </Field>
                <Field label="Description">
                    <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </Field>
                <Checkbox
                    label="Active"
                    description="Inactive workflows can't be used for new requests. Requests already in flight continue."
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
            </div>
            <datalist id="wf-categories">
                {CATEGORIES.map((c) => (
                    <option key={c} value={c} />
                ))}
            </datalist>
        </Modal>
    );
}

// ---------- Level ----------
export function LevelModal({
    open,
    onClose,
    workflowId,
    level,
    nextOrder,
}: {
    open: boolean;
    onClose: () => void;
    workflowId: string;
    level?: WorkflowLevel | null;
    nextOrder: number;
}) {
    const [form, setForm] = useState<LevelInput>({ stepOrder: 1, stepName: "", roleId: "", escalationRoleId: "", requireSameDepartment: false, isActive: true });
    useEffect(() => {
        if (!open) return;
        setForm(
            level
                ? {
                      stepOrder: level.stepOrder,
                      stepName: level.stepName ?? "",
                      roleId: level.roleId,
                      escalationRoleId: level.escalationRoleId ?? "",
                      requireSameDepartment: level.requireSameDepartment,
                      isActive: level.isActive,
                  }
                : { stepOrder: nextOrder, stepName: "", roleId: "", escalationRoleId: "", requireSameDepartment: false, isActive: true },
        );
    }, [open, level, nextOrder]);

    const mutation = useApiMutation({
        fn: () => {
            const dto: LevelInput = { ...form, workflowDefinitionId: workflowId, stepName: form.stepName.trim(), escalationRoleId: form.escalationRoleId || null };
            return level ? api.workflows.updateLevel(level.id, dto) : api.workflows.createLevel(dto);
        },
        invalidate: WF,
        success: level ? "Level updated" : "Level added",
        onSuccess: onClose,
    });

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={level ? "Edit level" : "Add level"}
            description="Each level is assigned to the least-loaded active holder of its role."
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button disabled={!form.stepName.trim() || !form.roleId || form.stepOrder < 1} loading={mutation.isPending} onClick={() => mutation.mutate(undefined)}>
                        {level ? "Save" : "Add level"}
                    </Button>
                </>
            }
        >
            <div className="space-y-4">
                <div className="grid grid-cols-[6rem_1fr] gap-3">
                    <Field label="Order" required>
                        <Input type="number" min={1} value={form.stepOrder} onChange={(e) => setForm({ ...form, stepOrder: Number(e.target.value) })} />
                    </Field>
                    <Field label="Level name" required>
                        <Input placeholder="e.g. Finance Review" value={form.stepName} onChange={(e) => setForm({ ...form, stepName: e.target.value })} />
                    </Field>
                </div>
                <Field label="Approver role" required>
                    <RoleSelect value={form.roleId} onChange={(roleId) => setForm({ ...form, roleId })} />
                </Field>
                <Field label="Escalation role" hint="Who receives this level when an approver escalates. Defaults to the next level's role.">
                    <RoleSelect value={form.escalationRoleId ?? ""} onChange={(v) => setForm({ ...form, escalationRoleId: v })} allowNone="None (use next level's role)" />
                </Field>
                <Checkbox
                    label="Same department only"
                    description="Only approvers from the requester's department are eligible. Typical for line managers."
                    checked={form.requireSameDepartment}
                    onChange={(e) => setForm({ ...form, requireSameDepartment: e.target.checked })}
                />
                <Checkbox label="Active" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            </div>
        </Modal>
    );
}

// ---------- Rule ----------
export function RuleModal({
    open,
    onClose,
    workflowId,
    rule,
    levels,
}: {
    open: boolean;
    onClose: () => void;
    workflowId: string;
    rule?: WorkflowRule | null;
    levels: WorkflowLevel[];
}) {
    const [form, setForm] = useState({ operator: ">", value: "", stepOrder: "", targetRoleId: "", isActive: true });
    useEffect(() => {
        if (!open) return;
        setForm(
            rule
                ? { operator: rule.operator ?? ">", value: rule.value ?? "", stepOrder: rule.stepOrder?.toString() ?? "", targetRoleId: rule.targetRoleId, isActive: rule.isActive }
                : { operator: ">", value: "", stepOrder: "", targetRoleId: "", isActive: true },
        );
    }, [open, rule]);

    const mutation = useApiMutation({
        fn: () => {
            const dto: RuleInput = {
                workflowDefinitionId: workflowId,
                fieldName: "Amount",
                operator: form.operator,
                value: form.value.trim(),
                stepOrder: form.stepOrder ? Number(form.stepOrder) : null,
                targetRoleId: form.targetRoleId,
                isActive: form.isActive,
            };
            return rule ? api.workflows.updateRule(rule.id, dto) : api.workflows.createRule(dto);
        },
        invalidate: WF,
        success: rule ? "Rule updated" : "Rule added",
        onSuccess: onClose,
    });

    const valid = form.value.trim() !== "" && !Number.isNaN(Number(form.value)) && !!form.targetRoleId;

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={rule ? "Edit routing rule" : "Add routing rule"}
            description="When the condition matches, the level goes to the target role instead of its usual role. Level-specific rules win, highest threshold first."
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button disabled={!valid} loading={mutation.isPending} onClick={() => mutation.mutate(undefined)}>
                        {rule ? "Save" : "Add rule"}
                    </Button>
                </>
            }
        >
            <div className="space-y-4">
                <Field label="Condition" required>
                    <div className="grid grid-cols-[1fr_5.5rem_1.4fr] gap-2">
                        <Input value="Amount" disabled />
                        <Select value={form.operator} onChange={(e) => setForm({ ...form, operator: e.target.value })}>
                            {OPERATORS.map((o) => (
                                <option key={o}>{o}</option>
                            ))}
                        </Select>
                        <Input type="number" min={0} placeholder="1000000" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
                    </div>
                </Field>
                <Field label="Applies to">
                    <Select value={form.stepOrder} onChange={(e) => setForm({ ...form, stepOrder: e.target.value })}>
                        <option value="">Every level</option>
                        {levels.map((l) => (
                            <option key={l.id} value={l.stepOrder}>
                                Level {l.stepOrder} · {l.stepName}
                            </option>
                        ))}
                    </Select>
                </Field>
                <Field label="Route to role" required>
                    <RoleSelect value={form.targetRoleId} onChange={(targetRoleId) => setForm({ ...form, targetRoleId })} />
                </Field>
                <Checkbox label="Active" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
            </div>
        </Modal>
    );
}

// ---------- Template builder ----------
interface DraftStep {
    stepName: string;
    roleId: string;
    escalationRoleId: string;
    requireSameDepartment: boolean;
}
interface DraftRule {
    operator: string;
    value: string;
    stepOrder: string;
    targetRoleId: string;
}
const emptyStep = (): DraftStep => ({ stepName: "", roleId: "", escalationRoleId: "", requireSameDepartment: false });

export function TemplateBuilderModal({ open, onClose }: { open: boolean; onClose: () => void }) {
    const navigate = useNavigate();
    const [name, setName] = useState("");
    const [category, setCategory] = useState("");
    const [description, setDescription] = useState("");
    const [steps, setSteps] = useState<DraftStep[]>([emptyStep()]);
    const [rules, setRules] = useState<DraftRule[]>([]);

    useEffect(() => {
        if (open) {
            setName("");
            setCategory("");
            setDescription("");
            setSteps([{ ...emptyStep(), stepName: "Line Manager Review", requireSameDepartment: true }]);
            setRules([]);
        }
    }, [open]);

    const mutation = useApiMutation({
        fn: () =>
            api.workflows.createTemplate({
                name: name.trim(),
                category: category.trim() || undefined,
                description: description.trim() || undefined,
                steps: steps.map((s, i) => ({
                    stepOrder: i + 1,
                    stepName: s.stepName.trim(),
                    roleId: s.roleId,
                    escalationRoleId: s.escalationRoleId || null,
                    requireSameDepartment: s.requireSameDepartment,
                })),
                rules: rules.map((r) => ({
                    fieldName: "Amount",
                    operator: r.operator,
                    value: r.value.trim(),
                    stepOrder: r.stepOrder ? Number(r.stepOrder) : null,
                    targetRoleId: r.targetRoleId,
                })),
            }),
        invalidate: WF,
        success: "Workflow created",
        onSuccess: (wf) => {
            onClose();
            navigate(`/workflows/${wf.id}`);
        },
    });

    const updateStep = (i: number, patch: Partial<DraftStep>) => setSteps((s) => s.map((x, j) => (j === i ? { ...x, ...patch } : x)));
    const moveStep = (i: number, d: -1 | 1) =>
        setSteps((s) => {
            const next = [...s];
            [next[i], next[i + d]] = [next[i + d], next[i]];
            return next;
        });
    const updateRule = (i: number, patch: Partial<DraftRule>) => setRules((r) => r.map((x, j) => (j === i ? { ...x, ...patch } : x)));

    const valid =
        name.trim() &&
        steps.length > 0 &&
        steps.every((s) => s.stepName.trim() && s.roleId) &&
        rules.every((r) => r.targetRoleId && r.value.trim() && !Number.isNaN(Number(r.value)));

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="xl"
            title="New workflow"
            description="The workflow, its levels and its rules are saved together. If any part is invalid, nothing is saved."
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button disabled={!valid} loading={mutation.isPending} onClick={() => mutation.mutate(undefined)}>
                        Create workflow
                    </Button>
                </>
            }
        >
            <div className="space-y-8">
                <section className="grid gap-4 sm:grid-cols-2">
                    <Field label="Name" required>
                        <Input placeholder="e.g. Purchase Requisition" value={name} onChange={(e) => setName(e.target.value)} />
                    </Field>
                    <Field label="Category">
                        <Input list="tpl-categories" placeholder="Finance, HR…" value={category} onChange={(e) => setCategory(e.target.value)} />
                    </Field>
                    <Field label="Description" className="sm:col-span-2">
                        <Textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
                    </Field>
                    <datalist id="tpl-categories">
                        {CATEGORIES.map((c) => (
                            <option key={c} value={c} />
                        ))}
                    </datalist>
                </section>

                <section>
                    <div className="mb-3 flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-semibold">Approval levels</h3>
                            <p className="text-xs text-slate-500">Levels run strictly top to bottom.</p>
                        </div>
                        <Button size="sm" variant="secondary" icon={<Plus className="size-4" />} onClick={() => setSteps((s) => [...s, emptyStep()])}>
                            Add level
                        </Button>
                    </div>
                    <ol className="space-y-3">
                        {steps.map((s, i) => (
                            <li key={i} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                                <div className="mb-3 flex items-center justify-between">
                                    <span className="rounded-md bg-brand-600 px-2 py-0.5 text-xs font-semibold text-white">Level {i + 1}</span>
                                    <div className="flex">
                                        <IconButton label="Move up" disabled={i === 0} onClick={() => moveStep(i, -1)}>
                                            <ArrowUp className="size-4" />
                                        </IconButton>
                                        <IconButton label="Move down" disabled={i === steps.length - 1} onClick={() => moveStep(i, 1)}>
                                            <ArrowDown className="size-4" />
                                        </IconButton>
                                        <IconButton label="Remove level" disabled={steps.length === 1} onClick={() => setSteps((x) => x.filter((_, j) => j !== i))}>
                                            <Trash2 className="size-4" />
                                        </IconButton>
                                    </div>
                                </div>
                                <div className="grid gap-3 sm:grid-cols-3">
                                    <Field label="Name">
                                        <Input value={s.stepName} onChange={(e) => updateStep(i, { stepName: e.target.value })} placeholder="Finance Review" />
                                    </Field>
                                    <Field label="Approver role">
                                        <RoleSelect value={s.roleId} onChange={(roleId) => updateStep(i, { roleId })} />
                                    </Field>
                                    <Field label="Escalates to">
                                        <RoleSelect value={s.escalationRoleId} onChange={(v) => updateStep(i, { escalationRoleId: v })} allowNone="Next level's role" />
                                    </Field>
                                </div>
                                <Checkbox
                                    className="mt-3"
                                    label="Same department as requester"
                                    checked={s.requireSameDepartment}
                                    onChange={(e) => updateStep(i, { requireSameDepartment: e.target.checked })}
                                />
                            </li>
                        ))}
                    </ol>
                </section>

                <section>
                    <div className="mb-3 flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-semibold">Routing rules</h3>
                            <p className="text-xs text-slate-500">Optional: send high-value requests to a different role.</p>
                        </div>
                        <Button
                            size="sm"
                            variant="secondary"
                            icon={<Plus className="size-4" />}
                            onClick={() => setRules((r) => [...r, { operator: ">", value: "", stepOrder: String(steps.length), targetRoleId: "" }])}
                        >
                            Add rule
                        </Button>
                    </div>
                    {rules.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center text-sm text-slate-500">No rules. Every level uses its own role.</p>
                    ) : (
                        <ul className="space-y-2">
                            {rules.map((r, i) => (
                                <li key={i} className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 p-3 text-sm">
                                    <span className="text-slate-500">If amount</span>
                                    <Select className="w-20" value={r.operator} onChange={(e) => updateRule(i, { operator: e.target.value })}>
                                        {OPERATORS.map((o) => (
                                            <option key={o}>{o}</option>
                                        ))}
                                    </Select>
                                    <Input className="w-36" type="number" min={0} placeholder="1000000" value={r.value} onChange={(e) => updateRule(i, { value: e.target.value })} />
                                    <span className="text-slate-500">at</span>
                                    <Select className="w-44" value={r.stepOrder} onChange={(e) => updateRule(i, { stepOrder: e.target.value })}>
                                        <option value="">every level</option>
                                        {steps.map((s, j) => (
                                            <option key={j} value={j + 1}>
                                                level {j + 1}
                                                {s.stepName ? ` · ${s.stepName}` : ""}
                                            </option>
                                        ))}
                                    </Select>
                                    <span className="text-slate-500">→</span>
                                    <div className="min-w-44 flex-1">
                                        <RoleSelect value={r.targetRoleId} onChange={(targetRoleId) => updateRule(i, { targetRoleId })} placeholder="Target role" />
                                    </div>
                                    <IconButton label="Remove rule" onClick={() => setRules((x) => x.filter((_, j) => j !== i))}>
                                        <Trash2 className="size-4" />
                                    </IconButton>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>
            </div>
        </Modal>
    );
}
