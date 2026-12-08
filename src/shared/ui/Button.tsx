import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { Link, type LinkProps } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { cn } from "@/shared/lib/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "success" | "warning";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
    primary: "bg-brand-600 text-white shadow-sm hover:bg-brand-700 disabled:bg-brand-300",
    secondary: "border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50 hover:text-slate-900",
    ghost: "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
    danger: "bg-rose-600 text-white shadow-sm hover:bg-rose-700 disabled:bg-rose-300",
    success: "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 disabled:bg-emerald-300",
    warning: "bg-amber-500 text-white shadow-sm hover:bg-amber-600 disabled:bg-amber-300",
};

const sizes: Record<Size, string> = {
    sm: "h-8 gap-1.5 px-3 text-xs",
    md: "h-9 gap-2 px-4 text-sm",
    lg: "h-11 gap-2 px-5 text-sm",
};

const base =
    "inline-flex shrink-0 items-center justify-center rounded-lg font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-70";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: Variant;
    size?: Size;
    loading?: boolean;
    icon?: ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
    { variant = "primary", size = "md", loading, icon, className, children, disabled, type = "button", ...rest },
    ref,
) {
    return (
        <button
            ref={ref}
            type={type}
            disabled={disabled || loading}
            className={cn(base, variants[variant], sizes[size], className)}
            {...rest}
        >
            {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
            {children}
        </button>
    );
});

export function ButtonLink({
    variant = "primary",
    size = "md",
    icon,
    className,
    children,
    ...rest
}: LinkProps & { variant?: Variant; size?: Size; icon?: ReactNode }) {
    return (
        <Link className={cn(base, variants[variant], sizes[size], className)} {...rest}>
            {icon}
            {children}
        </Link>
    );
}

export function IconButton({
    label,
    className,
    children,
    ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            className={cn(
                "inline-flex size-8 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40",
                className,
            )}
            {...rest}
        >
            {children}
        </button>
    );
}
