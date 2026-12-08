import { Navigate, Outlet, useLocation } from "react-router-dom";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/shared/auth/useAuth";
import { ButtonLink, EmptyState } from "@/shared/ui";

export function RequireAuth() {
    const { isAuthenticated } = useAuth();
    const location = useLocation();
    if (!isAuthenticated) {
        return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
    }
    return <Outlet />;
}

export function RequireAdmin() {
    const { isAdmin } = useAuth();
    if (!isAdmin) {
        return (
            <EmptyState
                icon={<ShieldAlert />}
                title="Administrators only"
                description="This area manages organisation-wide configuration. Ask an administrator if you need access."
                action={<ButtonLink to="/dashboard">Back to dashboard</ButtonLink>}
            />
        );
    }
    return <Outlet />;
}

export function GuestOnly() {
    const { isAuthenticated } = useAuth();
    return isAuthenticated ? <Navigate to="/dashboard" replace /> : <Outlet />;
}
