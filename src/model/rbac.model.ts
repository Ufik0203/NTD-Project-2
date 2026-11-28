import { pool } from "@/lib/connection";

export const RbacModel = {
  async getPermissionsByRoleId(roleId: number): Promise<string[]> {
    const [rows]: any = await pool.query(
      `SELECT p.code
        FROM permissions p
        INNER JOIN role_permissions rp ON rp.permission_id = p.id
        WHERE rp.role_id = ?`,
      [roleId],
    );
    return rows.map((r: { code: string }) => r.code);
  },

  async getAllRoles() {
    const [rows] = await pool.query(
      `SELECT id, name, description FROM roles ORDER BY id ASC`,
    );
    return rows;
  },
};
