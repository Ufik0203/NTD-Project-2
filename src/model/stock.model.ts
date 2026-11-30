import { pool } from "@/lib/connection";
import { PoolConnection } from "mysql2/promise";

export const StockModel = {
  async getWarehouses() {
    const [rows] = await pool.query(
      `SELECT id, code, name, location FROM warehouses order BY id ASC`,
    );
    return rows;
  },

  async getInventoryMatrix() {
    const [rows] = await pool.query(
      `SELECT 
        i.id AS item_id,
        i.sku,
        i.name AS item_name,
        i.unit,
        i.min_stock,
        w.id AS warehouse_id,
        w.code AS warehouse_code,
        w.name AS warehouse_name,
        COALESCE(s.quantity, 0) AS quantity
       FROM items i
       CROSS JOIN warehouses w
       LEFT JOIN stocks s ON s.item_id = i.id AND s.warehouse_id = w.id
       ORDER BY i.sku ASC, w.id ASC`,
    );
    return rows;
  },

  async createItem(
    conn: PoolConnection,
    data: { sku: string; name: string; unit: string; minStock: number },
  ) {
    const [res]: any = await conn.query(
      `INSERT INTO items (sku, name, unit, min_stock) VALUES (?, ?, ?, ?)`,
      [data.sku, data.name, data.unit, data.minStock],
    );
    return res.insertId as number;
  },

  async getItemById(conn: PoolConnection | typeof pool, id: number) {
    const [rows]: any = await conn.query(
      `SELECT * FROM items WHERE id = ? LIMIT 1`,
      [id],
    );
    return rows[0] || null;
  },

  async updateItem(
    conn: PoolConnection,
    id: number,
    data: { name: string; unit: string; minStock: number },
  ) {
    await conn.query(
      `UPDATE items SET name = ?, unit = ?, min_stock = ? where id = ?`,
      [data.name, data.unit, data.minStock, id],
    );
  },

  async lockStockRow(
    conn: PoolConnection,
    warehouseId: number,
    itemId: number,
  ): Promise<number> {
    await conn.query(
      `INSERT IGNORE INTO stocks (warehouse_id, item_id, quantity) VALUES (?, ?, 0)`,
      [warehouseId, itemId],
    );
    const [rows]: any = await conn.query(
      `SELECT quantity FROM stocks WHERE warehouse_id = ? AND item_id = ? FOR UPDATE`,
      [warehouseId, itemId],
    );
    return rows[0].quantity as number;
  },

  async setStockQuantity(
    conn: PoolConnection,
    warehouseId: number,
    itemId: number,
    newQty: number,
  ) {
    await conn.query(
      `UPDATE stocks SET quantity = ? WHERE warehouse_id = ? AND item_id = ?`,
      [newQty, warehouseId, itemId],
    );
  },

  async insertMovement(
    conn: PoolConnection,
    data: {
      referenceNo: string;
      type: "IN" | "OUT" | "TRANSFER";
      itemId: number;
      fromWarehouseId: number | null;
      toWarehouseId: number | null;
      quantity: number;
      notes?: string;
      createdBy: number;
    },
  ) {
    const [res]: any = await conn.query(
      `INSERT INTO stock_movements (reference_no, type, item_id, from_warehouse_id, to_warehouse_id, quantity, notes, created_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        data.referenceNo,
        data.type,
        data.itemId,
        data.fromWarehouseId,
        data.toWarehouseId,
        data.quantity,
        data.notes || null,
        data.createdBy,
      ],
    );
    return res.insertId as number;
  },

  async getMovements(limit = 100) {
    const [rows] = await pool.query(
      `SELECT 
        m.id, m.reference_no, m.type, m.type, m.quantity, m.notes, m.created_at,
        i.sku, i.name AS item_name, i.unit,
        wf.name AS from_warehouse_name, wt.name AS to_warehouse_name,
        u.username AS created_by_username,
      FROM stock_movement m
      INNER JOIN items i on i.id = m.item_id
      LEFT JOIN warehouses wf ON wf.id = m.from_warehouse_id
      LEFT JOIN warehouses wt ON wt.id = m.to_warehouse_id
      INNER JOIN users u ON u.id = m.created_by
      ORDER BY m.id DESC
      LIMIT ?`,
      [limit],
    );
    return rows;
  },
};
