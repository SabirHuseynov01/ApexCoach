import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, getAccessToken, setAccessToken, setUnauthorizedHandler } from "../api/client";
import { getErrorMessage } from "../api/errors";
import { AuthContext, type AuthContextValue, type AuthUser } from "./auth-context";

export default function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<AuthUser | null>(null);
    const [loading, setLoading] = useState<boolean>(() => getAccessToken() !== null);
    const [signedOut, setSignedOut] = useState(false);

    // The server rejected our token (expired or invalid): drop the session quietly.
    const expireSession = useCallback(() => {
        setAccessToken(null);
        setUser(null);
    }, []);

    // The user pressed Sign out on purpose.
    const logout = useCallback(() => {
        setAccessToken(null);
        setUser(null);
        setSignedOut(true);
    }, []);

    useEffect(() => {
        setUnauthorizedHandler(expireSession);
        return () => setUnauthorizedHandler(null);
    }, [expireSession]);

    // Restore the session after a page refresh by asking the backend who we are.
    useEffect(() => {
        if (getAccessToken() === null) {
            return;
        }

        let cancelled = false;

        api
            .GET("/api/v1/identity/me")
            .then(({ data }) => {
                if (!cancelled && data) {
                    setUser(data);
                }
            })
            .catch(() => {
                // Backend unreachable: stay logged out.
            })
            .finally(() => {
                if (!cancelled) {
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, []);

    const login = useCallback(async (email: string, password: string) => {
        const { data, error } = await api.POST("/api/v1/identity/login", {
            body: { email, password },
        });

        if (!data?.accessToken || !data.user) {
            throw new Error(getErrorMessage(error, "Login failed. Check your email and password."));
        }

        setAccessToken(data.accessToken);
        setUser(data.user);
        setSignedOut(false);
    }, []);

    const register = useCallback(async (email: string, password: string, displayName: string) => {
        const { data, error } = await api.POST("/api/v1/identity/register", {
            body: { email, password, displayName },
        });

        if (!data?.accessToken || !data.user) {
            throw new Error(getErrorMessage(error, "Registration failed. Please try again."));
        }

        setAccessToken(data.accessToken);
        setUser(data.user);
        setSignedOut(false);
    }, []);

    const value = useMemo<AuthContextValue>(
        () => ({ user, loading, signedOut, login, register, logout }),
        [user, loading, signedOut, login, register, logout],
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}