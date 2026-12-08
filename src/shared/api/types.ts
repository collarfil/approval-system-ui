/* Types mirror the Approval Engine API DTOs (docs/openapi.json in the backend repo). */

export type RequestStatus =
    | "Draft"
    | "Pending"
    | "InProgress"
    | "Approved"
    | "Rejected"
    | "Escalated"
    | "Cancelled"
    | "ReturnedForRevision";

export type StepStatus =
    | "Pending"
    | "Approved"
    | "Rejected"
    | "Escalated"
    | "Skipped"
    | "Waiting"
    | "Returned"
    | "Cancelled"
    | "Reassigned";

export const IN_FLIGHT: RequestStatus[] = ["Pending", "InProgress", "Escalated"];
export const FINAL: RequestStatus[] = ["Approved", "Rejected", "Cancelled"];
export const EDITABLE: RequestStatus[] = ["Draft", "ReturnedForRevision"];

// ---------- Auth ----------
export interface LoginDto {
    email: string;
    password: string;
}
export interface RegisterDto {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    departmentId?: string;
}
export interface AuthResponse {
    id: string;
    email: string;
    fullName: string;
    departmentId: string;
    roles: string[];
    token: string;
    expiresAt: string;
}

// ---------- Requests ----------
export interface CurrentStep {
    approvalStepId: string;
    stepOrder: number;
    stepName: string | null;
    assignedToUserId: string;
    assignedToName: string | null;
    status: StepStatus | null;
}
export interface ApprovalHistoryItem {
    approvalStepId: string;
    cycle: number;
    stepOrder: number;
    stepName: string | null;
    assignedToUserId: string;
    assignedToName: string | null;
    status: StepStatus | null;
    comment: string | null;
    assignedAt: string | null;
    actionDate: string | null;
}
export interface ApprovalRequest {
    id: string;
    title: string;
    amount: number;
    description: string | null;
    status: RequestStatus;
    workflowDefinitionId: string;
    workflowDefinitionName: string | null;
    requestedById: string;
    requestedByName: string | null;
    createdAt: string;
    submittedAt: string | null;
    completedAt: string | null;
    submissionCycle: number;
    rowVersion: number;
    currentStep: CurrentStep | null;
    approvalHistory: ApprovalHistoryItem[] | null;
}
export interface CreateRequestDto {
    title: string;
    description?: string;
    amount: number;
    workflowDefinitionId: string;
    submitImmediately: boolean;
}
export interface UpdateRequestDto {
    title: string;
    description?: string;
    amount: number;
    rowVersion?: number;
}

// ---------- Approvals ----------
export interface PendingApproval {
    approvalStepId: string;
    requestId: string;
    title: string | null;
    description: string | null;
    amount: number;
    status: RequestStatus;
    stepOrder: number;
    stepName: string | null;
    requestedById: string;
    requestedByName: string | null;
    assignedToUserId: string;
    assignedToName: string | null;
    assignedAt: string | null;
    createdAt: string;
    rowVersion: number;
}
export type ApprovalAction = "approve" | "reject" | "escalate" | "return";
export interface ApprovalActionResult {
    message: string | null;
    requestId: string;
    requestStatus: RequestStatus | null;
    rowVersion: number;
    currentStep: CurrentStep | null;
}

// ---------- Workflows ----------
export interface WorkflowLevel {
    id: string;
    workflowDefinitionId: string;
    workflowDefinitionName: string | null;
    stepOrder: number;
    stepName: string | null;
    roleId: string;
    roleName: string | null;
    escalationRoleId: string | null;
    escalationRoleName: string | null;
    requireSameDepartment: boolean;
    isActive: boolean;
}
export interface WorkflowRule {
    id: string;
    workflowDefinitionId: string;
    fieldName: string | null;
    operator: string | null;
    value: string | null;
    stepOrder: number | null;
    targetRoleId: string;
    isActive: boolean;
    workflowDefinitionName: string | null;
    targetRoleName: string | null;
}
export interface WorkflowDefinition {
    id: string;
    name: string;
    description: string | null;
    category: string | null;
    isActive: boolean;
    levels: WorkflowLevel[] | null;
    rules: WorkflowRule[] | null;
}
export interface WorkflowDefinitionInput {
    name: string;
    description?: string;
    category?: string;
    isActive?: boolean;
}
export interface LevelInput {
    workflowDefinitionId?: string;
    stepOrder: number;
    stepName: string;
    roleId: string;
    escalationRoleId?: string | null;
    requireSameDepartment: boolean;
    isActive: boolean;
}
export interface RuleInput {
    workflowDefinitionId?: string;
    fieldName: string;
    operator: string;
    value: string;
    stepOrder?: number | null;
    targetRoleId: string;
    isActive: boolean;
}
export interface WorkflowTemplateInput {
    name: string;
    description?: string;
    category?: string;
    steps: Omit<LevelInput, "workflowDefinitionId" | "isActive">[];
    rules?: Omit<RuleInput, "workflowDefinitionId" | "isActive">[];
}

// ---------- Directory ----------
export interface Department {
    id: string;
    name: string;
    description: string;
    isActive: boolean;
}
export interface Role {
    id: string;
    name: string;
    description: string;
    isActive: boolean;
}
export interface User {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    isActive: boolean;
    departmentId: string;
}
export interface CreateUserDto {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    departmentId: string;
}
export interface UserRole {
    userId: string;
    roleId: string;
}

// ---------- Notifications, audit, files ----------
export interface Notification {
    id: string;
    userId: string;
    title: string;
    message: string;
    isRead: boolean;
    createdAt: string;
}
export interface AuditLog {
    id: string;
    entityName: string;
    entityId: string;
    action: string;
    oldValue: string;
    newValue: string;
    performedById: string;
    timestamp: string;
}
export interface FileUpload {
    id: string;
    fileName: string;
    storedFileName: string;
    filePath: string;
    contentType: string;
    fileSize: number;
    uploadedBy: string;
    uploadedAt: string;
}

// ---------- Dashboard & reports ----------
export interface DashboardSummary {
    totalUsers: number;
    totalDepartments: number;
    totalRoles: number;
    totalWorkflowDefinitions: number;
    activeWorkflowDefinitions: number;
    totalRequests: number;
    pendingRequests: number;
    approvedRequests: number;
    rejectedRequests: number;
    escalatedRequests: number;
    pendingApprovalSteps: number;
    totalNotifications: number;
    unreadNotifications: number;
    totalAuditLogs: number;
    totalUploadedFiles: number;
}
export interface TrendPoint {
    date: string;
    count: number;
}
export interface StatusCount {
    status: string;
    count: number;
}
export interface DepartmentCount {
    department: string;
    count: number;
}
export interface ApprovalTime {
    averageHours: number;
    minHours: number;
    maxHours: number;
}
export interface UserActivity {
    userId: string;
    userName: string;
    requestCount: number;
    approvalCount: number;
}
