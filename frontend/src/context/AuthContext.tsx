import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import {
  AUTH_TOKEN_STORAGE_KEY,
  AUTH_UNAUTHORIZED_EVENT,
  AUTH_USER_STORAGE_KEY,
  authApi,
} from "@/api/client";
import type { AuthResponse, LoginInput, RegisterInput, User } from "@/types/api";

interface AuthState {
  token: string | null;
  user: User | null;
}

interface AuthContextValue extends AuthState {
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (input: LoginInput) => Promise<AuthResponse>;
  register: (input: RegisterInput) => Promise<AuthResponse>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function isValidStoredUser(value: unknown): value is User {
  if (!value || typeof value !== "object") {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === "string" &&
    typeof candidate.name === "string" &&
    typeof candidate.email === "string" &&
    (candidate.role === "USER" || candidate.role === "ADMIN")
  );
}

function readInitialAuthState(): AuthState {
  try {
    const token = window.localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
    const rawUser = window.localStorage.getItem(AUTH_USER_STORAGE_KEY);
    if (!token || !rawUser) {
      return { token: null, user: null };
    }
    const parsedUser: unknown = JSON.parse(rawUser);
    if (!isValidStoredUser(parsedUser)) {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      window.localStorage.removeItem(AUTH_USER_STORAGE_KEY);
      return { token: null, user: null };
    }
    return { token, user: parsedUser };
  } catch {
    return { token: null, user: null };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(readInitialAuthState);

  useEffect(() => {
    const handleUnauthorized = () => {
      setAuth({ token: null, user: null });
    };

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
  }, []);

  const persistAuth = useCallback((data: AuthResponse) => {
    try {
      window.localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, data.token);
      window.localStorage.setItem(AUTH_USER_STORAGE_KEY, JSON.stringify(data.user));
    } catch {
      // Ignore storage quota/privacy mode failures while keeping in-memory session active.
    }
    setAuth({ token: data.token, user: data.user });
  }, []);

  const login = useCallback(
    async (input: LoginInput): Promise<AuthResponse> => {
      const response = await authApi.login(input);
      persistAuth(response);
      return response;
    },
    [persistAuth],
  );

  const register = useCallback(
    async (input: RegisterInput): Promise<AuthResponse> => {
      const response = await authApi.register(input);
      persistAuth(response);
      return response;
    },
    [persistAuth],
  );

  const logout = useCallback(() => {
    try {
      window.localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
      window.localStorage.removeItem(AUTH_USER_STORAGE_KEY);
    } catch {
      // Ignore storage failures on sign-out.
    }
    setAuth({ token: null, user: null });
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      token: auth.token,
      user: auth.user,
      isAuthenticated: Boolean(auth.token && auth.user),
      isAdmin: auth.user?.role === "ADMIN",
      login,
      register,
      logout,
    }),
    [auth.token, auth.user, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
