import { serve } from "@hono/node-server";
import { app } from "./server";
import env from "@/lib/env";

const port = env.API_PORT;

serve({ fetch: app.fetch, port }, () => {
  console.log(`Hono Inventory API is running at http://localhost:${port}`);
});
