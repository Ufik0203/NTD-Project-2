import { pool } from "@/lib/connection";
import { PoolConnection } from "mysql2/promise";

export const UserModel = {
  async findByUsername(username: string) {
    const [rows]: any = await pool.query(
      `SELECT u.id, u.username, u.full_name, u.password_hash, u.role_id, u.is_active, r.name AS role_name
        FROM users u
        INNER JOIN roles r ON r.id = u.role_id
        WHERE u.username = ? LIMIT 1`,
      [username],
    );
    return rows[0] || null;
  },

  async findById(id: number, conn?: PoolConnection) {
    const executor = conn || pool;
    const [rows]: any = await executor.query(
      `SELECT u.id, u.username, u.full_name, u.role_id, u.is_active, r.name AS role_name, u.created_at
        FROM users u
        INNER JOIN roles r ON r.id = u.role_id
        WHERE u.id = ? LIMIT 1`,
      [id],
    );
    return rows[0] || null;
  },

  async findAll() {
    const [rows] = await pool.query(
      `SELECT u.id, u.username, u.full_name, u.role_id, r.name AS role_name, u.is_active, u.created_at
        FROM users u
        INNER JOIN roles r ON r.id = u.role_id
        ORDER BY u.id DESC`,
    );
    return rows;
  },

  async create(
    conn: PoolConnection,
    data: {
      username: string;
      fullName: string;
      passwordHash: string;
      roleId: number;
    },
  ) {
    const [res]: any = await conn.query(
      `INSERT INTO users (username, full_name, password_hash, role_id) VALUES (?, ?, ?, ?)`,
      [data.username, data.fullName, data.passwordHash, data.roleId],
    );
    return res.insertId as number;
  },

  async update(
    conn: PoolConnection,
    id: number,
    data: { fullName: string; roleId: number; isActive: number },
  ) {
    await conn.query(
      `UPDATE users SET full_name = ?, role_id = ?,  is_active = ? WHERE id = ?`,
      [data.fullName, data.roleId, data.isActive, id],
    );
  },

  async softDelete(conn: PoolConnection, id: number) {
    await conn.query(`UPDATE users SET is_active = 0 WHERE id = ?`, [id]);
  },
};
