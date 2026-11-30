import { withTransaction } from "@/db/transaction";
import { hashPassword, JwtUserPayload } from "@/lib/crypto";
import { BadRequestError, ConflictError } from "@/lib/errors";
import { RbacModel } from "@/model/rbac.model";
import { UserModel } from "@/model/user.model";
import { AuditService } from "./audit.service";

export const UserService = {
  async listUsersAndRoles() {
    const [users, roles] = await Promise.all([
      UserModel.findAll(),
      RbacModel.getAllRoles(),
    ]);
    return { users, roles };
  },

  async createUser(
    actor: JwtUserPayload,
    input: {
      username: string;
      fullName: string;
      password: string;
      roleId: number;
    },
    ipAddress?: string,
  ) {
    const existing = await UserModel.findByUsername(input.username);
    if (existing)
      throw new ConflictError(
        "Username already exists, please use different username",
      );
    const passwordHash = await hashPassword(input.password);
    return withTransaction(async (conn) => {
      const newId = await UserModel.create(conn, {
        username: input.username,
        fullName: input.fullName,
        passwordHash,
        roleId: input.roleId,
      });
      const created = await UserModel.findById(newId, conn);
      await AuditService.record(
        {
          actorId: actor.userId,
          actorUsername: actor.username,
          actorRole: actor.roleName,
          action: "CREATE",
          entityType: "users",
          entityId: newId,
          newValues: created,
          ipAddress,
        },
        conn,
      );
      return created;
    });
  },

  async updateUser(
    actor: JwtUserPayload,
    targetId: number,
    input: { fullName: string; roleId: number; isActive: boolean },
    ipAddress?: string,
  ) {
    return withTransaction(async (conn) => {
      const oldUser = await UserModel.findById(targetId, conn);
      if (!oldUser) throw new BadRequestError("User not found");

      await UserModel.update(conn, targetId, {
        fullName: input.fullName,
        roleId: input.roleId,
        isActive: input.isActive ? 1 : 0,
      });
      const updatedUser = await UserModel.findById(targetId, conn);
      await AuditService.record(
        {
          actorId: actor.userId,
          actorUsername: actor.username,
          actorRole: actor.roleName,
          action: "UPDATE",
          entityType: "users",
          entityId: targetId,
          oldValues: oldUser,
          newValues: updatedUser,
          ipAddress,
        },
        conn,
      );
      return updatedUser;
    });
  },

  async deactivateUser(
    actor: JwtUserPayload,
    targetId: number,
    ipAddress?: string,
  ) {
    if (actor.userId === targetId) {
      throw new BadRequestError("Unable to deactivate your own account");
    }
    return withTransaction(async (conn) => {
      const oldUser = await UserModel.findById(targetId, conn);
      if (!oldUser) throw new BadRequestError("User not found");
      await UserModel.softDelete(conn, targetId);
      const updatedUser = await UserModel.findById(targetId, conn);
      await AuditService.record(
        {
          actorId: actor.userId,
          actorUsername: actor.username,
          actorRole: actor.roleName,
          action: "DELETE",
          entityType: "users",
          entityId: targetId,
          oldValues: oldUser,
          newValues: updatedUser,
          ipAddress,
        },
        conn,
      );
      return updatedUser;
    });
  },
};
