import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/auth-context";
import { ChevronDownIcon, ListIcon, LogOutIcon, UploadIcon } from "./icons";

export default function ProfileMenu() {
    const { user, logout } = useAuth();
    const [open, setOpen] = useState(false);
    const rootRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) {
            return;
        }

        const handleMouseDown = (event: MouseEvent) => {
            if (!rootRef.current?.contains(event.target as Node)) {
                setOpen(false);
            }
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") {
                setOpen(false);
            }
        };

        document.addEventListener("mousedown", handleMouseDown);
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("mousedown", handleMouseDown);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [open]);

    if (!user) {
        return null;
    }

    const name = user.displayName ?? user.email ?? "Account";
    const initial = name.charAt(0).toUpperCase();

    function handleLogout() {
        setOpen(false);
        logout();
    }

    return (
        <div className="profile" ref={rootRef}>
            <button
                type="button"
                className="profile-button"
                aria-haspopup="menu"
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
            >
                <span className="avatar">{initial}</span>
                <span className="profile-name">{name}</span>
                <span className="chevron"><ChevronDownIcon /></span>
            </button>

            {open && (
                <div className="menu" role="menu">
                    <div className="menu-header">
                        <strong>{name}</strong>
                        {user.email && <span>{user.email}</span>}
                    </div>

                    <Link to="/sessions" className="menu-item" role="menuitem" onClick={() => setOpen(false)}>
                        <ListIcon /> My sessions
                    </Link>
                    <Link to="/upload" className="menu-item" role="menuitem" onClick={() => setOpen(false)}>
                        <UploadIcon /> Upload telemetry
                    </Link>

                    <div className="menu-divider" />

                    <button type="button" className="menu-item" role="menuitem" onClick={handleLogout}>
                        <LogOutIcon /> Sign out
                    </button>
                </div>
            )}
        </div>
    );
}