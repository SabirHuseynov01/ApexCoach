import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../auth/auth-context";

const FEATURES = [
    {
        title: "Upload and lap detection",
        text: "Drop a telemetry CSV and ApexCoach splits it into laps with sector times and validity checks.",
    },
    {
        title: "Telemetry you can read",
        text: "Speed, throttle, brake, steering and gear traces for every lap, zoomable and side by side.",
    },
    {
        title: "Braking, throttle and steering analysis",
        text: "Rule-based checks look at how you brake, apply the throttle, steer and how consistent your laps are.",
    },
    {
        title: "Plain-language coaching",
        text: "Short, concrete advice about your own driving instead of walls of numbers.",
    },
];

const STEPS = [
    { title: "Upload a lap", text: "Export your session as a CSV and upload it. No game connection is needed." },
    { title: "See where time goes", text: "Compare laps and sectors, then open the traces to see every input." },
    { title: "Get coaching", text: "Read practical tips on braking points, throttle application and consistency." },
];

const ROADMAP = [
    {
        stage: "Now",
        items: ["CSV telemetry upload", "Lap and sector breakdown", "Telemetry charts", "Rule-based coaching"],
    },
    {
        stage: "Next",
        items: ["F1 25 telemetry", "iRacing, ACC, Le Mans Ultimate, Automobilista 2", "Lap comparison"],
    },
    {
        stage: "Later",
        items: ["Live telemetry", "AI chat assistant", "Voice race engineer"],
    },
];

export default function LandingPage() {
    const { user } = useAuth();
    const { hash } = useLocation();

    useEffect(() => {
        if (!hash) {
            return;
        }
        document.getElementById(hash.slice(1))?.scrollIntoView?.({ behavior: "smooth" });
    }, [hash]);

    const actions = user ? (
        <>
            <Link to="/sessions" className="btn btn-primary btn-lg">Go to my sessions</Link>
            <Link to="/upload" className="btn btn-ghost btn-lg">Upload telemetry</Link>
        </>
    ) : (
        <>
            <Link to="/register" className="btn btn-primary btn-lg">Get started</Link>
            <Link to="/login" className="btn btn-ghost btn-lg">Sign in</Link>
        </>
    );

    return (
        <main>
            <section className="hero">
                <div className="container hero-inner">
                    <span className="hero-badge">Sim racing telemetry coach · MVP in development</span>
                    <h1>Turn your telemetry into faster laps</h1>
                    <p className="hero-lead">
                        Upload a lap, see exactly where you brake, lift and turn, and get plain-language coaching
                        built from your own data.
                    </p>
                    <div className="hero-actions">{actions}</div>
                    <p className="hero-note">CSV upload works today. Game integrations are on the roadmap.</p>

                    <svg className="hero-trace" viewBox="0 0 600 140" aria-hidden="true">
                        <path
                            d="M0 100 C 40 100, 60 25, 110 25 S 170 110, 220 110 S 280 35, 330 35 S 390 120, 440 120 S 520 45, 600 55"
                            fill="none"
                            stroke="#4dabf7"
                            strokeWidth="2.5"
                        />
                        <path
                            d="M0 125 L 90 125 L 100 70 L 140 70 L 150 125 L 300 125 L 310 80 L 350 80 L 360 125 L 600 125"
                            fill="none"
                            stroke="#ff6b6b"
                            strokeWidth="2.5"
                        />
                    </svg>
                </div>
            </section>

            <section id="features" className="section">
                <div className="container">
                    <h2>What ApexCoach does</h2>
                    <p className="section-lead">From raw telemetry to something you can act on in your next stint.</p>
                    <div className="grid">
                        {FEATURES.map((feature) => (
                            <article key={feature.title} className="feature">
                                <h3>{feature.title}</h3>
                                <p>{feature.text}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            <section id="how-it-works" className="section section-alt">
                <div className="container">
                    <h2>How it works</h2>
                    <div className="grid">
                        {STEPS.map((step, index) => (
                            <article key={step.title} className="feature">
                                <span className="step-number">{index + 1}</span>
                                <h3>{step.title}</h3>
                                <p>{step.text}</p>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            <section id="roadmap" className="section">
                <div className="container">
                    <h2>Roadmap</h2>
                    <p className="section-lead">Built step by step, starting with analysis that works without a game running.</p>
                    <div className="grid">
                        {ROADMAP.map((column) => (
                            <article key={column.stage} className="feature">
                                <h3>{column.stage}</h3>
                                <ul className="road-list">
                                    {column.items.map((item) => (
                                        <li key={item}>{item}</li>
                                    ))}
                                </ul>
                            </article>
                        ))}
                    </div>
                </div>
            </section>

            <section className="section">
                <div className="container">
                    <div className="cta-banner">
                        <h2>Ready to find your lost tenths?</h2>
                        <div className="hero-actions">{actions}</div>
                    </div>
                </div>
            </section>
        </main>
    );
}