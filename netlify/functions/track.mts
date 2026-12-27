import type { Config } from "@netlify/functions";
import { dateToIsoDate, db, parseJsonObject, timestampToIso, toNumber } from "./_lib/db.mts";
import { jsonError, withErrorHandling } from "./_lib/auth.mts";

export default withErrorHandling(async (req: Request) => {
  if (req.method !== "GET") return jsonError("Method not allowed", 405);

  const url = new URL(req.url);
  const ref = (url.searchParams.get("ref") || "").trim().toUpperCase();
  const email = (url.searchParams.get("email") || "").trim().toLowerCase();

  if (!ref || !email) {
    return jsonError("Both reference code and email address are required.", 400);
  }

  if (ref.startsWith("EV-TOUR-")) {
    const rows = await db.sql`
      SELECT b.*, a.name AS attraction_name
      FROM tour_bookings b
      JOIN attractions a ON a.id = b.attraction_id
      WHERE UPPER(b.booking_ref) = ${ref} AND LOWER(b.visitor_email) = ${email}
      LIMIT 1
    `;
    if (rows.length === 0) return jsonError("No tour booking found matching that reference and email.", 404);
    const r = rows[0] as Record<string, unknown>;
    return Response.json({
      result: {
        kind: "tour_booking",
        reference: String(r.booking_ref),
        title: `Tour Booking: ${String(r.attraction_name)}`,
        subtitle: `${Number(r.visitors_count)} visitor(s) · ${String(r.time_slot)}${r.include_guide ? " · Guided" : ""}`,
        status: String(r.status),
        paymentStatus: String(r.payment_status),
        amount: toNumber(r.total_amount),
        date: dateToIsoDate(r.visit_date),
        slot: String(r.time_slot),
        applicantName: String(r.visitor_name),
        notes: r.admin_notes ? String(r.admin_notes) : (r.special_notes ? String(r.special_notes) : null),
        createdAt: timestampToIso(r.created_at),
        updatedAt: timestampToIso(r.updated_at),
      },
    });
  }

  if (ref.startsWith("EV-EVT-")) {
    const rows = await db.sql`
      SELECT r.*, e.title AS event_title, e.event_date, e.time_range, e.location
      FROM event_rsvps r
      JOIN events e ON e.id = r.event_id
      WHERE UPPER(r.rsvp_ref) = ${ref} AND LOWER(r.attendee_email) = ${email}
      LIMIT 1
    `;
    if (rows.length === 0) return jsonError("No event RSVP found matching that reference and email.", 404);
    const r = rows[0] as Record<string, unknown>;
    return Response.json({
      result: {
        kind: "event_rsvp",
        reference: String(r.rsvp_ref),
        title: `Event RSVP: ${String(r.event_title)}`,
        subtitle: `${Number(r.tickets_count)} ticket(s) · ${String(r.location)}`,
        status: String(r.status),
        amount: toNumber(r.total_amount),
        date: dateToIsoDate(r.event_date),
        slot: String(r.time_range),
        applicantName: String(r.attendee_name),
        notes: r.notes ? String(r.notes) : null,
        createdAt: timestampToIso(r.created_at),
      },
    });
  }

  if (ref.startsWith("EV-SRV-") || ref.startsWith("EV-ISS-")) {
    const rows = await db.sql`
      SELECT * FROM service_requests
      WHERE UPPER(ticket_ref) = ${ref} AND LOWER(applicant_email) = ${email}
      LIMIT 1
    `;
    if (rows.length === 0) return jsonError("No service ticket found matching that reference and email.", 404);
    const r = rows[0] as Record<string, unknown>;
    return Response.json({
      result: {
        kind: "service_request",
        reference: String(r.ticket_ref),
        title: String(r.subject),
        subtitle: `Service: ${String(r.service_type).replace(/_/g, " ")} · Priority: ${String(r.priority)}`,
        status: String(r.status),
        paymentStatus: String(r.payment_status),
        amount: toNumber(r.fee_amount),
        date: r.booking_date ? dateToIsoDate(r.booking_date) : null,
        slot: r.booking_slot ? String(r.booking_slot) : null,
        applicantName: String(r.applicant_name),
        notes: r.admin_notes ? String(r.admin_notes) : null,
        details: parseJsonObject(r.details),
        createdAt: timestampToIso(r.created_at),
        updatedAt: timestampToIso(r.updated_at),
      },
    });
  }

  if (ref.startsWith("EV-PAY-")) {
    const rows = await db.sql`
      SELECT * FROM utility_payments
      WHERE UPPER(receipt_ref) = ${ref} AND LOWER(payer_email) = ${email}
      LIMIT 1
    `;
    if (rows.length === 0) return jsonError("No utility receipt found matching that reference and email.", 404);
    const r = rows[0] as Record<string, unknown>;
    return Response.json({
      result: {
        kind: "utility_payment",
        reference: String(r.receipt_ref),
        title: `Utility Payment: ${String(r.utility_type).replace(/_/g, " ")}`,
        subtitle: `Account ${String(r.account_number)} · Period ${String(r.billing_period)} · ${String(r.payment_method).replace(/_/g, " ")}`,
        status: String(r.status),
        paymentStatus: String(r.status),
        amount: toNumber(r.total_paid),
        date: r.paid_at ? dateToIsoDate(r.paid_at) : null,
        applicantName: String(r.payer_name),
        createdAt: timestampToIso(r.created_at),
      },
    });
  }

  if (ref.startsWith("EV-INQ-")) {
    const rows = await db.sql`
      SELECT i.*, l.name AS listing_name
      FROM directory_inquiries i
      JOIN directory_listings l ON l.id = i.listing_id
      WHERE UPPER(i.inquiry_ref) = ${ref} AND LOWER(i.sender_email) = ${email}
      LIMIT 1
    `;
    if (rows.length === 0) return jsonError("No business inquiry found matching that reference and email.", 404);
    const r = rows[0] as Record<string, unknown>;
    return Response.json({
      result: {
        kind: "directory_inquiry",
        reference: String(r.inquiry_ref),
        title: `Inquiry: ${String(r.subject)}`,
        subtitle: `To: ${String(r.listing_name)}`,
        status: String(r.status),
        date: r.preferred_date ? dateToIsoDate(r.preferred_date) : null,
        applicantName: String(r.sender_name),
        notes: r.admin_reply ? String(r.admin_reply) : null,
        createdAt: timestampToIso(r.created_at),
        updatedAt: timestampToIso(r.updated_at),
      },
    });
  }

  return jsonError(
    "Unrecognized reference prefix. Valid prefixes: EV-TOUR-, EV-EVT-, EV-SRV-, EV-ISS-, EV-PAY-, EV-INQ-.",
    400
  );
});

export const config: Config = {
  path: "/api/track",
};
