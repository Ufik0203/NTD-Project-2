import { pool } from "@/lib/connection";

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
};
