import { forwardRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { Search } from "lucide-react";
import { cn } from "@/shared/lib/cn";

/** Full width unless the caller passes its own w-* class (no tailwind-merge in this project). */
const width = (className?: string) => (/(^|\s)([a-z]+:)?w-/.test(className ?? "") ? "" : "w-full");

const control =
    "block rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 shadow-xs placeholder:text-slate-400 transition focus:border-brand-500 focus:outline-none focus:ring-3 focus:ring-brand-500/15 disabled:bg-slate-50 disabled:text-slate-500 aria-[invalid=true]:border-rose-400 aria-[invalid=true]:ring-rose-500/15";

export function Field({
    label,
    error,
    hint,
    required,
    children,
    className,
    htmlFor,
}: {
    label?: ReactNode;
    error?: string;
    hint?: ReactNode;
    required?: boolean;
    children: ReactNode;
    className?: string;
    htmlFor?: string;
}) {
    return (
        <div className={cn("space-y-1.5", className)}>
            {label && (
                <label htmlFor={htmlFor} className="block text-sm font-medium text-slate-700">
                    {label}
                    {required && <span className="ml-0.5 text-rose-500">*</span>}
                </label>
            )}
            {children}
            {error ? <p className="text-xs text-rose-600">{error}</p> : hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
        </div>
    );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }>(function Input(
    { className, invalid, ...rest },
    ref,
) {
    return <input ref={ref} aria-invalid={invalid || undefined} className={cn(control, width(className), "h-10", className)} {...rest} />;
});

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }>(
    function Textarea({ className, invalid, rows = 3, ...rest }, ref) {
        return <textarea ref={ref} rows={rows} aria-invalid={invalid || undefined} className={cn(control, width(className), "py-2", className)} {...rest} />;
    },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }>(function Select(
    { className, invalid, children, ...rest },
    ref,
) {
    return (
        <select ref={ref} aria-invalid={invalid || undefined} className={cn(control, width(className), "h-10 pr-8", className)} {...rest}>
            {children}
        </select>
    );
});

export const Checkbox = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label: ReactNode; description?: ReactNode }>(
    function Checkbox({ label, description, className, ...rest }, ref) {
        return (
            <label className={cn("flex cursor-pointer items-start gap-3", className)}>
                <input ref={ref} type="checkbox" className="mt-0.5 size-4 rounded border-slate-300 accent-brand-600" {...rest} />
                <span>
                    <span className="block text-sm font-medium text-slate-700">{label}</span>
                    {description && <span className="block text-xs text-slate-500">{description}</span>}
                </span>
            </label>
        );
    },
);

export function SearchInput({
    value,
    onChange,
    placeholder = "Search…",
    className,
}: {
    value: string;
    onChange: (v: string) => void;
    placeholder?: string;
    className?: string;
}) {
    return (
        <div className={cn("relative", className)}>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
            <input
                type="search"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className={cn(control, "h-9 w-full pl-9")}
            />
        </div>
    );
}
