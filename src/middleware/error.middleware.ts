import { AppError } from "@/lib/errors";
import { Context } from "hono";
import { ZodError } from "zod";

export function globalErrorHandler(err: Error, c: Context) {
  if (err instanceof AppError) {
    return c.json(
      {
        success: false,
        error: {
          code: err.code,
          message: err.message,
          details: err.details,
        },
      },
      err.statusCode as any,
    );
  }
  if (err instanceof ZodError) {
    return c.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid input",
          details: err.flatten(),
        },
      },
      400,
    );
  }
  console.error("[UNHANDLED_ERROR]", err);
  return c.json(
    {
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An internal server error occured",
      },
    },
    500,
  );
}
