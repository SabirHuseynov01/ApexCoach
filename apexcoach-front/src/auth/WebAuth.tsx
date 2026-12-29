import {
    useState,
    type SyntheticEvent,
} from "react";

import {
    Link,
    Navigate,
    useLocation,
} from "react-router-dom";

import { Brand } from "../components/SiteHeader";

import { useAuth } from "./auth-context";

import { getRedirectTarget } from "./redirect";


/* =========================================
   Configuration
   ========================================= */

const emailKey = "apexcoach.web.email";

const providers = [
    "Google",
    "Steam",
    "Facebook",
    "Discord",
] as const;


/* =========================================
   Form icons
   ========================================= */

const paths = {
    user:
        "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0 M4 21a8 7 0 0 1 16 0",

    email:
        "M3 5h18v14H3z M3 6l9 7 9-7",

    lock:
        "M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3",

    eye:
        "M2 12Q12-3 22 12Q12 27 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",

    hide:
        "M3 3l18 18 M9 5Q16 3 22 12l-3 4 M6 7l-4 5q7 10 15 6",
};

type IconProps = {
    name: keyof typeof paths;
};

function Icon({ name }: IconProps) {
    return (
        <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinejoin="round"
            strokeLinecap="round"
            aria-hidden="true"
        >
            <path d={paths[name]} />
        </svg>
    );
}


/* =========================================
   Remember email
   ========================================= */

function savedEmail() {
    try {
        return localStorage.getItem(emailKey) ?? "";
    } catch {
        return "";
    }
}

function rememberEmail(
    email: string,
    remember: boolean,
) {
    try {
        if (remember) {
            localStorage.setItem(emailKey, email);
        } else {
            localStorage.removeItem(emailKey);
        }
    } catch {
        // Storage is optional.
    }
}


/* =========================================
   Web authentication
   ========================================= */

type Props = {
    signup: boolean;
};

export default function WebAuth({ signup }: Props) {
    const {
        login,
        register,
        user,
    } = useAuth();

    const location = useLocation();

    const [email] = useState(savedEmail);

    const [visible, setVisible] = useState(false);

    const [busy, setBusy] = useState(false);

    const [error, setError] = useState("");


    /* Redirect authenticated users */

    if (user) {
        return (
            <Navigate
                to={getRedirectTarget(location)}
                replace
            />
        );
    }


    /* Form submission */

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

        const address = String(
            data.get("email") ?? "",
        ).trim();

        const password = String(
            data.get("password") ?? "",
        );

        const name = String(
            data.get("displayName") ?? "",
        ).trim();


        /* Display name validation */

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


        /* Password validation */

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

        setBusy(true);

        setError("");


        /* Authentication request */

        try {
            if (signup) {
                await register(
                    address,
                    password,
                    name,
                );
            } else {
                await login(
                    address,
                    password,
                );

                rememberEmail(
                    address,
                    data.has("remember"),
                );
            }
        } catch (err) {
            setError(
                err instanceof TypeError
                    ? "Cannot reach ApexCoach. Try again."
                    : err instanceof Error
                        ? err.message
                        : "Please try again.",
            );
        } finally {
            setBusy(false);
        }
    }


    /* =====================================
       Page
       ===================================== */

    return (
        <>
            {/* Header */}

            <header className="ac-bar ac-account-bar">
                <Brand />

                <Link to="/">
                    Back to main website →
                </Link>
            </header>


            {/* Authentication layout */}

            <main className="ac-access">
                <section
                    aria-labelledby="account-title"
                >

                    {/* Authentication tabs */}

                    <nav aria-label="Account">
                        <Link
                            to="/login"
                            state={location.state}
                            aria-current={
                                !signup
                                    ? "page"
                                    : undefined
                            }
                        >
                            Sign in
                        </Link>

                        <Link
                            to="/register"
                            state={location.state}
                            aria-current={
                                signup
                                    ? "page"
                                    : undefined
                            }
                        >
                            Sign up
                        </Link>
                    </nav>


                    {/* Page heading */}

                    <h1 id="account-title">
                        {signup
                            ? "Create account"
                            : "Welcome back"}
                    </h1>

                    <p>
                        {signup
                            ? "Start comparing your laps."
                            : "Access your telemetry and session data."}
                    </p>


                    {/* Authentication form */}

                    <form
                        onSubmit={submit}
                        aria-busy={busy}
                    >

                        {/* Display name */}

                        {signup && (
                            <>
                                <label htmlFor="driver">
                                    Display name
                                </label>

                                <div className="ac-field">
                                    <Icon name="user" />

                                    <input
                                        id="driver"
                                        name="displayName"
                                        autoComplete="nickname"
                                        placeholder="Your driver name"
                                        required
                                        minLength={2}
                                        maxLength={60}
                                    />
                                </div>
                            </>
                        )}


                        {/* Email */}

                        <label htmlFor="email">
                            Email
                        </label>

                        <div className="ac-field">
                            <Icon name="email" />

                            <input
                                id="email"
                                name="email"
                                type="email"
                                required
                                autoComplete="username"
                                placeholder="name@example.com"
                                defaultValue={
                                    signup
                                        ? ""
                                        : email
                                }
                            />
                        </div>


                        {/* Password */}

                        <div className="ac-line">
                            <label htmlFor="password">
                                Password
                            </label>

                            {!signup && (
                                <button
                                    type="button"
                                    disabled
                                    title="Password reset is coming soon"
                                >
                                    Forgot password?
                                </button>
                            )}
                        </div>

                        <div className="ac-field">
                            <Icon name="lock" />

                            <input
                                id="password"
                                name="password"
                                required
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
                                placeholder={
                                    signup
                                        ? "8–72 characters"
                                        : "••••••••"
                                }
                            />

                            <button
                                type="button"
                                aria-controls="password"
                                aria-label={
                                    visible
                                        ? "Hide password"
                                        : "Show password"
                                }
                                onClick={() =>
                                    setVisible(
                                        value => !value,
                                    )
                                }
                            >
                                <Icon
                                    name={
                                        visible
                                            ? "hide"
                                            : "eye"
                                    }
                                />
                            </button>
                        </div>


                        {/* Remember email */}

                        {!signup && (
                            <label className="ac-remember">
                                <input
                                    type="checkbox"
                                    name="remember"
                                    defaultChecked={
                                        Boolean(email)
                                    }
                                />

                                Remember my email
                            </label>
                        )}


                        {/* Error message */}

                        {error && (
                            <p
                                role="alert"
                                className="error"
                            >
                                {error}
                            </p>
                        )}


                        {/* Submit */}

                        <button
                            className="ac-cta"
                            type="submit"
                            disabled={busy}
                        >
                            {busy
                                ? "Please wait…"
                                : signup
                                    ? "Create account →"
                                    : "Sign in →"}
                        </button>
                    </form>


                    {/* Social authentication divider */}

                    <div
                        className="ac-divider"
                        id="provider-status"
                    >
                        Social sign-in · Coming soon
                    </div>


                    {/* Social authentication providers */}

                    <div
                        className="ac-social"
                        role="group"
                        aria-labelledby="provider-status"
                    >
                        {providers.map(provider => (
                            <button
                                key={provider}
                                type="button"
                                disabled
                            >
                                <img
                                    src={`/images/providers/${provider.toLowerCase()}.svg`}
                                    alt=""
                                    width="20"
                                    height="20"
                                    onError={event => {
                                        event.currentTarget.hidden = true;
                                    }}
                                />

                                Continue with {provider}
                            </button>
                        ))}
                    </div>


                    {/* Authentication footer */}

                    <footer>
                        {signup
                            ? "Already registered? "
                            : "Don’t have an account? "}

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
                    </footer>
                </section>


                {/* Porsche GT3 cockpit */}

                <aside aria-hidden="true">
                    <img
                        src="/images/web-cockpit.png"
                        alt=""
                        fetchPriority="high"
                    />
                </aside>
            </main>
        </>
    );
}