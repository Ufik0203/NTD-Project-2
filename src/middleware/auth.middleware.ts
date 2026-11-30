import { JwtUserPayload, verifyAccessToken } from "@/lib/crypto";
import { UnauthorizedError } from "@/lib/errors";
import { Context, Next } from "hono";
import { getCookie } from "hono/cookie";

export type AppVariabels = { user: JwtUserPayload };
export async function authMiddleware(
  c: Context<{ Variables: AppVariabels }>,
  next: Next,
) {
  const token = getCookie(c, "inv_access_token");
  if (!token) {
    throw new UnauthorizedError(
      "Session cookie not found. Please log in again.",
    );
  }
  try {
    const payload = await verifyAccessToken(token);
    c.set("user", payload);
    await next();
  } catch {
    throw new UnauthorizedError("The JWT token is invalid or expired.");
  }
}
