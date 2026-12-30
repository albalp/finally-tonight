import { Hono } from "hono";
import { listPlatformsForCountry } from "../data/providers";

export const providersRouter = new Hono();

// GET /api/providers?country=MX
providersRouter.get("/", async (c) => {
  const country = c.req.query("country") || "MX";

  const platforms = await listPlatformsForCountry(country);

  return c.json({ country, platforms });
});
