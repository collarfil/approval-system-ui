import { Link } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import toast from "react-hot-toast";
import { api } from "@/shared/api/api";
import { getErrorMessage } from "@/shared/api/http";
import { useDepartments } from "@/shared/api/queries";
import { Button, Field, Input, Select } from "@/shared/ui";
import AuthLayout from "./AuthLayout";
import { useSignIn } from "./useSignIn";

const schema = z
    .object({
        firstName: z.string().trim().min(1, "Required"),
        lastName: z.string().trim().min(1, "Required"),
        email: z.email("Enter a valid email address"),
        departmentId: z.string(),
        password: z.string().min(8, "Use at least 8 characters"),
        confirm: z.string(),
    })
    .refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords do not match" });
type FormData = z.infer<typeof schema>;

export default function RegisterPage() {
    const departments = useDepartments();
    const signIn = useSignIn();
    const active = (departments.data ?? []).filter((d) => d.isActive);
    // On an empty database the API places the first user in an auto-created department.
    const departmentRequired = active.length > 0;

    const {
        register,
        handleSubmit,
        setError,
        formState: { errors },
    } = useForm<FormData>({ resolver: zodResolver(schema), defaultValues: { departmentId: "" } });

    const registerMutation = useMutation({
        mutationFn: (d: FormData) =>
            api.auth.register({
                firstName: d.firstName,
                lastName: d.lastName,
                email: d.email,
                password: d.password,
                departmentId: d.departmentId || undefined,
            }),
        onSuccess: (_, d) => {
            toast.success("Account created");
            signIn.mutate({ email: d.email, password: d.password });
        },
        onError: (e) => toast.error(getErrorMessage(e)),
    });

    const onSubmit = (d: FormData) => {
        if (departmentRequired && !d.departmentId) {
            setError("departmentId", { message: "Choose your department" });
            return;
        }
        registerMutation.mutate(d);
    };

    return (
        <AuthLayout
            title="Create your account"
            subtitle={
                <>
                    Already have an account?{" "}
                    <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">
                        Sign in
                    </Link>
                </>
            }
        >
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
                <div className="grid grid-cols-2 gap-3">
                    <Field label="First name" error={errors.firstName?.message}>
                        <Input autoComplete="given-name" invalid={!!errors.firstName} {...register("firstName")} />
                    </Field>
                    <Field label="Last name" error={errors.lastName?.message}>
                        <Input autoComplete="family-name" invalid={!!errors.lastName} {...register("lastName")} />
                    </Field>
                </div>
                <Field label="Work email" error={errors.email?.message}>
                    <Input type="email" autoComplete="email" placeholder="you@company.com" invalid={!!errors.email} {...register("email")} />
                </Field>
                <Field
                    label="Department"
                    error={errors.departmentId?.message}
                    hint={!departmentRequired && !departments.isLoading ? "No departments yet: you'll be placed in a General department." : undefined}
                >
                    <Select invalid={!!errors.departmentId} disabled={!departmentRequired} {...register("departmentId")}>
                        <option value="">{departments.isLoading ? "Loading…" : "Select your department"}</option>
                        {active.map((d) => (
                            <option key={d.id} value={d.id}>
                                {d.name}
                            </option>
                        ))}
                    </Select>
                </Field>
                <div className="grid grid-cols-2 gap-3">
                    <Field label="Password" error={errors.password?.message}>
                        <Input type="password" autoComplete="new-password" invalid={!!errors.password} {...register("password")} />
                    </Field>
                    <Field label="Confirm" error={errors.confirm?.message}>
                        <Input type="password" autoComplete="new-password" invalid={!!errors.confirm} {...register("confirm")} />
                    </Field>
                </div>
                <Button type="submit" size="lg" className="w-full" loading={registerMutation.isPending || signIn.isPending}>
                    Create account
                </Button>
                <p className="text-center text-xs text-slate-500">
                    New accounts have no roles. An administrator assigns approver roles.
                </p>
            </form>
        </AuthLayout>
    );
}
