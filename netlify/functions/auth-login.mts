import type { Config } from "@netlify/functions";
import { db, isValidEmail } from "./_lib/db.mts";
import { jsonError, safeJson, signToken, verifyPassword, withErrorHandling } from "./_lib/auth.mts";

export default withErrorHandling(async (req: Request) => {
  if (req.method !== "POST") {
    return jsonError("Method not allowed", 405);
  }

  const body = await safeJson<{ email?: string; password?: string }>(req);
  const email = (body.email || "").trim().toLowerCase();
  const password = body.password || "";

  if (!isValidEmail(email) || !password) {
    return jsonError("Email and password are required.", 400);
  }

  const [user] = await db.sql<{
    id: number;
    email: string;
    password_hash: string;
    full_name: string;
    phone: string | null;
    address: string | null;
    role: "visitor" | "resident" | "admin";
    is_active: boolean;
    created_at: Date;
  }>`
    SELECT id, email, password_hash, full_name, phone, address, role, is_active, created_at
    FROM users
    WHERE email = ${email}
    LIMIT 1
  `;

  if (!user) {
    return jsonError("Invalid email or password.", 401);
  }

  if (!user.is_active) {
    return jsonError("Your account has been deactivated. Please contact the village office.", 403);
  }

  const valid = await verifyPassword(password, user.password_hash);
  if (!valid) {
    return jsonError("Invalid email or password.", 401);
  }

  const token = signToken({
    id: user.id,
    email: user.email,
    fullName: user.full_name,
    role: user.role,
  });

  return Response.json({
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
  });
});

export const config: Config = {
  path: "/api/auth/login",
};
