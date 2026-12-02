"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "./useApi";

export interface AuthUser {
  id: number;
  username: string;
  fullName: string;
  roleId: number;
  roleName: string;
  permissions: string[];
}

export function useAuth() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchMe = useCallback(async () => {
    try {
      const data = await apiFetch<AuthUser>("/auth/me");
      setUser(data);
    } catch (error) {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const login = async (username: string, password: string) => {
    const data = await apiFetch<AuthUser>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    });
    setUser(data);
  };

  const logout = async () => {
    await apiFetch("/auth/logout", { method: "POST" });
    setUser(null);
  };

  const can = (perm: string) => Boolean(user?.permissions.includes(perm));
  return { user, loading, login, logout, can, refreshUser: fetchMe };
}
