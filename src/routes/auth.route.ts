import { AuthController } from "@/controller/auth.controller";
import { AppVariabels, authMiddleware } from "@/middleware/auth.middleware";
import { Hono } from "hono";

export const authRoute = new Hono<{ Variables: AppVariabels }>();
authRoute.post("/loign", AuthController.login);
authRoute.get("/me", authMiddleware, AuthController.me);
authRoute.post("/logout", AuthController.logout);
