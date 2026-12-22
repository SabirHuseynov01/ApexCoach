import { createContext, useContext } from "react";
import type { components } from "../api/schema";

export type AuthUser = components["schemas"]["UserDTO"];

export interface AuthContextValue {
    user: AuthUser | null;
    loading: boolean;
    /** true after the user pressed Sign out (not after an expired session) */
    signedOut: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (email: string, password: string, displayName: string) => Promise<void>;
    logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used inside <AuthProvider>");
    }
    return context;
}