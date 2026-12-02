"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "@/components/Modal";
import { Input } from "@/components/Input";
import { Select } from "@/components/Select";
import { Button } from "@/components/Button";
import { apiFetch } from "@/hooks/useApi";

export type StockActionType = "NEW_ITEM" | "IN" | "OUT" | "TRANSFER";

export function StockActionModal({
  type,
  warehouses,
  items,
  onClose,
  onSuccess,
}: {
  type: StockActionType | null;
  warehouses: any[];
  items: any[];
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [sku, setSku] = useState("");
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("PCS");
  const [minStock, setMinStock] = useState(5);

  const [itemId, setItemId] = useState<number>(0);
  const [fromWh, setFromWh] = useState<number>(0);
  const [toWh, setToWh] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Sinkronkan state pilihan default saat data items & warehouses selesai di-fetch atau modal dibuka
  useEffect(() => {
    if (items.length > 0 && !items.some((it) => it.item_id === itemId)) {
      setItemId(items[0].item_id);
    }
  }, [items, itemId]);

  useEffect(() => {
    if (warehouses.length > 0) {
      if (!warehouses.some((w) => w.id === fromWh)) {
        setFromWh(warehouses[0].id);
      }
      if (!warehouses.some((w) => w.id === toWh)) {
        setToWh(warehouses[1]?.id || warehouses[0].id);
      }
    }
  }, [warehouses, fromWh, toWh]);

  useEffect(() => {
    if (type) {
      setError("");
      setQuantity(1);
      setNotes("");
    }
  }, [type]);

  if (!type) return null;

  const titles: Record<StockActionType, string> = {
    NEW_ITEM: "Tambah Master Barang Baru",
    IN: "Catat Barang Masuk (Stock IN)",
    OUT: "Catat Barang Keluar (Stock OUT)",
    TRANSFER: "Transfer Stok Antar Gudang",
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (type === "NEW_ITEM") {
        await apiFetch("/stocks/items", {
          method: "POST",
          body: JSON.stringify({ sku, name, unit, minStock: Number(minStock) }),
        });
      } else if (type === "IN") {
        await apiFetch("/stocks/in", {
          method: "POST",
          idempotent: true,
          body: JSON.stringify({
            itemId: Number(itemId),
            toWarehouseId: Number(toWh),
            quantity: Number(quantity),
            notes,
          }),
        });
      } else if (type === "OUT") {
        await apiFetch("/stocks/out", {
          method: "POST",
          idempotent: true,
          body: JSON.stringify({
            itemId: Number(itemId),
            fromWarehouseId: Number(fromWh),
            quantity: Number(quantity),
            notes,
          }),
        });
      } else if (type === "TRANSFER") {
        await apiFetch("/stocks/transfer", {
          method: "POST",
          idempotent: true,
          body: JSON.stringify({
            itemId: Number(itemId),
            fromWarehouseId: Number(fromWh),
            toWarehouseId: Number(toWh),
            quantity: Number(quantity),
            notes,
          }),
        });
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={Boolean(type)} title={titles[type]} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded bg-red-50 p-2.5 text-xs text-red-700">
            {error}
          </div>
        )}

        {type === "NEW_ITEM" ? (
          <>
            <Input
              label="SKU"
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              required
              placeholder="ELC-010"
            />
            <Input
              label="Nama Barang"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Satuan"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                required
              />
              <Input
                label="Minimum Stok"
                type="number"
                value={minStock}
                onChange={(e) => setMinStock(Number(e.target.value))}
                required
              />
            </div>
          </>
        ) : (
          <>
            <Select
              label="Pilih Barang"
              value={itemId}
              onChange={(e) => setItemId(Number(e.target.value))}
            >
              {items.map((it) => (
                <option key={it.item_id} value={it.item_id}>
                  {it.sku} - {it.item_name}
                </option>
              ))}
            </Select>

            {(type === "OUT" || type === "TRANSFER") && (
              <Select
                label="Dari Gudang"
                value={fromWh}
                onChange={(e) => setFromWh(Number(e.target.value))}
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.code} - {w.name}
                  </option>
                ))}
              </Select>
            )}

            {(type === "IN" || type === "TRANSFER") && (
              <Select
                label="Ke Gudang"
                value={toWh}
                onChange={(e) => setToWh(Number(e.target.value))}
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.code} - {w.name}
                  </option>
                ))}
              </Select>
            )}

            <Input
              label="Jumlah"
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              required
            />
            <Input
              label="Catatan Referensi"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" disabled={submitting}>
            {submitting ? "Memproses..." : "Simpan Transaksi"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
