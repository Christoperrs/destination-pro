import type { Config } from "@netlify/functions";
import { db } from "./_lib/db.mts";
import { jsonError, requireAdmin, safeJson, withErrorHandling } from "./_lib/auth.mts";

export default withErrorHandling(async (req: Request) => {
  if (req.method === "GET") {
    const rows = await db.sql<{ key: string; value: string }>`
      SELECT key, value FROM village_settings ORDER BY key ASC
    `;
    const settings: Record<string, string> = {};
    for (const r of rows) {
      settings[String(r.key)] = String(r.value);
    }
    return Response.json({ settings });
  }

  if (req.method === "PUT") {
    requireAdmin(req);
    const body = await safeJson<{ settings?: Record<string, string> }>(req);
    const entries = body.settings && typeof body.settings === "object" ? Object.entries(body.settings) : [];
    if (entries.length === 0) {
      return jsonError("No settings provided.", 400);
    }

    const client = await db.pool.connect();
    try {
      await client.query("BEGIN");
      for (const [key, value] of entries) {
        const cleanKey = key.trim().toLowerCase().replace(/[^a-z0-9_]/g, "");
        if (!cleanKey) continue;
        await client.query(
          `INSERT INTO village_settings (key, value, updated_at)
           VALUES ($1, $2, NOW())
           ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
          [cleanKey, String(value)]
        );
      }
      await client.query("COMMIT");
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }

    const rows = await db.sql<{ key: string; value: string }>`
      SELECT key, value FROM village_settings ORDER BY key ASC
    `;
    const settings: Record<string, string> = {};
    for (const r of rows) {
      settings[String(r.key)] = String(r.value);
    }
    return Response.json({ settings });
  }

  return jsonError("Method not allowed", 405);
});

export const config: Config = {
  path: "/api/settings",
};
