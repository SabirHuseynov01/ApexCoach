import { useQuery } from "@tanstack/react-query";

import {
    cornerComparisonQuery,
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

    return (
        <section className="chart-card corner-compare">

            <h2>
                Corner comparison
            </h2>

            <p className="muted">
                Reference → target. Select a turn
                to highlight it on the charts.
                A dash means the measurement is unavailable.
            </p>

            <div className="corner-scroll">

                <table aria-label="Corner comparison">

                    <thead>
                    <tr>
                        <th>Turn</th>

                        <th>Brake ≥10%</th>

                        <th>Min speed</th>

                        <th>Throttle ≥80%</th>
                    </tr>
                    </thead>

                    <tbody>

                    {rows.map(({
                                   reference: a,
                                   target: b,
                                   brakeDelta,
                                   minimumSpeedDelta,
                                   throttleDelta,
                               }) => {

                        const turn =
                            b?.corner ?? a!.corner;

                        const range = {

                            start: Math.min(
                                turn.entryDistance,

                                a?.brakeAt
                                ?? Infinity,

                                b?.brakeAt
                                ?? Infinity,

                                a?.corner.entryDistance
                                ?? Infinity,
                            ),

                            end: Math.max(
                                turn.exitDistance,

                                a?.throttleAt
                                ?? -Infinity,

                                b?.throttleAt
                                ?? -Infinity,

                                a?.corner.exitDistance
                                ?? -Infinity,
                            ),
                        };

                        const active =
                            selected?.start === range.start
                            && selected.end === range.end;

                        const label = (n?: number) =>
                            n == null
                                ? "—"
                                : `T${n}`;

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
                                            ? turn.direction
                                            : "Unmatched"}
                                    </small>

                                </th>

                                <Metric
                                    a={a?.brakeAt}
                                    b={b?.brakeAt}
                                    delta={brakeDelta}
                                />

                                <Metric
                                    a={a?.corner.minimumSpeed}
                                    b={b?.corner.minimumSpeed}
                                    delta={minimumSpeedDelta}
                                    speed
                                />

                                <Metric
                                    a={a?.throttleAt}
                                    b={b?.throttleAt}
                                    delta={throttleDelta}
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