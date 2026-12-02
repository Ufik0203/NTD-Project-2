import { serve } from "@hono/node-server";
import { app } from "./server";
import env from "@/lib/env";

const api_port = env.API_PORT;

serve({ fetch: app.fetch, port: api_port }, () => {
  console.log(`Hono Inventory API is running at http://localhost:${api_port}`);
});
