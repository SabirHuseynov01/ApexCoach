import {
    useState,
    type SyntheticEvent,
} from "react";

import {
    Link,
    Navigate,
    useLocation,
} from "react-router-dom";

import { useAuth } from "./auth-context";

import { getRedirectTarget } from "./redirect";

import { Button } from "../ui/Controls";

import RaceArt from "../components/RaceArt";

type Props = {
    desktop: boolean;
    mode: "login" | "register";
};

export default function AuthScreen({
                                       desktop,
                                       mode,
                                   }: Props) {
    const {
        user,
        login,
        register,
    } = useAuth();

    const location = useLocation();

    const signup = mode === "register";

    const [visible, setVisible] =
        useState(false);

    const [busy, setBusy] =
        useState(false);

    const [error, setError] =
        useState("");

    if (user) {
        const target =
            desktop && !location.state?.from
                ? "/"
                : getRedirectTarget(location);

        return (
            <Navigate
                to={target}
                replace
            />
        );
    }

    async function submit(
        event: SyntheticEvent<HTMLFormElement>,
    ) {
        event.preventDefault();

        if (busy) {
            return;
        }

        const data = new FormData(
            event.currentTarget,
        );

        const email = String(
            data.get("email") ?? "",
        ).trim();

        const password = String(
            data.get("password") ?? "",
        );

        const name = String(
            data.get("displayName") ?? "",
        ).trim();

        if (
            signup
            && (
                name.length < 2
                || name.length > 60
            )
        ) {
            setError(
                "Use 2–60 characters for your display name.",
            );

            return;
        }

        if (
            !password.trim()
            || (
                signup
                && (
                    password.length < 8
                    || password.length > 72
                )
            )
        ) {
            setError(
                signup
                    ? "Use 8–72 characters for your password."
                    : "Enter your password.",
            );

            return;
        }

        setError("");

        setBusy(true);

        try {
            if (signup) {
                await register(
                    email,
                    password,
                    name,
                );
            } else {
                await login(
                    email,
                    password,
                );
            }
        } catch (e) {
            setError(
                e instanceof TypeError
                    ? "Cannot reach ApexCoach. Check your connection."
                    : e instanceof Error
                        ? e.message
                        : "Please try again.",
            );
        } finally {
            setBusy(false);
        }
    }

    return (
        <main
            className={
                desktop
                    ? "entry console-entry"
                    : "entry web-entry"
            }
        >
            <div
                className="entry-art"
                aria-hidden="true"
            >
                <RaceArt />

                {!desktop && (
                    <strong>
                        Every corner
                        <br />
                        counts.
                    </strong>
                )}
            </div>

            <section className="entry-box">
                <div className="entry-brand">
                    <img
                        src="/apex.svg"
                        alt=""
                    />

                    ApexCoach
                </div>

                <div className="ui-label">
                    {desktop
                        ? "01 / Driver access"
                        : "Driver account"}
                </div>

                <h1>
                    {signup
                        ? "Create account"
                        : "Sign in"}
                </h1>

                <form onSubmit={submit}>
                    {signup && (
                        <label>
                            Display name

                            <input
                                name="displayName"
                                autoComplete="nickname"
                                minLength={2}
                                maxLength={60}
                                required
                            />
                        </label>
                    )}

                    <label>
                        Email

                        <input
                            name="email"
                            type="email"
                            autoComplete="username"
                            required
                        />
                    </label>

                    <div className="entry-pass">
                        <label>
                            Password

                            <input
                                name="password"
                                type={
                                    visible
                                        ? "text"
                                        : "password"
                                }
                                autoComplete={
                                    signup
                                        ? "new-password"
                                        : "current-password"
                                }
                                minLength={
                                    signup
                                        ? 8
                                        : undefined
                                }
                                maxLength={
                                    signup
                                        ? 72
                                        : undefined
                                }
                                required
                            />
                        </label>

                        <button
                            type="button"
                            onClick={() =>
                                setVisible(!visible)
                            }
                        >
                            {visible ? "Hide" : "Show"}
                        </button>
                    </div>

                    {signup && (
                        <small>
                            Use 8–72 characters.
                        </small>
                    )}

                    {error && (
                        <p
                            className="error"
                            role="alert"
                        >
                            {error}
                        </p>
                    )}

                    <Button
                        type="submit"
                        variant="primary"
                        busy={busy}
                    >
                        {busy
                            ? "Please wait…"
                            : signup
                                ? "Create account →"
                                : "Sign in →"}
                    </Button>
                </form>

                <p>
                    {signup
                        ? "Already registered? "
                        : "New to ApexCoach? "}

                    <Link
                        to={
                            signup
                                ? "/login"
                                : "/register"
                        }
                        state={location.state}
                    >
                        {signup
                            ? "Sign in"
                            : "Create account"}
                    </Link>
                </p>

                <small>
                    Social sign-in and registration · Coming soon
                </small>

                <div className="providers">
                    {[
                        "Google",
                        "Facebook",
                        "X",
                        "Steam",
                    ].map(name => (
                        <button
                            type="button"
                            key={name}
                            disabled
                        >
                            {name}
                        </button>
                    ))}
                </div>

                {!desktop && (
                    <Link to="/">
                        ← Back to ApexCoach
                    </Link>
                )}
            </section>
        </main>
    );
}