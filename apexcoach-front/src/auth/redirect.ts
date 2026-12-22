import type { Location } from "react-router-dom";

export const DEFAULT_AFTER_LOGIN = "/sessions";

// After signing in, go back to the page the visitor originally asked for.
export function getRedirectTarget(location: Location): string {
    const from = (location.state as { from?: { pathname?: string; search?: string } } | null)?.from;
    const pathname = from?.pathname;

    if (
        pathname &&
        pathname.startsWith("/") &&
        !pathname.startsWith("//") &&
        pathname !== "/login" &&
        pathname !== "/register"
    ) {
        return pathname + (from?.search ?? "");
    }

    return DEFAULT_AFTER_LOGIN;
}