import type { components } from "../api/schema";

export type Trace = components["schemas"]["LapTraceDTO"];

export const colors = {
    Power: "#51cf8a",
    Partial: "#ffd166",
    Braking: "#ff626b",
    Coasting: "#9da9bc",
};

export function pedalZone(
    throttle: number,
    brake: number,
): keyof typeof colors {
    if (brake >= 0.1) return "Braking";

    if (throttle >= 0.8) return "Power";

    if (throttle >= 0.05) return "Partial";

    return "Coasting";
}

export function buildTrack(trace: Trace) {
    const {
        posX,
        posZ,
        distance,
        speed,
        throttle,
        brake,
    } = trace;

    if (
        !posX ||
        !posZ ||
        !distance ||
        !speed ||
        !throttle ||
        !brake
    ) {
        return null;
    }

    const n = distance.length;

    const channels = [
        posX,
        posZ,
        speed,
        throttle,
        brake,
        distance,
    ];

    if (
        n < 2 ||
        channels.some(
            a => a.length !== n || !a.every(Number.isFinite)
        )
    ) {
        return null;
    }

    const minX = Math.min(...posX);
    const maxZ = Math.max(...posZ);

    const width = Math.max(...posX) - minX;
    const height = maxZ - Math.min(...posZ);

    if (width === 0 && height === 0) {
        return null;
    }

    // Fit the track inside a 640 × 360 viewBox
    // with 24 units of padding.
    const scale = Math.min(
        592 / width,
        312 / height,
    );

    const left = (640 - width * scale) / 2;
    const top = (360 - height * scale) / 2;

    const points = distance.map((metres, i) => ({
        x: left + (posX[i] - minX) * scale,

        y: top + (maxZ - posZ[i]) * scale,

        metres,

        speed: speed[i],

        throttle: throttle[i],

        brake: brake[i],

        zone: pedalZone(throttle[i], brake[i]),
    }));

    const coords = points.map(
        p => `${p.x.toFixed(2)},${p.y.toFixed(2)}`
    );

    const segments: {
        color: string;
        path: string;
    }[] = [];

    let start = 0;

    for (let i = 1; i < n; i++) {
        if (
            i === n - 1 ||
            points[i].zone !== points[start].zone
        ) {
            segments.push({
                color: colors[points[start].zone],

                path: coords
                    .slice(start, i + 1)
                    .join(" "),
            });

            start = i;
        }
    }

    return {
        points,
        segments,
        route: coords.join(" "),
    };
}