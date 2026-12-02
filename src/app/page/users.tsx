"use client";

import React, { useEffect, useState, useCallback } from "react";
import { apiFetch } from "@/hooks/useApi";
import { AuthUser } from "@/hooks/useAuth";
import { Table } from "@/components/Table";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import { Input } from "@/components/Input";
import { Select } from "@/components/Select";

export default function UsersPage({ user }: { user: AuthUser }) {
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [username, setUsername] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [roleId, setRoleId] = useState<number>(3);
  const [error, setError] = useState("");

  const canWrite = user.permissions.includes("user:write");

  const loadUsers = useCallback(async () => {
    const res = await apiFetch<{ users: any[]; roles: any[] }>("/users");
    setUsers(res.users);
    setRoles(res.roles);
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await apiFetch("/users", {
        method: "POST",
        body: JSON.stringify({
          username,
          fullName,
          password,
          roleId: Number(roleId),
        }),
      });
      setUsername("");
      setFullName("");
      setPassword("");
      loadUsers();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDeactivate = async (id: number) => {
    try {
      await apiFetch(`/users/${id}`, { method: "DELETE" });
      loadUsers();
    } catch (err: any) {
      alert(err.message);
    }
  };

  return (
    <div className="space-y-6">
      {canWrite && (
        <form
          onSubmit={handleCreate}
          className="rounded-lg border border-slate-200 bg-white p-4"
        >
          <h3 className="mb-3 text-sm font-bold text-slate-900">
            Tambah Pengguna Baru
          </h3>
          {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-5">
            <Input
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <Input
              placeholder="Nama Lengkap"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
            <Input
              placeholder="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Select
              value={roleId}
              onChange={(e) => setRoleId(Number(e.target.value))}
            >
              {roles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </Select>
            <Button type="submit">Simpan User</Button>
          </div>
        </form>
      )}

      <Table
        headers={["ID", "Username", "Nama Lengkap", "Role", "Status", "Aksi"]}
      >
        {users.map((u) => (
          <tr key={u.id}>
            <td className="px-4 py-3 text-xs">{u.id}</td>
            <td className="px-4 py-3 font-semibold">{u.username}</td>
            <td className="px-4 py-3">{u.full_name}</td>
            <td className="px-4 py-3">
              <Badge color="blue">{u.role_name}</Badge>
            </td>
            <td className="px-4 py-3">
              {u.is_active ? (
                <Badge color="green">Aktif</Badge>
              ) : (
                <Badge color="red">Nonaktif</Badge>
              )}
            </td>
            <td className="px-4 py-3">
              {canWrite && u.is_active === 1 && u.id !== user.id && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleDeactivate(u.id)}
                >
                  Nonaktifkan
                </Button>
              )}
            </td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
