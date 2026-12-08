import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient, type QueryKey } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { api } from "./api";
import { getErrorMessage, isConflict } from "./http";

export const keys = {
    requests: ["requests"] as const,
    myRequests: ["requests", "mine"] as const,
    request: (id: string) => ["requests", "detail", id] as const,
    queue: ["approvals", "mine"] as const,
    queueFor: (userId: string) => ["approvals", "user", userId] as const,
    workflows: ["workflows"] as const,
    workflow: (id: string) => ["workflows", id] as const,
    allLevels: ["workflows", "levels"] as const,
    allRules: ["workflows", "rules"] as const,
    departments: ["departments"] as const,
    roles: ["roles"] as const,
    users: ["users"] as const,
    userRoles: ["userRoles"] as const,
    notifications: ["notifications", "mine"] as const,
    allNotifications: ["notifications", "all"] as const,
    unread: ["notifications", "count"] as const,
    audit: ["audit"] as const,
    files: ["files"] as const,
    summary: ["reports", "summary"] as const,
    trend: (days: number) => ["reports", "trend", days] as const,
    byStatus: ["reports", "status"] as const,
    byDepartment: ["reports", "department"] as const,
    approvalTime: ["reports", "time"] as const,
    activity: ["reports", "activity"] as const,
};

/** Everything a workflow action can change. */
export const WORKFLOW_SIDE_EFFECTS: QueryKey[] = [["requests"], ["approvals"], ["notifications"], ["reports"], keys.audit];

// ---------- Reads ----------
export const useRequests = (enabled = true) => useQuery({ queryKey: keys.requests, queryFn: api.requests.list, enabled });
export const useMyRequests = () => useQuery({ queryKey: keys.myRequests, queryFn: api.requests.mine });
export const useRequest = (id: string) => useQuery({ queryKey: keys.request(id), queryFn: () => api.requests.get(id) });
export const useMyQueue = () => useQuery({ queryKey: keys.queue, queryFn: api.approvals.mine, refetchInterval: 60_000 });
export const useQueueFor = (userId: string | null) =>
    useQuery({ queryKey: keys.queueFor(userId ?? ""), queryFn: () => api.approvals.forUser(userId!), enabled: !!userId });
export const useWorkflows = () => useQuery({ queryKey: keys.workflows, queryFn: api.workflows.list });
export const useWorkflow = (id: string | undefined) =>
    useQuery({ queryKey: keys.workflow(id ?? ""), queryFn: () => api.workflows.get(id!), enabled: !!id });
export const useAllLevels = () => useQuery({ queryKey: keys.allLevels, queryFn: api.workflows.levels });
export const useAllRules = () => useQuery({ queryKey: keys.allRules, queryFn: api.workflows.rules });
export const useDepartments = () => useQuery({ queryKey: keys.departments, queryFn: api.departments.list, staleTime: 5 * 60_000 });
export const useRoles = () => useQuery({ queryKey: keys.roles, queryFn: api.roles.list, staleTime: 5 * 60_000 });
export const useUsers = () => useQuery({ queryKey: keys.users, queryFn: api.users.list, staleTime: 60_000 });
export const useUserRoles = (enabled = true) => useQuery({ queryKey: keys.userRoles, queryFn: api.userRoles.list, enabled });
export const useNotifications = () => useQuery({ queryKey: keys.notifications, queryFn: api.notifications.mine });
export const useUnreadCount = () =>
    useQuery({ queryKey: keys.unread, queryFn: api.notifications.unreadCount, refetchInterval: 30_000 });
export const useAuditLogs = () => useQuery({ queryKey: keys.audit, queryFn: api.auditLogs.list });
export const useFiles = () => useQuery({ queryKey: keys.files, queryFn: api.files.list });
export const useSummary = () => useQuery({ queryKey: keys.summary, queryFn: api.reports.summary });
export const useTrend = (days: number) => useQuery({ queryKey: keys.trend(days), queryFn: () => api.reports.trend(days) });
export const useByStatus = () => useQuery({ queryKey: keys.byStatus, queryFn: api.reports.byStatus });
export const useByDepartment = () => useQuery({ queryKey: keys.byDepartment, queryFn: api.reports.byDepartment });
export const useApprovalTime = () => useQuery({ queryKey: keys.approvalTime, queryFn: api.reports.approvalTime });
export const useUserActivity = () => useQuery({ queryKey: keys.activity, queryFn: api.reports.userActivity });

// ---------- Lookups ----------
function toMap<T extends { id: string }>(items: T[] | undefined) {
    return new Map((items ?? []).map((i) => [i.id, i]));
}

export function useLookups() {
    const users = useUsers();
    const departments = useDepartments();
    const roles = useRoles();
    return useMemo(() => {
        const userMap = toMap(users.data);
        const deptMap = toMap(departments.data);
        const roleMap = toMap(roles.data);
        return {
            userName: (id?: string | null) => {
                const u = id ? userMap.get(id) : undefined;
                return u ? `${u.firstName} ${u.lastName}` : "Unknown user";
            },
            departmentName: (id?: string | null) => (id ? deptMap.get(id)?.name : undefined) ?? "—",
            roleName: (id?: string | null) => (id ? roleMap.get(id)?.name : undefined) ?? "—",
        };
    }, [users.data, departments.data, roles.data]);
}

// ---------- Writes ----------
interface MutationOptions<V, R> {
    fn: (vars: V) => Promise<R>;
    invalidate?: QueryKey[];
    success?: string | ((result: R, vars: V) => string);
    onSuccess?: (result: R, vars: V) => void;
}

/** Mutation that toasts success/failure and refreshes related queries. A 409 always refreshes. */
export function useApiMutation<V, R = unknown>({ fn, invalidate = [], success, onSuccess }: MutationOptions<V, R>) {
    const qc = useQueryClient();
    return useMutation({
        mutationFn: fn,
        onSuccess: (result, vars) => {
            invalidate.forEach((queryKey) => qc.invalidateQueries({ queryKey }));
            const msg = typeof success === "function" ? success(result, vars) : success;
            if (msg) toast.success(msg);
            onSuccess?.(result, vars);
        },
        onError: (error) => {
            if (isConflict(error)) {
                invalidate.forEach((queryKey) => qc.invalidateQueries({ queryKey }));
                toast.error("Someone else changed this record. It has been reloaded: review it and try again.", {
                    duration: 6000,
                });
                return;
            }
            toast.error(getErrorMessage(error));
        },
    });
}
