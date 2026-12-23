import { queryOptions } from "@tanstack/react-query";
import { api } from "./client";
import { getErrorMessage } from "./errors";

export const telemetryFilesQuery = () =>
    queryOptions({
        queryKey: ["telemetry-files"],
        queryFn: async () => {
            const { data, error } = await api.GET("/api/v1/telemetry");

            if (!data) {
                throw new Error(getErrorMessage(error, "Could not load your sessions."));
            }

            return data;
        },
    });

export const lapsQuery = (telemetryFileId: string) =>
    queryOptions({
        queryKey: ["laps", telemetryFileId],
        queryFn: async () => {
            const { data, error } = await api.GET("/api/v1/telemetry/{telemetryFileId}/laps", {
                params: { path: { telemetryFileId } },
            });

            if (!data) {
                throw new Error(getErrorMessage(error, "Could not load the laps of this session."));
            }

            return data;
        },
    });

export const DEFAULT_TRACE_POINTS = 2000;

export const traceQuery = (lapId: string, maxPoints: number = DEFAULT_TRACE_POINTS) =>
    queryOptions({
        queryKey: ["trace", lapId, maxPoints],
        staleTime: 5 * 60 * 1000,
        queryFn: async () => {
            const { data, error } = await api.GET("/api/v1/telemetry/laps/{lapId}/trace", {
                params: { path: { lapId }, query: { maxPoints } },
            });

            if (!data) {
                throw new Error(getErrorMessage(error, "Could not load the telemetry of this lap."));
            }

            return data;
        },
    });

export const lapComparisonQuery = (referenceLapId: string, targetLapId: string) =>
    queryOptions({
        queryKey: ["lap-comparison", referenceLapId, targetLapId],
        enabled: Boolean(referenceLapId && targetLapId && referenceLapId !== targetLapId),
        staleTime: 5 * 60 * 1000,
        queryFn: async () => {
            const { data, error } = await api.GET(
                "/api/v1/telemetry/laps/{referenceLapId}/compare/{targetLapId}",
                { params: { path: { referenceLapId, targetLapId } } },
            );

            if (!data) {
                throw new Error(getErrorMessage(error, "Could not compare these laps."));
            }

            return data;
        },
    });

export const analysisQuery = (lapId: string) =>
    queryOptions({
        queryKey: ["analysis", lapId],
        queryFn: async () => {
            const { data, error, response } = await api.GET("/api/v1/analysis/laps/{lapId}", {
                params: { path: { lapId } },
            });

            // 404 only means this lap has not been analyzed yet.
            if (response.status === 404) {
                return null;
            }

            if (!data) {
                throw new Error(getErrorMessage(error, "Could not load the analysis of this lap."));
            }

            return data;
        },
    });

export async function runAnalysis(lapId: string) {
    const { data, error } = await api.POST("/api/v1/analysis/laps/{lapId}", {
        params: { path: { lapId } },
    });

    if (!data) {
        throw new Error(getErrorMessage(error, "Could not analyze this lap."));
    }

    return data;
}

export const coachingQuery = (lapId: string) =>
    queryOptions({
        queryKey: ["coaching", lapId],
        queryFn: async () => {
            const { data, error } = await api.POST("/api/v1/coaching/laps", { body: { lapId } });

            if (!data) {
                throw new Error(getErrorMessage(error, "Could not load the coaching tips."));
            }

            return data;
        },
    });