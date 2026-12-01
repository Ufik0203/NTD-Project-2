import { StockController } from "@/controller/stock.controller";
import { AppVariabels, authMiddleware } from "@/middleware/auth.middleware";
import { idempotencyMiddleware } from "@/middleware/idempotency.middleware";
import { requirePermission } from "@/middleware/rbac.middleware";
import { Hono } from "hono";

export const stockRoute = new Hono<{ Variables: AppVariabels }>();
stockRoute.use("*", authMiddleware);
stockRoute.post(
  "/items",
  requirePermission("items:write"),
  StockController.createItem,
);
stockRoute.get(
  "/inventory",
  requirePermission("item:read"),
  StockController.getInventory,
);
stockRoute.put(
  "/in",
  requirePermission("item:write"),
  StockController.updateItem,
);
stockRoute.post(
  "/in",
  requirePermission("stock:in"),
  idempotencyMiddleware,
  StockController.stockIn,
);
stockRoute.post(
  "/out",
  requirePermission("stock:out"),
  idempotencyMiddleware,
  StockController.stockOut,
);
stockRoute.post(
  "/transfer",
  requirePermission("stock:transfer"),
  idempotencyMiddleware,
  StockController.transfer,
);
stockRoute.get(
  "movements",
  requirePermission("item:read"),
  StockController.listMovements,
);
stockRoute.get(
  "/audit-logs",
  requirePermission("audit:read"),
  StockController.listAuditLogs,
);
