import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { KeyRound, Plus, UserMinus, Users } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@/shared/api/api";
import { getErrorMessage } from "@/shared/api/http";
import { keys, useApiMutation, useDepartments, useRoles, useUserRoles, useUsers } from "@/shared/api/queries";
import type { User } from "@/shared/api/types";
import { useAuth } from "@/shared/auth/useAuth";
import {
    ActiveBadge,
    Avatar,
    Badge,
    Button,
    Card,
    Checkbox,
    ConfirmDialog,
    DataTable,
    EmptyState,
    ErrorState,
    Field,
    IconButton,
    Input,
    Modal,
    PageHeader,
    SearchInput,
    Select,
    SkeletonRows,
    Tabs,
    type Column,
} from "@/shared/ui";

const schema = z.object({
    firstName: z.string().trim().min(1, "Required"),
    lastName: z.string().trim().min(1, "Required"),
    email: z.email("Enter a valid email"),
    departmentId: z.string().min(1, "Choose a department"),
    password: z.string().min(8, "At least 8 characters"),
});
type FormData = z.infer<typeof schema>;

function CreateUserModal({ open, onClose }: { open: boolean; onClose: () => void }) {
    const departments = useDepartments();
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm<FormData>({ resolver: zodResolver(schema) });
    useEffect(() => {
        if (open) reset({ firstName: "", lastName: "", email: "", departmentId: "", password: "" });
    }, [open, reset]);
    const mutation = useApiMutation({
        fn: (d: FormData) => api.users.create(d),
        invalidate: [keys.users, ["reports"]],
        success: "User created. Assign roles next so they can approve.",
        onSuccess: onClose,
    });
    return (
        <Modal
            open={open}
            onClose={onClose}
            title="Add user"
            description="The user signs in with this email and password."
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button loading={mutation.isPending} onClick={handleSubmit((d) => mutation.mutate(d))}>
                        Create user
                    </Button>
                </>
            }
        >
            <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
                <div className="grid grid-cols-2 gap-3">
                    <Field label="First name" required error={errors.firstName?.message}>
                        <Input invalid={!!errors.firstName} {...register("firstName")} />
                    </Field>
                    <Field label="Last name" required error={errors.lastName?.message}>
                        <Input invalid={!!errors.lastName} {...register("lastName")} />
                    </Field>
                </div>
                <Field label="Email" required error={errors.email?.message}>
                    <Input type="email" invalid={!!errors.email} {...register("email")} />
                </Field>
                <Field label="Department" required error={errors.departmentId?.message}>
                    <Select invalid={!!errors.departmentId} {...register("departmentId")}>
                        <option value="">Select a department</option>
                        {(departments.data ?? [])
                            .filter((d) => d.isActive)
                            .map((d) => (
                                <option key={d.id} value={d.id}>
                                    {d.name}
                                </option>
                            ))}
                    </Select>
                </Field>
                <Field label="Temporary password" required error={errors.password?.message}>
                    <Input type="password" autoComplete="new-password" invalid={!!errors.password} {...register("password")} />
                </Field>
            </form>
        </Modal>
    );
}

function RolesModal({ user, current, onClose }: { user: User | null; current: string[]; onClose: () => void }) {
    const roles = useRoles();
    const qc = useQueryClient();
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [saving, setSaving] = useState(false);
    useEffect(() => {
        if (user) setSelected(new Set(current));
    }, [user, current]);
    if (!user) return null;

    const save = async () => {
        const grant = [...selected].filter((r) => !current.includes(r));
        const revoke = current.filter((r) => !selected.has(r));
        setSaving(true);
        try {
            for (const roleId of grant) await api.userRoles.grant({ userId: user.id, roleId });
            for (const roleId of revoke) await api.userRoles.revoke({ userId: user.id, roleId });
            toast.success("Roles updated. They apply from the user's next sign-in.");
            onClose();
        } catch (e) {
            toast.error(getErrorMessage(e));
        } finally {
            setSaving(false);
            qc.invalidateQueries({ queryKey: keys.userRoles });
        }
    };

    return (
        <Modal
            open
            onClose={onClose}
            title={`Roles for ${user.firstName} ${user.lastName}`}
            description="Roles decide which approval levels a person can be assigned. Admin roles grant full configuration access."
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        Cancel
                    </Button>
                    <Button loading={saving} onClick={save}>
                        Save roles
                    </Button>
                </>
            }
        >
            <div className="space-y-3">
                {(roles.data ?? [])
                    .filter((r) => r.isActive || current.includes(r.id))
                    .sort((a, b) => a.name.localeCompare(b.name))
                    .map((r) => (
                        <Checkbox
                            key={r.id}
                            label={r.name}
                            description={r.description}
                            checked={selected.has(r.id)}
                            onChange={(e) => {
                                const next = new Set(selected);
                                if (e.target.checked) next.add(r.id);
                                else next.delete(r.id);
                                setSelected(next);
                            }}
                            className="rounded-lg border border-slate-200 p-3"
                        />
                    ))}
            </div>
        </Modal>
    );
}

export default function UsersPage() {
    const { user: me } = useAuth();
    const users = useUsers();
    const departments = useDepartments();
    const roles = useRoles();
    const userRoles = useUserRoles();
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<"active" | "inactive" | "all">("active");
    const [dept, setDept] = useState("");
    const [creating, setCreating] = useState(false);
    const [rolesFor, setRolesFor] = useState<User | null>(null);
    const [deactivating, setDeactivating] = useState<User | null>(null);

    const deptName = useMemo(() => new Map((departments.data ?? []).map((d) => [d.id, d.name])), [departments.data]);
    const roleName = useMemo(() => new Map((roles.data ?? []).map((r) => [r.id, r.name])), [roles.data]);
    const rolesOf = useMemo(() => {
        const m = new Map<string, string[]>();
        (userRoles.data ?? []).forEach((ur) => m.set(ur.userId, [...(m.get(ur.userId) ?? []), ur.roleId]));
        return m;
    }, [userRoles.data]);

    const rows = useMemo(() => {
        const q = search.trim().toLowerCase();
        return (users.data ?? [])
            .filter((u) => (status === "all" ? true : status === "active" ? u.isActive : !u.isActive))
            .filter((u) => !dept || u.departmentId === dept)
            .filter((u) => !q || `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(q))
            .sort((a, b) => a.firstName.localeCompare(b.firstName));
    }, [users.data, search, status, dept]);

    const deactivate = useApiMutation({
        fn: (u: User) => api.users.remove(u.id),
        invalidate: [keys.users, ["reports"]],
        success: "User deactivated",
        onSuccess: () => setDeactivating(null),
    });

    const columns: Column<User>[] = [
        {
            key: "name",
            header: "Name",
            cell: (u) => (
                <span className="flex items-center gap-3">
                    <Avatar name={`${u.firstName} ${u.lastName}`} />
                    <span className="min-w-0">
                        <span className="block truncate font-medium text-slate-900">
                            {u.firstName} {u.lastName}
                            {u.id === me?.id && <span className="ml-1.5 text-xs font-normal text-slate-400">(you)</span>}
                        </span>
                        <span className="block truncate text-xs text-slate-500">{u.email}</span>
                    </span>
                </span>
            ),
        },
        { key: "dept", header: "Department", hideBelow: "md", cell: (u) => deptName.get(u.departmentId) ?? "—" },
        {
            key: "roles",
            header: "Roles",
            hideBelow: "sm",
            cell: (u) => {
                const list = rolesOf.get(u.id) ?? [];
                return list.length ? (
                    <div className="flex flex-wrap gap-1">
                        {list.map((r) => (
                            <Badge key={r} tone={roleName.get(r)?.toLowerCase().includes("admin") ? "brand" : "slate"}>
                                {roleName.get(r) ?? "Unknown"}
                            </Badge>
                        ))}
                    </div>
                ) : (
                    <span className="text-xs text-slate-400">No roles</span>
                );
            },
        },
        { key: "status", header: "Status", hideBelow: "lg", cell: (u) => <ActiveBadge active={u.isActive} /> },
        {
            key: "actions",
            header: "",
            className: "w-24 text-right",
            cell: (u) => (
                <div className="flex justify-end">
                    <IconButton label="Manage roles" onClick={() => setRolesFor(u)}>
                        <KeyRound className="size-4" />
                    </IconButton>
                    {u.isActive && u.id !== me?.id && (
                        <IconButton label="Deactivate user" className="hover:text-rose-600" onClick={() => setDeactivating(u)}>
                            <UserMinus className="size-4" />
                        </IconButton>
                    )}
                </div>
            ),
        },
    ];

    return (
        <>
            <PageHeader
                title="Users & access"
                description="Manage who can sign in, which department they belong to, and which approval roles they hold."
                actions={
                    <Button icon={<Plus className="size-4" />} onClick={() => setCreating(true)}>
                        Add user
                    </Button>
                }
            />
            <Card>
                <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
                    <Tabs
                        value={status}
                        onChange={setStatus}
                        tabs={[
                            { value: "active", label: "Active", count: users.data?.filter((u) => u.isActive).length },
                            { value: "inactive", label: "Inactive", count: users.data?.filter((u) => !u.isActive).length },
                            { value: "all", label: "All" },
                        ]}
                    />
                    <div className="flex gap-2">
                        <Select value={dept} onChange={(e) => setDept(e.target.value)} className="h-9 w-48">
                            <option value="">All departments</option>
                            {(departments.data ?? []).map((d) => (
                                <option key={d.id} value={d.id}>
                                    {d.name}
                                </option>
                            ))}
                        </Select>
                        <SearchInput value={search} onChange={setSearch} placeholder="Search people…" className="w-60" />
                    </div>
                </div>
                {users.isLoading ? (
                    <SkeletonRows />
                ) : users.isError ? (
                    <ErrorState error={users.error} onRetry={() => users.refetch()} />
                ) : (
                    <DataTable columns={columns} rows={rows} rowKey={(u) => u.id} empty={<EmptyState icon={<Users />} title="No users found" />} />
                )}
            </Card>

            <CreateUserModal open={creating} onClose={() => setCreating(false)} />
            <RolesModal user={rolesFor} current={rolesFor ? rolesOf.get(rolesFor.id) ?? [] : []} onClose={() => setRolesFor(null)} />
            <ConfirmDialog
                open={!!deactivating}
                onClose={() => setDeactivating(null)}
                onConfirm={() => deactivating && deactivate.mutate(deactivating)}
                loading={deactivate.isPending}
                title="Deactivate user?"
                confirmLabel="Deactivate"
                message={
                    <>
                        <span className="font-medium text-slate-900">
                            {deactivating?.firstName} {deactivating?.lastName}
                        </span>{" "}
                        won't be able to sign in and won't receive new approvals. Reassign any approvals already waiting on them.
                    </>
                }
            />
        </>
    );
}
