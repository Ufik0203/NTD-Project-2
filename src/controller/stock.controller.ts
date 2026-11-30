import { AppVariabels } from "@/middleware/auth.middleware";
import { AuditService } from "@/services/audit.service";
import { StockService } from "@/services/stock.service";
import { Context } from "hono";
import z from "zod";

const itemSchema = z.object({
  sku: z.string().min(2).max(100),
  name: z.string().min(2).max(155),
  unit: z.string().min(1).max(20),
  minStock: z.number().int().min(0),
});

const updateItemSchema = z.object({
  name: z.string().min(2).max(150),
  unit: z.string().min(1).max(20),
  minStock: z.number().int().min(0),
});

const stockInSchema = z.object({
  itemId: z.number().int().positive(),
  toWarehouseId: z.number().int().positive(),
  quantity: z.number().int().positive(),
  notes: z.string().optional(),
});

const stockOutSchema = z.object({
  itemId: z.number().int().positive(),
  fromWarehouseId: z.number().int().positive(),
  quantity: z.number().int().positive(),
  notes: z.string().optional(),
});

const transferSchema = z.object({
  itemId: z.number().int().positive(),
  fromWarehouseId: z.number().int().positive(),
  toWarehouseId: z.number().int().positive(),
  quantity: z.number().int().positive(),
  notes: z.string().optional(),
});

export const StockController = {
  async getInventory(c: Context) {
    const data = await StockService.getDashboardData();
    return c.json({ success: true, data });
  },

  async createItem(c: Context<{ Variables: AppVariabels }>) {
    const actor = c.get("user");
    const payload = itemSchema.parse(await c.req.json());
    const ip = c.req.header("x-forwarded-for") || "127.0.0.1";
    const created = await StockService.createItem(actor, payload, ip);
    return c.json({ success: true, data: created }, 201);
  },

  async updateItem(c: Context<{ Variables: AppVariabels }>) {
    const actor = c.get("user");
    const id = Number(c.req.param("id"));
    const payload = updateItemSchema.parse(await c.req.json());
    const ip = c.req.header("x-forwarded-for") || "127.0.0.1";
    const updated = await StockService.updateItem(actor, id, payload, ip);
    return c.json({ success: true, data: updated });
  },

  async stockIn(c: Context<{ Variables: AppVariabels }>) {
    const actor = c.get("user");
    const payload = stockInSchema.parse(await c.req.json());
    const ip = c.req.header("x-forwareded-for") || "127.0.0.1";
    const result = await StockService.stockIn(actor, payload, ip);
    return c.json({ success: true, data: result }, 201);
  },

  async stockOut(c: Context<{ Variables: AppVariabels }>) {
    const actor = c.get("user");
    const payload = stockOutSchema.parse(await c.req.json());
    const ip = c.req.header("x-forwarded-for") || "127.0.0.1";
    const result = await StockService.stockOut(actor, payload, ip);
    return c.json({ success: true, data: result }, 201);
  },

  async transfer(c: Context<{ Variables: AppVariabels }>) {
    const actor = c.get("user");
    const payload = transferSchema.parse(await c.req.json());
    const ip = c.req.header("x-forwarded-for") || "127.0.0.1";
    const result = await StockService.transferStock(actor, payload, ip);
    return c.json({ success: true, data: result }, 201);
  },

  async listMovements(c: Context) {
    const data = await StockService.listMovements();
    return c.json({ success: true, data });
  },

  async listAuditLogs(c: Context) {
    const data = await AuditService.listlogs(150);
    return c.json({ success: true, data });
  },
};
