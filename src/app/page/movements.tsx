"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/hooks/useApi";
import { AuthUser } from "@/hooks/useAuth";
import { Table } from "@/components/Table";
import { Badge } from "@/components/Badge";

export default function MovementsPage({ user }: { user: AuthUser }) {
  const [movements, setMovements] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [subTab, setSubTab] = useState<"MOVEMENTS" | "AUDIT">("MOVEMENTS");

  const canAudit = user.permissions.includes("audit:read");

  useEffect(() => {
    apiFetch<any[]>("/stocks/movements")
      .then(setMovements)
      .catch(() => {});
    if (canAudit) {
      apiFetch<any[]>("/stocks/audit-logs")
        .then(setAuditLogs)
        .catch(() => {});
    }
  }, [canAudit]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={() => setSubTab("MOVEMENTS")}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              subTab === "MOVEMENTS"
                ? "bg-slate-900 text-white"
                : "bg-white text-slate-600 border"
            }`}
          >
            Mutasi Stok ({movements.length})
          </button>
          {canAudit && (
            <button
              onClick={() => setSubTab("AUDIT")}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                subTab === "AUDIT"
                  ? "bg-slate-900 text-white"
                  : "bg-white text-slate-600 border"
              }`}
            >
              Audit Log CRUD Rinci ({auditLogs.length})
            </button>
          )}
        </div>
      </div>

      {subTab === "MOVEMENTS" ? (
        <Table
          headers={[
            "Referensi",
            "Tipe",
            "Barang",
            "Asal",
            "Tujuan",
            "Qty",
            "Oleh",
            "Waktu",
          ]}
        >
          {movements.map((m) => (
            <tr key={m.id}>
              <td className="px-4 py-3 font-mono text-xs">{m.reference_no}</td>
              <td className="px-4 py-3">
                <Badge
                  color={
                    m.type === "IN"
                      ? "green"
                      : m.type === "OUT"
                        ? "red"
                        : "blue"
                  }
                >
                  {m.type}
                </Badge>
              </td>
              <td className="px-4 py-3">
                {m.sku} - {m.item_name}
              </td>
              <td className="px-4 py-3 text-xs">
                {m.from_warehouse_name || "-"}
              </td>
              <td className="px-4 py-3 text-xs">
                {m.to_warehouse_name || "-"}
              </td>
              <td className="px-4 py-3 font-semibold">
                {m.quantity} {m.unit}
              </td>
              <td className="px-4 py-3 text-xs">{m.created_by_username}</td>
              <td className="px-4 py-3 text-xs text-slate-500">
                {new Date(m.created_at).toLocaleString("id-ID")}
              </td>
            </tr>
          ))}
        </Table>
      ) : (
        <Table
          headers={[
            "Waktu",
            "Aktor (Role)",
            "Aksi",
            "Entitas",
            "Data Sebelum (Old)",
            "Data Sesudah (New)",
          ]}
        >
          {auditLogs.map((log) => (
            <tr key={log.id} className="align-top">
              <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                {new Date(log.created_at).toLocaleString("id-ID")}
              </td>
              <td className="px-4 py-3 text-xs">
                <div className="font-semibold">{log.actor_username}</div>
                <div className="text-slate-400">{log.actor_role}</div>
              </td>
              <td className="px-4 py-3">
                <Badge color="amber">{log.action}</Badge>
              </td>
              <td className="px-4 py-3 font-mono text-xs">
                {log.entity_type} #{log.entity_id}
              </td>
              <td className="px-4 py-3">
                <pre className="max-w-xs overflow-x-auto rounded bg-slate-100 p-1.5 text-[11px]">
                  {log.old_values
                    ? JSON.stringify(log.old_values, null, 1)
                    : "-"}
                </pre>
              </td>
              <td className="px-4 py-3">
                <pre className="max-w-xs overflow-x-auto rounded bg-slate-100 p-1.5 text-[11px]">
                  {log.new_values
                    ? JSON.stringify(log.new_values, null, 1)
                    : "-"}
                </pre>
              </td>
            </tr>
          ))}
        </Table>
      )}
    </div>
  );
}
