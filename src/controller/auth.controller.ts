import { AppVariabels } from "@/middleware/auth.middleware";
import { AuthService } from "@/services/auth.service";
import { Context } from "hono";
import { deleteCookie, setCookie } from "hono/cookie";
import z from "zod";

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});

export const AuthController = {
  async login(c: Context) {
    const body = loginSchema.parse(await c.req.json());
    const ip = c.req.header("x-forwareded-for") || "127.0.0.1";
    const result = await AuthService.login(body.username, body.password, ip);
    setCookie(c, "inv_access_token", result.token, {
      httpOnly: true,
      sameSite: "Lax",
      path: "/",
      maxAge: 60 * 60 * 8,
    });
    return c.json({ success: true, data: result.user });
  },

  async logout(c: Context) {
    deleteCookie(c, "inv_access_token", { path: "/" });
    return c.json({ success: true, message: "Logout berhasil" });
  },

  async me(c: Context<{ Variables: AppVariabels }>) {
    const user = c.get("user");
    const profile = await AuthService.getSessionProfile(user.userId);
    return c.json({ success: true, data: profile });
  },
};
