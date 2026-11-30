import { withTransaction } from "@/db/transaction";
import { JwtUserPayload } from "@/lib/crypto";
import { StockModel } from "@/model/stock.model";
import { AuditService } from "./audit.service";
import { BadRequestError } from "@/lib/errors";

function generateRef(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
}

export const StockService = {
  async getDashboardData() {
    const [warehouses, matrix] = await Promise.all([
      StockModel.getWarehouses(),
      StockModel.getInventoryMatrix(),
    ]);
    return { warehouses, matrix };
  },

  async createItem(
    actor: JwtUserPayload,
    input: { sku: string; name: string; unit: string; minStock: number },
    ipAddress?: string,
  ) {
    return withTransaction(async (conn) => {
      const itemId = await StockModel.createItem(conn, input);
      const created = await StockModel.getItemById(conn, itemId);

      await AuditService.record(
        {
          actorId: actor.userId,
          actorUsername: actor.username,
          actorRole: actor.roleName,
          action: "CREATE",
          entityType: "items",
          entityId: itemId,
          newValues: created,
          ipAddress,
        },
        conn,
      );
      return created;
    });
  },

  async updateItem(
    actor: JwtUserPayload,
    itemId: number,
    input: { name: string; unit: string; minStock: number },
    ipAddress?: string,
  ) {
    return withTransaction(async (conn) => {
      const oldItem = await StockModel.getItemById(conn, itemId);
      if (!oldItem) throw new BadRequestError("Item not found");
      await StockModel.updateItem(conn, itemId, input);
      const updated = await StockModel.updateItem(conn, itemId, input);
      await AuditService.record(
        {
          actorId: actor.userId,
          actorUsername: actor.username,
          actorRole: actor.roleName,
          action: "UPDATE",
          entityType: "items",
          entityId: itemId,
          oldValues: oldItem,
          newValues: updated,
          ipAddress,
        },
        conn,
      );
      return updated;
    });
  },

  async stockIn(
    actor: JwtUserPayload,
    input: {
      itemId: number;
      toWarehouseId: number;
      quantity: number;
      notes?: string;
    },
    ipAddress?: string,
  ) {
    if (input.quantity <= 0)
      throw new BadRequestError("Must be greater than 0");
    return withTransaction(async (conn) => {
      const oldQty = await StockModel.lockStockRow(
        conn,
        input.toWarehouseId,
        input.itemId,
      );
      const newQty = oldQty + input.quantity;
      await StockModel.setStockQuantity(
        conn,
        input.toWarehouseId,
        input.itemId,
        newQty,
      );
      const referenceNo = generateRef("IN");
      const movementId = await StockModel.insertMovement(conn, {
        referenceNo,
        type: "IN",
        itemId: input.itemId,
        fromWarehouseId: null,
        toWarehouseId: input.toWarehouseId,
        quantity: input.quantity,
        notes: input.notes,
        createdBy: actor.userId,
      });
      await AuditService.record(
        {
          actorId: actor.userId,
          actorUsername: actor.username,
          actorRole: actor.roleName,
          action: "STOCK_IN",
          entityType: "stocks",
          entityId: `${input.toWarehouseId}:${input.itemId}`,
          oldValues: {
            warehouse_id: input.toWarehouseId,
            item_id: input.itemId,
            quantity: oldQty,
          },
          newValues: {
            warehouse_id: input.toWarehouseId,
            item_id: input.itemId,
            quantity: newQty,
            reference_no: referenceNo,
          },
          ipAddress,
        },
        conn,
      );
      return { movementId, referenceNo, newQuantity: newQty };
    });
  },

  async stockOut(
    actor: JwtUserPayload,
    input: {
      itemId: number;
      fromWarehouseId: number;
      quantity: number;
      notes?: string;
    },
    ipAddress?: string,
  ) {
    if (input.quantity <= 0)
      throw new BadRequestError("Must be greater than 0");
    return withTransaction(async (conn) => {
      const oldQty = await StockModel.lockStockRow(
        conn,
        input.fromWarehouseId,
        input.itemId,
      );
      if (oldQty < input.quantity) {
        throw new BadRequestError(
          `Insufficient stock. Available: ${oldQty}, requested: ${input.quantity}`,
        );
      }
      const newQty = oldQty - input.quantity;
      await StockModel.setStockQuantity(
        conn,
        input.fromWarehouseId,
        input.itemId,
        newQty,
      );
      const referenceNo = generateRef("OUT");
      const movementId = await StockModel.insertMovement(conn, {
        referenceNo,
        type: "OUT",
        itemId: input.itemId,
        fromWarehouseId: input.fromWarehouseId,
        toWarehouseId: null,
        quantity: input.quantity,
        notes: input.notes,
        createdBy: actor.userId,
      });
      await AuditService.record(
        {
          actorId: actor.userId,
          actorUsername: actor.username,
          actorRole: actor.roleName,
          action: "STOCK_OUT",
          entityType: "stocks",
          entityId: `${input.fromWarehouseId}:${input.itemId}`,
          oldValues: {
            warehouse_id: input.fromWarehouseId,
            item_id: input.itemId,
            quantity: oldQty,
          },
          newValues: {
            warehouse_id: input.fromWarehouseId,
            item_id: input.itemId,
            quantity: newQty,
            reference_no: referenceNo,
          },
          ipAddress,
        },
        conn,
      );
      return { movementId, referenceNo, newQuantity: newQty };
    });
  },

  async transferStock(
    actor: JwtUserPayload,
    input: {
      itemId: number;
      fromWarehouseId: number;
      toWarehouseId: number;
      quantity: number;
      notes?: string;
    },
    ipAddress?: string,
  ) {
    if (input.quantity <= 0)
      throw new BadRequestError("Transfer must be greater than 0");
    if (input.fromWarehouseId === input.toWarehouseId) {
      throw new BadRequestError(
        "The origin and destination warehouses cannot be the same",
      );
    }
    return withTransaction(async (conn) => {
      const [firstWh, secondWh] =
        input.fromWarehouseId < input.toWarehouseId
          ? [input.fromWarehouseId, input.toWarehouseId]
          : [input.toWarehouseId, input.fromWarehouseId];
      const firstQty = await StockModel.lockStockRow(
        conn,
        firstWh,
        input.itemId,
      );
      const secondQty = await StockModel.lockStockRow(
        conn,
        secondWh,
        input.itemId,
      );
      const oldFromQty =
        input.fromWarehouseId === firstWh ? firstQty : secondQty;
      const oldToQty = input.toWarehouseId === firstWh ? firstQty : secondQty;
      if (oldFromQty < input.quantity) {
        throw new BadRequestError(
          `Insufficient stock in the source warehouse (available: ${oldFromQty})`,
        );
      }
      const newFromQty = oldFromQty - input.quantity;
      const newToQty = oldToQty + input.quantity;
      await StockModel.setStockQuantity(
        conn,
        input.fromWarehouseId,
        input.itemId,
        newFromQty,
      );
      await StockModel.setStockQuantity(
        conn,
        input.toWarehouseId,
        input.itemId,
        newToQty,
      );
      const referenceNo = generateRef("TRF");
      const movementId = await StockModel.insertMovement(conn, {
        referenceNo,
        type: "TRANSFER",
        itemId: input.itemId,
        fromWarehouseId: input.fromWarehouseId,
        toWarehouseId: input.toWarehouseId,
        quantity: input.quantity,
        notes: input.notes,
        createdBy: actor.userId,
      });
      await AuditService.record(
        {
          actorId: actor.userId,
          actorUsername: actor.username,
          actorRole: actor.roleName,
          action: "STOCK_TRANSFER",
          entityType: "stocks",
          entityId: `ITEM-${input.itemId}`,
          oldValues: {
            from_warehouse_id: input.fromWarehouseId,
            from_qty: oldFromQty,
            to_warehouse_id: input.toWarehouseId,
            to_qty: oldToQty,
          },
          newValues: {
            reference_no: referenceNo,
            from_warehouse_id: input.fromWarehouseId,
            from_qty: newFromQty,
            to_warehouse_id: input.toWarehouseId,
            to_qty: newToQty,
          },
          ipAddress,
        },
        conn,
      );
      return { movementId, referenceNo, fromQty: newFromQty, toQty: newToQty };
    });
  },

  async listMovements() {
    return StockModel.getMovements(100);
  },
};
