import { queryOptions } from "@tanstack/react-query";

import {
    API_URL,
    getAccessToken,
    notifyUnauthorized,
} from "./client";

import { getErrorMessage } from "./errors";

export type Corner = {
    number: number;
    direction: "LEFT" | "RIGHT";
    entryDistance: number;
    apexDistance: number;
    exitDistance: number;
    minimumSpeed: number;
};

type Reading = {
    corner: Corner;
    brakeAt: number | null;
    throttleAt: number | null;
};

type ZoneTiming = {
    startDistance: number;
    endDistance: number;
    referenceSeconds: number;
    targetSeconds: number;
    lossSeconds: number;
};

export type Row = {
    timing?: ZoneTiming | null;
    reference: Reading | null;
    target: Reading | null;
    brakeDelta: number | null;
    minimumSpeedDelta: number | null;
    throttleDelta: number | null;
};

function isCorner(
    c: Partial<Corner> | null,
): c is Corner {

    return c != null

        && Number.isInteger(c.number)

        && (
            c.direction === "LEFT"
            || c.direction === "RIGHT"
        )

        && [
            c.entryDistance,
            c.apexDistance,
            c.exitDistance,
            c.minimumSpeed,
        ].every(Number.isFinite);
}

const measurement = (x: unknown) =>
    x === null || Number.isFinite(x);

function validReading(
    r: Reading | null,
) {

    return r === null
        || (
            r != null
            && isCorner(r.corner)
            && measurement(r.brakeAt)
            && measurement(r.throttleAt)
        );
}

function validTiming(
    t: ZoneTiming | null | undefined,
) {

    return t == null || (

        [
            t.startDistance,
            t.endDistance,
            t.referenceSeconds,
            t.targetSeconds,
            t.lossSeconds,
        ].every(Number.isFinite)

        && t.endDistance > t.startDistance

        && t.referenceSeconds > 0

        && t.targetSeconds > 0
    );
}

function isRow(
    r: Row | null,
): r is Row {

    return r != null

        && (
            r.reference != null
            || r.target != null
        )

        && validTiming(r.timing)

        && (
            r.timing == null
            || (
                r.reference != null
                && r.target != null
            )
        )

        && validReading(r.reference)

        && validReading(r.target)

        && [
            r.brakeDelta,
            r.minimumSpeedDelta,
            r.throttleDelta,
        ].every(measurement);
}

async function load(
    path: string,
    signal: AbortSignal,
): Promise<unknown> {

    const token = getAccessToken();

    const res = await fetch(
        `${API_URL}/api/v1/analysis/laps/${path}`,
        {
            signal,

            headers: token
                ? {
                    Authorization: `Bearer ${token}`,
                }
                : {},
        },
    );

    if (
        res.status === 401
        && token
        && token === getAccessToken()
    ) {
        notifyUnauthorized();
    }

    const body: unknown = await res
        .json()
        .catch(() => null);

    if (!res.ok) {
        throw new Error(
            getErrorMessage(
                body,
                "Could not load corners.",
            )
        );
    }

    return body;
}

export function cornersQuery(lapId?: string) {

    return queryOptions({

        queryKey: ["corners", lapId],

        enabled: Boolean(lapId),

        staleTime: 300_000,

        retry: false,

        queryFn: async ({
                            signal,
                        }): Promise<Corner[]> => {

            if (!lapId) {
                return [];
            }

            const data = await load(
                `${encodeURIComponent(lapId)}/corners`,
                signal,
            );

            if (
                !Array.isArray(data)
                || !data.every(isCorner)
            ) {
                throw new Error(
                    "Invalid corner data."
                );
            }

            return data;
        },
    });
}

export function cornerComparisonQuery(
    ref: string,
    target: string,
) {

    return queryOptions({

        queryKey: [
            "corner-comparison",
            ref,
            target,
        ],

        enabled: Boolean(
            ref
            && target
            && ref !== target
        ),

        staleTime: 300_000,

        retry: false,

        queryFn: async ({
                            signal,
                        }): Promise<Row[]> => {

            const path =
                `${encodeURIComponent(ref)}/corners/compare/${
                    encodeURIComponent(target)
                }`;

            const rows = await load(
                path,
                signal,
            );

            if (
                !Array.isArray(rows)
                || !rows.every(isRow)
            ) {
                throw new Error(
                    "Invalid corner comparison."
                );
            }

            return rows;
        },
    });
}