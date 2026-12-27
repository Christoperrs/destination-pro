import type { Config } from "@netlify/functions";
import {
  dateToIsoDate,
  db,
  generateRef,
  isValidDateString,
  isValidEmail,
  parseJsonObject,
  slugify,
  timestampToIso,
  toNumber,
} from "./_lib/db.mts";
import { getAuthUser, jsonError, requireAdmin, requireAuth, safeJson, withErrorHandling } from "./_lib/auth.mts";

const VALID_TYPES = new Set([
  "id_application",
  "business_registration",
  "hall_booking",
  "report_issue",
  "tourist_info",
]);

const VALID_STATUSES = new Set([
  "submitted",
  "in_review",
  "approved",
  "in_progress",
  "completed",
  "rejected",
  "cancelled",
]);

const VALID_SLOTS = new Set(["morning", "afternoon", "full_day"]);

function mapRequest(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    ticketRef: String(row.ticket_ref),
    serviceType: String(row.service_type),
    userId: row.user_id ? Number(row.user_id) : null,
    applicantName: String(row.applicant_name),
    applicantEmail: String(row.applicant_email),
    applicantPhone: row.applicant_phone ? String(row.applicant_phone) : null,
    subject: String(row.subject),
    details: parseJsonObject(row.details),
    bookingDate: row.booking_date ? dateToIsoDate(row.booking_date) : null,
    bookingSlot: row.booking_slot ? String(row.booking_slot) : null,
    feeAmount: toNumber(row.fee_amount),
    paymentStatus: String(row.payment_status),
    priority: String(row.priority),
    status: String(row.status),
    adminNotes: row.admin_notes ? String(row.admin_notes) : null,
    createdAt: timestampToIso(row.created_at),
    updatedAt: timestampToIso(row.updated_at),
  };
}

function slotsConflict(existingSlot: string, requestedSlot: string): boolean {
  if (existingSlot === "full_day" || requestedSlot === "full_day") return true;
  return existingSlot === requestedSlot;
}

export default withErrorHandling(async (req: Request, context) => {
  const idParam = context.params?.id;
  const url = new URL(req.url);
  const user = getAuthUser(req);

  if (idParam) {
    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) return jsonError("Invalid service request ID.", 400);

    if (req.method === "GET") {
      const auth = requireAuth(req);
      const rows = await db.sql`SELECT * FROM service_requests WHERE id = ${id} LIMIT 1`;
      if (rows.length === 0) return jsonError("Service request not found.", 404);
      const row = rows[0] as Record<string, unknown>;
      if (
        auth.role !== "admin" &&
        Number(row.user_id) !== auth.id &&
        String(row.applicant_email).toLowerCase() !== auth.email.toLowerCase()
      ) {
        return jsonError("Forbidden.", 403);
      }
      return Response.json({ request: mapRequest(row) });
    }

    if (req.method === "PATCH") {
      const auth = requireAuth(req);
      const body = await safeJson<{
        action?: string;
        status?: string;
        priority?: string;
        adminNotes?: string;
        paymentStatus?: string;
        publishToDirectory?: boolean;
      }>(req);

      const rows = await db.sql`SELECT * FROM service_requests WHERE id = ${id} LIMIT 1`;
      if (rows.length === 0) return jsonError("Service request not found.", 404);
      const current = rows[0] as Record<string, unknown>;
      const isOwner =
        Number(current.user_id) === auth.id ||
        String(current.applicant_email).toLowerCase() === auth.email.toLowerCase();

      if (body.action === "cancel") {
        if (auth.role !== "admin" && !isOwner) return jsonError("Forbidden.", 403);
        const [updated] = await db.sql`
          UPDATE service_requests SET status = 'cancelled', updated_at = NOW()
          WHERE id = ${id} RETURNING *
        `;
        return Response.json({ request: mapRequest(updated as Record<string, unknown>) });
      }

      requireAdmin(req);
      const nextStatus = body.status && VALID_STATUSES.has(body.status) ? body.status : String(current.status);
      const nextPriority = body.priority && ["low", "normal", "high", "urgent"].includes(body.priority)
        ? body.priority
        : String(current.priority);
      const nextPay = body.paymentStatus && ["not_required", "unpaid", "paid"].includes(body.paymentStatus)
        ? body.paymentStatus
        : String(current.payment_status);
      const nextNotes = body.adminNotes !== undefined ? String(body.adminNotes) : (current.admin_notes as string | null);

      const [updated] = await db.sql`
        UPDATE service_requests
        SET status = ${nextStatus},
            priority = ${nextPriority},
            payment_status = ${nextPay},
            admin_notes = ${nextNotes},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;

      let publishedListing = null;
      if (
        body.publishToDirectory &&
        String(current.service_type) === "business_registration" &&
        (nextStatus === "approved" || nextStatus === "completed")
      ) {
        const d = parseJsonObject(current.details);
        const businessName = String(d.businessName || current.subject).trim();
        const catRaw = String(d.directoryCategory || "business");
        const category = ["business", "farm", "artisan", "resident"].includes(catRaw) ? catRaw : "business";
        const slug = `${slugify(businessName) || "business"}-${Math.floor(Math.random() * 900 + 100)}`;
        const products = Array.isArray(d.products)
          ? d.products.map((p) => String(p).trim()).filter(Boolean)
          : typeof d.products === "string"
          ? d.products.split(",").map((p) => p.trim()).filter(Boolean)
          : [];

        const [listing] = await db.sql`
          INSERT INTO directory_listings (
            slug, name, category, description, phone, email, address, image, products, lat, lng, owner_user_id, approval_status
          ) VALUES (
            ${slug},
            ${businessName},
            ${category},
            ${String(d.description || "Newly licensed local business in Emerald Valley Village.")},
            ${current.applicant_phone ? String(current.applicant_phone) : null},
            ${String(current.applicant_email)},
            ${String(d.businessAddress || "Emerald Valley Village")},
            ${"https://images.pexels.com/photos/2474661/pexels-photo-2474661.jpeg"},
            ${JSON.stringify(products)}::jsonb,
            ${34.0522},
            ${-118.2437},
            ${current.user_id ? Number(current.user_id) : null},
            ${"approved"}
          )
          RETURNING id, name, slug
        `;
        publishedListing = listing;
      }

      return Response.json({
        request: mapRequest(updated as Record<string, unknown>),
        publishedListing,
      });
    }

    return jsonError("Method not allowed", 405);
  }

  if (req.method === "GET") {
    const checkHallDate = url.searchParams.get("checkHallDate");
    if (checkHallDate) {
      if (!isValidDateString(checkHallDate)) {
        return jsonError("Invalid date format (expected YYYY-MM-DD).", 400);
      }
      const rows = await db.sql<{ booking_slot: string; status: string }>`
        SELECT booking_slot, status
        FROM service_requests
        WHERE service_type = 'hall_booking'
          AND booking_date = ${checkHallDate}
          AND status NOT IN ('cancelled', 'rejected')
      `;
      const bookedSlots = rows.map((r) => String(r.booking_slot));
      const available = {
        morning: !bookedSlots.some((s) => slotsConflict(s, "morning")),
        afternoon: !bookedSlots.some((s) => slotsConflict(s, "afternoon")),
        full_day: !bookedSlots.some((s) => slotsConflict(s, "full_day")),
      };
      return Response.json({ date: checkHallDate, bookedSlots, available });
    }

    const auth = requireAuth(req);
    const serviceType = url.searchParams.get("type") || "";
    const status = url.searchParams.get("status") || "";

    const rows =
      auth.role === "admin"
        ? await db.sql`
            SELECT * FROM service_requests
            WHERE (${serviceType === ""} = TRUE OR service_type = ${serviceType})
              AND (${status === ""} = TRUE OR status = ${status})
            ORDER BY created_at DESC
          `
        : await db.sql`
            SELECT * FROM service_requests
            WHERE (user_id = ${auth.id} OR LOWER(applicant_email) = ${auth.email.toLowerCase()})
              AND (${serviceType === ""} = TRUE OR service_type = ${serviceType})
            ORDER BY created_at DESC
          `;
    return Response.json({ requests: rows.map((r) => mapRequest(r as Record<string, unknown>)) });
  }

  if (req.method === "POST") {
    const body = await safeJson<{
      serviceType?: string;
      applicantName?: string;
      applicantEmail?: string;
      applicantPhone?: string;
      subject?: string;
      details?: Record<string, unknown>;
      bookingDate?: string;
      bookingSlot?: string;
      priority?: string;
      payNow?: boolean;
      website?: string; // honeypot
    }>(req);

    if (body.website && body.website.trim() !== "") {
      return Response.json({ message: "Request submitted." }, { status: 201 });
    }

    const serviceType = String(body.serviceType || "").trim();
    const applicantName = String(body.applicantName || "").trim();
    const applicantEmail = String(body.applicantEmail || "").trim().toLowerCase();
    const applicantPhone = String(body.applicantPhone || "").trim() || null;
    const subject = String(body.subject || "").trim();
    const details = body.details && typeof body.details === "object" ? body.details : {};
    const priority = body.priority && ["low", "normal", "high", "urgent"].includes(body.priority)
      ? body.priority
      : "normal";

    if (!VALID_TYPES.has(serviceType)) {
      return jsonError("Invalid service type.", 400);
    }
    if (!applicantName || !isValidEmail(applicantEmail) || !subject) {
      return jsonError("Applicant name, valid email, and subject are required.", 400);
    }

    const ticketPrefix = serviceType === "report_issue" ? "EV-ISS" : "EV-SRV";
    const ticketRef = generateRef(ticketPrefix);

    if (serviceType === "hall_booking") {
      const bookingDate = String(body.bookingDate || "").trim();
      const bookingSlot = String(body.bookingSlot || "").trim();
      if (!isValidDateString(bookingDate) || !VALID_SLOTS.has(bookingSlot)) {
        return jsonError("Valid booking date and slot (morning, afternoon, full_day) are required.", 400);
      }

      const client = await db.pool.connect();
      try {
        await client.query("BEGIN");
        // Advisory transaction lock keyed to date prevents double-booking races
        await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`hall:${bookingDate}`]);

        const existingRes = await client.query(
          `SELECT booking_slot FROM service_requests
           WHERE service_type = 'hall_booking' AND booking_date = $1 AND status NOT IN ('cancelled', 'rejected')`,
          [bookingDate]
        );
        const conflict = existingRes.rows.some((r) => slotsConflict(String(r.booking_slot), bookingSlot));
        if (conflict) {
          await client.query("ROLLBACK");
          return jsonError(
            `The Community Hall is already reserved for a conflicting time slot on ${bookingDate}. Please choose another slot or date.`,
            409
          );
        }

        const rateKey = `hall_rate_${bookingSlot}`;
        const settingRes = await client.query("SELECT value FROM village_settings WHERE key = $1", [rateKey]);
        const defaultFee = bookingSlot === "morning" ? 75 : bookingSlot === "afternoon" ? 90 : 150;
        const feeAmount = settingRes.rows.length > 0 ? toNumber(settingRes.rows[0].value, defaultFee) : defaultFee;
        const paymentStatus = body.payNow ? "paid" : "unpaid";
        const initialStatus = body.payNow ? "approved" : "submitted";

        const insRes = await client.query(
          `INSERT INTO service_requests (
            ticket_ref, service_type, user_id, applicant_name, applicant_email, applicant_phone,
            subject, details, booking_date, booking_slot, fee_amount, payment_status, priority, status
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9,$10,$11,$12,$13,$14)
          RETURNING *`,
          [
            ticketRef,
            serviceType,
            user?.id ?? null,
            applicantName,
            applicantEmail,
            applicantPhone,
            subject,
            JSON.stringify(details),
            bookingDate,
            bookingSlot,
            feeAmount,
            paymentStatus,
            priority,
            initialStatus,
          ]
        );
        await client.query("COMMIT");
        return Response.json({ request: mapRequest(insRes.rows[0]) }, { status: 201 });
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      } finally {
        client.release();
      }
    }

    const feeAmount = serviceType === "id_application" ? 10 : serviceType === "business_registration" ? 35 : 0;
    const paymentStatus = feeAmount > 0 ? (body.payNow ? "paid" : "unpaid") : "not_required";

    const [row] = await db.sql`
      INSERT INTO service_requests (
        ticket_ref, service_type, user_id, applicant_name, applicant_email, applicant_phone,
        subject, details, fee_amount, payment_status, priority, status
      ) VALUES (
        ${ticketRef}, ${serviceType}, ${user?.id ?? null}, ${applicantName}, ${applicantEmail}, ${applicantPhone},
        ${subject}, ${JSON.stringify(details)}::jsonb, ${feeAmount}, ${paymentStatus}, ${priority}, 'submitted'
      )
      RETURNING *
    `;
    return Response.json({ request: mapRequest(row as Record<string, unknown>) }, { status: 201 });
  }

  return jsonError("Method not allowed", 405);
});

export const config: Config = {
  path: ["/api/services", "/api/services/:id"],
};
