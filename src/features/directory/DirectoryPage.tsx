import { useMemo, useState, type ReactNode } from "react";
import { Plus, Power } from "lucide-react";
import type { QueryKey, UseQueryResult } from "@tanstack/react-query";
import { useApiMutation } from "@/shared/api/queries";
import { ActiveBadge, Button, Card, ConfirmDialog, DataTable, EmptyState, ErrorState, Field, IconButton, Input, Modal, PageHeader, SearchInput, SkeletonRows, Textarea, type Column } from "@/shared/ui";

interface Item {
    id: string;
    name: string;
    description: string;
    isActive: boolean;
}

/** Shared CRUD page for simple name/description lookups (departments, roles). */
export default function DirectoryPage({
    title,
    singular,
    description,
    icon,
    query,
    queryKey,
    create,
    remove,
    usage,
    usageLabel,
    deactivateWarning,
}: {
    title: string;
    singular: string;
    description: string;
    icon: ReactNode;
    query: UseQueryResult<Item[]>;
    queryKey: QueryKey;
    create: (dto: { name: string; description: string }) => Promise<unknown>;
    remove: (id: string) => Promise<void>;
    usage?: (id: string) => number;
    usageLabel?: string;
    deactivateWarning: string;
}) {
    const [search, setSearch] = useState("");
    const [creating, setCreating] = useState(false);
    const [form, setForm] = useState({ name: "", description: "" });
    const [target, setTarget] = useState<Item | null>(null);

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();
        return (query.data ?? [])
            .filter((i) => !q || i.name.toLowerCase().includes(q) || i.description?.toLowerCase().includes(q))
            .sort((a, b) => Number(b.isActive) - Number(a.isActive) || a.name.localeCompare(b.name));
    }, [query.data, search]);

    const createMutation = useApiMutation({
        fn: () => create({ name: form.name.trim(), description: form.description.trim() }),
        invalidate: [queryKey, ["reports"]],
        success: `${singular} created`,
        onSuccess: () => {
            setCreating(false);
            setForm({ name: "", description: "" });
        },
    });
    const removeMutation = useApiMutation({
        fn: (id: string) => remove(id),
        invalidate: [queryKey, ["reports"]],
        success: `${singular} deactivated`,
        onSuccess: () => setTarget(null),
    });

    const columns: Column<Item>[] = [
        {
            key: "name",
            header: "Name",
            cell: (i) => (
                <div>
                    <p className="font-medium text-slate-900">{i.name}</p>
                    <p className="text-xs text-slate-500 sm:hidden">{i.description}</p>
                </div>
            ),
        },
        { key: "desc", header: "Description", hideBelow: "sm", cell: (i) => <span className="text-slate-500">{i.description || "—"}</span> },
        ...(usage ? [{ key: "usage", header: usageLabel ?? "Used by", className: "tabular-nums", hideBelow: "md" as const, cell: (i: Item) => usage(i.id) }] : []),
        { key: "status", header: "Status", cell: (i) => <ActiveBadge active={i.isActive} /> },
        {
            key: "actions",
            header: "",
            className: "w-12 text-right",
            cell: (i) =>
                i.isActive && (
                    <IconButton label={`Deactivate ${singular.toLowerCase()}`} className="hover:text-rose-600" onClick={() => setTarget(i)}>
                        <Power className="size-4" />
                    </IconButton>
                ),
        },
    ];

    return (
        <>
            <PageHeader
                title={title}
                description={description}
                actions={
                    <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
                        Add {singular.toLowerCase()}
                    </Button>
                }
            />
            <Card>
                <div className="flex justify-end border-b border-slate-100 p-4">
                    <SearchInput value={search} onChange={setSearch} placeholder={`Search ${title.toLowerCase()}…`} className="w-64" />
                </div>
                {query.isLoading ? (
                    <SkeletonRows />
                ) : query.isError ? (
                    <ErrorState error={query.error} onRetry={() => query.refetch()} />
                ) : (
                    <DataTable columns={columns} rows={rows} rowKey={(i) => i.id} empty={<EmptyState icon={icon} title={`No ${title.toLowerCase()} found`} />} />
                )}
            </Card>

            <Modal
                open={creating}
                onClose={() => setCreating(false)}
                title={`Add ${singular.toLowerCase()}`}
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setCreating(false)}>
                            Cancel
                        </Button>
                        <Button disabled={!form.name.trim()} loading={createMutation.isPending} onClick={() => createMutation.mutate(undefined)}>
                            Create
                        </Button>
                    </>
                }
            >
                <div className="space-y-4">
                    <Field label="Name" required>
                        <Input autoFocus value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                    </Field>
                    <Field label="Description">
                        <Textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                    </Field>
                </div>
            </Modal>

            <ConfirmDialog
                open={!!target}
                onClose={() => setTarget(null)}
                onConfirm={() => target && removeMutation.mutate(target.id)}
                loading={removeMutation.isPending}
                title={`Deactivate ${target?.name}?`}
                confirmLabel="Deactivate"
                message={deactivateWarning}
            />
        </>
    );
}
