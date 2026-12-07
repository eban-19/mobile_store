"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { ApiError, authApi } from "@/lib/api";
import type { UserSummary } from "@/lib/types";

interface AuthContextValue {
  user: UserSummary | null;
  isLoading: boolean;
  isAdmin: boolean;
  refreshUser: () => Promise<UserSummary | null>;
  login: (identifier: string, password: string) => Promise<UserSummary>;
  register: (input: {
    firstName: string;
    lastName: string;
    phone: string;
    email?: string | null;
    password: string;
  }) => Promise<UserSummary>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const res = await authApi.me();
      setUser(res.data.user);
      return res.data.user;
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setUser(null);
      }
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (identifier: string, password: string) => {
    const res = await authApi.login({ identifier, password });
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(
    async (input: {
      firstName: string;
      lastName: string;
      phone: string;
      email?: string | null;
      password: string;
    }) => {
      const res = await authApi.register(input);
      setUser(res.data.user);
      return res.data.user;
    },
    []
  );

  const logout = useCallback(async () => {
    await authApi.logout();
    setUser(null);
  }, []);

  const isAdmin = Boolean(user?.roles.includes("ADMIN"));

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAdmin,
        refreshUser,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
