import { Link } from "react-router-dom";
import { cn } from "@/shared/lib/cn";

export function LogoMark({ className }: { className?: string }) {
    return (
        <svg viewBox="0 0 32 32" className={cn("size-8", className)} aria-hidden>
            <rect width="32" height="32" rx="8" className="fill-brand-600" />
            <path d="M9 11.5h8M9 16h5" stroke="white" strokeWidth="2.2" strokeLinecap="round" opacity=".55" />
            <path d="M15.5 20.5l3.2 3.2L25 17" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
    );
}

export function Logo({ to = "/", dark, className }: { to?: string; dark?: boolean; className?: string }) {
    return (
        <Link to={to} className={cn("flex items-center gap-2.5", className)}>
            <LogoMark />
            <span className={cn("text-[15px] font-semibold tracking-tight", dark ? "text-white" : "text-slate-900")}>
                Approval<span className="text-brand-500">Engine</span>
            </span>
        </Link>
    );
}
