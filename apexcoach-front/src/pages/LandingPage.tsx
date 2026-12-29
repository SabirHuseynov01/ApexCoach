import {
    useEffect,
    useRef,
    useState,
} from "react";

import { Link } from "react-router-dom";

import { useAuth } from "../auth/auth-context";

const channels = [
    [
        "Brake",

        "Compare where you first pressed the pedal and where you released it.",

        "M0 98H90L100 8L138 18L189 98H400",

        "M0 98H107L119 6L137 12L205 98H400",
    ],

    [
        "Speed",

        "Follow both laps through the same corner to see where the speed gap opens.",

        "M0 12H92C145 12 152 92 205 92S310 28 400 21",

        "M0 12H105C157 12 159 79 205 79S310 20 400 13",
    ],

    [
        "Throttle",

        "See which lap reached full throttle first on exit.",

        "M0 8H80L94 96H219L243 61L256 73L304 8H400",

        "M0 8H96L105 96H200L235 55L269 8H400",
    ],
];

export default function LandingPage() {
    const { user } = useAuth();

    const root =
        useRef<HTMLElement>(null);

    const [index, setIndex] =
        useState(0);

    const [replay, setReplay] =
        useState(0);

    const [
        name,
        description,
        lap,
        reference,
    ] = channels[index];

    useEffect(() => {
        if (!("IntersectionObserver" in window)) {
            return;
        }

        const observer =
            new IntersectionObserver(entries => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) {
                        continue;
                    }

                    entry.target.classList.add(
                        "ac-in",
                    );

                    observer.unobserve(
                        entry.target,
                    );
                }
            });

        root.current
            ?.querySelectorAll(".ac-row")
            .forEach(element =>
                observer.observe(element),
            );

        return () => observer.disconnect();
    }, []);

    return (
        <main
            className="ac-home"
            ref={root}
        >
            <section className="ac-hero">
                <img
                    src="/images/web-hero.png"
                    alt=""
                    fetchPriority="high"
                />

                <div>
                    <h1>
                        Find your
                        <br />
                        next tenth.
                    </h1>

                    <p>
                        Compare two laps and see
                        where you lost time.

                        <br />

                        Pro-grade sim racing telemetry
                        and data analysis.
                    </p>

                    <div className="ac-links">
                        <Link
                            className="ac-cta"
                            to={
                                user
                                    ? "/sessions"
                                    : "/register"
                            }
                        >
                            Explore analysis →
                        </Link>

                        <a
                            className="ac-ghost"
                            href="#telemetry"
                            onClick={() =>
                                setReplay(
                                    value => value + 1,
                                )
                            }
                        >
                            Watch demo
                        </a>
                    </div>
                </div>
            </section>

            <section
                className="ac-row"
                id="how"
            >
                <h2>
                    How it works
                </h2>

                <ol>
                    <li>
                        Upload a CSV with two or
                        more timed laps.
                    </li>

                    <li>
                        Choose a lap and set
                        your reference.
                    </li>

                    <li>
                        Review the time lost
                        at each corner.
                    </li>
                </ol>
            </section>

            <section
                className="ac-row"
                id="telemetry"
            >
                <div>
                    <h2>
                        Compare your inputs
                    </h2>

                    <p aria-live="polite">
                        {description}
                    </p>

                    <div className="ac-links">
                        {channels.map(
                            ([label], i) => (
                                <button
                                    key={label}
                                    type="button"
                                    aria-pressed={
                                        i === index
                                    }
                                    className="ac-ghost"
                                    onClick={() =>
                                        setIndex(i)
                                    }
                                >
                                    {label}
                                </button>
                            ),
                        )}
                    </div>
                </div>

                <figure>
                    <figcaption>
                        {name} · Example traces
                    </figcaption>

                    <svg
                        key={name + replay}
                        viewBox="0 0 400 105"
                        fill="none"
                        strokeWidth="2"
                        aria-hidden="true"
                    >
                        <path
                            d={reference}
                            stroke="#74d7ff"
                            strokeDasharray="5 4"
                        />

                        <path
                            d={lap}
                            stroke="#ff612f"
                        />
                    </svg>

                    <span>
                        ━ Your lap
                    </span>

                    {" "}

                    <span>
                        ┄ Reference
                    </span>
                </figure>
            </section>
        </main>
    );
}