import { invoke } from "@tauri-apps/api/core";

import { API_URL } from "../api/client";

export interface RuntimeInfo {
    ipcVersion: 1;
    appVersion: string;
    os: string;
    arch: string;
}

export function parseRuntime(
    value: unknown,
): RuntimeInfo {
    if (
        !value
        || typeof value !== "object"

        || !("ipcVersion" in value)
        || value.ipcVersion !== 1

        || !("appVersion" in value)
        || typeof value.appVersion !== "string"

        || !("os" in value)
        || typeof value.os !== "string"

        || !("arch" in value)
        || typeof value.arch !== "string"
    ) {
        throw new Error(
            "Invalid desktop response or unsupported IPC version.",
        );
    }

    return {
        ipcVersion: value.ipcVersion,
        appVersion: value.appVersion,
        os: value.os,
        arch: value.arch,
    };
}

export async function getRuntimeInfo(): Promise<RuntimeInfo> {
    const value = await invoke<unknown>(
        "get_runtime_info",
    ).catch(() => {
        throw new Error(
            "Rust command failed. Check get_runtime_info.",
        );
    });

    return parseRuntime(value);
}

export async function getBackendHealth(
    signal: AbortSignal,
): Promise<string> {
    const url =
        API_URL.replace(/\/+$/, "")
        + "/actuator/health";

    const response = await fetch(url, {
        cache: "no-store",

        credentials: "omit",

        signal: AbortSignal.any([
            signal,
            AbortSignal.timeout(5000),
        ]),
    }).catch(() => {
        throw new Error(
            "No response. Check the API URL, CORS and timeout.",
        );
    });

    const body: unknown = await response
        .json()
        .catch(() => null);

    if (
        !body
        || typeof body !== "object"
        || !("status" in body)
        || typeof body.status !== "string"
    ) {
        throw new Error(
            `Unexpected health response (HTTP ${response.status}).`,
        );
    }

    if (!response.ok || body.status !== "UP") {
        throw new Error(
            `${body.status} (HTTP ${response.status})`,
        );
    }

    return body.status;
}