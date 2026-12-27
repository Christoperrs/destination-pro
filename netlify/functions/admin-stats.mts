import type { Config } from "@netlify/functions";
import { dateToIsoDate, db, parseJsonObject, timestampToIso, toNumber } from "./_lib/db.mts";
import { jsonError, requireAdmin, withErrorHandling } from "./_lib/auth.mts";

export default withErrorHandling(async (req: Request) => {
  if (req.method !== "GET") return jsonError("Method not allowed", 405);
  requireAdmin(req);

  const [counts] = await db.sql<Record<string, string>>`
    SELECT
      (SELECT COUNT(*)::text FROM users) AS total_users,
      (SELECT COUNT(*)::text FROM attractions WHERE is_active = TRUE) AS total_attractions,
      (SELECT COUNT(*)::text FROM events WHERE is_active = TRUE) AS total_events,
      (SELECT COUNT(*)::text FROM directory_listings WHERE approval_status = 'approved') AS total_directory,
      (SELECT COUNT(*)::text FROM directory_listings WHERE approval_status = 'pending') AS pending_directory,
      (SELECT COUNT(*)::text FROM reviews WHERE is_approved = FALSE) AS pending_reviews,
      (SELECT COUNT(*)::text FROM gallery_photos WHERE is_approved = FALSE) AS pending_photos,
      (SELECT COUNT(*)::text FROM service_requests WHERE status IN ('submitted', 'in_review', 'in_progress')) AS open_services,
      (SELECT COUNT(*)::text FROM directory_inquiries WHERE status = 'new') AS open_inquiries,
      (SELECT COUNT(*)::text FROM newsletter_subscribers WHERE status = 'active') AS newsletter_count,
      (SELECT COUNT(*)::text FROM tour_bookings WHERE status <> 'cancelled') AS total_tour_bookings,
      (SELECT COUNT(*)::text FROM event_rsvps WHERE status <> 'cancelled') AS total_event_rsvps,
      (SELECT COALESCE(SUM(total_amount), 0)::text FROM tour_bookings WHERE payment_status = 'paid') AS tour_revenue,
      (SELECT COALESCE(SUM(total_amount), 0)::text FROM event_rsvps WHERE status <> 'cancelled') AS event_revenue,
      (SELECT COALESCE(SUM(total_paid), 0)::text FROM utility_payments WHERE status = 'paid') AS utility_revenue,
      (SELECT COALESCE(SUM(fee_amount), 0)::text FROM service_requests WHERE payment_status = 'paid' AND status <> 'cancelled') AS hall_revenue
  `;

  const recentBookings = await db.sql`
    SELECT b.*, a.name AS attraction_name
    FROM tour_bookings b
    JOIN attractions a ON a.id = b.attraction_id
    ORDER BY b.created_at DESC
    LIMIT 6
  `;

  const recentServices = await db.sql`
    SELECT * FROM service_requests
    ORDER BY created_at DESC
    LIMIT 6
  `;

  const recentPayments = await db.sql`
    SELECT * FROM utility_payments
    ORDER BY created_at DESC
    LIMIT 6
  `;

  const tourRevenue = toNumber(counts.tour_revenue);
  const eventRevenue = toNumber(counts.event_revenue);
  const utilityRevenue = toNumber(counts.utility_revenue);
  const hallRevenue = toNumber(counts.hall_revenue);

  return Response.json({
    stats: {
      totalUsers: Number(counts.total_users || 0),
      totalAttractions: Number(counts.total_attractions || 0),
      totalEvents: Number(counts.total_events || 0),
      totalDirectory: Number(counts.total_directory || 0),
      pendingDirectory: Number(counts.pending_directory || 0),
      pendingReviews: Number(counts.pending_reviews || 0),
      pendingPhotos: Number(counts.pending_photos || 0),
      openServices: Number(counts.open_services || 0),
      openInquiries: Number(counts.open_inquiries || 0),
      newsletterCount: Number(counts.newsletter_count || 0),
      totalTourBookings: Number(counts.total_tour_bookings || 0),
      totalEventRsvps: Number(counts.total_event_rsvps || 0),
      tourRevenue,
      eventRevenue,
      utilityRevenue,
      hallRevenue,
      totalRevenue: Number((tourRevenue + eventRevenue + utilityRevenue + hallRevenue).toFixed(2)),
      recentBookings: recentBookings.map((r) => {
        const row = r as Record<string, unknown>;
        return {
          id: Number(row.id),
          bookingRef: String(row.booking_ref),
          attractionId: Number(row.attraction_id),
          attractionName: String(row.attraction_name),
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
      }),
      recentServices: recentServices.map((r) => {
        const row = r as Record<string, unknown>;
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
      }),
      recentPayments: recentPayments.map((r) => {
        const row = r as Record<string, unknown>;
        return {
          id: Number(row.id),
          receiptRef: String(row.receipt_ref),
          userId: row.user_id ? Number(row.user_id) : null,
          accountNumber: String(row.account_number),
          payerName: String(row.payer_name),
          payerEmail: String(row.payer_email),
          payerPhone: row.payer_phone ? String(row.payer_phone) : null,
          utilityType: String(row.utility_type),
          billingPeriod: String(row.billing_period),
          amount: toNumber(row.amount),
          adminFee: toNumber(row.admin_fee),
          totalPaid: toNumber(row.total_paid),
          paymentMethod: String(row.payment_method),
          status: String(row.status),
          paidAt: row.paid_at ? timestampToIso(row.paid_at) : null,
          createdAt: timestampToIso(row.created_at),
        };
      }),
    },
  });
});

export const config: Config = {
  path: "/api/admin/stats",
};
