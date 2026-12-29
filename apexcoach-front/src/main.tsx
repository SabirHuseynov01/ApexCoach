import { StrictMode } from "react";

import { createRoot } from "react-dom/client";

import {
    BrowserRouter,
    HashRouter,
} from "react-router-dom";

import { isTauri } from "@tauri-apps/api/core";

import "@fontsource-variable/inter/index.css";

import "@fontsource/barlow-condensed/800-italic.css";

import "./index.css";

import "./ui/theme.css";

import App from "./App";

import AuthProvider from "./auth/AuthProvider";

import { setAccessToken } from "./api/client";

const desktop = isTauri();

if (desktop) {
    setAccessToken(null);
}

const app = (
    <AuthProvider>
        <App desktop={desktop} />
    </AuthProvider>
);

createRoot(
    document.getElementById("root")!,
).render(
    <StrictMode>
        {desktop ? (
            <HashRouter>
                {app}
            </HashRouter>
        ) : (
            <BrowserRouter>
                {app}
            </BrowserRouter>
        )}
    </StrictMode>,
);