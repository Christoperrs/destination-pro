import type { Config } from "@netlify/functions";
import crypto from "node:crypto";
import { db, isValidEmail } from "./_lib/db.mts";
import { hashPassword, jsonError, safeJson, withErrorHandling } from "./_lib/auth.mts";

export default withErrorHandling(async (req: Request) => {
  if (req.method !== "POST") {
    return jsonError("Method not allowed", 405);
  }

  const url = new URL(req.url);

  if (url.pathname === "/api/auth/forgot-password") {
    const body = await safeJson<{ email?: string }>(req);
    const email = (body.email || "").trim().toLowerCase();
    if (!isValidEmail(email)) {
      return jsonError("Please enter a valid email address.", 400);
    }

    const [user] = await db.sql<{ id: number }>`
      SELECT id FROM users WHERE email = ${email} LIMIT 1
    `;

    if (!user) {
      // Return generic success to avoid email enumeration while clarifying demo flow
      return Response.json({
        message: "If an account exists with this email, a password reset code has been generated.",
      });
    }

    const resetToken = crypto.randomBytes(4).toString("hex").toUpperCase();
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

    await db.sql`
      UPDATE users
      SET reset_token = ${resetToken}, reset_token_expires_at = ${expiresAt}, updated_at = NOW()
      WHERE id = ${user.id}
    `;

    return Response.json({
      message: "Password reset code generated (valid for 30 minutes). For this demo portal, use the code below to set a new password.",
      resetToken,
      expiresAt,
    });
  }

  if (url.pathname === "/api/auth/reset-password") {
    const body = await safeJson<{
      email?: string;
      token?: string;
      newPassword?: string;
    }>(req);

    const email = (body.email || "").trim().toLowerCase();
    const token = (body.token || "").trim().toUpperCase();
    const newPassword = body.newPassword || "";

    if (!isValidEmail(email) || !token) {
      return jsonError("Email and reset code are required.", 400);
    }
    if (newPassword.length < 8) {
      return jsonError("New password must be at least 8 characters.", 400);
    }

    const [user] = await db.sql<{
      id: number;
      reset_token: string | null;
      reset_token_expires_at: Date | null;
    }>`
      SELECT id, reset_token, reset_token_expires_at
      FROM users
      WHERE email = ${email}
      LIMIT 1
    `;

    if (
      !user ||
      !user.reset_token ||
      user.reset_token !== token ||
      !user.reset_token_expires_at ||
      new Date(user.reset_token_expires_at).getTime() < Date.now()
    ) {
      return jsonError("Invalid or expired reset code.", 400);
    }

    const passwordHash = await hashPassword(newPassword);
    await db.sql`
      UPDATE users
      SET password_hash = ${passwordHash},
          reset_token = NULL,
          reset_token_expires_at = NULL,
          updated_at = NOW()
      WHERE id = ${user.id}
    `;

    return Response.json({ message: "Password has been reset successfully. You can now sign in." });
  }

  return jsonError("Not found", 404);
});

export const config: Config = {
  path: ["/api/auth/forgot-password", "/api/auth/reset-password"],
};
