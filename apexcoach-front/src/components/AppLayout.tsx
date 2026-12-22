import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../auth/auth-context";

export default function AppLayout() {
    const { user, logout } = useAuth();

    return (
        <>
            <header className="topbar">
                <div className="topbar-left">
                    <Link to="/" className="brand">ApexCoach</Link>
                    <nav>
                        <NavLink to="/" end>Sessions</NavLink>
                        <NavLink to="/upload">Upload</NavLink>
                    </nav>
                </div>

                <div className="topbar-right">
                    <span className="muted">{user?.displayName}</span>
                    <button type="button" onClick={logout}>Log out</button>
                </div>
            </header>

            <main className="page wide">
                <Outlet />
            </main>
        </>
    );
}