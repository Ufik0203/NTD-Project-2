"use client";

import React, { useEffect, useState, useCallback } from "react";
import { apiFetch } from "@/hooks/useApi";
import { AuthUser } from "@/hooks/useAuth";
import { Table } from "@/components/Table";
import { Badge } from "@/components/Badge";
import { Button } from "@/components/Button";
import {
  StockActionModal,
  StockActionType,
} from "@/feature/inventory/StockActionModal";

export default function InventoryPage({ user }: { user: AuthUser }) {
  const [warehouses, setWarehouses] = useState<any[]>([]);
  const [groupedItems, setGroupedItems] = useState<any[]>([]);
  const [modalAction, setModalAction] = useState<StockActionType | null>(null);

  const can = (p: string) => user.permissions.includes(p);

  const loadData = useCallback(async () => {
    const res = await apiFetch<{ warehouses: any[]; matrix: any[] }>(
      "/stocks/inventory",
    );
    setWarehouses(res.warehouses);

    const map = new Map<number, any>();
    for (const row of res.matrix) {
      if (!map.has(row.item_id)) {
        map.set(row.item_id, {
          item_id: row.item_id,
          sku: row.sku,
          item_name: row.item_name,
          unit: row.unit,
          min_stock: row.min_stock,
          stocks: {},
          total: 0,
        });
      }
      const item = map.get(row.item_id);
      item.stocks[row.warehouse_id] = Number(row.quantity);
      item.total += Number(row.quantity);
    }
    setGroupedItems(Array.from(map.values()));
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const headers = [
    "SKU",
    "Nama Barang",
    ...warehouses.map((w) => w.code),
    "Total Stok",
    "Status",
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Matriks Stok Multi-Gudang
          </h2>
          <p className="text-xs text-slate-500">
            Pemantauan stok real-time lintas lokasi gudang
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {can("item:write") && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setModalAction("NEW_ITEM")}
            >
              + Barang Baru
            </Button>
          )}
          {can("stock:in") && (
            <Button size="sm" onClick={() => setModalAction("IN")}>
              + Stock IN
            </Button>
          )}
          {can("stock:out") && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setModalAction("OUT")}
            >
              - Stock OUT
            </Button>
          )}
          {can("stock:transfer") && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setModalAction("TRANSFER")}
            >
              ⇄ Transfer Gudang
            </Button>
          )}
        </div>
      </div>

      <Table headers={headers}>
        {groupedItems.map((item) => (
          <tr key={item.item_id} className="hover:bg-slate-50">
            <td className="px-4 py-3 font-mono text-xs font-semibold">
              {item.sku}
            </td>
            <td className="px-4 py-3 font-medium">{item.item_name}</td>
            {warehouses.map((w) => (
              <td key={w.id} className="px-4 py-3">
                {item.stocks[w.id] ?? 0}{" "}
                <span className="text-xs text-slate-400">{item.unit}</span>
              </td>
            ))}
            <td className="px-4 py-3 font-bold">
              {item.total} {item.unit}
            </td>
            <td className="px-4 py-3">
              {item.total <= item.min_stock ? (
                <Badge color="red">Stok Menipis (Min: {item.min_stock})</Badge>
              ) : (
                <Badge color="green">Aman</Badge>
              )}
            </td>
          </tr>
        ))}
      </Table>

      <StockActionModal
        type={modalAction}
        warehouses={warehouses}
        items={groupedItems}
        onClose={() => setModalAction(null)}
        onSuccess={loadData}
      />
    </div>
  );
}
