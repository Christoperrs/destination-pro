import type { Config } from "@netlify/functions";
import { db, isValidEmail } from "./_lib/db.mts";
import { hashPassword, jsonError, safeJson, signToken, withErrorHandling } from "./_lib/auth.mts";

export default withErrorHandling(async (req: Request) => {
  if (req.method !== "POST") {
    return jsonError("Method not allowed", 405);
  }

  const body = await safeJson<{
    email?: string;
    password?: string;
    fullName?: string;
    phone?: string;
    address?: string;
    role?: string;
  }>(req);

  const email = (body.email || "").trim().toLowerCase();
  const password = body.password || "";
  const fullName = (body.fullName || "").trim();
  const phone = (body.phone || "").trim() || null;
  const address = (body.address || "").trim() || null;
  const role = body.role === "resident" ? "resident" : "visitor";

  if (!fullName || fullName.length < 2) {
    return jsonError("Please enter your full name (at least 2 characters).", 400);
  }
  if (!isValidEmail(email)) {
    return jsonError("Please provide a valid email address.", 400);
  }
  if (password.length < 8) {
    return jsonError("Password must be at least 8 characters long.", 400);
  }

  const existing = await db.sql<{ id: number }>`
    SELECT id FROM users WHERE email = ${email} LIMIT 1
  `;
  if (existing.length > 0) {
    return jsonError("An account with this email address already exists.", 409);
  }

  const passwordHash = await hashPassword(password);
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
    INSERT INTO users (email, password_hash, full_name, phone, address, role)
    VALUES (${email}, ${passwordHash}, ${fullName}, ${phone}, ${address}, ${role})
    RETURNING id, email, full_name, phone, address, role, is_active, created_at
  `;

  const token = signToken({
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    role: user.role,
  });

  return Response.json(
    {
      token,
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
    },
    { status: 201 }
  );
});

export const config: Config = {
  path: "/api/auth/register",
};
