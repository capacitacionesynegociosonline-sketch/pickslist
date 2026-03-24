"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

type User = {
  id: number;
  email: string;
  role: "ADMIN" | "USER";
};

type AuthState = {
  user: User | null;
  token: string;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

const API_URL =
  typeof window !== "undefined"
    ? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3000"
    : "http://localhost:3000";

type AuthResponse = {
  user: User;
  accessToken: string;
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = sessionStorage.getItem("bp_token");
    const savedUser = sessionStorage.getItem("bp_user");
    if (saved && savedUser) {
      setToken(saved);
      setUser(JSON.parse(savedUser) as User);
    }
    setLoading(false);
  }, []);

  const persist = useCallback((t: string, u: User) => {
    sessionStorage.setItem("bp_token", t);
    sessionStorage.setItem("bp_user", JSON.stringify(u));
    setToken(t);
    setUser(u);
  }, []);

  const authRequest = useCallback(
    async (path: string, email: string, password: string) => {
      const res = await fetch(`${API_URL}/auth/${path}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = (await res.json()) as AuthResponse | { message?: string };

      if (!res.ok) {
        const msg =
          typeof data === "object" && data !== null && "message" in data
            ? String(data.message)
            : "Error de autenticación";
        throw new Error(msg);
      }

      const parsed = data as AuthResponse;
      persist(parsed.accessToken, parsed.user);
    },
    [persist],
  );

  const login = useCallback(
    (email: string, password: string) => authRequest("login", email, password),
    [authRequest],
  );

  const register = useCallback(
    (email: string, password: string) => authRequest("register", email, password),
    [authRequest],
  );

  const logout = useCallback(() => {
    sessionStorage.removeItem("bp_token");
    sessionStorage.removeItem("bp_user");
    setToken("");
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, token, loading, login, register, logout }),
    [user, token, loading, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
