import { useMemo, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { lapComparisonQuery, lapsQuery, traceQuery } from "../api/queries";
import CoachingPanel from "../components/CoachingPanel";
import TraceChart, {
    type ChartSeries,
    type DistanceRange,
} from "../components/TraceChart";

const SYNC_KEY = "lap-trace";

interface Panel {
    title: string;
    series: ChartSeries[];
    yMin?: number;
}

export default function LapPage() {
    const { fileId = "", lapId = "" } = useParams<{
        fileId: string;
        lapId: string;
    }>();
    const [searchParams] = useSearchParams();
    const referenceLapId = searchParams.get("compare") ?? "";

    // The key resets the highlighted zone when the user opens another lap.
    return (
        <LapView
            key={`${lapId}:${referenceLapId}`}
            fileId={fileId}
            lapId={lapId}
            referenceLapId={referenceLapId}
        />
    );
}

function LapView({
                     fileId,
                     lapId,
                     referenceLapId,
                 }: {
    fileId: string;
    lapId: string;
    referenceLapId: string;
}) {
    const [highlight, setHighlight] = useState<DistanceRange | null>(null);

    const laps = useQuery(lapsQuery(fileId));
    const trace = useQuery(traceQuery(lapId));
    const comparisonQuery = useQuery(lapComparisonQuery(referenceLapId, lapId));

    const lap = laps.data?.find((item) => item.id === lapId);
    const referenceLap = laps.data?.find((item) => item.id === referenceLapId);
    const data = trace.data;
    const comparison = comparisonQuery.data;

    const distance = useMemo(
        () => comparison?.distance ?? data?.distance ?? [],
        [comparison, data],
    );

    const panels = useMemo<Panel[]>(() => {
        if (comparison) {
            return [
                {
                    title: "Speed overlay",
                    series: [
                        {
                            label: `Lap ${referenceLap?.lapNumber ?? "Reference"}`,
                            color: "#4dabf7",
                            values: comparison.referenceSpeed ?? [],
                        },
                        {
                            label: `Lap ${lap?.lapNumber ?? "Target"}`,
                            color: "#ff6b6b",
                            values: comparison.targetSpeed ?? [],
                        },
                    ],
                },
                {
                    title: "Throttle and brake overlay",
                    yMin: 0,
                    series: [
                        {
                            label: "Reference throttle",
                            color: "#51cf66",
                            values: comparison.referenceThrottle ?? [],
                        },
                        {
                            label: "Target throttle",
                            color: "#b2f2bb",
                            values: comparison.targetThrottle ?? [],
                        },
                        {
                            label: "Reference brake",
                            color: "#ff6b6b",
                            values: comparison.referenceBrake ?? [],
                        },
                        {
                            label: "Target brake",
                            color: "#ffa8a8",
                            values: comparison.targetBrake ?? [],
                        },
                    ],
                },
                {
                    title: "Delta time (target − reference)",
                    series: [
                        {
                            label: "Delta (s)",
                            color: "#ffd43b",
                            values: comparison.deltaTime ?? [],
                        },
                    ],
                },
            ];
        }

        if (!data) {
            return [];
        }

        return [
            {
                title: "Speed",
                series: [
                    {
                        label: "Speed",
                        color: "#4dabf7",
                        values: data.speed ?? [],
                    },
                ],
            },
            {
                title: "Throttle and brake",
                yMin: 0,
                series: [
                    {
                        label: "Throttle",
                        color: "#51cf66",
                        values: data.throttle ?? [],
                    },
                    {
                        label: "Brake",
                        color: "#ff6b6b",
                        values: data.brake ?? [],
                    },
                ],
            },
            {
                title: "Steering angle",
                series: [
                    {
                        label: "Steering",
                        color: "#ffd43b",
                        values: data.steeringAngle ?? [],
                    },
                ],
            },
            {
                title: "Gear",
                yMin: 0,
                series: [
                    {
                        label: "Gear",
                        color: "#b388ff",
                        values: data.gear ?? [],
                        stepped: true,
                    },
                ],
            },
        ];
    }, [comparison, data, lap?.lapNumber, referenceLap?.lapNumber]);

    return (
        <>
            <Link to={`/sessions/${fileId}`} className="back-link">
                ← Back to laps
            </Link>

            <h1>{lap ? `Lap ${lap.lapNumber}` : "Lap"}</h1>

            {lap && (
                <div className="meta muted">
                    <span>
                        {lap.lapTime != null ? lap.formattedLapTime : "No lap time"}
                    </span>
                    {lap.valid
                        ? <span className="badge">Valid</span>
                        : <span className="badge invalid">Invalid</span>}
                    {data && (
                        <span>
                            Showing {data.pointCount} of {data.sourcePointCount} samples
                        </span>
                    )}
                </div>
            )}

            {referenceLapId && (
                <div className="compare-heading">
                    <div>
                        <p className="eyebrow">Lap comparison</p>
                        <h2>
                            Lap {referenceLap?.lapNumber ?? "Reference"}{" "}
                            <span className="muted">vs</span>{" "}
                            Lap {lap?.lapNumber ?? "Target"}
                        </h2>
                    </div>
                    <Link to={`/sessions/${fileId}`}>Choose different laps</Link>
                </div>
            )}

            {comparisonQuery.isPending && referenceLapId && (
                <p className="muted">Aligning laps by distance...</p>
            )}

            {comparisonQuery.error && (
                <p className="error" role="alert">
                    {comparisonQuery.error.message}
                </p>
            )}

            {comparison && (
                <div className="comparison-summary" aria-label="Lap comparison summary">
                    <article className="comparison-card">
                        <span>Braking point</span>
                        <strong>
                            {comparison.brakingDistanceDelta == null
                                ? "No braking data"
                                : `${Math.abs(comparison.brakingDistanceDelta).toFixed(0)} m ${
                                    comparison.brakingDistanceDelta < 0 ? "earlier" : "later"
                                }`}
                        </strong>
                        <small>Target relative to reference</small>
                    </article>

                    <article className="comparison-card">
                        <span>Minimum speed</span>
                        <strong>
                            {comparison.minimumSpeedDelta == null
                                ? "No speed data"
                                : `${comparison.minimumSpeedDelta > 0 ? "+" : ""}${
                                    comparison.minimumSpeedDelta.toFixed(1)
                                } km/h`}
                        </strong>
                        <small>Target minimum minus reference minimum</small>
                    </article>

                    <article className="comparison-card">
                        <span>Throttle pickup</span>
                        <strong>
                            {comparison.throttleApplicationDistanceDelta == null
                                ? "No throttle data"
                                : `${Math.abs(
                                    comparison.throttleApplicationDistanceDelta,
                                ).toFixed(0)} m ${
                                    comparison.throttleApplicationDistanceDelta < 0
                                        ? "earlier"
                                        : "later"
                                }`}
                        </strong>
                        <small>Target relative to reference</small>
                    </article>

                    <article className="comparison-card">
                        <span>Finish delta</span>
                        <strong>
                            {comparison.deltaTime?.length
                                ? `${
                                    comparison.deltaTime.at(-1)! > 0 ? "+" : ""
                                }${comparison.deltaTime.at(-1)!.toFixed(3)} s`
                                : "—"}
                        </strong>
                        <small>Target minus reference</small>
                    </article>
                </div>
            )}

            {trace.isPending && (
                <p className="muted">Loading telemetry...</p>
            )}

            {trace.error && !comparison && (
                <div>
                    <p className="error" role="alert">
                        {trace.error.message}
                    </p>
                    <button
                        type="button"
                        className="btn-inline"
                        onClick={() => trace.refetch()}
                    >
                        Try again
                    </button>
                </div>
            )}

            {data && data.pointCount === 0 && !comparison && (
                <div className="empty">
                    <p>No telemetry samples were stored for this lap.</p>
                </div>
            )}

            <div className="lap-layout">
                <div className="lap-main">
                    {(
                        (comparison && (comparison.pointCount ?? 0) > 0) ||
                        (data && (data.pointCount ?? 0) > 0)
                    ) && (
                        <>
                            <p className="muted hint">
                                Drag on a chart to zoom, double-click to reset. All charts move together.
                            </p>
                            <div className="charts">
                                {panels.map((panel) => (
                                    <TraceChart
                                        key={panel.title}
                                        title={panel.title}
                                        x={distance}
                                        series={panel.series}
                                        yMin={panel.yMin}
                                        syncKey={SYNC_KEY}
                                        highlight={highlight}
                                    />
                                ))}
                            </div>
                        </>
                    )}
                </div>

                <aside className="lap-side">
                    <CoachingPanel
                        lapId={lapId}
                        selected={highlight}
                        onSelect={setHighlight}
                    />
                </aside>
            </div>
        </>
    );
}