import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import crypto from "node:crypto";

export interface JwtUserPayload {
  id: number;
  email: string;
  fullName: string;
  role: "visitor" | "resident" | "admin";
}

// Ephemeral fallback ONLY for local dev when JWT_SECRET is not set
const DEV_FALLBACK_SECRET = crypto
  .createHash("sha256")
  .update("emerald-valley-local-dev-only")
  .digest("hex");

function getJwtSecret(): string {
  const fromNetlify =
    typeof Netlify !== "undefined" && Netlify?.env?.get
      ? Netlify.env.get("JWT_SECRET")
      : undefined;
  const fromProcess = typeof process !== "undefined" ? process.env?.JWT_SECRET : undefined;
  const secret = fromNetlify || fromProcess;
  if (secret && secret.trim().length > 0) return secret;
  return DEV_FALLBACK_SECRET;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signToken(payload: JwtUserPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: "7d" });
}

export function verifyToken(token: string): JwtUserPayload | null {
  try {
    return jwt.verify(token, getJwtSecret()) as JwtUserPayload;
  } catch {
    return null;
  }
}

export function getAuthUser(req: Request): JwtUserPayload | null {
  const header = req.headers.get("authorization");
  if (!header || !header.startsWith("Bearer ")) return null;
  const token = header.slice(7).trim();
  if (!token) return null;
  return verifyToken(token);
}

export function requireAuth(req: Request): JwtUserPayload {
  const user = getAuthUser(req);
  if (!user) {
    throw Response.json({ error: "Authentication required. Please log in." }, { status: 401 });
  }
  return user;
}

export function requireAdmin(req: Request): JwtUserPayload {
  const user = requireAuth(req);
  if (user.role !== "admin") {
    throw Response.json({ error: "Forbidden: administrator access required." }, { status: 403 });
  }
  return user;
}

export function jsonError(message: string, status = 400): Response {
  return Response.json({ error: message }, { status });
}

export async function safeJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw jsonError("Invalid JSON request body.", 400);
  }
}

export function withErrorHandling(
  handler: (req: Request, context: { params?: Record<string, string> }) => Promise<Response>
) {
  return async (req: Request, context: { params?: Record<string, string> }): Promise<Response> => {
    try {
      return await handler(req, context);
    } catch (err) {
      if (err instanceof Response) return err;
      const e = err as { code?: string; message?: string; detail?: string };
      if (e?.code === "23505") {
        return jsonError("A record with this unique value already exists.", 409);
      }
      if (e?.code === "23503") {
        return jsonError("Referenced record does not exist or is still in use.", 400);
      }
      if (e?.code === "22P02") {
        return jsonError("Invalid identifier or field format.", 400);
      }
      console.error("API error:", e?.message || err);
      return jsonError("Internal server error. Please try again later.", 500);
    }
  };
}
