import { Route, Routes } from "react-router-dom";
import ProtectedRoute from "./auth/ProtectedRoute";
import AppShell from "./components/AppShell";
import SiteLayout from "./components/SiteLayout";
import LandingPage from "./pages/LandingPage";
import LapPage from "./pages/LapPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import SessionDetailPage from "./pages/SessionDetailPage";
import SessionListPage from "./pages/SessionListPage";
import UploadPage from "./pages/UploadPage";

export default function App() {
    return (
        <Routes>
            <Route element={<SiteLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                <Route element={<ProtectedRoute />}>
                    <Route element={<AppShell />}>
                        <Route path="/sessions" element={<SessionListPage />} />
                        <Route path="/upload" element={<UploadPage />} />
                        <Route path="/sessions/:fileId" element={<SessionDetailPage />} />
                        <Route path="/sessions/:fileId/laps/:lapId" element={<LapPage />} />
                    </Route>
                </Route>
            </Route>
        </Routes>
    );
}