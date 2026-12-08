import { http } from "./http";
import type * as T from "./types";

const get = async <R>(url: string) => (await http.get<R>(url)).data;
const post = async <R>(url: string, body?: unknown) => (await http.post<R>(url, body ?? {})).data;
const put = async <R>(url: string, body: unknown) => (await http.put<R>(url, body)).data;
const del = async (url: string) => {
    await http.delete(url);
};

export const api = {
    auth: {
        login: (dto: T.LoginDto) => post<T.AuthResponse>("/Auth/login", dto),
        register: (dto: T.RegisterDto) => post<string>("/Auth/register", dto),
    },

    requests: {
        list: () => get<T.ApprovalRequest[]>("/Request"),
        mine: () => get<T.ApprovalRequest[]>("/Request/mine"),
        get: (id: string) => get<T.ApprovalRequest>(`/Request/${id}`),
        create: (dto: T.CreateRequestDto) => post<T.ApprovalRequest>("/Request", dto),
        update: (id: string, dto: T.UpdateRequestDto) => put<T.ApprovalRequest>(`/Request/${id}`, dto),
        submit: (id: string, rowVersion?: number) => post<T.ApprovalRequest>(`/Request/${id}/submit`, { rowVersion }),
        cancel: (id: string, reason: string, rowVersion?: number) =>
            post<T.ApprovalRequest>(`/Request/${id}/cancel`, { reason, rowVersion }),
    },

    approvals: {
        mine: () => get<T.PendingApproval[]>("/Approval/pending"),
        forUser: (userId: string) => get<T.PendingApproval[]>(`/Approval/pending/${userId}`),
        act: (action: T.ApprovalAction, dto: { requestId: string; rowVersion?: number; comment?: string; reason?: string }) =>
            post<T.ApprovalActionResult>(`/Approval/${action}`, dto),
        reassign: (dto: { requestId: string; newApproverId: string; reason: string; rowVersion?: number }) =>
            post<T.ApprovalActionResult>("/Approval/reassign", dto),
    },

    workflows: {
        list: () => get<T.WorkflowDefinition[]>("/WorkflowDefinition"),
        get: (id: string) => get<T.WorkflowDefinition>(`/WorkflowDefinition/${id}`),
        create: (dto: T.WorkflowDefinitionInput) => post<T.WorkflowDefinition>("/WorkflowDefinition", dto),
        update: (id: string, dto: T.WorkflowDefinitionInput) => put<T.WorkflowDefinition>(`/WorkflowDefinition/${id}`, dto),
        remove: (id: string) => del(`/WorkflowDefinition/${id}`),
        createTemplate: (dto: T.WorkflowTemplateInput) => post<T.WorkflowDefinition>("/WorkflowSetup/create-template", dto),
        levels: () => get<T.WorkflowLevel[]>("/WorkflowStepDefinition"),
        rules: () => get<T.WorkflowRule[]>("/WorkflowRule"),
        createLevel: (dto: T.LevelInput) => post<T.WorkflowLevel>("/WorkflowStepDefinition", dto),
        updateLevel: (id: string, dto: T.LevelInput) => put<T.WorkflowLevel>(`/WorkflowStepDefinition/${id}`, dto),
        removeLevel: (id: string) => del(`/WorkflowStepDefinition/${id}`),
        createRule: (dto: T.RuleInput) => post<T.WorkflowRule>("/WorkflowRule", dto),
        updateRule: (id: string, dto: T.RuleInput) => put<T.WorkflowRule>(`/WorkflowRule/${id}`, dto),
        removeRule: (id: string) => del(`/WorkflowRule/${id}`),
    },

    departments: {
        list: () => get<T.Department[]>("/Department"),
        create: (dto: { name: string; description: string }) => post<T.Department>("/Department", dto),
        remove: (id: string) => del(`/Department/${id}`),
    },

    roles: {
        list: () => get<T.Role[]>("/Role"),
        create: (dto: { name: string; description: string }) => post<T.Role>("/Role", dto),
        remove: (id: string) => del(`/Role/${id}`),
    },

    users: {
        list: () => get<T.User[]>("/User"),
        create: (dto: T.CreateUserDto) => post<T.User>("/User", dto),
        remove: (id: string) => del(`/User/${id}`),
    },

    userRoles: {
        list: () => get<T.UserRole[]>("/UserRole"),
        grant: (dto: T.UserRole) => post<T.UserRole>("/UserRole", dto),
        revoke: ({ userId, roleId }: T.UserRole) => del(`/UserRole?userId=${userId}&roleId=${roleId}`),
    },

    notifications: {
        mine: () => get<T.Notification[]>("/Notification/me"),
        unreadCount: () => get<number>("/Notification/me/count"),
        all: () => get<T.Notification[]>("/Notification"),
        create: (dto: { userId: string; title: string; message: string }) => post<T.Notification>("/Notification", dto),
        markRead: async (id: string) => {
            await http.patch(`/Notification/${id}/read`);
        },
        remove: (id: string) => del(`/Notification/${id}`),
    },

    auditLogs: {
        list: () => get<T.AuditLog[]>("/AuditLog"),
    },

    files: {
        list: () => get<T.FileUpload[]>("/FileUpload"),
        create: (dto: Omit<T.FileUpload, "id" | "uploadedAt" | "uploadedBy">) => post<T.FileUpload>("/FileUpload", dto),
        remove: (id: string) => del(`/FileUpload/${id}`),
    },

    reports: {
        summary: () => get<T.DashboardSummary>("/Dashboard/summary"),
        trend: (days: number) => get<T.TrendPoint[]>(`/Report/trend?days=${days}`),
        byStatus: () => get<T.StatusCount[]>("/Report/by-status"),
        byDepartment: () => get<T.DepartmentCount[]>("/Report/by-department"),
        approvalTime: () => get<T.ApprovalTime>("/Report/approval-time"),
        userActivity: () => get<T.UserActivity[]>("/Report/user-activity"),
    },
};
