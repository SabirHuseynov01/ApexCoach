import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../auth/auth-context";
import ProfileMenu from "./ProfileMenu";

export default function SiteHeader() {
    const { user, loading } = useAuth();

    return (
        <header className="site-header">
            <div className="site-header-inner">
                <div className="site-header-left">
                    <Link to="/" className="brand">
                        <span className="brand-dot" />
                        ApexCoach
                    </Link>

                    <nav className="site-nav" aria-label="Main">
                        {user ? (
                            <>
                                <NavLink to="/sessions">Sessions</NavLink>
                                <NavLink to="/upload">Upload</NavLink>
                            </>
                        ) : (
                            <>
                                <Link to={{ pathname: "/", hash: "#features" }}>Features</Link>
                                <Link to={{ pathname: "/", hash: "#how-it-works" }}>How it works</Link>
                                <Link to={{ pathname: "/", hash: "#roadmap" }}>Roadmap</Link>
                            </>
                        )}
                    </nav>
                </div>

                <div className="site-actions">
                    {loading ? null : user ? (
                        <ProfileMenu />
                    ) : (
                        <>
                            <Link to="/login" className="btn btn-ghost">Sign in</Link>
                            <Link to="/register" className="btn btn-primary">Sign up</Link>
                        </>
                    )}
                </div>
            </div>
        </header>
    );
}