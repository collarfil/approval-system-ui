import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { signedOut } from "@/app/store/authSlice";
import { useAppDispatch, useAppSelector } from "@/app/store/store";
import { isAdminUser } from "./session";

export function useAuth() {
    const session = useAppSelector((s) => s.auth.session);
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const logout = useCallback(() => {
        dispatch(signedOut());
        queryClient.clear();
        navigate("/login", { replace: true });
    }, [dispatch, navigate, queryClient]);

    const user = session?.user ?? null;
    return { session, user, isAuthenticated: !!session, isAdmin: isAdminUser(user), logout };
}
