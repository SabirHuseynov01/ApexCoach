import { useQuery } from "@tanstack/react-query";

import { Link } from "react-router-dom";

import { useAuth } from "../auth/auth-context";

import LapScope from "../components/LapScope";

import sample from "../assets/sahil.csv?url";

async function loadDemo() {
    const response = await fetch(sample);

    if (!response.ok) {
        throw new Error(
            "Sample unavailable.",
        );
    }

    const rows = (await response.text())
        .trim()
        .split(/\r?\n/)
        .slice(1)
        .map(row =>
            row.split(",").map(Number),
        );

    function lap(n: number) {
        const data = rows.filter(
            row => row[1] === n,
        );

        const col = (k: number) =>
            data.map(row => row[k]);

        return {
            lapTime: col(2),
            distance: col(3),
            speed: col(4),
            throttle: col(7),
            brake: col(8),
            posX: col(14),
            posZ: col(16),
        };
    }

    const ref = lap(1);

    const target = lap(4);

    if (
        !ref.distance.length
        || ref.distance.length !== target.distance.length
        || ref.distance.some(
            (d, i) => d !== target.distance[i],
        )
    ) {
        throw new Error(
            "Expected the original Sahil Ring demo.",
        );
    }

    return {
        ref,
        target,
    };
}

export default function LandingPage() {
    const { user } = useAuth();

    const demo = useQuery({
        queryKey: [
            "sahil",
            sample,
        ],

        queryFn: loadDemo,

        networkMode: "always",

        staleTime: Infinity,

        retry: false,
    });

    return (
        <main className="ax-web">
            <div className="ax-width ax-hero">
                <div>
                    <div className="ax-label">
                        Sim racing &nbsp; / &nbsp; Lap analysis
                    </div>

                    <h1>
                        Find your
                        <br />

                        <em>
                            next tenth.
                        </em>
                    </h1>

                    <p>
                        Compare two laps corner by corner.
                        See where you braked, how much speed
                        you carried and what it cost on exit.
                    </p>

                    <div className="ax-actions">
                        <Link
                            className="ax-action"
                            to={
                                user
                                    ? "/sessions"
                                    : "/register"
                            }
                        >
                            {user
                                ? "Open sessions"
                                : "Create account"
                            }
                            {" ↗"}
                        </Link>

                        <a
                            href={sample}
                            download="Sahil-Ring-5-laps.csv"
                        >
                            Sample CSV ↓
                        </a>
                    </div>
                </div>

                <section
                    className="ax-demo"
                    aria-label="Sahil Ring demo"
                >
                    <div className="ax-pair">
                        <b>
                            Sahil Ring
                        </b>

                        <span className="ax-label">
                            Demo / T08
                        </span>
                    </div>

                    {demo.data ? (
                        <LapScope
                            trace={demo.data.target}
                            reference={demo.data.ref}
                        />
                    ) : demo.isError ? (
                        <button
                            className="ax-action"
                            onClick={() => void demo.refetch()}
                        >
                            Reload demo
                        </button>
                    ) : (
                        <p>
                            Loading telemetry…
                        </p>
                    )}

                    <div className="ax-pair ax-legend">
                        <span>
                            ━━ Lap 04
                        </span>

                        <span>
                            ┄┄ Lap 01 · Reference
                        </span>
                    </div>
                </section>
            </div>

            <section className="ax-width ax-story">
                <div className="ax-label">
                    Turn 08 / Sahil Ring
                </div>

                <h2>
                    17 km/h slower through the turn.
                </h2>

                <p>
                    Lap 4 dropped to 124.7 km/h.
                    Lap 1 held 141.7 km/h.
                    Drag the graph past 2,883 m to see
                    the gap grow on exit.
                </p>

                <Link to="/upload">
                    Compare your own laps →
                </Link>
            </section>
        </main>
    );
}