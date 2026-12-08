import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
    ArrowRight,
    ArrowUpRight,
    BadgeCheck,
    Bell,
    CheckCircle2,
    Clock,
    Fingerprint,
    GitBranch,
    History,
    Layers,
    Lock,
    Menu,
    RotateCcw,
    Scale,
    ShieldCheck,
    Shuffle,
    Users,
    X,
} from "lucide-react";
import { useAuth } from "@/shared/auth/useAuth";
import { Logo } from "@/shared/layout/Logo";
import { ButtonLink } from "@/shared/ui";
import { cn } from "@/shared/lib/cn";

const navLinks = [
    { href: "#features", label: "Features" },
    { href: "#how-it-works", label: "How it works" },
    { href: "#workflows", label: "Workflows" },
    { href: "#security", label: "Security" },
];

function Nav() {
    const { isAuthenticated } = useAuth();
    const [open, setOpen] = useState(false);
    return (
        <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/80 backdrop-blur">
            <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
                <Logo />
                <nav className="hidden items-center gap-8 md:flex">
                    {navLinks.map((l) => (
                        <a key={l.href} href={l.href} className="text-sm font-medium text-slate-600 hover:text-slate-900">
                            {l.label}
                        </a>
                    ))}
                </nav>
                <div className="hidden items-center gap-2 md:flex">
                    {isAuthenticated ? (
                        <ButtonLink to="/dashboard" icon={<ArrowRight className="size-4" />}>
                            Open dashboard
                        </ButtonLink>
                    ) : (
                        <>
                            <ButtonLink to="/login" variant="ghost">
                                Sign in
                            </ButtonLink>
                            <ButtonLink to="/register">Get started</ButtonLink>
                        </>
                    )}
                </div>
                <button className="rounded-lg p-2 text-slate-600 md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Menu">
                    {open ? <X className="size-5" /> : <Menu className="size-5" />}
                </button>
            </div>
            {open && (
                <div className="space-y-1 border-t border-slate-100 px-5 py-4 md:hidden">
                    {navLinks.map((l) => (
                        <a key={l.href} href={l.href} onClick={() => setOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                            {l.label}
                        </a>
                    ))}
                    <div className="flex gap-2 pt-2">
                        {isAuthenticated ? (
                            <ButtonLink to="/dashboard" className="flex-1">
                                Open dashboard
                            </ButtonLink>
                        ) : (
                            <>
                                <ButtonLink to="/login" variant="secondary" className="flex-1">
                                    Sign in
                                </ButtonLink>
                                <ButtonLink to="/register" className="flex-1">
                                    Get started
                                </ButtonLink>
                            </>
                        )}
                    </div>
                </div>
            )}
        </header>
    );
}

/** A static, illustrative rendering of a request moving through its levels. */
function ProductPreview() {
    const levels = [
        { name: "Line Manager Review", who: "Chika Nwosu", state: "done", note: "Approved · “Within budget.”" },
        { name: "Finance Review", who: "Rule: amount > ₦1,000,000 → CFO", state: "current", note: "Assigned to Chidi Okeke" },
    ];
    return (
        <div className="relative">
            <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-tr from-brand-200/60 via-sky-100/60 to-emerald-100/60 blur-2xl" />
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/10">
                <div className="flex items-center gap-1.5 border-b border-slate-100 bg-slate-50 px-4 py-3">
                    <span className="size-2.5 rounded-full bg-slate-300" />
                    <span className="size-2.5 rounded-full bg-slate-300" />
                    <span className="size-2.5 rounded-full bg-slate-300" />
                    <span className="ml-3 text-xs text-slate-400">Request · Expense Reimbursement</span>
                </div>
                <div className="p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-4">
                        <div>
                            <p className="text-xs font-medium text-slate-500">Ada Okafor · Finance</p>
                            <h3 className="mt-1 text-lg font-semibold text-slate-900">Industry conference sponsorship</h3>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700 ring-1 ring-sky-200">
                            <Clock className="size-3" /> In progress
                        </span>
                    </div>
                    <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">₦1,800,000</p>
                    <ol className="mt-6 space-y-4">
                        {levels.map((l, i) => (
                            <li key={l.name} className="flex gap-3">
                                <span
                                    className={cn(
                                        "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                                        l.state === "done" ? "bg-emerald-100 text-emerald-700" : "bg-brand-600 text-white ring-4 ring-brand-100",
                                    )}
                                >
                                    {l.state === "done" ? <CheckCircle2 className="size-4" /> : i + 1}
                                </span>
                                <div className="min-w-0 flex-1 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2">
                                    <div className="flex items-center justify-between gap-2">
                                        <p className="text-sm font-medium text-slate-900">
                                            Level {i + 1} · {l.name}
                                        </p>
                                    </div>
                                    <p className="text-xs text-slate-500">{l.who}</p>
                                    <p className="mt-1 text-xs text-slate-600">{l.note}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                    <div className="mt-6 grid grid-cols-4 gap-2">
                        {[
                            ["Approve", "bg-emerald-600 text-white"],
                            ["Return", "border border-slate-200 text-slate-700"],
                            ["Escalate", "border border-slate-200 text-slate-700"],
                            ["Reject", "border border-rose-200 text-rose-600"],
                        ].map(([label, cls]) => (
                            <span key={label} className={cn("rounded-lg py-2 text-center text-xs font-medium", cls)}>
                                {label}
                            </span>
                        ))}
                    </div>
                </div>
            </div>
            <div className="absolute -bottom-16 -left-8 hidden w-60 rounded-xl border border-slate-200 bg-white p-3 shadow-xl sm:block">
                <div className="flex items-start gap-2.5">
                    <span className="rounded-lg bg-brand-50 p-1.5 text-brand-600">
                        <Bell className="size-4" />
                    </span>
                    <div>
                        <p className="text-xs font-semibold text-slate-900">New approval assigned</p>
                        <p className="text-[11px] text-slate-500">Industry conference sponsorship is waiting for you.</p>
                    </div>
                </div>
            </div>
        </div>
    );
}

function Hero() {
    const { isAuthenticated } = useAuth();
    return (
        <section className="relative overflow-hidden">
            <div
                className="absolute inset-0 -z-10 opacity-60"
                style={{
                    backgroundImage:
                        "linear-gradient(to right, rgb(226 232 240 / .6) 1px, transparent 1px), linear-gradient(to bottom, rgb(226 232 240 / .6) 1px, transparent 1px)",
                    backgroundSize: "48px 48px",
                    maskImage: "radial-gradient(ellipse at top, black 30%, transparent 75%)",
                }}
            />
            <div className="mx-auto grid max-w-6xl items-center gap-16 px-5 pb-24 pt-16 lg:grid-cols-2 lg:pt-24">
                <div>
                    <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
                        <GitBranch className="size-3.5" /> Multi-level approval engine
                    </span>
                    <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl lg:text-[3.4rem] lg:leading-[1.05]">
                        Approvals that route themselves, with nothing slipping through.
                    </h1>
                    <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
                        Configure approval chains once for Finance, Procurement, HR and Medical requests. Each request goes to the right
                        approver at every level, and every decision is recorded in the audit trail.
                    </p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        {isAuthenticated ? (
                            <ButtonLink to="/dashboard" size="lg" icon={<ArrowRight className="size-4" />}>
                                Go to your dashboard
                            </ButtonLink>
                        ) : (
                            <>
                                <ButtonLink to="/register" size="lg">
                                    Create an account <ArrowRight className="size-4" />
                                </ButtonLink>
                                <ButtonLink to="/login" size="lg" variant="secondary">
                                    Sign in
                                </ButtonLink>
                            </>
                        )}
                    </div>
                    <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
                        {["Rule-based routing", "Four-eyes enforced", "Full audit trail"].map((t) => (
                            <li key={t} className="flex items-center gap-1.5">
                                <BadgeCheck className="size-4 text-emerald-600" /> {t}
                            </li>
                        ))}
                    </ul>
                </div>
                <ProductPreview />
            </div>
        </section>
    );
}

function SectionHeading({ eyebrow, title, text, dark }: { eyebrow: string; title: string; text?: string; dark?: boolean }) {
    return (
        <div className="mx-auto max-w-2xl text-center">
            <p className={cn("text-sm font-semibold", dark ? "text-brand-300" : "text-brand-600")}>{eyebrow}</p>
            <h2 className={cn("mt-2 text-3xl font-bold tracking-tight sm:text-4xl", dark ? "text-white" : "text-slate-900")}>{title}</h2>
            {text && <p className={cn("mt-4 text-lg", dark ? "text-slate-400" : "text-slate-600")}>{text}</p>}
        </div>
    );
}

const features: { icon: ReactNode; title: string; text: string }[] = [
    {
        icon: <Layers />,
        title: "Multi-level workflows",
        text: "Chain as many levels as a process needs. Levels run strictly in order, and each one is assigned to an eligible holder of the level's role.",
    },
    {
        icon: <Scale />,
        title: "Amount-based routing rules",
        text: "Send claims above a threshold to the CFO or Managing Director automatically. A rule can apply to one level or to every level.",
    },
    {
        icon: <ArrowUpRight />,
        title: "Escalation & reassignment",
        text: "Escalate to a configured authority when a decision is above your pay grade. Admins can reassign work when someone is on leave.",
    },
    {
        icon: <RotateCcw />,
        title: "Return for revision",
        text: "Send a request back to the requester with notes. They edit and resubmit, and it starts a new approval cycle from level 1.",
    },
    {
        icon: <Users />,
        title: "Fair, load-balanced assignment",
        text: "Work goes to the least-loaded active approver, optionally restricted to the requester's own department.",
    },
    {
        icon: <History />,
        title: "Complete audit trail",
        text: "Every action is recorded: created, submitted, assigned, approved, escalated, returned, reassigned and cancelled.",
    },
];

function Features() {
    return (
        <section id="features" className="scroll-mt-16 border-t border-slate-200 bg-white py-24">
            <div className="mx-auto max-w-6xl px-5">
                <SectionHeading
                    eyebrow="Features"
                    title="Approval workflows for every department"
                    text="One engine handles expense claims, purchase requisitions, leave requests and medical approvals."
                />
                <div className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {features.map((f) => (
                        <div key={f.title} className="group rounded-2xl border border-slate-200 p-6 transition hover:border-brand-200 hover:shadow-lg hover:shadow-brand-900/5">
                            <span className="inline-flex rounded-xl bg-brand-50 p-2.5 text-brand-600 [&>svg]:size-5">{f.icon}</span>
                            <h3 className="mt-4 font-semibold text-slate-900">{f.title}</h3>
                            <p className="mt-2 text-sm leading-relaxed text-slate-600">{f.text}</p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

function HowItWorks() {
    const steps = [
        { title: "Design the workflow", text: "An administrator defines levels, the role that approves each one, escalation roles and routing rules." },
        { title: "Raise a request", text: "Staff submit a request with an amount and description, or save it as a draft and submit later." },
        { title: "Route and decide", text: "Each approver sees their own queue and can approve, reject, escalate or return the request for changes." },
        { title: "Track and audit", text: "Requesters follow progress live. Reports and the audit trail show where requests slow down." },
    ];
    return (
        <section id="how-it-works" className="scroll-mt-16 bg-slate-50 py-24">
            <div className="mx-auto max-w-6xl px-5">
                <SectionHeading eyebrow="How it works" title="From request to decision in four steps" />
                <ol className="mt-16 grid gap-8 md:grid-cols-4">
                    {steps.map((s, i) => (
                        <li key={s.title} className="relative">
                            {i < steps.length - 1 && <div className="absolute left-12 right-0 top-5 hidden h-px bg-slate-200 md:block" />}
                            <span className="relative flex size-10 items-center justify-center rounded-full bg-white text-sm font-bold text-brand-600 shadow-sm ring-1 ring-slate-200">
                                {i + 1}
                            </span>
                            <h3 className="mt-5 font-semibold text-slate-900">{s.title}</h3>
                            <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.text}</p>
                        </li>
                    ))}
                </ol>
            </div>
        </section>
    );
}

function Workflows() {
    const flows = [
        { category: "Finance", name: "Expense Reimbursement", levels: ["Line Manager", "Finance Officer"], rule: "Over ₦1M at level 2 → CFO" },
        { category: "Purchase", name: "Purchase Requisition", levels: ["Line Manager", "Procurement Officer", "Finance Officer"], rule: "Over ₦5M at level 3 → Managing Director" },
        { category: "HR", name: "Annual Leave", levels: ["Line Manager", "HR Officer"], rule: "Escalates to HR Director" },
        { category: "Medical", name: "Medical Treatment", levels: ["Line Manager", "Medical Director"], rule: "Over ₦500k at level 2 → Managing Director" },
    ];
    return (
        <section id="workflows" className="scroll-mt-16 border-t border-slate-200 bg-white py-24">
            <div className="mx-auto max-w-6xl px-5">
                <SectionHeading
                    eyebrow="Workflows"
                    title="Ready-made templates you can adapt"
                    text="The demo organisation includes four complete workflows. Copy one, or build your own in the template builder."
                />
                <div className="mt-16 grid gap-5 md:grid-cols-2">
                    {flows.map((f) => (
                        <div key={f.name} className="rounded-2xl border border-slate-200 bg-gradient-to-b from-white to-slate-50/60 p-6">
                            <div className="flex items-center justify-between">
                                <h3 className="font-semibold text-slate-900">{f.name}</h3>
                                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">{f.category}</span>
                            </div>
                            <div className="mt-5 flex flex-wrap items-center gap-2">
                                {f.levels.map((l, i) => (
                                    <span key={l} className="flex items-center gap-2">
                                        <span className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-xs">
                                            <span className="mr-1.5 text-slate-400">L{i + 1}</span>
                                            {l}
                                        </span>
                                        {i < f.levels.length - 1 && <ArrowRight className="size-3.5 text-slate-300" />}
                                    </span>
                                ))}
                            </div>
                            <p className="mt-4 flex items-center gap-1.5 text-xs text-slate-500">
                                <Shuffle className="size-3.5 text-brand-500" /> {f.rule}
                            </p>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

function Security() {
    const items = [
        { icon: <Fingerprint />, title: "Identity from the token", text: "The approver is always the signed-in user. A client cannot act on someone else's behalf." },
        { icon: <Users />, title: "Separation of duties", text: "Requesters never approve their own requests, and no one approves two levels of the same request." },
        { icon: <Lock />, title: "Conflict-safe decisions", text: "Optimistic concurrency stops two approvers from overwriting each other's decision. The second person is asked to reload." },
        { icon: <ShieldCheck />, title: "Least-privilege access", text: "Only administrators can change configuration. Each user sees only their own queue, notifications and requests." },
    ];
    return (
        <section id="security" className="scroll-mt-16 bg-slate-950 py-24">
            <div className="mx-auto max-w-6xl px-5">
                <SectionHeading dark eyebrow="Security" title="Controls built in for auditors" />
                <div className="mt-16 grid gap-6 sm:grid-cols-2">
                    {items.map((i) => (
                        <div key={i.title} className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
                            <span className="h-fit rounded-xl bg-brand-500/15 p-2.5 text-brand-300 [&>svg]:size-5">{i.icon}</span>
                            <div>
                                <h3 className="font-semibold text-white">{i.title}</h3>
                                <p className="mt-1.5 text-sm leading-relaxed text-slate-400">{i.text}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}

function CallToAction() {
    const { isAuthenticated } = useAuth();
    return (
        <section className="bg-white py-24">
            <div className="mx-auto max-w-4xl px-5">
                <div className="relative overflow-hidden rounded-3xl bg-brand-600 px-8 py-14 text-center shadow-xl shadow-brand-900/20">
                    <div className="absolute -right-20 -top-20 size-64 rounded-full bg-white/10" />
                    <div className="absolute -bottom-24 -left-16 size-64 rounded-full bg-white/5" />
                    <h2 className="relative text-3xl font-bold tracking-tight text-white sm:text-4xl">Ready to move your approvals out of email?</h2>
                    <p className="relative mx-auto mt-4 max-w-xl text-brand-100">
                        Create an account, and an administrator can assign your roles.
                    </p>
                    <div className="relative mt-8 flex flex-wrap justify-center gap-3">
                        <Link
                            to={isAuthenticated ? "/dashboard" : "/register"}
                            className="inline-flex h-11 items-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-brand-700 shadow-sm hover:bg-brand-50"
                        >
                            {isAuthenticated ? "Open dashboard" : "Get started"} <ArrowRight className="size-4" />
                        </Link>
                        {!isAuthenticated && (
                            <Link to="/login" className="inline-flex h-11 items-center rounded-lg px-5 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/10">
                                Sign in
                            </Link>
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}

export default function LandingPage() {
    return (
        <div className="bg-white">
            <Nav />
            <Hero />
            <Features />
            <HowItWorks />
            <Workflows />
            <Security />
            <CallToAction />
            <footer className="border-t border-slate-200 bg-white">
                <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-5 py-8 sm:flex-row">
                    <Logo />
                    <p className="text-sm text-slate-500">© {new Date().getFullYear()} Approval Engine. All rights reserved.</p>
                </div>
            </footer>
        </div>
    );
}
