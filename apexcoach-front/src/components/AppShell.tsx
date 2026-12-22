import { Outlet } from "react-router-dom";

// Content wrapper for the signed-in pages (sessions, upload, laps).
export default function AppShell() {
    return (
        <main className="page wide">
            <Outlet />
        </main>
    );
}