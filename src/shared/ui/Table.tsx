import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/shared/lib/cn";

export interface Column<T> {
    key: string;
    header: ReactNode;
    cell: (row: T) => ReactNode;
    className?: string;
    /** Hide below this breakpoint to keep tables readable on small screens. */
    hideBelow?: "sm" | "md" | "lg";
}

const hide = { sm: "hidden sm:table-cell", md: "hidden md:table-cell", lg: "hidden lg:table-cell" };

export function DataTable<T>({
    columns,
    rows,
    rowKey,
    onRowClick,
    empty,
    pageSize = 10,
}: {
    columns: Column<T>[];
    rows: T[];
    rowKey: (row: T) => string;
    onRowClick?: (row: T) => void;
    empty?: ReactNode;
    pageSize?: number;
}) {
    const [page, setPage] = useState(1);
    const pages = Math.max(1, Math.ceil(rows.length / pageSize));
    useEffect(() => {
        if (page > pages) setPage(1);
    }, [page, pages]);
    const visible = useMemo(() => rows.slice((page - 1) * pageSize, page * pageSize), [rows, page, pageSize]);

    if (!rows.length && empty) return <>{empty}</>;

    return (
        <div>
            <div className="scroll-thin overflow-x-auto">
                <table className="w-full text-left text-sm">
                    <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/70">
                            {columns.map((c) => (
                                <th
                                    key={c.key}
                                    className={cn(
                                        "px-5 py-2.5 text-xs font-medium uppercase tracking-wide text-slate-500",
                                        c.hideBelow && hide[c.hideBelow],
                                        c.className,
                                    )}
                                >
                                    {c.header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {visible.map((row) => (
                            <tr
                                key={rowKey(row)}
                                onClick={onRowClick ? () => onRowClick(row) : undefined}
                                className={cn("transition-colors", onRowClick && "cursor-pointer hover:bg-slate-50")}
                            >
                                {columns.map((c) => (
                                    <td key={c.key} className={cn("px-5 py-3 align-middle text-slate-700", c.hideBelow && hide[c.hideBelow], c.className)}>
                                        {c.cell(row)}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {pages > 1 && (
                <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                    <span>
                        {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, rows.length)} of {rows.length}
                    </span>
                    <div className="flex items-center gap-1">
                        <button
                            className="rounded-md p-1.5 hover:bg-slate-100 disabled:opacity-30"
                            onClick={() => setPage((p) => p - 1)}
                            disabled={page === 1}
                            aria-label="Previous page"
                        >
                            <ChevronLeft className="size-4" />
                        </button>
                        <span className="px-2 tabular-nums">
                            Page {page} of {pages}
                        </span>
                        <button
                            className="rounded-md p-1.5 hover:bg-slate-100 disabled:opacity-30"
                            onClick={() => setPage((p) => p + 1)}
                            disabled={page === pages}
                            aria-label="Next page"
                        >
                            <ChevronRight className="size-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

export function Tabs<V extends string>({
    value,
    onChange,
    tabs,
    className,
}: {
    value: V;
    onChange: (v: V) => void;
    tabs: { value: V; label: ReactNode; count?: number }[];
    className?: string;
}) {
    return (
        <div className={cn("inline-flex rounded-lg bg-slate-100 p-1", className)} role="tablist">
            {tabs.map((t) => (
                <button
                    key={t.value}
                    role="tab"
                    aria-selected={value === t.value}
                    onClick={() => onChange(t.value)}
                    className={cn(
                        "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition",
                        value === t.value ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-800",
                    )}
                >
                    {t.label}
                    {t.count !== undefined && (
                        <span className={cn("rounded-full px-1.5 text-xs tabular-nums", value === t.value ? "bg-slate-100" : "bg-slate-200/70")}>
                            {t.count}
                        </span>
                    )}
                </button>
            ))}
        </div>
    );
}
