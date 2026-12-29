import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";

type Trace = [metres: number, value: number][];
type Channel = {
    name: string;
    unit: string;
    min: number;
    max: number;
    point: number;
    insight: string;
    detail: string;
    lap: Trace;
    reference: Trace;
};

// Illustrative traces. Both the chart and the readouts use these same samples.
const lengthM = 300;
const channels: Channel[] = [
    {
        name: "Brake", unit: "%", min: 0, max: 100, point: 60,
        insight: "12 m earlier",
        detail: "Lap 04 starts braking at 48 m. The reference stays off the brake until 60 m.",
        lap: [[0,0],[48,0],[54,36],[60,82],[66,98],[78,94],[88,85],[102,59],[124,28],[139,13],[155,0],[300,0]],
        reference: [[0,0],[60,0],[67,51],[73,95],[83,98],[92,91],[105,72],[118,41],[136,16],[148,0],[300,0]],
    },
    {
        name: "Speed", unit: " km/h", min: 80, max: 220, point: 162,
        insight: "8 km/h slower",
        detail: "At 162 m, Lap 04 drops to 104 km/h. The reference holds 112 km/h at the same point.",
        lap: [[0,195],[25,201],[48,205],[58,203],[72,193],[90,168],[112,138],[130,117],[147,107],[162,104],[178,106],[199,115],[226,134],[265,161],[300,180]],
        reference: [[0,194],[25,201],[48,205],[60,207],[71,204],[90,183],[111,151],[130,129],[145,117],[162,112],[179,116],[196,126],[225,147],[265,171],[300,189]],
    },
    {
        name: "Throttle", unit: "%", min: 0, max: 100, point: 216,
        insight: "18 m later",
        detail: "The reference reaches full throttle at 216 m. Lap 04 lifts briefly and gets back to full power at 234 m.",
        lap: [[0,100],[37,100],[42,82],[48,0],[160,0],[170,15],[185,33],[193,30],[200,21],[208,37],[216,62],[227,89],[234,100],[300,100]],
        reference: [[0,100],[47,100],[53,79],[60,0],[152,0],[165,19],[180,39],[197,61],[208,87],[216,100],[300,100]],
    },
];

function sample(trace: Trace, distance: number) {
    for (let i = 1; i < trace.length; i++) {
        const [end, b] = trace[i];
        if (distance > end) continue;
        const [start, a] = trace[i - 1];
        return a + (b - a) * (distance - start) / (end - start);
    }
    return trace[trace.length - 1][1];
}

function TracePlot({ channel }: { channel: Channel }) {
    const { min, max, name, unit, lap, reference, point } = channel;
    const [distance, setDistance] = useState(point);
    const plot = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const node = plot.current;
        if (!node || !window.IntersectionObserver) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            node.classList.add("ac-draw");
            observer.disconnect();
        });
        observer.observe(node);
        return () => observer.disconnect();
    }, []);

    const y = (value: number) => 94 - 88 * (value - min) / (max - min);
    const points = (trace: Trace) => trace.map(([m, v]) => m + "," + y(v)).join(" ");
    const a = sample(lap, distance);
    const b = sample(reference, distance);
    const format = (v: number) => Math.round(v) + unit;

    return (
        <figure className="ac-scope">
            <figcaption>
                <span>{name} · Example laps</span>
                <strong>{distance} m</strong>
            </figcaption>
            <div className="ac-readings">
                <span>Lap 04 <b>{format(a)}</b></span>
                <span>Reference <b>{format(b)}</b></span>
            </div>
            <div className="ac-plot" ref={plot}>
                <svg viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true">
                    <polyline points={points(reference)} stroke="var(--ref)" strokeDasharray="6 5" />
                    <polyline points={points(lap)} stroke="var(--lap)" />
                </svg>
                <div className="ac-cursor" style={{ left: (distance / lengthM * 100) + "%" }}>
                    <i style={{ top: y(b) + "%" }} />
                    <i style={{ top: y(a) + "%" }} />
                </div>
                <input type="range" min={0} max={lengthM} value={distance}
                       aria-label={name + " comparison by distance"}
                       aria-valuetext={distance + " metres, Lap 04 " + format(a) + ", reference " + format(b)}
                       onFocus={() => plot.current?.classList.add("ac-inspecting")}
                       onChange={event => setDistance(event.currentTarget.valueAsNumber)} />
            </div>
            <div className="ac-scale" aria-hidden="true">
                <span>0 m</span><span>100 m</span><span>200 m</span><span>300 m</span>
            </div>
            <div className="ac-scrub">
                <span>Drag or use the arrow keys</span>
                <button type="button" onClick={() => setDistance(point)}>Reset</button>
            </div>
        </figure>
    );
}

export default function TelemetryDemo({ destination }: { destination: string }) {
    const [channel, setChannel] = useState(channels[0]);

    return (
        <>
            <div className="ac-story">
                <h2 id="demo-title">Compare your inputs</h2>
                <div className="ac-channels" role="group" aria-label="Telemetry channel">
                    {channels.map(item => (
                        <button key={item.name} type="button" aria-pressed={item === channel}
                                onClick={() => setChannel(item)}>
                            {item.name}
                        </button>
                    ))}
                </div>
                <div className="ac-insights" aria-live="polite" aria-atomic="true">
                    {channels.map(item => (
                        <div key={item.name} aria-hidden={channel !== item}>
                            <h3>{item.insight}</h3>
                            <p>{item.detail}</p>
                        </div>
                    ))}
                </div>
                <Link to={destination}>Compare my laps →</Link>
            </div>
            <div className="ac-display">
                <TracePlot key={channel.name} channel={channel} />
            </div>
        </>
    );
}
