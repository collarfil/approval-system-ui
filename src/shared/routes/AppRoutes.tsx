import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AppShell from "@/shared/layout/AppShell";
import { PageLoader } from "@/shared/ui";
import { GuestOnly, RequireAdmin, RequireAuth } from "./guards";

const LandingPage = lazy(() => import("@/features/landing/LandingPage"));
const LoginPage = lazy(() => import("@/features/auth/LoginPage"));
const RegisterPage = lazy(() => import("@/features/auth/RegisterPage"));
const DashboardPage = lazy(() => import("@/features/dashboard/DashboardPage"));
const RequestsPage = lazy(() => import("@/features/requests/RequestsPage"));
const RequestDetailPage = lazy(() => import("@/features/requests/RequestDetailPage"));
const ApprovalsPage = lazy(() => import("@/features/approvals/ApprovalsPage"));
const NotificationsPage = lazy(() => import("@/features/notifications/NotificationsPage"));
const ReportsPage = lazy(() => import("@/features/reports/ReportsPage"));
const WorkflowsPage = lazy(() => import("@/features/workflows/WorkflowsPage"));
const WorkflowDetailPage = lazy(() => import("@/features/workflows/WorkflowDetailPage"));
const DocumentsPage = lazy(() => import("@/features/documents/DocumentsPage"));
const UsersPage = lazy(() => import("@/features/users/UsersPage"));
const DepartmentsPage = lazy(() => import("@/features/directory/DepartmentsPage"));
const RolesPage = lazy(() => import("@/features/directory/RolesPage"));
const AuditLogPage = lazy(() => import("@/features/audit-log/AuditLogPage"));
const NotFoundPage = lazy(() => import("@/features/landing/NotFoundPage"));

export default function AppRoutes() {
    return (
        <Suspense fallback={<PageLoader />}>
            <Routes>
                <Route path="/" element={<LandingPage />} />

                <Route element={<GuestOnly />}>
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                </Route>

                <Route element={<RequireAuth />}>
                    <Route element={<AppShell />}>
                        <Route path="/dashboard" element={<DashboardPage />} />
                        <Route path="/requests" element={<RequestsPage />} />
                        <Route path="/requests/:id" element={<RequestDetailPage />} />
                        <Route path="/approvals" element={<ApprovalsPage />} />
                        <Route path="/notifications" element={<NotificationsPage />} />
                        <Route path="/reports" element={<ReportsPage />} />
                        <Route path="/workflows" element={<WorkflowsPage />} />
                        <Route path="/workflows/:id" element={<WorkflowDetailPage />} />
                        <Route path="/documents" element={<DocumentsPage />} />

                        <Route element={<RequireAdmin />}>
                            <Route path="/users" element={<UsersPage />} />
                            <Route path="/departments" element={<DepartmentsPage />} />
                            <Route path="/roles" element={<RolesPage />} />
                            <Route path="/audit-log" element={<AuditLogPage />} />
                        </Route>

                        {/* Old paths from the previous UI */}
                        <Route path="/workflow" element={<Navigate to="/workflows" replace />} />
                        <Route path="/audit-logs" element={<Navigate to="/audit-log" replace />} />
                        <Route path="/file-uploads" element={<Navigate to="/documents" replace />} />
                    </Route>
                </Route>

                <Route path="*" element={<NotFoundPage />} />
            </Routes>
        </Suspense>
    );
}
