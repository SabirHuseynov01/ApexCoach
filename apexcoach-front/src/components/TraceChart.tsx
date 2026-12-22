import { useEffect, useRef } from "react";
import uPlot from "uplot";
import "uplot/dist/uPlot.min.css";

export interface ChartSeries {
    label: string;
    color: string;
    values: number[];
    stepped?: boolean;
}

/** A stretch of the lap in metres, used to highlight a coaching finding on the charts. */
export interface DistanceRange {
    start: number;
    end: number;
}

interface TraceChartProps {
    title: string;
    x: number[];
    series: ChartSeries[];
    syncKey: string;
    height?: number;
    yMin?: number;
    highlight?: DistanceRange | null;
}

const AXIS_STYLE = {
    stroke: "#9aa0ab",
    grid: { stroke: "#262a33", width: 1 },
    ticks: { stroke: "#262a33", width: 1 },
};

export default function TraceChart({
                                       title,
                                       x,
                                       series,
                                       syncKey,
                                       height = 200,
                                       yMin,
                                       highlight = null,
                                   }: TraceChartProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const plotRef = useRef<uPlot | null>(null);
    const highlightRef = useRef<DistanceRange | null>(highlight);

    // Changing the highlight only repaints the chart; it never rebuilds it.
    useEffect(() => {
        highlightRef.current = highlight;
        plotRef.current?.redraw(false, false);
    }, [highlight]);

    useEffect(() => {
        const container = containerRef.current;

        if (!container) {
            return;
        }

        const options: uPlot.Options = {
            width: container.clientWidth || 600,
            height,
            cursor: {
                // Same key on every chart: shared crosshair and shared x zoom.
                sync: { key: syncKey, scales: ["x", null] },
                drag: { x: true, y: false, setScale: true },
            },
            scales: {
                x: { time: false },
                y: yMin === undefined
                    ? {}
                    : { range: (_u, _min, max) => [yMin, Math.max(max, yMin + 1)] },
            },
            axes: [
                { ...AXIS_STYLE, label: "Distance (m)" },
                { ...AXIS_STYLE },
            ],
            series: [
                { label: "Distance (m)" },
                ...series.map((item): uPlot.Series => ({
                    label: item.label,
                    stroke: item.color,
                    width: 1.5,
                    points: { show: false },
                    paths: item.stepped ? uPlot.paths.stepped?.({ align: 1 }) : undefined,
                })),
            ],
            hooks: {
                draw: [
                    (u) => {
                        const range = highlightRef.current;

                        if (!range) {
                            return;
                        }

                        const { ctx, bbox } = u;
                        const x1 = u.valToPos(range.start, "x", true);
                        const x2 = u.valToPos(range.end, "x", true);

                        ctx.save();
                        ctx.beginPath();
                        ctx.rect(bbox.left, bbox.top, bbox.width, bbox.height);
                        ctx.clip();
                        ctx.fillStyle = "rgba(225, 6, 0, 0.18)";
                        ctx.fillRect(Math.min(x1, x2), bbox.top, Math.max(Math.abs(x2 - x1), 3), bbox.height);
                        ctx.restore();
                    },
                ],
            },
        };

        const data: uPlot.AlignedData = [x, ...series.map((item) => item.values)];
        const plot = new uPlot(options, data, container);
        plotRef.current = plot;

        const observer = new ResizeObserver(() => {
            plot.setSize({ width: container.clientWidth, height });
        });
        observer.observe(container);

        return () => {
            observer.disconnect();
            plot.destroy();
            plotRef.current = null;
        };
    }, [x, series, syncKey, height, yMin]);

    return (
        <section className="chart-card">
            <h2>{title}</h2>
            <div ref={containerRef} className="chart" />
        </section>
    );
}