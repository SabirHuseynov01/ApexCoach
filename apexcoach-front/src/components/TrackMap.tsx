import {
    useMemo,
    useState,
    type PointerEvent,
} from "react";

import { useQuery } from "@tanstack/react-query";

import { cornersQuery } from "../api/corners";

import {
    buildTrack,
    colors,
    type Trace,
} from "../lib/trackGeometry";

import "../track-map.css";
import "../corners.css";

type Props = {
    trace: Trace;
    lapNumber?: number;
    onInspect: (metres: number | null) => void;
};

function nearest(
    points: { metres: number }[],
    d: number,
) {
    let lo = 0;

    let hi = points.length - 1;

    while (lo < hi) {

        const mid = Math.floor(
            (lo + hi) / 2
        );

        if (points[mid].metres < d) {
            lo = mid + 1;
        } else {
            hi = mid;
        }
    }

    return lo > 0
    && d - points[lo - 1].metres
    <= points[lo].metres - d
        ? lo - 1
        : lo;
}

export default function TrackMap({
                                     trace,
                                     lapNumber,
                                     onInspect,
                                 }: Props) {

    const track = useMemo(
        () => buildTrack(trace),
        [trace],
    );

    const [index, setIndex] = useState(0);

    const query = useQuery(
        cornersQuery(
            track ? trace.lapId : undefined
        )
    );

    if (!track) {
        return (
            <p className="muted">
                Track map unavailable. Include X and Z
                coordinates in the CSV.
            </p>
        );
    }

    const {
        points,
        route,
        segments,
    } = track;

    const current = Math.min(
        index,
        points.length - 1,
    );

    const p = points[current];

    const turns = (query.data ?? []).map(c => ({
        ...c,

        index: nearest(
            points,
            c.apexDistance,
        ),
    }));

    const active = turns.find(
        c =>
            p.metres >= c.entryDistance
            && p.metres <= c.exitDistance
    );

    function select(i: number) {

        setIndex(i);

        onInspect(points[i].metres);
    }

    function inspect(
        event: PointerEvent<SVGSVGElement>,
    ) {

        const matrix =
            event.currentTarget.getScreenCTM();

        if (!matrix) return;

        const cursor = new DOMPoint(
            event.clientX,
            event.clientY,
        ).matrixTransform(
            matrix.inverse()
        );

        let best = Infinity;

        let closest = 0;

        for (const [i, point] of points.entries()) {

            const d =
                (point.x - cursor.x) ** 2
                + (point.y - cursor.y) ** 2;

            if (d < best) {
                best = d;
                closest = i;
            }
        }

        if (best <= 32 ** 2) {
            select(closest);
        } else {
            onInspect(null);
        }
    }

    return (
        <section
            className="chart-card track"
            aria-label="Track map"
        >
            <header>
                <h2>
                    Track map · Lap {lapNumber ?? "—"}
                </h2>

                <strong
                    style={{
                        color: colors[p.zone],
                    }}
                >
                    {active && `T${active.number} · `}
                    {p.zone}
                </strong>
            </header>

            <svg
                viewBox="0 0 640 360"
                role="img"
                aria-label="Lap path and estimated apexes"
                onPointerDown={inspect}
                onPointerMove={inspect}
                onPointerLeave={() => onInspect(null)}
            >
                <g
                    fill="none"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                >
                    <polyline
                        points={route}
                        stroke="#384355"
                        strokeWidth="18"
                    />

                    <polyline
                        points={route}
                        stroke="#0c111b"
                        strokeWidth="14"
                    />

                    {segments.map((s, i) => (
                        <polyline
                            key={i}
                            points={s.path}
                            stroke={s.color}
                            strokeWidth="8"
                        />
                    ))}
                </g>

                <circle
                    cx={points[0].x}
                    cy={points[0].y}
                    r="5"
                    fill="white"
                />

                {turns.map(c => {

                    const a = points[c.index];

                    return (
                        <g
                            key={c.number}
                            transform={
                                `translate(${a.x} ${a.y})`
                            }
                        >
                            <circle
                                r="4"
                                fill="#fff"
                                stroke="#111"
                                strokeWidth="2"
                            />

                            <text
                                className="turn-label"
                                y={a.y < 40 ? 29 : -15}
                                fill={
                                    c === active
                                        ? "#68caff"
                                        : "white"
                                }
                            >
                                T{c.number}
                            </text>
                        </g>
                    );
                })}

                <circle
                    cx={p.x}
                    cy={p.y}
                    r="16"
                    fill="#48aaff55"
                />

                <circle
                    cx={p.x}
                    cy={p.y}
                    r="8"
                    fill="#259cff"
                    stroke="white"
                    strokeWidth="3"
                />
            </svg>

            <div className="track-key">
                {Object.entries(colors).map(
                    ([zone, color]) => (
                        <span key={zone}>
                            <i
                                style={{
                                    background: color,
                                }}
                            />

                            {zone}
                        </span>
                    ),
                )}
            </div>

            <input
                type="range"
                aria-label="Inspect lap distance"
                min={0}
                max={points.length - 1}
                value={current}
                aria-valuetext={
                    `${p.metres.toFixed(1)} m`
                }
                onChange={e =>
                    select(
                        e.currentTarget.valueAsNumber,
                    )
                }
                onFocus={() => onInspect(p.metres)}
                onBlur={() => onInspect(null)}
            />

            <dl>
                <div>
                    <dt>Distance</dt>

                    <dd>
                        {p.metres.toFixed(1)} m
                    </dd>
                </div>

                <div>
                    <dt>Speed</dt>

                    <dd>
                        {p.speed.toFixed(1)} km/h
                    </dd>
                </div>

                <div>
                    <dt>Throttle</dt>

                    <dd>
                        {Math.round(p.throttle * 100)}%
                    </dd>
                </div>

                <div>
                    <dt>Brake</dt>

                    <dd>
                        {Math.round(p.brake * 100)}%
                    </dd>
                </div>
            </dl>

            {query.isLoading && (
                <p className="muted">
                    Detecting corners…
                </p>
            )}

            {query.error && (
                <p role="alert">
                    {query.error.message}

                    {" "}

                    <button
                        className="btn-inline"
                        onClick={() => query.refetch()}
                    >
                        Retry
                    </button>
                </p>
            )}

            {query.data?.length === 0 && (
                <p className="muted">
                    No clear turns detected.
                </p>
            )}

            {turns.length > 0 && (
                <div className="turns">
                    <h3>
                        Detected corners · {turns.length}
                    </h3>

                    <p className="muted">
                        Select a turn to inspect the nearest
                        sample to its estimated apex.
                    </p>

                    {turns.map(c => (
                        <button
                            key={c.number}
                            type="button"
                            aria-current={c === active}
                            onClick={() => select(c.index)}
                            onBlur={() => onInspect(null)}
                        >
                            <b>
                                T{c.number} · {c.direction}
                            </b>

                            <span>
                                Entry{" "}
                                {c.entryDistance.toFixed(1)} m
                            </span>

                            <span>
                                Apex ≈{" "}
                                {c.apexDistance.toFixed(1)} m
                            </span>

                            <span>
                                Exit{" "}
                                {c.exitDistance.toFixed(1)} m
                            </span>

                            <span>
                                Min{" "}
                                {c.minimumSpeed.toFixed(1)} km/h
                            </span>
                        </button>
                    ))}
                </div>
            )}
        </section>
    );
}