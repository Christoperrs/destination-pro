import type { Config } from "@netlify/functions";
import { db, timestampToIso } from "./_lib/db.mts";
import { jsonError, requireAdmin, safeJson, withErrorHandling } from "./_lib/auth.mts";

function mapUser(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    email: String(row.email),
    fullName: String(row.full_name),
    phone: row.phone ? String(row.phone) : null,
    address: row.address ? String(row.address) : null,
    role: String(row.role),
    isActive: Boolean(row.is_active),
    createdAt: timestampToIso(row.created_at),
  };
}

export default withErrorHandling(async (req: Request, context) => {
  const admin = requireAdmin(req);
  const idParam = context.params?.id;

  if (idParam) {
    if (req.method !== "PATCH") return jsonError("Method not allowed", 405);
    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) return jsonError("Invalid user ID.", 400);

    const body = await safeJson<{ role?: string; isActive?: boolean }>(req);
    const existing = await db.sql`
      SELECT id, email, full_name, phone, address, role, is_active, created_at
      FROM users WHERE id = ${id} LIMIT 1
    `;
    if (existing.length === 0) return jsonError("User not found.", 404);
    const cur = existing[0] as Record<string, unknown>;

    if (id === admin.id && body.isActive === false) {
      return jsonError("You cannot deactivate your own administrator account.", 400);
    }

    const nextRole = body.role && ["visitor", "resident", "admin"].includes(body.role)
      ? body.role
      : String(cur.role);
    const nextActive = body.isActive !== undefined ? Boolean(body.isActive) : Boolean(cur.is_active);

    const [updated] = await db.sql`
      UPDATE users
      SET role = ${nextRole}, is_active = ${nextActive}, updated_at = NOW()
      WHERE id = ${id}
      RETURNING id, email, full_name, phone, address, role, is_active, created_at
    `;
    return Response.json({ user: mapUser(updated as Record<string, unknown>) });
  }

  if (req.method === "GET") {
    const rows = await db.sql`
      SELECT id, email, full_name, phone, address, role, is_active, created_at
      FROM users
      ORDER BY created_at DESC
    `;
    return Response.json({ users: rows.map((r) => mapUser(r as Record<string, unknown>)) });
  }

  return jsonError("Method not allowed", 405);
});

export const config: Config = {
  path: ["/api/users", "/api/users/:id"],
};
