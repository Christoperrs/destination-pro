import type { Config } from "@netlify/functions";
import {
  dateToIsoDate,
  db,
  generateRef,
  isValidDateString,
  isValidEmail,
  timestampToIso,
  toNumber,
} from "./_lib/db.mts";
import { getAuthUser, jsonError, requireAdmin, requireAuth, safeJson, withErrorHandling } from "./_lib/auth.mts";

function mapBooking(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    bookingRef: String(row.booking_ref),
    attractionId: Number(row.attraction_id),
    attractionName: row.attraction_name ? String(row.attraction_name) : undefined,
    userId: row.user_id ? Number(row.user_id) : null,
    visitorName: String(row.visitor_name),
    visitorEmail: String(row.visitor_email),
    visitorPhone: row.visitor_phone ? String(row.visitor_phone) : null,
    visitDate: dateToIsoDate(row.visit_date),
    timeSlot: String(row.time_slot),
    visitorsCount: Number(row.visitors_count),
    includeGuide: Boolean(row.include_guide),
    specialNotes: row.special_notes ? String(row.special_notes) : null,
    totalAmount: toNumber(row.total_amount),
    status: String(row.status),
    paymentStatus: String(row.payment_status),
    paymentMethod: row.payment_method ? String(row.payment_method) : null,
    paidAt: row.paid_at ? timestampToIso(row.paid_at) : null,
    adminNotes: row.admin_notes ? String(row.admin_notes) : null,
    createdAt: timestampToIso(row.created_at),
  };
}

export default withErrorHandling(async (req: Request, context) => {
  const idParam = context.params?.id;
  const user = getAuthUser(req);

  if (idParam) {
    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) return jsonError("Invalid booking ID.", 400);

    if (req.method === "GET") {
      const auth = requireAuth(req);
      const rows = await db.sql`
        SELECT b.*, a.name AS attraction_name
        FROM tour_bookings b
        JOIN attractions a ON a.id = b.attraction_id
        WHERE b.id = ${id}
        LIMIT 1
      `;
      if (rows.length === 0) return jsonError("Booking not found.", 404);
      const booking = rows[0] as Record<string, unknown>;
      if (
        auth.role !== "admin" &&
        Number(booking.user_id) !== auth.id &&
        String(booking.visitor_email).toLowerCase() !== auth.email.toLowerCase()
      ) {
        return jsonError("Forbidden.", 403);
      }
      return Response.json({ booking: mapBooking(booking) });
    }

    if (req.method === "PATCH") {
      const auth = requireAuth(req);
      const body = await safeJson<{
        action?: string;
        paymentMethod?: string;
        status?: string;
        paymentStatus?: string;
        adminNotes?: string;
      }>(req);

      const rows = await db.sql`SELECT * FROM tour_bookings WHERE id = ${id} LIMIT 1`;
      if (rows.length === 0) return jsonError("Booking not found.", 404);
      const current = rows[0] as Record<string, unknown>;
      const isOwner =
        Number(current.user_id) === auth.id ||
        String(current.visitor_email).toLowerCase() === auth.email.toLowerCase();

      if (auth.role !== "admin" && !isOwner) {
        return jsonError("Forbidden.", 403);
      }

      if (body.action === "pay") {
        const method = ["bank_transfer", "qris", "credit_card", "e_wallet"].includes(body.paymentMethod || "")
          ? body.paymentMethod!
          : "qris";
        const [updated] = await db.sql`
          UPDATE tour_bookings
          SET payment_status = 'paid',
              payment_method = ${method},
              paid_at = NOW(),
              status = CASE WHEN status = 'pending' THEN 'confirmed' ELSE status END,
              updated_at = NOW()
          WHERE id = ${id}
          RETURNING *
        `;
        return Response.json({ booking: mapBooking(updated as Record<string, unknown>) });
      }

      if (body.action === "cancel") {
        if (String(current.status) === "completed") {
          return jsonError("Completed bookings cannot be cancelled.", 400);
        }
        const [updated] = await db.sql`
          UPDATE tour_bookings
          SET status = 'cancelled',
              payment_status = CASE WHEN payment_status = 'paid' THEN 'refunded' ELSE payment_status END,
              updated_at = NOW()
          WHERE id = ${id}
          RETURNING *
        `;
        return Response.json({ booking: mapBooking(updated as Record<string, unknown>) });
      }

      // Admin status update
      requireAdmin(req);
      const validStatuses = new Set(["pending", "confirmed", "completed", "cancelled"]);
      const validPay = new Set(["unpaid", "paid", "refunded"]);
      const nextStatus = validStatuses.has(body.status || "") ? body.status! : String(current.status);
      const nextPay = validPay.has(body.paymentStatus || "") ? body.paymentStatus! : String(current.payment_status);
      const nextNotes = body.adminNotes !== undefined ? body.adminNotes : (current.admin_notes as string | null);

      const [updated] = await db.sql`
        UPDATE tour_bookings
        SET status = ${nextStatus},
            payment_status = ${nextPay},
            paid_at = CASE WHEN ${nextPay} = 'paid' AND paid_at IS NULL THEN NOW() ELSE paid_at END,
            admin_notes = ${nextNotes},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      return Response.json({ booking: mapBooking(updated as Record<string, unknown>) });
    }

    return jsonError("Method not allowed", 405);
  }

  if (req.method === "GET") {
    const auth = requireAuth(req);
    const rows =
      auth.role === "admin"
        ? await db.sql`
            SELECT b.*, a.name AS attraction_name
            FROM tour_bookings b
            JOIN attractions a ON a.id = b.attraction_id
            ORDER BY b.created_at DESC
          `
        : await db.sql`
            SELECT b.*, a.name AS attraction_name
            FROM tour_bookings b
            JOIN attractions a ON a.id = b.attraction_id
            WHERE b.user_id = ${auth.id} OR LOWER(b.visitor_email) = ${auth.email.toLowerCase()}
            ORDER BY b.created_at DESC
          `;
    return Response.json({ bookings: rows.map((r) => mapBooking(r as Record<string, unknown>)) });
  }

  if (req.method === "POST") {
    const body = await safeJson<{
      attractionId?: number;
      visitorName?: string;
      visitorEmail?: string;
      visitorPhone?: string;
      visitDate?: string;
      timeSlot?: string;
      visitorsCount?: number;
      includeGuide?: boolean;
      specialNotes?: string;
      payNow?: boolean;
      paymentMethod?: string;
    }>(req);

    const attractionId = Number(body.attractionId);
    const visitorName = (body.visitorName || "").trim();
    const visitorEmail = (body.visitorEmail || "").trim().toLowerCase();
    const visitorPhone = (body.visitorPhone || "").trim() || null;
    const visitDate = (body.visitDate || "").trim();
    const timeSlot = body.timeSlot === "afternoon" ? "afternoon" : "morning";
    const visitorsCount = Math.floor(toNumber(body.visitorsCount, 1));
    const includeGuide = Boolean(body.includeGuide);
    const specialNotes = (body.specialNotes || "").trim() || null;
    const payNow = Boolean(body.payNow);
    const paymentMethod = ["bank_transfer", "qris", "credit_card", "e_wallet"].includes(body.paymentMethod || "")
      ? body.paymentMethod!
      : null;

    if (!Number.isInteger(attractionId) || attractionId <= 0) {
      return jsonError("Please select a valid attraction.", 400);
    }
    if (!visitorName || !isValidEmail(visitorEmail)) {
      return jsonError("Visitor name and valid email address are required.", 400);
    }
    if (!isValidDateString(visitDate)) {
      return jsonError("Please select a valid visit date (YYYY-MM-DD).", 400);
    }
    if (visitorsCount < 1 || visitorsCount > 50) {
      return jsonError("Visitors count must be between 1 and 50.", 400);
    }

    const client = await db.pool.connect();
    try {
      await client.query("BEGIN");
      const attrRes = await client.query(
        "SELECT id, name, entry_fee, guide_fee, max_daily_visitors, is_active FROM attractions WHERE id = $1 FOR UPDATE",
        [attractionId]
      );
      if (attrRes.rows.length === 0 || !attrRes.rows[0].is_active) {
        await client.query("ROLLBACK");
        return jsonError("Attraction is not available for booking.", 404);
      }
      const attr = attrRes.rows[0];
      const capRes = await client.query(
        `SELECT COALESCE(SUM(visitors_count), 0) AS booked
         FROM tour_bookings
         WHERE attraction_id = $1 AND visit_date = $2 AND status <> 'cancelled'`,
        [attractionId, visitDate]
      );
      const alreadyBooked = Number(capRes.rows[0].booked || 0);
      const maxDaily = Number(attr.max_daily_visitors);
      if (alreadyBooked + visitorsCount > maxDaily) {
        await client.query("ROLLBACK");
        return jsonError(
          `Only ${Math.max(0, maxDaily - alreadyBooked)} visitor slot(s) remain for ${visitDate}.`,
          409
        );
      }

      const entryFee = toNumber(attr.entry_fee);
      const guideFee = includeGuide ? toNumber(attr.guide_fee) : 0;
      const totalAmount = Number((entryFee * visitorsCount + guideFee).toFixed(2));
      const isFree = totalAmount === 0;
      const paymentStatus = isFree || payNow ? "paid" : "unpaid";
      const status = isFree || payNow ? "confirmed" : "pending";
      const bookingRef = generateRef("EV-TOUR");

      const insertRes = await client.query(
        `INSERT INTO tour_bookings (
          booking_ref, attraction_id, user_id, visitor_name, visitor_email, visitor_phone,
          visit_date, time_slot, visitors_count, include_guide, special_notes, total_amount,
          status, payment_status, payment_method, paid_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
        RETURNING *`,
        [
          bookingRef,
          attractionId,
          user?.id ?? null,
          visitorName,
          visitorEmail,
          visitorPhone,
          visitDate,
          timeSlot,
          visitorsCount,
          includeGuide,
          specialNotes,
          totalAmount,
          status,
          paymentStatus,
          payNow ? paymentMethod || "qris" : isFree ? "free_entry" : null,
          isFree || payNow ? new Date().toISOString() : null,
        ]
      );

      await client.query("COMMIT");
      const created = insertRes.rows[0];
      created.attraction_name = attr.name;
      return Response.json({ booking: mapBooking(created) }, { status: 201 });
    } catch (e) {
      await client.query("ROLLBACK");
      throw e;
    } finally {
      client.release();
    }
  }

  return jsonError("Method not allowed", 405);
});

export const config: Config = {
  path: ["/api/tour-bookings", "/api/tour-bookings/:id"],
};
