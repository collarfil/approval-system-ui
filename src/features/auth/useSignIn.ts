import { useMutation } from "@tanstack/react-query";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { api } from "@/shared/api/api";
import { getErrorMessage, getStatus } from "@/shared/api/http";
import type { LoginDto } from "@/shared/api/types";
import { signedIn } from "@/app/store/authSlice";
import { useAppDispatch } from "@/app/store/store";

export function useSignIn() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const [params] = useSearchParams();

    return useMutation({
        mutationFn: (dto: LoginDto) => api.auth.login(dto),
        onSuccess: (res) => {
            dispatch(
                signedIn({
                    token: res.token,
                    expiresAt: res.expiresAt,
                    user: { id: res.id, email: res.email, fullName: res.fullName, departmentId: res.departmentId, roles: res.roles ?? [] },
                }),
            );
            toast.success(`Welcome back, ${res.fullName.split(" ")[0] || "there"}`);
            const next = params.get("next");
            navigate(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard", { replace: true });
        },
        onError: (error) => {
            // 401 covers both wrong credentials and deactivated accounts; show the server's reason.
            toast.error(getStatus(error) === 401 ? getErrorMessage(error, "Invalid email or password.") : getErrorMessage(error));
        },
    });
}
