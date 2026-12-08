import type { ReactNode } from "react";
import { CheckCircle2 } from "lucide-react";
import { Logo } from "@/shared/layout/Logo";

export default function AuthLayout({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
    return (
        <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
            <div className="flex flex-col px-6 py-8 sm:px-12">
                <Logo />
                <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
                    <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
                    <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p>
                    <div className="mt-8">{children}</div>
                </div>
                <p className="text-xs text-slate-400">© {new Date().getFullYear()} Approval Engine</p>
            </div>
            <div className="relative hidden overflow-hidden bg-slate-950 lg:block">
                <div className="absolute -right-32 -top-32 size-[28rem] rounded-full bg-brand-600/30 blur-3xl" />
                <div className="absolute -bottom-40 -left-20 size-[26rem] rounded-full bg-sky-500/20 blur-3xl" />
                <div className="relative flex h-full flex-col justify-center px-16">
                    <p className="text-sm font-semibold text-brand-300">Approval Engine</p>
                    <h2 className="mt-3 max-w-md text-3xl font-bold leading-tight tracking-tight text-white">
                        See every request, every level and every decision in one place.
                    </h2>
                    <ul className="mt-10 space-y-4">
                        {[
                            "Your approval queue, prioritised and always up to date",
                            "Approve, reject, escalate or return with a single click",
                            "Track your own requests through every level, live",
                            "A complete audit trail of every action",
                        ].map((t) => (
                            <li key={t} className="flex items-start gap-3 text-slate-300">
                                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-400" />
                                {t}
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </div>
    );
}
