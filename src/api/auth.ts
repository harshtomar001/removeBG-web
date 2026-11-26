import { apiRequest } from "./client";
import type {
    LoginRequest,
    GoogleLoginRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
} from "./auth.types";

async function postJson<T>(endpoint: string, data: unknown, credentials?: RequestCredentials): Promise<T> {
    const response = await apiRequest(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials,
    });

    return (await response.json()) as T;
}

export function registerUser(data: RegisterRequest): Promise<UserResponse> {
    return postJson<UserResponse>("/auth/register", data);
}

export function loginUser(data: LoginRequest): Promise<TokenResponse> {
    return postJson<TokenResponse>("/auth/login", data, "include");
}

export function googleLoginUser(data: GoogleLoginRequest): Promise<TokenResponse> {
    return postJson<TokenResponse>("/auth/google", data, "include");
}

export async function refreshSession(): Promise<TokenResponse> {
    const performRefresh = async () => {
        const response = await apiRequest("/auth/refresh", {
        method: "POST",
        credentials: "include",
        skipAuthRefresh: true,
        });
        return (await response.json()) as TokenResponse;
    };

    // Serialize refreshes across tabs so legitimate simultaneous API failures
    // cannot present the same rotating cookie twice.
    if (navigator.locks) {
        return navigator.locks.request("bgremove-auth-refresh", performRefresh);
    }
    return performRefresh();
}

export async function logoutSession(): Promise<void> {
    await apiRequest("/auth/logout", {
        method: "POST",
        credentials: "include",
        skipAuthRefresh: true,
    });
}

export async function getCurrentUser(accessToken: string): Promise<UserResponse> {
    const response = await apiRequest("/users/me", {
        method: "GET",
        accessToken,
    });

    return (await response.json()) as UserResponse;
}
