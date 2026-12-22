import { useState, type SyntheticEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../auth/auth-context";
import { getRedirectTarget } from "../auth/redirect";

export default function RegisterPage() {
    const { user, register } = useAuth();
    const location = useLocation();
    const [displayName, setDisplayName] = useState("");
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
            await register(email, password, displayName);
        } catch (e) {
            setError(e instanceof Error ? e.message : "Registration failed.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <main className="page">
            <form className="card" onSubmit={handleSubmit}>
                <h1>Create your account</h1>
                {error && <p className="error" role="alert">{error}</p>}
                <label>
                    Display name
                    <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} autoComplete="nickname" required />
                </label>
                <label>
                    Email
                    <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
                </label>
                <label>
                    Password
                    <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required />
                </label>
                <button type="submit" disabled={submitting}>{submitting ? "Creating account..." : "Create account"}</button>
                <p className="muted">Already have an account? <Link to="/login">Sign in</Link></p>
            </form>
        </main>
    );
}