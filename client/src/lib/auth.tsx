import { createContext, useContext, useState, useEffect, useCallback } from "react";
import type { ReactNode } from "react";

interface AuthUser {
  id: number;
  name: string;
  email: string;
  preferredLanguage: string;
  needsPasswordSetup: boolean;
  onboardingCompleted: boolean;
  googleId: boolean;
}

interface AuthContextType {
  user: AuthUser | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (name: string, email: string, password: string, preferredLanguage?: string) => Promise<void>;
  loginWithGoogle: (credential: string) => Promise<void>;
  setupPassword: (password: string, confirmPassword: string) => Promise<void>;
  completeOnboarding: () => Promise<void>;
  logout: () => Promise<void>;
  updateLanguage: (language: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem("pcos_token");
    const headers: Record<string, string> = {};
    if (savedToken) headers["Authorization"] = `Bearer ${savedToken}`;

    fetch("/api/auth/me", {
      credentials: "include",
      headers,
    })
      .then((res) => {
        if (res.ok) return res.json();
        throw new Error("No valid session");
      })
      .then((userData) => {
        setUser(userData);
        if (savedToken) setToken(savedToken);
      })
      .catch(() => {
        localStorage.removeItem("pcos_token");
        setToken(null);
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      credentials: "include",
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || "Login failed");
    }
    const data = await res.json();
    localStorage.setItem("pcos_token", data.token);
    setToken(data.token);
    setUser(data.user);
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string, preferredLanguage?: string) => {
    const res = await fetch("/api/auth/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, preferredLanguage }),
      credentials: "include",
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || "Signup failed");
    }
    const data = await res.json();
    localStorage.setItem("pcos_token", data.token);
    setToken(data.token);
    setUser(data.user);
  }, []);

  const loginWithGoogle = useCallback(async (credential: string) => {
    const res = await fetch("/api/auth/google", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credential }),
      credentials: "include",
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || "Google sign-in failed");
    }
    const data = await res.json();
    localStorage.setItem("pcos_token", data.token);
    setToken(data.token);
    setUser(data.user);
  }, []);

  const setupPassword = useCallback(async (password: string, confirmPassword: string) => {
    const savedToken = localStorage.getItem("pcos_token");
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (savedToken) headers["Authorization"] = `Bearer ${savedToken}`;

    const res = await fetch("/api/auth/setup-password", {
      method: "POST",
      headers,
      body: JSON.stringify({ password, confirmPassword }),
      credentials: "include",
    });
    if (!res.ok) {
      const data = await res.json();
      throw new Error(data.message || "Password setup failed");
    }
    const data = await res.json();
    setUser(data.user);
  }, []);

  const completeOnboarding = useCallback(async () => {
    const savedToken = localStorage.getItem("pcos_token");
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (savedToken) headers["Authorization"] = `Bearer ${savedToken}`;

    const res = await fetch("/api/auth/onboarding", {
      method: "PATCH",
      headers,
      credentials: "include",
    });
    if (res.ok) {
      const userData = await res.json();
      setUser(userData);
    }
  }, []);

  const logout = useCallback(async () => {
    const savedToken = localStorage.getItem("pcos_token");
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
        headers: savedToken ? { Authorization: `Bearer ${savedToken}` } : {},
      });
    } catch (error) {
      console.error("Logout request failed:", error);
    }
    localStorage.removeItem("pcos_token");
    setToken(null);
    setUser(null);
  }, []);

  const updateLanguage = useCallback(async (language: string) => {
    const savedToken = localStorage.getItem("pcos_token");
    const headers: Record<string, string> = { "Content-Type": "application/json" };
    if (savedToken) headers["Authorization"] = `Bearer ${savedToken}`;

    const res = await fetch("/api/auth/language", {
      method: "PATCH",
      headers,
      body: JSON.stringify({ language }),
      credentials: "include",
    });
    if (res.ok) {
      const userData = await res.json();
      setUser(userData);
    }
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, signup, loginWithGoogle, setupPassword, completeOnboarding, logout, updateLanguage }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
