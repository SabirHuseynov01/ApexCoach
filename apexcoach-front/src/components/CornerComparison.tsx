import { useQuery } from "@tanstack/react-query";

import {
    cornerComparisonQuery,
    type Row,
} from "../api/corners";

import type {
    DistanceRange,
} from "./TraceChart";

import "../corner-comparison.css";

type Props = {
    refId: string;
    targetId: string;
    selected: DistanceRange | null;

    onSelect: (
        range: DistanceRange | null
    ) => void;
};

type Value = number | null | undefined;

function Metric({
                    a,
                    b,
                    delta,
                    speed = false,
                }: {
    a: Value;
    b: Value;
    delta: Value;
    speed?: boolean;
}) {

    const format = (n: Value) =>
        n == null
            ? "—"
            : n.toFixed(1);

    const unit = speed
        ? "km/h"
        : "m";

    let label = "—";

    if (delta != null) {

        const n = Number(
            delta.toFixed(1)
        );

        if (n === 0) {

            label = `0 ${unit}`;

        } else if (speed) {

            label =
                `${n > 0 ? "+" : ""}${n} km/h`;

        } else {

            label =
                `${Math.abs(n)} m ${
                    n < 0
                        ? "earlier"
                        : "later"
                }`;
        }
    }

    return (
        <td>

            <strong>
                {label}
            </strong>

            <small>
                {format(a)} → {format(b)} {unit}
            </small>

        </td>
    );
}

function zoneRange({
                       reference: a,
                       target: b,
                       timing,
                   }: Row): DistanceRange {

    if (timing) {

        return {
            start: timing.startDistance,
            end: timing.endDistance,
        };
    }

    const turn =
        b?.corner ?? a!.corner;

    return {

        start: Math.min(
            turn.entryDistance,

            a?.corner.entryDistance
            ?? Infinity,

            a?.brakeAt
            ?? Infinity,

            b?.brakeAt
            ?? Infinity,
        ),

        end: Math.max(
            turn.exitDistance,

            a?.corner.exitDistance
            ?? -Infinity,

            a?.throttleAt
            ?? -Infinity,

            b?.throttleAt
            ?? -Infinity,
        ),
    };
}

function TimeDelta({
                       seconds,
                   }: {
    seconds?: number;
}) {

    if (seconds == null) {

        return (
            <strong>—</strong>
        );
    }

    const ms = Math.round(
        Math.abs(seconds) * 1000
    );

    if (!ms) {

        return (
            <strong>0.000 s</strong>
        );
    }

    const lost = seconds > 0;

    return (
        <strong
            className={
                lost
                    ? "time-lost"
                    : "time-gained"
            }
        >
            {lost ? "+" : "−"}
            {(ms / 1000).toFixed(3)} s
        </strong>
    );
}

const label = (n?: number) =>
    n == null ? "—" : `T${n}`;

export default function CornerComparison({
                                             refId,
                                             targetId,
                                             selected,
                                             onSelect,
                                         }: Props) {

    const query = useQuery(
        cornerComparisonQuery(
            refId,
            targetId,
        )
    );

    if (query.isLoading) {

        return (
            <p className="muted">
                Matching corners…
            </p>
        );
    }

    if (query.error) {

        return (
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
        );
    }

    const rows = query.data ?? [];

    if (!rows.length) {

        return (
            <p className="muted">
                No corners detected in either lap.
            </p>
        );
    }

    const timed = rows.flatMap(
        r => r.timing && r.target
            ? [
                {
                    n: r.target.corner.number,
                    loss: r.timing.lossSeconds,
                },
            ]
            : []
    );

    const net = timed.reduce(
        (sum, r) => sum + r.loss,
        0,
    );

    const worst = timed
        .filter(r => r.loss >= 0.0005)
        .sort((a, b) => b.loss - a.loss)[0];

    return (
        <section className="chart-card corner-compare">

            <h2>
                Corner comparison
            </h2>

            <div className="zone-summary">

                <div>

                    <small>
                        Timed zones
                    </small>

                    <strong>
                        {timed.length} / {rows.length}
                    </strong>

                </div>

                <div>

                    <small>
                        Net in zones
                    </small>

                    <TimeDelta
                        seconds={
                            timed.length
                                ? net
                                : undefined
                        }
                    />

                </div>

                <div>

                    <small>
                        Largest loss
                    </small>

                    {worst && (
                        <span>
                            T{worst.n} ·{" "}
                        </span>
                    )}

                    <TimeDelta
                        seconds={worst?.loss}
                    />

                </div>

            </div>

            <p className="muted">
                Reference → target. + lost, − gained.
                Select a turn to highlight its range.
                Only timed zones count toward the net.
                A dash means unavailable.
            </p>

            <div className="corner-scroll">

                <table aria-label="Corner comparison">

                    <thead>
                    <tr>

                        <th>Turn</th>

                        <th>Time Δ</th>

                        <th>Brake ≥10%</th>

                        <th>Min speed</th>

                        <th>Throttle ≥80%</th>

                    </tr>
                    </thead>

                    <tbody>

                    {rows.map(row => {

                        const {
                            reference: a,
                            target: b,
                            timing,
                        } = row;

                        const range =
                            zoneRange(row);

                        const active =
                            selected?.start === range.start
                            && selected.end === range.end;

                        const pair =
                            `${label(a?.corner.number)} → ${
                                label(b?.corner.number)
                            }`;

                        return (
                            <tr
                                key={pair}
                                className={
                                    active
                                        ? "picked"
                                        : ""
                                }
                            >

                                <th scope="row">

                                    <button
                                        type="button"

                                        aria-pressed={active}

                                        onClick={() =>
                                            onSelect(
                                                active
                                                    ? null
                                                    : range
                                            )
                                        }
                                    >
                                        {pair}
                                    </button>

                                    <small>
                                        {a && b
                                            ? b.corner.direction
                                            : "Unmatched"}
                                    </small>

                                </th>

                                <td>

                                    <TimeDelta
                                        seconds={
                                            timing?.lossSeconds
                                        }
                                    />

                                    {timing && (
                                        <>

                                            <small>
                                                {timing.referenceSeconds.toFixed(3)}
                                                {" → "}
                                                {timing.targetSeconds.toFixed(3)}
                                                {" s"}
                                            </small>

                                            <small>
                                                {range.start.toFixed(1)}
                                                –
                                                {range.end.toFixed(1)}
                                                {" m"}
                                            </small>

                                        </>
                                    )}

                                </td>

                                <Metric
                                    a={a?.brakeAt}
                                    b={b?.brakeAt}
                                    delta={row.brakeDelta}
                                />

                                <Metric
                                    a={a?.corner.minimumSpeed}
                                    b={b?.corner.minimumSpeed}
                                    delta={row.minimumSpeedDelta}
                                    speed
                                />

                                <Metric
                                    a={a?.throttleAt}
                                    b={b?.throttleAt}
                                    delta={row.throttleDelta}
                                />

                            </tr>
                        );
                    })}

                    </tbody>

                </table>

            </div>

        </section>
    );
}