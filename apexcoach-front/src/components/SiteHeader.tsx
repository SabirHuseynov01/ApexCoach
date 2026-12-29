import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../auth/auth-context";
import ProfileMenu from "./ProfileMenu";
import "../web.css";
import "../web-responsive.css";

export function Brand() {
    return (
        <Link to="/" className="ac-brand">
            <img src="/apex.svg" alt="" />
            ApexCoach
        </Link>
    );
}

function MainNav({ home, guest }: { home: boolean; guest: boolean }) {
    const [open, setOpen] = useState(false);
    const root = useRef<HTMLDivElement>(null);
    const toggle = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        if (!open) return;

        const desktop = window.matchMedia("(min-width: 981px)");
        const close = () => setOpen(false);

        function outside(event: Event) {
            if (!root.current?.contains(event.target as Node)) close();
        }

        function escape(event: KeyboardEvent) {
            if (event.key !== "Escape") return;
            close();
            toggle.current?.focus();
        }

        desktop.addEventListener("change", close);
        document.addEventListener("pointerdown", outside);
        document.addEventListener("focusin", outside);
        document.addEventListener("keydown", escape);

        return () => {
            desktop.removeEventListener("change", close);
            document.removeEventListener("pointerdown", outside);
            document.removeEventListener("focusin", outside);
            document.removeEventListener("keydown", escape);
        };
    }, [open]);

    return (
        <div ref={root} className="ac-navigation">
            <button
                ref={toggle}
                className="ac-toggle"
                type="button"
                aria-controls="ac-main-nav"
                aria-expanded={open}
                aria-label={open ? "Close navigation" : "Open navigation"}
                onClick={() => setOpen(value => !value)}
            >
                <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"
                     fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d={open ? "M5 5L19 19M5 19L19 5" : "M3 6H21M3 12H21M3 18H21"} />
                </svg>
            </button>

            <nav id="ac-main-nav" aria-label="Main" data-open={open}
                 onClick={event => {
                     if ((event.target as Element).closest("a")) setOpen(false);
                 }}>
                {home ? <a href="#how">How it works</a> : <Link to="/">Home</Link>}
                <Link to={guest ? "/login" : "/sessions"}>Sessions</Link>
                {home ? <a href="#telemetry">Telemetry</a> : <Link to="/upload">Upload CSV</Link>}
                {home && (
                    <>
                        <span title="Coming soon">Coaches</span>
                        <span title="Coming soon">Pricing</span>
                    </>
                )}
                {guest && <Link className="ac-menu-start" to="/register">Get Started</Link>}
            </nav>
        </div>
    );
}

export default function SiteHeader() {
    const { user } = useAuth();
    const location = useLocation();

    return (
        <header className="ac-bar ac-site-bar">
            <Brand />
            <MainNav key={location.key} home={location.pathname === "/"} guest={!user} />
            {user ? (
                <ProfileMenu />
            ) : (
                <div className="ac-links">
                    <Link to="/login">Sign in</Link>
                    <Link to="/register" className="ac-cta">Get Started</Link>
                </div>
            )}
        </header>
    );
}
