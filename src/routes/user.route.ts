import { UserController } from "@/controller/user.controller";
import { AppVariabels, authMiddleware } from "@/middleware/auth.middleware";
import { requirePermission } from "@/middleware/rbac.middleware";
import { Hono } from "hono";

export const userRoute = new Hono<{ Variables: AppVariabels }>();
userRoute.use("*", authMiddleware);
userRoute.post("/", requirePermission("user:write"), UserController.create);
userRoute.get("/", requirePermission("user:read"), UserController.list);
userRoute.put("/:id", requirePermission("user:write"), UserController.update);
userRoute.delete(
  "/:id",
  requirePermission("user:write"),
  UserController.remove,
);
