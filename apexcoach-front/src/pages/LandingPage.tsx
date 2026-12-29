import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/auth-context";
import TelemetryDemo from "./TelemetryDemo";
import "./landing-motion.css";

const steps = [
    ["Import a session", "Upload a CSV with at least two timed laps."],
    ["Pick a reference", "Choose the lap you want to improve and a faster lap to compare it with."],
    ["Review the corner", "Follow the traces from braking to exit and pick one change for your next run."],
];

export default function LandingPage() {
    const { user } = useAuth();
    const root = useRef<HTMLElement>(null);
    const [replay, setReplay] = useState(0);
    const destination = user ? "/sessions" : "/register";

    useEffect(() => {
        const page = root.current;
        if (!page) return;

        // The router can mount the target after the browser processes the hash.
        const hash = window.location.hash;
        if (hash === "#how" || hash === "#telemetry") {
            page.querySelector(hash)?.scrollIntoView({ behavior: "instant" });
        }

        if (!window.IntersectionObserver) return;
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                if (!entry.isIntersecting) continue;
                entry.target.classList.add("ac-entered");
                observer.unobserve(entry.target);
            }
        }, { rootMargin: "0px 0px -32px" });

        page.querySelectorAll("[data-reveal]").forEach(node => observer.observe(node));
        return () => observer.disconnect();
    }, []);

    return (
        <main className="ac-home ac-motion" ref={root}>
            <section className="ac-hero">
                <img src="/images/web-hero.png" alt="" fetchPriority="high" />
                <div>
                    <h1>
                        <span>Find your</span>{" "}
                        <span>next tenth.</span>
                    </h1>
                    <p>
                        Compare two laps and see where you lost time.
                        <br />
                        Pro-grade sim racing telemetry and data analysis.
                    </p>
                    <div className="ac-links">
                        <Link className="ac-cta" to={destination}>Explore analysis →</Link>
                        <a className="ac-ghost" href="#telemetry"
                           onClick={() => setReplay(value => value + 1)}>
                            <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true">
                                <path d="M3 1.5v13L14 8z" fill="currentColor" />
                            </svg>
                            Watch demo
                        </a>
                    </div>
                </div>
            </section>

            <section className="ac-process" id="how" aria-labelledby="how-title" data-reveal="">
                <h2 id="how-title">How it works</h2>
                <ol>
                    {steps.map(([title, text], index) => (
                        <li key={title}>
                            <span aria-hidden="true">0{index + 1}</span>
                            <h3>{title}</h3>
                            <p>{text}</p>
                        </li>
                    ))}
                </ol>
            </section>

            <section className="ac-demo" id="telemetry" aria-labelledby="demo-title" data-reveal="">
                <TelemetryDemo key={replay} destination={destination} />
            </section>
        </main>
    );
}
