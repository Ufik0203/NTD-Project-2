"use client";

import React, { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import InventoryPage from "./page/inventory";
import MovementsPage from "./page/movements";
import UsersPage from "./page/users";
import { Button } from "@/components/Button";
import { Badge } from "@/components/Badge";
import LoginPage from "./page/Login";

type ActivePage = "inventory" | "movements" | "users";

export default function SpaRootPage() {
  const { user, loading, login, logout, can } = useAuth();
  const [activePage, setActivePage] = useState<ActivePage>("inventory");

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Memuat sesi...
      </div>
    );
  }

  if (!user) {
    return <LoginPage onLogin={login} />;
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-6">
            <span className="text-base font-bold tracking-tight text-slate-900">
              WMS Enterprise
            </span>
            <nav className="flex gap-1">
              <button
                onClick={() => setActivePage("inventory")}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                  activePage === "inventory"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Inventory & Stok
              </button>
              <button
                onClick={() => setActivePage("movements")}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                  activePage === "movements"
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Mutasi & Audit Log
              </button>
              {can("user:read") && (
                <button
                  onClick={() => setActivePage("users")}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                    activePage === "users"
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  Manajemen User
                </button>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs font-semibold text-slate-900">
                {user.fullName}
              </div>
              <Badge color="slate">{user.roleName}</Badge>
            </div>
            <Button variant="secondary" size="sm" onClick={logout}>
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl p-4 sm:p-6">
        {activePage === "inventory" && <InventoryPage user={user} />}
        {activePage === "movements" && <MovementsPage user={user} />}
        {activePage === "users" && can("user:read") && (
          <UsersPage user={user} />
        )}
      </main>
    </div>
  );
}
