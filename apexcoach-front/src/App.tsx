import {
    lazy,
    Suspense,
    useState,
} from "react";

import {
    Navigate,
    Route,
    Routes,
} from "react-router-dom";

import {
    QueryClient,
    QueryClientProvider,
} from "@tanstack/react-query";

import { useAuth } from "./auth/auth-context";

import ProtectedRoute from "./auth/ProtectedRoute";

import AppShell from "./components/AppShell";

import SiteLayout from "./components/SiteLayout";

import LandingPage from "./pages/LandingPage";

import LoginPage from "./pages/LoginPage";

import RegisterPage from "./pages/RegisterPage";

import SessionListPage from "./pages/SessionListPage";

import SessionDetailPage from "./pages/SessionDetailPage";

import UploadPage from "./pages/UploadPage";

import LapPage from "./pages/LapPage";

import DesktopLayout, {
    DriverHome,
} from "./desktop/DesktopLayout";

import "./entry.css";

const Review = lazy(
    () => import("./desktop/DesktopHome"),
);

type Props = {
    desktop: boolean;
};

export default function App({
                                desktop,
                            }: Props) {
    const {
        user,
        loading,
    } = useAuth();

    if (loading) {
        return (
            <p role="status">
                Checking account…
            </p>
        );
    }

    const account = user
        ? user.id
        ?? user.email
        ?? "driver"
        : "guest";

    return (
        <Workspace
            key={account}
            desktop={desktop}
        />
    );
}

function Workspace({
                       desktop,
                   }: Props) {
    const [client] = useState(
        () => new QueryClient(),
    );

    const tools = (
        <Route element={<AppShell />}>
            <Route
                path="sessions"
                element={<SessionListPage />}
            />

            <Route
                path="upload"
                element={<UploadPage />}
            />

            <Route
                path="sessions/:fileId"
                element={<SessionDetailPage />}
            />

            <Route
                path="sessions/:fileId/laps/:lapId"
                element={<LapPage />}
            />
        </Route>
    );

    return (
        <QueryClientProvider client={client}>
            <Suspense
                fallback={
                    <p role="status">
                        Loading ApexCoach…
                    </p>
                }
            >
                <Routes>
                    <Route
                        path="login"
                        element={
                            <LoginPage
                                desktop={desktop}
                            />
                        }
                    />

                    <Route
                        path="register"
                        element={
                            <RegisterPage
                                desktop={desktop}
                            />
                        }
                    />

                    {desktop ? (
                        <Route
                            element={<DesktopLayout />}
                        >
                            <Route
                                index
                                element={<DriverHome />}
                            />

                            <Route
                                path="review"
                                element={<Review />}
                            />

                            {tools}
                        </Route>
                    ) : (
                        <Route
                            element={<SiteLayout />}
                        >
                            <Route
                                index
                                element={<LandingPage />}
                            />

                            <Route
                                element={<ProtectedRoute />}
                            >
                                {tools}
                            </Route>
                        </Route>
                    )}

                    <Route
                        path="*"
                        element={
                            <Navigate
                                to="/"
                                replace
                            />
                        }
                    />
                </Routes>
            </Suspense>
        </QueryClientProvider>
    );
}