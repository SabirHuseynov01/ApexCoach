import {
    Link,
    useLocation,
} from "react-router-dom";

import { useAuth } from "../auth/auth-context";

import ProfileMenu from "./ProfileMenu";

import "../web.css";

export function Brand() {
    return (
        <Link
            to="/"
            className="ac-brand"
        >
            <img
                src="/apex.svg"
                alt=""
            />

            ApexCoach
        </Link>
    );
}

export default function SiteHeader() {
    const { user } = useAuth();

    const home =
        useLocation().pathname === "/";

    return (
        <header className="ac-bar">
            <Brand />

            <nav aria-label="Main">
                {home ? (
                    <a href="#how">
                        How it works
                    </a>
                ) : (
                    <Link to="/">
                        Home
                    </Link>
                )}

                <Link
                    to={
                        user
                            ? "/sessions"
                            : "/login"
                    }
                >
                    Sessions
                </Link>

                {home ? (
                    <a href="#telemetry">
                        Telemetry
                    </a>
                ) : (
                    <Link to="/upload">
                        Upload CSV
                    </Link>
                )}

                {home && (
                    <>
                        <span title="Coming soon">
                            Coaches
                        </span>

                        <span title="Coming soon">
                            Pricing
                        </span>
                    </>
                )}
            </nav>

            {user ? (
                <ProfileMenu />
            ) : (
                <div className="ac-links">
                    <Link to="/login">
                        Sign in
                    </Link>

                    <Link
                        to="/register"
                        className="ac-cta"
                    >
                        Get Started
                    </Link>
                </div>
            )}
        </header>
    );
}