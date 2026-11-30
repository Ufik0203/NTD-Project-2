import { signAccessToken, verifyPassword } from "@/lib/crypto";
import { UnauthorizedError } from "@/lib/errors";
import { RbacModel } from "@/model/rbac.model";
import { UserModel } from "@/model/user.model";
import { AuditService } from "./audit.service";

export const AuthService = {
  async login(username: string, password: string, ipAddress?: string) {
    const user = await UserModel.findByUsername(username);
    if (!user || !user.is_active) {
      throw new UnauthorizedError(
        "Wrong username or password, or account is not active",
      );
    }

    const isValid = await verifyPassword(password, user.password_hash);
    if (!isValid) {
      throw new UnauthorizedError("Wrong username or password");
    }

    const permissions = await RbacModel.getPermissionsByRoleId(user.role_id);
    const token = await signAccessToken({
      userId: user.id,
      username: user.username,
      roleId: user.role_id,
      roleName: user.role_name,
    });

    await AuditService.record({
      actorId: user.id,
      actorUsername: user.username,
      actorRole: user.role_name,
      action: "LOGIN",
      entityType: "users",
      entityId: user.id,
      newValues: { login_at: new Date().toISOString() },
      ipAddress,
    });
    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        fullName: user.full_name,
        roleId: user.role_id,
        roleName: user.role_name,
        permissions,
      },
    };
  },

  async getSessionProfile(userId: number) {
    const user = await UserModel.findById(userId);
    if (!user || !user.is_active) throw new UnauthorizedError();
    const permissions = await RbacModel.getPermissionsByRoleId(user.role_id);
    return {
      id: user.id,
      username: user.username,
      fullName: user.full_name,
      roleId: user.role_id,
      roleName: user.role_name,
      permissions,
    };
  },
};
