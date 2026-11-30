import { AppVariabels } from "@/middleware/auth.middleware";
import { UserService } from "@/services/user.service";
import { Context } from "hono";
import z from "zod";

const createUserSchema = z.object({
  username: z.string().min(3).max(50),
  fullName: z.string().min(3).max(100),
  password: z.string().min(6),
  roleId: z.number().int().positive(),
});

const updateUserSchema = z.object({
  fullName: z.string().min(2).max(100),
  roleId: z.number().int().positive(),
  isActive: z.boolean(),
});

export const UserController = {
  async list(c: Context) {
    const data = await UserService.listUsersAndRoles();
    return c.json({ success: true, data });
  },

  async create(c: Context<{ Variables: AppVariabels }>) {
    const actor = c.get("user");
    const payload = createUserSchema.parse(await c.req.json());
    const ip = c.req.header("x-forwarded-for") || "127.0.0.1";
    const created = await UserService.createUser(actor, payload, ip);
    return c.json({ success: true, data: created }, 201);
  },

  async update(c: Context<{ Variables: AppVariabels }>) {
    const actor = c.get("user");
    const id = Number(c.req.param("id"));
    const payload = updateUserSchema.parse(await c.req.json());
    const ip = c.req.header("x-forwarded-for") || "127.0.0.1";
    const updated = await UserService.updateUser(actor, id, payload, ip);
    return c.json({ success: true, data: updated });
  },

  async remove(c: Context<{ Variables: AppVariabels }>) {
    const actor = c.get("user");
    const id = Number(c.req.param("id"));
    const ip = c.req.header("x-forwarded-for") || "127.0.0.1";
    const updated = await UserService.deactivateUser(actor, id, ip);
    return c.json({ success: true, data: updated });
  },
};
