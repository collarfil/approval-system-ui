import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
    BarChart3,
    Bell,
    Building2,
    ChevronDown,
    ClipboardCheck,
    FileStack,
    FileText,
    GitBranch,
    LayoutDashboard,
    LogOut,
    Menu,
    ScrollText,
    ShieldCheck,
    Users,
    X,
} from "lucide-react";
import { cn } from "@/shared/lib/cn";
import { useAuth } from "@/shared/auth/useAuth";
import { useMyQueue, useNotifications, useUnreadCount } from "@/shared/api/queries";
import { timeAgo } from "@/shared/lib/format";
import { Avatar } from "@/shared/ui";
import { Logo } from "./Logo";

interface NavItem {
    to: string;
    label: string;
    icon: ReactNode;
    badge?: number;
}

function NavSection({ title, items, onNavigate }: { title: string; items: NavItem[]; onNavigate: () => void }) {
    return (
        <div>
            <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{title}</p>
            <div className="space-y-0.5">
                {items.map((item) => (
                    <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={onNavigate}
                        className={({ isActive }) =>
                            cn(
                                "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors [&>svg]:size-4",
                                isActive ? "bg-white/10 text-white" : "text-slate-400 hover:bg-white/5 hover:text-slate-100",
                            )
                        }
                    >
                        {item.icon}
                        <span className="flex-1">{item.label}</span>
                        {!!item.badge && (
                            <span className="rounded-full bg-brand-500 px-1.5 py-px text-[11px] font-semibold text-white tabular-nums">
                                {item.badge}
                            </span>
                        )}
                    </NavLink>
                ))}
            </div>
        </div>
    );
}

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
    const { isAdmin } = useAuth();
    const queue = useMyQueue();

    const workspace: NavItem[] = [
        { to: "/dashboard", label: "Dashboard", icon: <LayoutDashboard /> },
        { to: "/requests", label: "Requests", icon: <FileText /> },
        { to: "/approvals", label: "Approvals", icon: <ClipboardCheck />, badge: queue.data?.length },
        { to: "/notifications", label: "Notifications", icon: <Bell /> },
    ];
    const insights: NavItem[] = [
        { to: "/reports", label: "Reports", icon: <BarChart3 /> },
        { to: "/workflows", label: "Workflows", icon: <GitBranch /> },
        { to: "/documents", label: "Documents", icon: <FileStack /> },
    ];
    const admin: NavItem[] = [
        { to: "/users", label: "Users & access", icon: <Users /> },
        { to: "/departments", label: "Departments", icon: <Building2 /> },
        { to: "/roles", label: "Roles", icon: <ShieldCheck /> },
        { to: "/audit-log", label: "Audit log", icon: <ScrollText /> },
    ];

    return (
        <>
            <div
                className={cn("fixed inset-0 z-30 bg-slate-900/50 lg:hidden", open ? "block" : "hidden")}
                onClick={onClose}
                aria-hidden
            />
            <aside
                className={cn(
                    "fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-950 transition-transform lg:translate-x-0",
                    open ? "translate-x-0" : "-translate-x-full",
                )}
            >
                <div className="flex h-16 items-center justify-between px-5">
                    <Logo to="/dashboard" dark />
                    <button className="rounded-md p-1 text-slate-400 hover:text-white lg:hidden" onClick={onClose} aria-label="Close menu">
                        <X className="size-5" />
                    </button>
                </div>
                <nav className="scroll-thin flex-1 space-y-6 overflow-y-auto px-3 py-4">
                    <NavSection title="Workspace" items={workspace} onNavigate={onClose} />
                    <NavSection title="Insights" items={insights} onNavigate={onClose} />
                    {isAdmin && <NavSection title="Administration" items={admin} onNavigate={onClose} />}
                </nav>
                <div className="m-3 rounded-lg border border-white/10 bg-white/5 p-3 text-xs text-slate-400">
                    <p className="font-medium text-slate-200">{isAdmin ? "Administrator" : "Team member"}</p>
                    <p className="mt-0.5">
                        {isAdmin ? "You can configure workflows, users and roles." : "You can raise requests and act on approvals assigned to you."}
                    </p>
                </div>
            </aside>
        </>
    );
}

function useClickOutside(onOutside: () => void) {
    const ref = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) onOutside();
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, [onOutside]);
    return ref;
}

function NotificationBell() {
    const [open, setOpen] = useState(false);
    const count = useUnreadCount();
    const list = useNotifications();
    const ref = useClickOutside(() => setOpen(false));
    const latest = (list.data ?? []).slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);

    return (
        <div className="relative" ref={ref}>
            <button
                onClick={() => setOpen((o) => !o)}
                className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                aria-label={`Notifications${count.data ? `, ${count.data} unread` : ""}`}
            >
                <Bell className="size-5" />
                {!!count.data && (
                    <span className="absolute right-1 top-1 flex min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-4 text-white">
                        {count.data > 9 ? "9+" : count.data}
                    </span>
                )}
            </button>
            {open && (
                <div className="animate-fade-in absolute right-0 z-20 mt-2 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                        <p className="text-sm font-semibold">Notifications</p>
                        <span className="text-xs text-slate-500">{count.data ?? 0} unread</span>
                    </div>
                    <div className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
                        {latest.length === 0 && <p className="px-4 py-8 text-center text-sm text-slate-500">You're all caught up.</p>}
                        {latest.map((n) => (
                            <div key={n.id} className="flex gap-3 px-4 py-3">
                                <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", n.isRead ? "bg-transparent" : "bg-brand-500")} />
                                <div className="min-w-0">
                                    <p className="truncate text-sm font-medium text-slate-900">{n.title}</p>
                                    <p className="line-clamp-2 text-xs text-slate-500">{n.message}</p>
                                    <p className="mt-1 text-[11px] text-slate-400">{timeAgo(n.createdAt)}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                    <Link
                        to="/notifications"
                        onClick={() => setOpen(false)}
                        className="block border-t border-slate-100 py-2.5 text-center text-sm font-medium text-brand-600 hover:bg-slate-50"
                    >
                        View all
                    </Link>
                </div>
            )}
        </div>
    );
}

function UserMenu() {
    const { user, logout, isAdmin } = useAuth();
    const [open, setOpen] = useState(false);
    const ref = useClickOutside(() => setOpen(false));
    if (!user) return null;
    return (
        <div className="relative" ref={ref}>
            <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-2 hover:bg-slate-100">
                <Avatar name={user.fullName} />
                <span className="hidden text-left sm:block">
                    <span className="block text-sm font-medium leading-tight text-slate-900">{user.fullName}</span>
                    <span className="block text-xs leading-tight text-slate-500">{user.roles[0] ?? (isAdmin ? "Admin" : "Staff")}</span>
                </span>
                <ChevronDown className="size-4 text-slate-400" />
            </button>
            {open && (
                <div className="animate-fade-in absolute right-0 z-20 mt-2 w-64 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg">
                    <div className="px-3 py-2">
                        <p className="text-sm font-medium">{user.fullName}</p>
                        <p className="truncate text-xs text-slate-500">{user.email}</p>
                        {user.roles.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                                {user.roles.map((r) => (
                                    <span key={r} className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                                        {r}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                    <div className="my-1 h-px bg-slate-100" />
                    <button
                        onClick={logout}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
                    >
                        <LogOut className="size-4" /> Sign out
                    </button>
                </div>
            )}
        </div>
    );
}

export default function AppShell() {
    const [menuOpen, setMenuOpen] = useState(false);
    const location = useLocation();
    const mainRef = useRef<HTMLElement>(null);

    useEffect(() => {
        mainRef.current?.scrollTo({ top: 0 });
    }, [location.pathname]);

    return (
        <div className="min-h-screen">
            <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
            <div className="flex min-h-screen flex-col lg:pl-64">
                <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/85 px-4 backdrop-blur sm:px-6">
                    <button
                        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
                        onClick={() => setMenuOpen(true)}
                        aria-label="Open menu"
                    >
                        <Menu className="size-5" />
                    </button>
                    <div className="flex-1" />
                    <NotificationBell />
                    <div className="h-6 w-px bg-slate-200" />
                    <UserMenu />
                </header>
                <main ref={mainRef} className="flex-1 px-4 py-6 sm:px-6 lg:px-8">
                    <div className="mx-auto max-w-7xl">
                        <Outlet />
                    </div>
                </main>
            </div>
        </div>
    );
}
