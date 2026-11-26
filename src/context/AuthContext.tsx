/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { getCurrentUser, googleLoginUser, loginUser, logoutSession, refreshSession } from "../api/auth";
import { configureAuthRefresh, enableAuthRefresh } from "../api/client";
import type { LoginRequest, UserResponse } from "../api/auth.types";

interface AuthContextValue {
    accessToken: string | null;
    user: UserResponse | null;
    isAuthenticated: boolean;
    isInitializing: boolean;
    signIn: (credentials: LoginRequest) => Promise<void>;
    signInWithGoogle: (credential: string) => Promise<void>;
    signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [accessToken, setAccessToken] = useState<string | null>(null);
    const [user, setUser] = useState<UserResponse | null>(null);
    const [isInitializing, setIsInitializing] = useState(true);
    const accessTokenRef = useRef<string | null>(null);

    const clearSession = useCallback(() => {
        accessTokenRef.current = null;
        setAccessToken(null);
        setUser(null);
    }, []);

    const renewSession = useCallback(async () => {
        const tokenResponse = await refreshSession();
        const currentUser = await getCurrentUser(tokenResponse.access_token);
        accessTokenRef.current = tokenResponse.access_token;
        setAccessToken(tokenResponse.access_token);
        setUser(currentUser);
        enableAuthRefresh();
        return tokenResponse.access_token;
    }, []);

    useEffect(() => {
        let active = true;
        configureAuthRefresh(renewSession, clearSession, () => accessTokenRef.current);
        queueMicrotask(() => {
            if (!active) return;
            void renewSession()
                .catch(() => { if (active) clearSession(); })
                .finally(() => { if (active) setIsInitializing(false); });
        });

        return () => {
            active = false;
            configureAuthRefresh(null, null, null);
        };
    }, [renewSession, clearSession]);

    const establishSession = useCallback(async (token: string) => {
        const currentUser = await getCurrentUser(token);
        accessTokenRef.current = token;
        setAccessToken(token);
        setUser(currentUser);
        enableAuthRefresh();
    }, []);

    const signIn = useCallback(async (credentials: LoginRequest) => {
        const tokenResponse = await loginUser(credentials);
        await establishSession(tokenResponse.access_token);
    }, [establishSession]);

    const signInWithGoogle = useCallback(async (credential: string) => {
        const tokenResponse = await googleLoginUser({ credential });
        await establishSession(tokenResponse.access_token);
    }, [establishSession]);

    const signOut = useCallback(async () => {
        try {
            await logoutSession();
        } finally {
            clearSession();
        }
    }, [clearSession]);

    const contextValue = useMemo(() => ({
        accessToken,
        user,
        isInitializing,
        isAuthenticated: Boolean(accessToken && user),
        signIn,
        signInWithGoogle,
        signOut,
    }), [accessToken, user, isInitializing, signIn, signInWithGoogle, signOut]);

    return (
        <AuthContext.Provider
            value={contextValue}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) throw new Error("useAuth must be used inside AuthProvider");
    return context;
}
