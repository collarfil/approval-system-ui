import { useMemo } from "react";
import { ShieldCheck } from "lucide-react";
import { api } from "@/shared/api/api";
import { keys, useRoles, useUserRoles } from "@/shared/api/queries";
import DirectoryPage from "./DirectoryPage";

export default function RolesPage() {
    const roles = useRoles();
    const userRoles = useUserRoles();
    const counts = useMemo(() => {
        const m = new Map<string, number>();
        (userRoles.data ?? []).forEach((ur) => m.set(ur.roleId, (m.get(ur.roleId) ?? 0) + 1));
        return m;
    }, [userRoles.data]);

    return (
        <DirectoryPage
            title="Roles"
            singular="Role"
            description="Approval roles assigned to workflow levels. A role named Admin, Administrator, SuperAdmin or System Administrator grants administrator access."
            icon={<ShieldCheck />}
            query={roles}
            queryKey={keys.roles}
            create={api.roles.create}
            remove={api.roles.remove}
            usage={(id) => counts.get(id) ?? 0}
            usageLabel="Holders"
            deactivateWarning="Holders of this role are no longer eligible for levels that use it. If a level has no other eligible approver, new submissions to that workflow will fail."
        />
    );
}
