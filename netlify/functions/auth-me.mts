import type { Config } from "@netlify/functions";
import { db } from "./_lib/db.mts";
import { jsonError, requireAuth, safeJson, withErrorHandling } from "./_lib/auth.mts";

export default withErrorHandling(async (req: Request) => {
  const auth = requireAuth(req);

  if (req.method === "GET") {
    const [user] = await db.sql<{
      id: number;
      email: string;
      full_name: string;
      phone: string | null;
      address: string | null;
      role: "visitor" | "resident" | "admin";
      is_active: boolean;
      created_at: Date;
    }>`
      SELECT id, email, full_name, phone, address, role, is_active, created_at
      FROM users
      WHERE id = ${auth.id}
      LIMIT 1
    `;
    if (!user || !user.is_active) {
      return jsonError("User account not found or inactive.", 401);
    }
    return Response.json({
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        phone: user.phone,
        address: user.address,
        role: user.role,
        isActive: user.is_active,
        createdAt: new Date(user.created_at).toISOString(),
      },
    });
  }

  if (req.method === "PUT") {
    const body = await safeJson<{
      fullName?: string;
      phone?: string;
      address?: string;
    }>(req);

    const fullName = (body.fullName || "").trim();
    if (!fullName || fullName.length < 2) {
      return jsonError("Full name must be at least 2 characters.", 400);
    }
    const phone = (body.phone || "").trim() || null;
    const address = (body.address || "").trim() || null;

    const [updated] = await db.sql<{
      id: number;
      email: string;
      full_name: string;
      phone: string | null;
      address: string | null;
      role: "visitor" | "resident" | "admin";
      is_active: boolean;
      created_at: Date;
    }>`
      UPDATE users
      SET full_name = ${fullName}, phone = ${phone}, address = ${address}, updated_at = NOW()
      WHERE id = ${auth.id}
      RETURNING id, email, full_name, phone, address, role, is_active, created_at
    `;

    return Response.json({
      user: {
        id: updated.id,
        email: updated.email,
        fullName: updated.full_name,
        phone: updated.phone,
        address: updated.address,
        role: updated.role,
        isActive: updated.is_active,
        createdAt: new Date(updated.created_at).toISOString(),
      },
    });
  }

  return jsonError("Method not allowed", 405);
});

export const config: Config = {
  path: "/api/auth/me",
};
