import {
    useMemo,
    useState,
} from "react";

import {
    buildTrack,
    type Trace,
} from "../lib/trackGeometry";

import { formatSeconds } from "../lib/format";

import "../apex.css";

type Props = {
    trace: Trace;
    reference?: Trace;
};

export default function LapScope({
                                     trace,
                                     reference,
                                 }: Props) {
    const track = useMemo(
        () => buildTrack(trace),
        [trace],
    );

    const [cursor, setCursor] = useState<number>();

    const distance = trace.distance ?? [];
    const speed = trace.speed ?? [];

    const start = reference
        ? distance.findIndex(d => d >= 2700)
        : 0;

    const end = reference
        ? distance.findLastIndex(d => d <= 3250)
        : speed.length - 1;

    if (
        start < 0
        || end <= start
        || speed.length !== distance.length
        || !speed.every(Number.isFinite)
        || !distance.every(Number.isFinite)
    ) {
        return (
            <p>
                Speed trace unavailable.
            </p>
        );
    }

    const count = end - start;

    const focus = reference
        ? distance.findIndex(d => d >= 2883)
        : Math.round(count / 2);

    const i = Math.min(
        end,
        Math.max(start, cursor ?? focus),
    );

    const x = (i - start) / count * 600;

    const refSpeed = reference?.speed;

    const peak = Math.max(
        1,
        ...speed,
        ...(refSpeed ?? []),
    );

    const y = (v: number) =>
        88 - 80 * v / peak;

    const line = (values: number[]) =>
        values
            .slice(start, end + 1)
            .map(
                (v, j) =>
                    `${600 * j / count},${y(v)}`,
            )
            .join(" ");

    const point = track?.points[i];

    const t = trace.lapTime?.[i];

    const r = reference?.lapTime?.[i];

    const delta =
        t != null && r != null
            ? t - r
            : null;

    return (
        <div className="ax-scope">
            {track && point ? (
                <svg
                    className="ax-map"
                    viewBox="0 0 640 360"
                    role="img"
                    aria-label="Lap position"
                >
                    <g
                        fill="none"
                        strokeLinejoin="round"
                        strokeLinecap="round"
                    >
                        <polyline
                            points={track.route}
                            stroke="#050709"
                            strokeWidth="22"
                            transform="translate(0 6)"
                        />

                        <polyline
                            points={track.route}
                            stroke="#464d52"
                            strokeWidth="17"
                        />

                        <polyline
                            points={track.route}
                            stroke="#191e23"
                            strokeWidth="14"
                        />

                        <polyline
                            points={track.route}
                            stroke="#e3e6e5"
                            strokeWidth="4"
                        />

                        {reference ? (
                            <polyline
                                stroke="#ff582f"
                                strokeWidth="7"
                                points={track.points
                                    .slice(start, end + 1)
                                    .map(
                                        p => `${p.x},${p.y}`,
                                    )
                                    .join(" ")}
                            />
                        ) : (
                            track.segments.map(
                                (segment, j) => (
                                    <polyline
                                        key={j}
                                        points={segment.path}
                                        stroke={segment.color}
                                        strokeWidth="5"
                                    />
                                ),
                            )
                        )}
                    </g>

                    <circle
                        cx={point.x}
                        cy={point.y}
                        r="20"
                        fill="#ff582f"
                        opacity=".24"
                    />

                    <circle
                        cx={point.x}
                        cy={point.y}
                        r="8"
                        fill="#ff582f"
                        stroke="white"
                        strokeWidth="3"
                    />
                </svg>
            ) : (
                <p>
                    Position data unavailable.
                    Speed trace below.
                </p>
            )}

            <div className="ax-readout">
                <span>
                    {Math.round(distance[i])} m
                </span>

                <strong>
                    {speed[i].toFixed(1)} km/h
                </strong>

                {delta != null ? (
                    <span
                        style={{
                            color: delta > 0
                                ? "#ff8665"
                                : "#66dca4",
                        }}
                    >
                        Δ {delta > 0 ? "+" : ""}
                        {delta.toFixed(3)} s
                    </span>
                ) : (
                    <span>
                        {formatSeconds(t)}
                    </span>
                )}
            </div>

            <div className="ax-plot">
                <svg
                    viewBox="0 0 600 96"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                >
                    {refSpeed && (
                        <polyline
                            points={line(refSpeed)}
                            stroke="#7ed9ff"
                            strokeDasharray="6 4"
                        />
                    )}

                    <polyline
                        points={line(speed)}
                        stroke="#ff693d"
                    />

                    <path
                        d={`M${x} 0V96`}
                        stroke="white"
                        opacity=".8"
                    />

                    <circle
                        cx={x}
                        cy={y(speed[i])}
                        r="4"
                        fill="white"
                    />
                </svg>

                <input
                    type="range"
                    min={start}
                    max={end}
                    value={i}
                    aria-label="Inspect lap sample"
                    aria-valuetext={
                        `${Math.round(distance[i])} metres, `
                        + `${speed[i].toFixed(1)} km/h`
                    }
                    onChange={event =>
                        setCursor(
                            event.currentTarget.valueAsNumber,
                        )
                    }
                />
            </div>

            <div className="ax-axis">
                <span>
                    {Math.round(distance[start])} m
                </span>

                Drag to inspect

                <span>
                    {Math.round(distance[end])} m
                </span>
            </div>
        </div>
    );
}