import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ChevronDown, Eye, EyeOff, Info } from "lucide-react";
import { Button, Field, Input } from "@/shared/ui";
import AuthLayout from "./AuthLayout";
import { useSignIn } from "./useSignIn";

const schema = z.object({
    email: z.email("Enter a valid email address"),
    password: z.string().min(1, "Enter your password"),
});
type FormData = z.infer<typeof schema>;

/** Accounts created by the backend's --seed option. Only listed in development or when explicitly enabled. */
const showDemo = import.meta.env.DEV || import.meta.env.VITE_SHOW_DEMO_ACCOUNTS === "true";
const demoAccounts = [
    { email: "admin@example.com", label: "Administrator" },
    { email: "ada.staff@example.com", label: "Requester (Finance)" },
    { email: "chika.manager@example.com", label: "Line Manager (Finance)" },
    { email: "chidi.cfo@example.com", label: "CFO" },
    { email: "halima.hr@example.com", label: "HR Officer" },
    { email: "bola.manager@example.com", label: "Line Manager (IT)" },
];

export default function LoginPage() {
    const [params] = useSearchParams();
    const [showPassword, setShowPassword] = useState(false);
    const [demoOpen, setDemoOpen] = useState(false);
    const signIn = useSignIn();
    const {
        register,
        handleSubmit,
        setValue,
        formState: { errors },
    } = useForm<FormData>({ resolver: zodResolver(schema) });

    return (
        <AuthLayout
            title="Sign in"
            subtitle={
                <>
                    New here?{" "}
                    <Link to="/register" className="font-medium text-brand-600 hover:text-brand-700">
                        Create an account
                    </Link>
                </>
            }
        >
            {params.get("expired") && (
                <div className="mb-5 flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
                    <Info className="mt-0.5 size-4 shrink-0" /> Your session has expired. Please sign in again.
                </div>
            )}
            <form onSubmit={handleSubmit((d) => signIn.mutate(d))} className="space-y-5" noValidate>
                <Field label="Email" error={errors.email?.message} htmlFor="email">
                    <Input id="email" type="email" autoComplete="email" placeholder="you@company.com" invalid={!!errors.email} {...register("email")} />
                </Field>
                <Field label="Password" error={errors.password?.message} htmlFor="password">
                    <div className="relative">
                        <Input
                            id="password"
                            type={showPassword ? "text" : "password"}
                            autoComplete="current-password"
                            invalid={!!errors.password}
                            className="pr-10"
                            {...register("password")}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword((s) => !s)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                            aria-label={showPassword ? "Hide password" : "Show password"}
                        >
                            {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                    </div>
                </Field>
                <Button type="submit" size="lg" className="w-full" loading={signIn.isPending}>
                    Sign in
                </Button>
            </form>

            {showDemo && (
                <div className="mt-8 rounded-xl border border-dashed border-slate-300">
                    <button
                        type="button"
                        onClick={() => setDemoOpen((o) => !o)}
                        className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-slate-700"
                    >
                        Demo accounts (seeded database)
                        <ChevronDown className={`size-4 text-slate-400 transition ${demoOpen ? "rotate-180" : ""}`} />
                    </button>
                    {demoOpen && (
                        <div className="space-y-1 border-t border-slate-200 p-2">
                            {demoAccounts.map((a) => (
                                <button
                                    key={a.email}
                                    type="button"
                                    onClick={() => {
                                        setValue("email", a.email, { shouldValidate: true });
                                        setValue("password", "Demo@12345", { shouldValidate: true });
                                    }}
                                    className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50"
                                >
                                    <span className="font-medium text-slate-800">{a.label}</span>
                                    <span className="text-xs text-slate-500">{a.email}</span>
                                </button>
                            ))}
                            <p className="px-3 pb-1 pt-2 text-xs text-slate-500">
                                Click an account to fill the form. Password: <code className="font-mono">Demo@12345</code>
                            </p>
                        </div>
                    )}
                </div>
            )}
        </AuthLayout>
    );
}
