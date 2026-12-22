import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./auth-context";

export default function ProtectedRoute() {
    const { user, loading, signedOut } = useAuth();
    const location = useLocation();

    if (loading) {
        return <p className="page muted">Loading...</p>;
    }

    if (!user) {
        // The user signed out on purpose: go to the public home page.
        if (signedOut) {
            return <Navigate to="/" replace />;
        }

        // Anyone else is sent to sign in and brought back here afterwards.
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    return <Outlet />;
}