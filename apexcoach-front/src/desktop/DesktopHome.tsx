import { useState } from "react";

import { useQuery } from "@tanstack/react-query";

import { Link } from "react-router-dom";

import {
    telemetryFilesQuery,
    lapsQuery,
    traceQuery,
} from "../api/queries";

import { useAuth } from "../auth/auth-context";

import LapScope from "../components/LapScope";

import {
    formatDateTime,
    formatSeconds,
} from "../lib/format";

import {
    getBackendHealth,
    getRuntimeInfo,
} from "./runtime";

function Diagnostics() {
    const local = useQuery({
        queryKey: [
            "desktop",
            "runtime",
        ],

        queryFn: getRuntimeInfo,

        staleTime: Infinity,

        networkMode: "always",

        retry: false,
    });

    const api = useQuery({
        queryKey: [
            "desktop",
            "health",
        ],

        queryFn: ({ signal }) =>
            getBackendHealth(signal),

        networkMode: "always",

        refetchOnWindowFocus: false,

        retry: false,
    });

    const info = local.data;

    return (
        <div
            className="pit-health"
            aria-live="polite"
        >
            <span data-ok={local.isSuccess}>
                {local.isFetching
                    ? "Checking runtime…"
                    : local.error?.message ?? (
                    info && (
                        `IPC v${info.ipcVersion}`
                        + ` · ${info.os}`
                        + ` / ${info.arch}`
                        + ` · v${info.appVersion}`
                    )
                )}
            </span>

            <span data-ok={api.isSuccess}>
                API ·{" "}

                {api.isFetching
                    ? "Checking…"
                    : api.error?.message ?? api.data}
            </span>

            <button
                type="button"
                disabled={
                    local.isFetching
                    || api.isFetching
                }
                onClick={() => {
                    void local.refetch();
                    void api.refetch();
                }}
            >
                Check again
            </button>
        </div>
    );
}

function Session({
                     id,
                 }: {
    id: string;
}) {
    const laps = useQuery({
        ...lapsQuery(id),

        retry: false,
    });

    const valid = (laps.data ?? [])
        .filter(lap =>
            lap.id
            && lap.valid
            && lap.lapTime != null
            && lap.lapTime > 0
        )
        .sort(
            (a, b) =>
                a.lapTime! - b.lapTime!,
        );

    const best = valid[0];

    const trace = useQuery({
        ...traceQuery(
            best?.id ?? "",
            1500,
        ),

        enabled: Boolean(best?.id),

        retry: false,
    });

    if (laps.isPending) {
        return (
            <p>
                Loading laps…
            </p>
        );
    }

    if (laps.error) {
        return (
            <p role="alert">
                {laps.error.message}
            </p>
        );
    }

    if (!best) {
        return (
            <p>
                No valid timed laps.{" "}

                <Link to={`/sessions/${id}`}>
                    Review session →
                </Link>
            </p>
        );
    }

    const base = `/sessions/${id}/laps/`;

    return (
        <div className="pit-grid">
            <section className="pit-timing">
                <div className="ax-label">
                    Fastest valid lap / {best.lapNumber}
                </div>

                <h2>
                    {formatSeconds(best.lapTime)}
                </h2>

                <Link
                    className="ax-action"
                    to={base + best.id}
                >
                    Inspect lap ↗
                </Link>

                <h3>
                    Compare to fastest
                </h3>

                {valid.length < 2 && (
                    <p>
                        One more valid lap needed.
                    </p>
                )}

                {valid.slice(1, 5).map(lap => (
                    <Link
                        className="pit-lap"
                        key={lap.id}
                        to={
                            base
                            + lap.id
                            + "?compare="
                            + best.id
                        }
                    >
                        <span>
                            Lap {lap.lapNumber}
                        </span>

                        <strong>
                            +{(
                            lap.lapTime!
                            - best.lapTime!
                        ).toFixed(3)} s ↗
                        </strong>
                    </Link>
                ))}

                <Link to={`/sessions/${id}`}>
                    All laps ({laps.data.length}) →
                </Link>
            </section>

            <section className="pit-map">
                <div className="ax-pair">
                    <b>
                        Racing line
                    </b>

                    <span className="pit-key">
                        <span>Power</span>
                        {" "}
                        <span>Partial</span>
                        {" "}
                        <span>Brake</span>
                        {" "}
                        Coast
                    </span>
                </div>

                {trace.error ? (
                    <p role="alert">
                        {trace.error.message}
                    </p>
                ) : trace.data ? (
                    <LapScope
                        key={best.id}
                        trace={trace.data}
                    />
                ) : (
                    <p>
                        Loading trace…
                    </p>
                )}
            </section>
        </div>
    );
}

export default function DesktopHome() {
    const {
        user,
        loading,
    } = useAuth();

    const [
        selected,
        setSelected,
    ] = useState("");

    const files = useQuery({
        ...telemetryFilesQuery(),

        enabled: Boolean(user),

        retry: false,
    });

    const sessions = (files.data ?? [])
        .filter(file => file.id)
        .sort(
            (a, b) =>
                (Date.parse(b.uploadedAt ?? "") || 0)
                - (Date.parse(a.uploadedAt ?? "") || 0),
        );

    const active =
        sessions.find(
            file => file.id === selected,
        )
        ?? sessions[0];

    return (
        <main className="pit-home">
            <Diagnostics />

            <div className="ax-pair pit-heading">
                <div>
                    <div className="ax-label">
                        Session review
                    </div>

                    <h1>
                        {active?.fileName
                            || "Driver overview"}
                    </h1>
                </div>

                <Link
                    className="ax-action"
                    to="/upload"
                >
                    Upload CSV ↗
                </Link>
            </div>

            {loading ? (
                <p>
                    Checking account…
                </p>
            ) : !user ? (
                <p>
                    <Link to="/login">
                        Sign in
                    </Link>

                    {" "}to review your saved laps.
                </p>
            ) : files.isPending ? (
                <p>
                    Loading sessions…
                </p>
            ) : files.error ? (
                <p role="alert">
                    {files.error.message}
                    {" "}

                    <button
                        className="ax-action"
                        onClick={() => void files.refetch()}
                    >
                        Retry
                    </button>
                </p>
            ) : active?.id ? (
                <>
                    <Session
                        key={active.id}
                        id={active.id}
                    />

                    <div className="ax-pair">
                        <h3>
                            Recent sessions
                        </h3>

                        <Link to="/sessions">
                            View all →
                        </Link>
                    </div>

                    {sessions.slice(0, 5).map(file => (
                        <button
                            className="pit-row"
                            key={file.id}
                            aria-pressed={
                                file.id === active.id
                            }
                            onClick={() =>
                                setSelected(file.id!)
                            }
                        >
                            <strong>
                                {file.fileName}
                            </strong>

                            <span>
                                {formatDateTime(
                                    file.uploadedAt,
                                )}
                            </span>

                            <span>
                                {file.lapCount ?? "—"} laps
                            </span>

                            <b>
                                {formatSeconds(
                                    file.bestLapTime,
                                )}
                            </b>
                        </button>
                    ))}
                </>
            ) : (
                <p>
                    Upload a telemetry CSV to see
                    your fastest lap and racing line.
                </p>
            )}
        </main>
    );
}