import { pool } from "@/lib/connection";
import { PoolConnection } from "mysql2/promise";

export interface AuditLogInput {
  acotorId: number | null;
  actorUsername: string;
  actorRole: string;
  action:
    | "CREATE"
    | "UPDATE"
    | "DELETE"
    | "STOCK_IN"
    | "STOCK_OUT"
    | "STOCK_TRANSFER"
    | "LOGIN";
  entityType: string;
  entityId: string | number;
  oldValues?: unknown;
  newValues?: unknown;
  ipAddress?: string;
}

export const AuditModel = {
  async insert(conn: PoolConnection | typeof pool, entry: AuditLogInput) {
    await conn.query(
      `INSERT INTO audit_logs
        (actor_id, actor_username, actor_role, action, entity_type, entity_id, old_values, new_values, ip_address)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        entry.acotorId,
        entry.actorUsername,
        entry.actorRole,
        entry.action,
        entry.entityType,
        String(entry.entityId),
        entry.oldValues ? JSON.stringify(entry.oldValues) : null,
        entry.newValues ? JSON.stringify(entry.newValues) : null,
        entry.ipAddress || null,
      ],
    );
  },

  async findRecent(limit = 100) {
    const [rows] = await pool.query(
      `SELECT id, actor_id, actor_username, actor_role, action, entity_type, entity_id, old_values, new_values, ip_address, created_at
        FROM audit_logs
        ORDER BY id DESC
        LIMIT ?`,
      [limit],
    );
    return rows;
  },
};
