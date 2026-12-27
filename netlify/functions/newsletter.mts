import type { Config } from "@netlify/functions";
import { db, isValidEmail, timestampToIso } from "./_lib/db.mts";
import { jsonError, requireAdmin, safeJson, withErrorHandling } from "./_lib/auth.mts";

export default withErrorHandling(async (req: Request) => {
  if (req.method === "GET") {
    requireAdmin(req);
    const rows = await db.sql`
      SELECT id, email, name, status, subscribed_at, unsubscribed_at
      FROM newsletter_subscribers
      ORDER BY subscribed_at DESC
    `;
    return Response.json({
      subscribers: rows.map((r) => {
        const row = r as Record<string, unknown>;
        return {
          id: Number(row.id),
          email: String(row.email),
          name: row.name ? String(row.name) : null,
          status: String(row.status),
          subscribedAt: timestampToIso(row.subscribed_at),
          unsubscribedAt: row.unsubscribed_at ? timestampToIso(row.unsubscribed_at) : null,
        };
      }),
    });
  }

  if (req.method === "POST") {
    const body = await safeJson<{ email?: string; name?: string }>(req);
    const email = (body.email || "").trim().toLowerCase();
    const name = (body.name || "").trim() || null;

    if (!isValidEmail(email)) {
      return jsonError("Please enter a valid email address.", 400);
    }

    const existing = await db.sql<{ id: number; status: string }>`
      SELECT id, status FROM newsletter_subscribers WHERE email = ${email} LIMIT 1
    `;
    if (existing.length > 0) {
      if (existing[0].status === "unsubscribed") {
        await db.sql`
          UPDATE newsletter_subscribers
          SET status = 'active', name = COALESCE(${name}, name), unsubscribed_at = NULL, subscribed_at = NOW()
          WHERE id = ${existing[0].id}
        `;
        return Response.json({ message: "Welcome back! Your newsletter subscription has been reactivated.", alreadySubscribed: false });
      }
      return Response.json({ message: "You are already subscribed to Emerald Valley updates!", alreadySubscribed: true });
    }

    await db.sql`
      INSERT INTO newsletter_subscribers (email, name, status)
      VALUES (${email}, ${name}, 'active')
    `;
    return Response.json(
      { message: "Thank you for subscribing to Emerald Valley Village updates!", alreadySubscribed: false },
      { status: 201 }
    );
  }

  if (req.method === "DELETE") {
    const url = new URL(req.url);
    const emailParam = (url.searchParams.get("email") || "").trim().toLowerCase();
    let email = emailParam;
    if (!email) {
      const body = await safeJson<{ email?: string }>(req);
      email = (body.email || "").trim().toLowerCase();
    }
    if (!isValidEmail(email)) {
      return jsonError("Valid email address is required.", 400);
    }
    await db.sql`
      UPDATE newsletter_subscribers
      SET status = 'unsubscribed', unsubscribed_at = NOW()
      WHERE email = ${email}
    `;
    return Response.json({ message: "You have been unsubscribed from the newsletter." });
  }

  return jsonError("Method not allowed", 405);
});

export const config: Config = {
  path: "/api/newsletter",
};
