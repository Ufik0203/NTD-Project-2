import { Context, Next } from "hono";
import { AppVariabels } from "./auth.middleware";
import { RbacModel } from "@/model/rbac.model";
import { ForbiddenError } from "@/lib/errors";

export function requirePermission(permissionCode: string) {
  return async (c: Context<{ Variables: AppVariabels }>, next: Next) => {
    const user = c.get("user");
    const permissions = await RbacModel.getPermissionsByRoleId(user.roleId);
    if (!permissions.includes(permissionCode)) {
      throw new ForbiddenError(`Permission needed: ${permissionCode}`);
    }
    await next();
  };
}
