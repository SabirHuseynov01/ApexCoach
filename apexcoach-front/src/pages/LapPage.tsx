import { useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { lapsQuery, traceQuery } from "../api/queries";
import CoachingPanel from "../components/CoachingPanel";
import TraceChart, { type ChartSeries, type DistanceRange } from "../components/TraceChart";

const SYNC_KEY = "lap-trace";

interface Panel {
    title: string;
    series: ChartSeries[];
    yMin?: number;
}

export default function LapPage() {
    const { fileId = "", lapId = "" } = useParams<{ fileId: string; lapId: string }>();

    // The key resets the highlighted zone when the user opens another lap.
    return <LapView key={lapId} fileId={fileId} lapId={lapId} />;
}

function LapView({ fileId, lapId }: { fileId: string; lapId: string }) {
    const [highlight, setHighlight] = useState<DistanceRange | null>(null);

    const laps = useQuery(lapsQuery(fileId));
    const trace = useQuery(traceQuery(lapId));

    const lap = laps.data?.find((item) => item.id === lapId);
    const data = trace.data;

    const distance = useMemo(() => data?.distance ?? [], [data]);

    const panels = useMemo<Panel[]>(() => {
        if (!data) {
            return [];
        }

        return [
            {
                title: "Speed",
                series: [{ label: "Speed", color: "#4dabf7", values: data.speed ?? [] }],
            },
            {
                title: "Throttle and brake",
                yMin: 0,
                series: [
                    { label: "Throttle", color: "#51cf66", values: data.throttle ?? [] },
                    { label: "Brake", color: "#ff6b6b", values: data.brake ?? [] },
                ],
            },
            {
                title: "Steering angle",
                series: [{ label: "Steering", color: "#ffd43b", values: data.steeringAngle ?? [] }],
            },
            {
                title: "Gear",
                yMin: 0,
                series: [{ label: "Gear", color: "#b388ff", values: data.gear ?? [], stepped: true }],
            },
        ];
    }, [data]);

    return (
        <>
            <Link to={`/sessions/${fileId}`} className="back-link">← Back to laps</Link>

            <h1>{lap ? `Lap ${lap.lapNumber}` : "Lap"}</h1>

            {lap && (
                <div className="meta muted">
                    <span>{lap.lapTime != null ? lap.formattedLapTime : "No lap time"}</span>
                    {lap.valid
                        ? <span className="badge">Valid</span>
                        : <span className="badge invalid">Invalid</span>}
                    {data && (
                        <span>Showing {data.pointCount} of {data.sourcePointCount} samples</span>
                    )}
                </div>
            )}

            {trace.isPending && <p className="muted">Loading telemetry...</p>}

            {trace.error && (
                <div>
                    <p className="error" role="alert">{trace.error.message}</p>
                    <button type="button" className="btn-inline" onClick={() => trace.refetch()}>Try again</button>
                </div>
            )}

            {data && data.pointCount === 0 && (
                <div className="empty"><p>No telemetry samples were stored for this lap.</p></div>
            )}

            <div className="lap-layout">
                <div className="lap-main">
                    {data && (data.pointCount ?? 0) > 0 && (
                        <>
                            <p className="muted hint">Drag on a chart to zoom, double-click to reset. All charts move together.</p>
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
                    <CoachingPanel lapId={lapId} selected={highlight} onSelect={setHighlight} />
                </aside>
            </div>
        </>
    );
}