export interface SessionUser {
    id: string;
    email: string;
    fullName: string;
    departmentId: string;
    roles: string[];
}

export interface Session {
    token: string;
    expiresAt: string;
    user: SessionUser;
}

const KEY = "approval_session";

/** Role names the API treats as administrators (see AdminRules in the backend). */
const ADMIN_ROLES = ["admin", "administrator", "superadmin", "system administrator"];

export function isAdminUser(user: SessionUser | null | undefined) {
    return !!user?.roles.some((r) => ADMIN_ROLES.includes(r.toLowerCase()));
}

export function getSession(): Session | null {
    try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return null;
        const session = JSON.parse(raw) as Session;
        if (!session.token || new Date(session.expiresAt).getTime() <= Date.now()) {
            localStorage.removeItem(KEY);
            return null;
        }
        return session;
    } catch {
        localStorage.removeItem(KEY);
        return null;
    }
}

export function saveSession(session: Session) {
    localStorage.setItem(KEY, JSON.stringify(session));
}

export function clearSession() {
    localStorage.removeItem(KEY);
    // Keys used by the previous version of the UI.
    ["approval_token", "token", "expiresAt", "userId", "userEmail", "firstName", "lastName"].forEach((k) =>
        localStorage.removeItem(k),
    );
}
