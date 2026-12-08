import { useMemo } from "react";
import { Building2 } from "lucide-react";
import { api } from "@/shared/api/api";
import { keys, useDepartments, useUsers } from "@/shared/api/queries";
import DirectoryPage from "./DirectoryPage";

export default function DepartmentsPage() {
    const departments = useDepartments();
    const users = useUsers();
    const counts = useMemo(() => {
        const m = new Map<string, number>();
        (users.data ?? []).filter((u) => u.isActive).forEach((u) => m.set(u.departmentId, (m.get(u.departmentId) ?? 0) + 1));
        return m;
    }, [users.data]);

    return (
        <DirectoryPage
            title="Departments"
            singular="Department"
            description="Organisational units. Levels set to “same department” only assign approvers from the requester's department."
            icon={<Building2 />}
            query={departments}
            queryKey={keys.departments}
            create={api.departments.create}
            remove={api.departments.remove}
            usage={(id) => counts.get(id) ?? 0}
            usageLabel="Active people"
            deactivateWarning="The department can no longer be chosen for new users. Existing members keep it."
        />
    );
}
