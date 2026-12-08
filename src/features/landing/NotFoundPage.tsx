import { Compass } from "lucide-react";
import { ButtonLink, EmptyState } from "@/shared/ui";
import { useAuth } from "@/shared/auth/useAuth";

export default function NotFoundPage() {
    const { isAuthenticated } = useAuth();
    return (
        <div className="flex min-h-screen items-center justify-center">
            <EmptyState
                icon={<Compass />}
                title="Page not found"
                description="The page you're looking for doesn't exist or has moved."
                action={<ButtonLink to={isAuthenticated ? "/dashboard" : "/"}>{isAuthenticated ? "Back to dashboard" : "Back to home"}</ButtonLink>}
            />
        </div>
    );
}
