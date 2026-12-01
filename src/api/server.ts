import { globalErrorHandler } from "@/middleware/error.middleware";
import { authRoute } from "@/routes/auth.route";
import { stockRoute } from "@/routes/stock.route";
import { userRoute } from "@/routes/user.route";
import { Hono } from "hono";
import { cors } from "hono/cors";

export const app = new Hono();

app.use(
  "/api/*",
  cors({
    origin: "http://localhost:3000",
    credentials: true,
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Idempotency-Key"],
  }),
);
app.onError(globalErrorHandler);
app.route("/api/auth", authRoute);
app.route("api/users", userRoute);
app.route("api/stocks", stockRoute);
