import createClient, { type Middleware } from "openapi-fetch";
import type { paths } from "./schema";

const TOKEN_KEY = "apexcoach.accessToken";
const PUBLIC_PATHS = ["/api/v1/identity/login", "/api/v1/identity/register"];

export const API_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

let accessToken: string | null = sessionStorage.getItem(TOKEN_KEY);
let onUnauthorized: (() => void) | null = null;

const isPublic = (url: string) => PUBLIC_PATHS.includes(new URL(url).pathname);

export const getAccessToken = () => accessToken;

export const setAccessToken = (token: string | null) => {
    accessToken = token;
    if (token) {
        sessionStorage.setItem(TOKEN_KEY, token);
    } else {
        sessionStorage.removeItem(TOKEN_KEY);
    }
};

export const setUnauthorizedHandler = (handler: (() => void) | null) => {
    onUnauthorized = handler;
};

export const notifyUnauthorized = () => {
    onUnauthorized?.();
};

const authMiddleware: Middleware = {
    async onRequest({ request }) {
        if (accessToken && !isPublic(request.url)) {
            request.headers.set("Authorization", `Bearer ${accessToken}`);
        }
        return request;
    },
    async onResponse({ request, response }) {
        // Expired or invalid token: drop the session so the UI redirects to /login.
        if (response.status === 401 && accessToken && !isPublic(request.url)) {
            notifyUnauthorized();
        }
        return undefined;
    },
};

export const api = createClient<paths>({ baseUrl: API_URL });

api.use(authMiddleware);