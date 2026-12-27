import type { Config } from "@netlify/functions";
import { dateToIsoDate, db, generateRef, isValidDateString, isValidEmail, timestampToIso } from "./_lib/db.mts";
import { getAuthUser, jsonError, requireAdmin, requireAuth, safeJson, withErrorHandling } from "./_lib/auth.mts";

function mapInquiry(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    inquiryRef: String(row.inquiry_ref),
    listingId: Number(row.listing_id),
    listingName: row.listing_name ? String(row.listing_name) : undefined,
    userId: row.user_id ? Number(row.user_id) : null,
    senderName: String(row.sender_name),
    senderEmail: String(row.sender_email),
    senderPhone: row.sender_phone ? String(row.sender_phone) : null,
    subject: String(row.subject),
    message: String(row.message),
    preferredDate: row.preferred_date ? dateToIsoDate(row.preferred_date) : null,
    status: String(row.status),
    adminReply: row.admin_reply ? String(row.admin_reply) : null,
    createdAt: timestampToIso(row.created_at),
  };
}

export default withErrorHandling(async (req: Request, context) => {
  const idParam = context.params?.id;
  const user = getAuthUser(req);

  if (idParam) {
    requireAdmin(req);
    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) return jsonError("Invalid inquiry ID.", 400);
    if (req.method !== "PATCH") return jsonError("Method not allowed", 405);

    const body = await safeJson<{ status?: string; adminReply?: string }>(req);
    const status = ["new", "replied", "closed"].includes(body.status || "") ? body.status! : "replied";
    const reply = body.adminReply !== undefined ? String(body.adminReply).trim() : null;

    const rows = await db.sql`
      UPDATE directory_inquiries
      SET status = ${status}, admin_reply = COALESCE(${reply}, admin_reply), updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
    if (rows.length === 0) return jsonError("Inquiry not found.", 404);
    return Response.json({ inquiry: mapInquiry(rows[0] as Record<string, unknown>) });
  }

  if (req.method === "GET") {
    const auth = requireAuth(req);
    const rows =
      auth.role === "admin"
        ? await db.sql`
            SELECT i.*, l.name AS listing_name
            FROM directory_inquiries i
            JOIN directory_listings l ON l.id = i.listing_id
            ORDER BY i.created_at DESC
          `
        : await db.sql`
            SELECT i.*, l.name AS listing_name
            FROM directory_inquiries i
            JOIN directory_listings l ON l.id = i.listing_id
            WHERE i.user_id = ${auth.id} OR LOWER(i.sender_email) = ${auth.email.toLowerCase()}
            ORDER BY i.created_at DESC
          `;
    return Response.json({ inquiries: rows.map((r) => mapInquiry(r as Record<string, unknown>)) });
  }

  if (req.method === "POST") {
    const body = await safeJson<{
      listingId?: number;
      senderName?: string;
      senderEmail?: string;
      senderPhone?: string;
      subject?: string;
      message?: string;
      preferredDate?: string;
      website?: string; // honeypot
    }>(req);

    if (body.website && body.website.trim() !== "") {
      return Response.json({ message: "Inquiry received." }, { status: 201 });
    }

    const listingId = Number(body.listingId);
    const senderName = (body.senderName || "").trim();
    const senderEmail = (body.senderEmail || "").trim().toLowerCase();
    const senderPhone = (body.senderPhone || "").trim() || null;
    const subject = (body.subject || "").trim();
    const message = (body.message || "").trim();
    const preferredDate = body.preferredDate && isValidDateString(body.preferredDate) ? body.preferredDate : null;

    if (!Number.isInteger(listingId) || listingId <= 0) {
      return jsonError("Valid listing ID is required.", 400);
    }
    if (!senderName || !isValidEmail(senderEmail) || !subject || !message) {
      return jsonError("Name, valid email, subject, and message are required.", 400);
    }

    const [listing] = await db.sql<{ id: number; name: string }>`
      SELECT id, name FROM directory_listings WHERE id = ${listingId} AND approval_status = 'approved' LIMIT 1
    `;
    if (!listing) return jsonError("Directory listing not found.", 404);

    const inquiryRef = generateRef("EV-INQ");
    const [row] = await db.sql`
      INSERT INTO directory_inquiries (
        inquiry_ref, listing_id, user_id, sender_name, sender_email, sender_phone, subject, message, preferred_date
      ) VALUES (
        ${inquiryRef}, ${listingId}, ${user?.id ?? null}, ${senderName}, ${senderEmail}, ${senderPhone}, ${subject}, ${message}, ${preferredDate}
      )
      RETURNING *
    `;
    (row as Record<string, unknown>).listing_name = listing.name;
    return Response.json({ inquiry: mapInquiry(row as Record<string, unknown>) }, { status: 201 });
  }

  return jsonError("Method not allowed", 405);
});

export const config: Config = {
  path: ["/api/directory-inquiries", "/api/directory-inquiries/:id"],
};
