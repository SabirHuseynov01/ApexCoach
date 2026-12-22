export function formatSize(bytes: number | undefined): string {
    if (bytes === undefined) {
        return "—";
    }
    if (bytes < 1024) {
        return `${bytes} B`;
    }
    if (bytes < 1024 * 1024) {
        return `${(bytes / 1024).toFixed(1)} KB`;
    }
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDateTime(iso: string | undefined): string {
    if (!iso) {
        return "—";
    }
    const date = new Date(iso);
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

// Sector times arrive in seconds, e.g. 23.456 -> "23.456", 83.2 -> "1:23.200".
export function formatSeconds(seconds: number | null | undefined): string {
    if (seconds === null || seconds === undefined) {
        return "—";
    }
    if (seconds < 60) {
        return seconds.toFixed(3);
    }
    const minutes = Math.floor(seconds / 60);
    const rest = (seconds - minutes * 60).toFixed(3).padStart(6, "0");
    return `${minutes}:${rest}`;
}

export function formatMetricValue(value: number | null | undefined, unit: string | undefined): string {
    if (value === null || value === undefined) {
        return "—";
    }

    switch (unit) {
        case "ratio":
            return `${Math.round(value * 100)}%`;
        case "m":
            return `${Math.round(value)} m`;
        case "samples":
        case "corrections":
            return `${Math.round(value)} ${unit}`;
        default:
            return unit ? `${value.toFixed(1)} ${unit}` : value.toFixed(1);
    }
}

export function formatDistanceRange(start: number, end: number): string {
    return `${Math.round(start)}–${Math.round(end)} m`;
}