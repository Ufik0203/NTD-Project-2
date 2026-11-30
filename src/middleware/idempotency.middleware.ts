import { Context, Next } from "hono";
import { AppVariabels } from "./auth.middleware";
import { BadRequestError } from "@/lib/errors";
import { pool } from "@/lib/connection";

export async function idempotencyMiddleware(
  c: Context<{ Variables: AppVariabels }>,
  next: Next,
) {
  const key = c.req.header("Idempotency-Key");
  if (!key) {
    throw new BadRequestError(
      "The Idempotency-Key header must be included for stock movement transactions.",
    );
  }
  const user = c.get("user");
  const [rows]: any = await pool.query(
    `SELECT status_code, response_body FROM idempotency_keys WHERE idempotency_key = ? AND user_id = ? LIMIT 1`,
    [key, user.userId],
  );
  if (rows.length > 0) {
    const cached = rows[0];
    const body =
      typeof cached.response_body === "string"
        ? JSON.parse(cached.response_code)
        : cached.response_body;
    return c.json(body, cached.status_code);
  }
  await next();
  if (c.res.status >= 200 && c.res.status < 300) {
    const cloned = c.res.clone();
    const responseBody = await cloned.json();
    await pool.query(
      `INSERT IGNORE INTO idempotency_keys (idempotency_key, user_id, endpoint, status_code, response_body)
        VALUES (?, ?, ?, ?, ?)`,
      [
        key,
        user.userId,
        c.req.path,
        c.res.status,
        JSON.stringify(responseBody),
      ],
    );
  }
}
