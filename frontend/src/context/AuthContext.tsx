import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, getErrorMessage } from "@/lib/api";
import type { User } from "@/types";
import toast from "react-hot-toast";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  register: (payload: Record<string, unknown>) => Promise<void>;
  logout: () => Promise<void>;
  logoutAllDevices: () => Promise<void>;
  refreshUser: () => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  setUser: (u: User | null) => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = async () => {
    try {
      // No localStorage-token gate here on purpose: even if the short-lived
      // access token was never persisted (or expired while the tab was
      // closed), the axios response interceptor will transparently use the
      // httpOnly refresh-token cookie to mint a new one and retry this call.
      const { data } = await api.get("/auth/me");
      setUser(data.user);
    } catch {
      localStorage.removeItem("cf_token");
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  const login = async (email: string, password: string, rememberMe = false) => {
    try {
      const { data } = await api.post("/auth/login", { email, password, rememberMe });
      localStorage.setItem("cf_token", data.token);
      setUser(data.user);
      toast.success(`Welcome back, ${data.user.name.split(" ")[0]}!`);
    } catch (err) {
      toast.error(getErrorMessage(err));
      throw err;
    }
  };

  const register = async (payload: Record<string, unknown>) => {
    try {
      const { data } = await api.post("/auth/register", payload);
      localStorage.setItem("cf_token", data.token);
      setUser(data.user);
      toast.success("Account created! Check your email to verify your address.");
    } catch (err) {
      toast.error(getErrorMessage(err));
      throw err;
    }
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } finally {
      localStorage.removeItem("cf_token");
      setUser(null);
      toast.success("Logged out.");
    }
  };

  const logoutAllDevices = async () => {
    try {
      await api.post("/auth/logout?all=true");
    } finally {
      localStorage.removeItem("cf_token");
      setUser(null);
      toast.success("Logged out of all devices.");
    }
  };

  const resendVerificationEmail = async () => {
    try {
      await api.post("/auth/resend-verification");
      toast.success("Verification email sent — check your inbox.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, logoutAllDevices, refreshUser, resendVerificationEmail, setUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};
