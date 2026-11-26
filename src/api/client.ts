/** Backend origin (without a route prefix); set with VITE_API_BASE_URL. */
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

export type ApiRequestOptions = RequestInit & {
    /** Optional bearer token for API callers; no token is stored by this client. */
    accessToken?: string;
    /** Allows legacy services to use their configured origin through this shared client. */
    baseUrl?: string;
    /** Internal auth controls used to avoid retry loops. */
    skipAuthRefresh?: boolean;
    authRetry?: boolean;
};

type AuthRefreshHandler = () => Promise<string>;
type AuthFailureHandler = () => void;
type AccessTokenProvider = () => string | null;
let refreshHandler: AuthRefreshHandler | null = null;
let authFailureHandler: AuthFailureHandler | null = null;
let accessTokenProvider: AccessTokenProvider | null = null;
let refreshInFlight: Promise<string> | null = null;
let refreshDisabled = false;

export function configureAuthRefresh(
    refresh: AuthRefreshHandler | null,
    onFailure: AuthFailureHandler | null,
    getAccessToken: AccessTokenProvider | null,
): void {
    refreshHandler = refresh;
    authFailureHandler = onFailure;
    accessTokenProvider = getAccessToken;
    if (refresh) refreshDisabled = false;
}

export function enableAuthRefresh(): void {
    refreshDisabled = false;
}

export class ApiError extends Error {
    readonly status: number;
    readonly response: Response;

    constructor(
        message: string,
        status: number,
        response: Response,
    ) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.response = response;
    }
}

export async function apiRequest(
    endpoint: string,
    options: ApiRequestOptions = {}
): Promise<Response> {

    const { accessToken, baseUrl = API_BASE_URL, skipAuthRefresh, authRetry, ...requestOptions } = options;

    const headers = new Headers(requestOptions.headers);

    const url = `${baseUrl}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;
    const requestUrl = new URL(url, window.location.origin);
    const path = requestUrl.pathname;
    const requestOrigin = requestUrl.origin;
    const apiOrigin = new URL(API_BASE_URL || window.location.origin, window.location.origin).origin;
    const effectiveAccessToken = accessToken ?? (
        requestOrigin === apiOrigin && !path.startsWith("/auth/")
            ? accessTokenProvider?.() ?? undefined
            : undefined
    );

    if ((effectiveAccessToken || headers.has("Authorization")) && requestOrigin !== apiOrigin) {
        throw new Error("Refusing to send authorization credentials to a non-API origin.");
    }
    if (effectiveAccessToken && !headers.has("Authorization")) {

        headers.set("Authorization", `Bearer ${effectiveAccessToken}`);

    }

    const response = await fetch(url, { ...requestOptions, headers });

    if (
        response.status === 401 && effectiveAccessToken && !skipAuthRefresh && !authRetry && refreshHandler && !refreshDisabled
    ) {
        try {
            if (!refreshInFlight) {
                refreshInFlight = refreshHandler().finally(() => { refreshInFlight = null; });
            }
            const renewedToken = await refreshInFlight;
            return apiRequest(endpoint, { ...options, accessToken: renewedToken, authRetry: true });
        } catch {
            refreshDisabled = true;
            authFailureHandler?.();
        }
    }

    if (!response.ok) {

        let message = `Request failed with status ${response.status}`;

        try {

            const errorData = await response.json();

            if (typeof errorData.detail === "string") {

                message = errorData.detail;

            }
            else if (errorData.detail) {

                message = JSON.stringify(errorData.detail);

            }
        }
        catch {

            // Keep the default error message if the response isn't JSON.

        }

        throw new ApiError(message, response.status, response);
    }

    return response;
}
