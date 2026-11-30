import { pool } from "@/lib/connection";
import { AuditLogInput, AuditModel } from "@/model/audit.model";
import { PoolConnection } from "mysql2/promise";

export const AuditService = {
  async record(entry: AuditLogInput, conn?: PoolConnection) {
    await AuditModel.insert(conn || pool, entry);
  },

  async listlogs(limit = 100) {
    return AuditModel.findRecent(limit);
  },
};
