import { Hono } from "hono";
import { AuthController } from "../controller/auth.controller";
import { AppVariabels, authMiddleware } from "../middleware/auth.middleware";

export const authRoute = new Hono<{ Variables: AppVariabels }>();

authRoute.post("/login", AuthController.login);
authRoute.post("/logout", AuthController.logout);
authRoute.get("/me", authMiddleware, AuthController.me);
