import type { ReactNode } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { formatNumber } from "@/shared/lib/format";

/** Chart tokens: series-1 from the validated reference palette; text stays in text inks. */
const SERIES = "#257de0";
const GRID = "#eef2f6";
const AXIS = "#64748b";

const shortDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" });
const longDate = new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

/** Fill missing days with 0 so the line reflects quiet days instead of interpolating across them. */
export function fillDays(points: { date: string; count: number }[], days: number) {
    const map = new Map(points.map((p) => [p.date.slice(0, 10), p.count]));
    const out: { date: string; count: number }[] = [];
    const today = new Date();
    for (let i = days - 1; i >= 0; i--) {
        const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i));
        const key = d.toISOString().slice(0, 10);
        out.push({ date: key, count: map.get(key) ?? 0 });
    }
    return out;
}

function TrendTooltip({ active, payload }: { active?: boolean; payload?: readonly { payload?: unknown }[] }) {
    if (!active || !payload?.length) return null;
    const p = payload[0].payload as { date: string; count: number };
    return (
        <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg">
            <p className="text-slate-500">{longDate.format(new Date(p.date))}</p>
            <p className="mt-0.5 font-semibold text-slate-900">
                {formatNumber(p.count)} request{p.count === 1 ? "" : "s"}
            </p>
        </div>
    );
}

export function TrendChart({ data, height = 260 }: { data: { date: string; count: number }[]; height?: number | `${number}%` }) {
    return (
        <ResponsiveContainer width="100%" height={height}>
            <AreaChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                <defs>
                    <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={SERIES} stopOpacity={0.22} />
                        <stop offset="100%" stopColor={SERIES} stopOpacity={0} />
                    </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={GRID} />
                <XAxis
                    dataKey="date"
                    tickFormatter={(d: string) => shortDate.format(new Date(d))}
                    tick={{ fontSize: 11, fill: AXIS }}
                    tickLine={false}
                    axisLine={false}
                    minTickGap={24}
                />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: AXIS }} tickLine={false} axisLine={false} width={40} />
                <Tooltip content={TrendTooltip} cursor={{ stroke: "#94a3b8", strokeDasharray: "3 3" }} />
                <Area
                    type="monotone"
                    dataKey="count"
                    stroke={SERIES}
                    strokeWidth={2}
                    fill="url(#trendFill)"
                    activeDot={{ r: 4.5, strokeWidth: 2, stroke: "#fff", fill: SERIES }}
                    dot={false}
                />
            </AreaChart>
        </ResponsiveContainer>
    );
}

/**
 * Horizontal ranked bars in one hue. Each row carries its label and value as text,
 * so the chart doubles as its own table view.
 */
export function BarList({ items, emptyText = "No data yet" }: { items: { key: string; label: ReactNode; value: number; title?: string }[]; emptyText?: string }) {
    const max = Math.max(1, ...items.map((i) => i.value));
    const total = items.reduce((s, i) => s + i.value, 0);
    if (!items.length || total === 0) return <p className="py-8 text-center text-sm text-slate-500">{emptyText}</p>;
    return (
        <ul className="space-y-3">
            {items.map((i) => {
                const pct = total ? Math.round((i.value / total) * 100) : 0;
                return (
                    <li key={i.key} className="group" title={`${i.title ?? i.key}: ${formatNumber(i.value)} (${pct}%)`}>
                        <div className="mb-1 flex items-center justify-between gap-3 text-sm">
                            <span className="min-w-0 truncate text-slate-700">{i.label}</span>
                            <span className="shrink-0 tabular-nums text-slate-900">
                                <span className="font-semibold">{formatNumber(i.value)}</span>
                                <span className="ml-1.5 text-xs text-slate-500">{pct}%</span>
                            </span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-100">
                            <div
                                className="h-2 rounded-full transition-[width,opacity] group-hover:opacity-80"
                                style={{ width: `${Math.max(2, (i.value / max) * 100)}%`, backgroundColor: SERIES }}
                            />
                        </div>
                    </li>
                );
            })}
        </ul>
    );
}
