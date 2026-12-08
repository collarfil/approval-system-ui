const currency = new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN", maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" });
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
});

export const formatMoney = (n: number | null | undefined) => currency.format(n ?? 0);
export const formatCompact = (n: number) => compact.format(n);
export const formatNumber = (n: number) => n.toLocaleString("en");

export function formatDate(value?: string | null) {
    return value ? dateFmt.format(new Date(value)) : "—";
}

export function formatDateTime(value?: string | null) {
    return value ? dateTimeFmt.format(new Date(value)) : "—";
}

export function timeAgo(value?: string | null) {
    if (!value) return "—";
    const seconds = Math.round((Date.now() - new Date(value).getTime()) / 1000);
    if (seconds < 45) return "just now";
    const units: [number, Intl.RelativeTimeFormatUnit][] = [
        [60, "second"],
        [60, "minute"],
        [24, "hour"],
        [7, "day"],
        [4.35, "week"],
        [12, "month"],
        [Infinity, "year"],
    ];
    let v = seconds;
    for (let i = 0; i < units.length; i++) {
        const [step, unit] = units[i];
        if (Math.abs(v) < step || i === units.length - 1) {
            return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(-Math.round(v), unit);
        }
        v /= step;
    }
    return formatDate(value);
}

export function formatHours(hours: number) {
    if (!hours) return "—";
    if (hours < 1 / 60) return "< 1 min";
    if (hours < 1) return `${Math.round(hours * 60)} min`;
    if (hours < 48) return `${hours.toFixed(1)} h`;
    return `${(hours / 24).toFixed(1)} days`;
}

export function initials(name?: string | null) {
    if (!name) return "?";
    return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]!.toUpperCase())
        .join("");
}

export function formatBytes(bytes: number) {
    if (!bytes) return "0 B";
    const units = ["B", "KB", "MB", "GB"];
    const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
    return `${(bytes / 1024 ** i).toFixed(i ? 1 : 0)} ${units[i]}`;
}

/** "ReturnedForRevision" -> "Returned for revision" */
export function humanize(value?: string | null) {
    if (!value) return "—";
    const spaced = value.replace(/([a-z])([A-Z])/g, "$1 $2");
    return spaced.charAt(0).toUpperCase() + spaced.slice(1).toLowerCase();
}
