import {
    useMemo,
    useState,
} from "react";

import {
    Link,
    useParams,
    useSearchParams,
} from "react-router-dom";

import { useQuery } from "@tanstack/react-query";

import {
    lapComparisonQuery,
    lapsQuery,
    traceQuery,
} from "../api/queries";

import CoachingPanel from "../components/CoachingPanel";

import TrackMap from "../components/TrackMap";

import CornerComparison from "../components/CornerComparison";

import TraceChart, {
    type ChartSeries,
    type DistanceRange,
} from "../components/TraceChart";

type Panel = {
    title: string;
    series: ChartSeries[];
    yMin?: number;
};

function offset(value?: number | null) {

    if (value == null) {
        return "No data";
    }

    if (value === 0) {
        return "Same point";
    }

    return `${Math.abs(value).toFixed(1)} m ${
        value < 0 ? "earlier" : "later"
    }`;
}

function signed(
    value: number | null | undefined,
    digits: number,
    unit: string,
) {

    if (value == null) {
        return "—";
    }

    return `${value > 0 ? "+" : ""}${
        value.toFixed(digits)
    } ${unit}`;
}

export default function LapPage() {

    const {
        fileId = "",
        lapId = "",
    } = useParams();

    const [params] = useSearchParams();

    const refId =
        params.get("compare") ?? "";

    return (
        <LapView
            key={`${lapId}:${refId}`}
            fileId={fileId}
            lapId={lapId}
            refId={refId}
        />
    );
}

function LapView({
                     fileId,
                     lapId,
                     refId,
                 }: {
    fileId: string;
    lapId: string;
    refId: string;
}) {

    const [highlight, setHighlight] =
        useState<DistanceRange | null>(null);

    const [cursor, setCursor] =
        useState<number | null>(null);

    const laps = useQuery(
        lapsQuery(fileId)
    );

    const trace = useQuery(
        traceQuery(lapId)
    );

    const compare = useQuery(
        lapComparisonQuery(
            refId,
            lapId,
        )
    );

    const lap = laps.data?.find(
        item => item.id === lapId
    );

    const ref = laps.data?.find(
        item => item.id === refId
    );

    const t = trace.data;

    const c = compare.data;

    const distance =
        c?.distance ?? t?.distance ?? [];

    const marker = cursor == null
        ? highlight
        : {
            start: cursor,
            end: cursor,
        };

    const panels = useMemo<Panel[]>(() => {

        if (c) {
            return [

                {
                    title: "Speed overlay",

                    series: [
                        {
                            label:
                                `Lap ${
                                    ref?.lapNumber ?? "Reference"
                                }`,

                            color: "#4dabf7",

                            values:
                                c.referenceSpeed ?? [],
                        },

                        {
                            label:
                                `Lap ${
                                    lap?.lapNumber ?? "Target"
                                }`,

                            color: "#ff6b6b",

                            values:
                                c.targetSpeed ?? [],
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

                            values:
                                c.referenceThrottle ?? [],
                        },

                        {
                            label: "Target throttle",

                            color: "#b2f2bb",

                            values:
                                c.targetThrottle ?? [],
                        },

                        {
                            label: "Reference brake",

                            color: "#ff6b6b",

                            values:
                                c.referenceBrake ?? [],
                        },

                        {
                            label: "Target brake",

                            color: "#ffa8a8",

                            values:
                                c.targetBrake ?? [],
                        },
                    ],
                },

                {
                    title: "Delta time (target − reference)",

                    series: [
                        {
                            label: "Delta (s)",

                            color: "#ffd43b",

                            values:
                                c.deltaTime ?? [],
                        },
                    ],
                },
            ];
        }

        if (!t) {
            return [];
        }

        return [

            {
                title: "Speed",

                series: [
                    {
                        label: "Speed",

                        color: "#4dabf7",

                        values: t.speed ?? [],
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

                        values: t.throttle ?? [],
                    },

                    {
                        label: "Brake",

                        color: "#ff6b6b",

                        values: t.brake ?? [],
                    },
                ],
            },

            {
                title: "Steering angle",

                series: [
                    {
                        label: "Steering",

                        color: "#ffd43b",

                        values:
                            t.steeringAngle ?? [],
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

                        values: t.gear ?? [],

                        stepped: true,
                    },
                ],
            },
        ];

    }, [
        c,
        t,
        ref?.lapNumber,
        lap?.lapNumber,
    ]);

    return (
        <>

            <Link
                to={`/sessions/${fileId}`}
                className="back-link"
            >
                ← Back to laps
            </Link>

            <h1>
                Lap {lap?.lapNumber}
            </h1>

            {lap && (
                <div className="meta muted">

                    <span>
                        {lap.lapTime != null
                            ? lap.formattedLapTime
                            : "No lap time"}
                    </span>

                    <span
                        className={
                            lap.valid
                                ? "badge"
                                : "badge invalid"
                        }
                    >
                        {lap.valid
                            ? "Valid"
                            : "Invalid"}
                    </span>

                    {t && (
                        <span>
                            Showing {t.pointCount} of{" "}
                            {t.sourcePointCount} samples
                        </span>
                    )}

                </div>
            )}

            {refId && (
                <div className="compare-heading">

                    <div>

                        <p className="eyebrow">
                            Lap comparison
                        </p>

                        <h2>
                            Lap {ref?.lapNumber ?? "Reference"}
                            {" "}vs{" "}
                            Lap {lap?.lapNumber ?? "Target"}
                        </h2>

                    </div>

                    <Link to={`/sessions/${fileId}`}>
                        Choose different laps
                    </Link>

                </div>
            )}

            {compare.isFetching && (
                <p className="muted">
                    Aligning laps by distance...
                </p>
            )}

            {compare.error && (
                <p
                    role="alert"
                    className="error"
                >
                    {compare.error.message}
                </p>
            )}

            {c && (
                <div
                    className="comparison-summary"
                    aria-label="Lap comparison summary"
                >

                    {[
                        [
                            "Braking point",

                            offset(
                                c.brakingDistanceDelta
                            ),

                            "First brake threshold",
                        ],

                        [
                            "Minimum speed",

                            signed(
                                c.minimumSpeedDelta,
                                1,
                                "km/h",
                            ),

                            "Target minus reference",
                        ],

                        [
                            "Throttle pickup",

                            offset(
                                c.throttleApplicationDistanceDelta
                            ),

                            "First throttle threshold",
                        ],

                        [
                            "Last shared delta",

                            signed(
                                c.deltaTime?.at(-1),
                                3,
                                "s",
                            ),

                            "Target minus reference",
                        ],

                    ].map(([title, value, note]) => (

                        <article
                            className="comparison-card"
                            key={title}
                        >

                            <span>
                                {title}
                            </span>

                            <strong>
                                {value}
                            </strong>

                            <small>
                                {note}
                            </small>

                        </article>
                    ))}

                </div>
            )}

            {trace.isPending && (
                <p className="muted">
                    Loading telemetry...
                </p>
            )}

            {trace.error && (
                <div>

                    <p
                        className="error"
                        role="alert"
                    >
                        {trace.error.message}
                    </p>

                    <button
                        className="btn-inline"
                        onClick={() => trace.refetch()}
                    >
                        Try again
                    </button>

                </div>
            )}

            {t?.pointCount === 0 && (
                <p className="empty">
                    No telemetry samples for this lap.
                </p>
            )}

            <div className="lap-layout">

                <div className="lap-main">

                    {t && (t.pointCount ?? 0) > 0 && (

                        <TrackMap
                            trace={t}
                            lapNumber={lap?.lapNumber}
                            onInspect={setCursor}
                        />

                    )}

                    {c && (

                        <CornerComparison
                            refId={refId}

                            targetId={lapId}

                            selected={highlight}

                            onSelect={range => {
                                setCursor(null);
                                setHighlight(range);
                            }}
                        />

                    )}

                    {distance.length > 0 && (
                        <>

                            <p className="muted hint">
                                Drag on a chart to zoom,
                                double-click to reset.
                                All charts move together.
                            </p>

                            <div className="charts">

                                {panels.map(panel => (

                                    <TraceChart
                                        key={panel.title}

                                        {...panel}

                                        x={distance}

                                        syncKey="lap-trace"

                                        highlight={marker}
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