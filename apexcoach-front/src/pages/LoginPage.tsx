import { useState, type SyntheticEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/auth-context";
import { getRedirectTarget } from "../auth/redirect";

export default function LoginPage() {
    const { user, login } = useAuth();
    const location = useLocation();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);

    if (user) {
        return <Navigate to={getRedirectTarget(location)} replace />;
    }

    async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
        event.preventDefault();
        setError(null);
        setSubmitting(true);

        try {
            await login(email, password);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Login failed.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className="page">
            <form className="card" onSubmit={handleSubmit}>
                <h1>Sign in to ApexCoach</h1>
                {error && <p className="error" role="alert">{error}</p>}
                <label>
                    Email
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
                </label>
                <label>
                    Password
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
                </label>
                <button type="submit" disabled={submitting}>{submitting ? "Signing in..." : "Sign in"}</button>
                <p className="muted">No account yet? <Link to="/register">Create one</Link></p>
            </form>
        </main>
    );
}