import { API_URL, getAccessToken, notifyUnauthorized } from "./client";
import { getErrorMessage } from "./errors";
import type { components } from "./schema";

// The multipart upload uses fetch directly. Keep older servers compatible.
export type TelemetryUploadResult = components["schemas"]["TelemetryUploadResponse"] & {
    quality?: {
        hasPosition: boolean;
        hasGForce: boolean;
        hasLapValidity: boolean;
        sampleRateHz: number;
        missingFieldCount: number;
        incompleteChannels: string[];
        duplicateDistances: number;
        invalidLapCount: number;
    };
};

export async function uploadTelemetry(
    file: File,
    simulationType: string,
): Promise<TelemetryUploadResult> {
    const form = new FormData();
    form.append("simulationType", simulationType);
    form.append("file", file);

    const token = getAccessToken();
    let response: Response;

    try {
        // No Content-Type header on purpose: the browser adds it together with the multipart boundary.
        response = await fetch(`${API_URL}/api/v1/telemetry/upload`, {
            method: "POST",
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            body: form,
        });
    } catch {
        throw new Error("Cannot reach the server. Is the backend running?");
    }

    const payload: unknown = await response.json().catch(() => null);

    if (response.status === 401) {
        notifyUnauthorized();
        throw new Error("Your session has expired. Please sign in again.");
    }

    if (!response.ok) {
        throw new Error(getErrorMessage(payload, `Upload failed (HTTP ${response.status}).`));
    }

    return payload as TelemetryUploadResult;
}
