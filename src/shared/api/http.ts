import axios, { AxiosError } from "axios";
import { clearSession, getSession } from "@/shared/auth/session";

export const API_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:5242/api";

export const http = axios.create({
    baseURL: API_URL,
    headers: { "Content-Type": "application/json" },
});

http.interceptors.request.use((config) => {
    const session = getSession();
    if (session) config.headers.Authorization = `Bearer ${session.token}`;
    return config;
});

http.interceptors.response.use(
    (response) => response,
    (error: AxiosError) => {
        const url = error.config?.url ?? "";
        // A 401 on login means bad credentials, not an expired session.
        if (error.response?.status === 401 && !url.includes("/Auth/")) {
            clearSession();
            const next = encodeURIComponent(window.location.pathname);
            window.location.href = `/login?expired=1&next=${next}`;
        }
        return Promise.reject(error);
    },
);

/** Shape of the API's application/problem+json errors. */
interface ProblemDetails {
    status?: number;
    title?: string;
    detail?: string;
    message?: string;
    errors?: Record<string, string[]>;
}

export function getStatus(error: unknown): number | undefined {
    return error instanceof AxiosError ? error.response?.status : undefined;
}

export function isConflict(error: unknown) {
    return getStatus(error) === 409;
}

/** Human-readable message from any API error (ProblemDetails, validation errors or a plain string). */
export function getErrorMessage(error: unknown, fallback = "Something went wrong. Please try again."): string {
    if (error instanceof AxiosError) {
        if (!error.response) return "Cannot reach the server. Check your connection and that the API is running.";
        const data = error.response.data as ProblemDetails | string | undefined;
        if (typeof data === "string" && data.trim()) return data;
        if (data && typeof data === "object") {
            if (data.errors) {
                const first = Object.values(data.errors).flat()[0];
                if (first) return first;
            }
            return data.detail || data.message || data.title || fallback;
        }
        if (error.response.status === 403) return "You do not have permission to do that.";
    }
    return fallback;
}
