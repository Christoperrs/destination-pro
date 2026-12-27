import type { Config } from "@netlify/functions";
import { dateToIsoDate, db, generateRef, isValidEmail, timestampToIso, toNumber } from "./_lib/db.mts";
import { getAuthUser, jsonError, requireAuth, safeJson, withErrorHandling } from "./_lib/auth.mts";

function mapRsvp(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    rsvpRef: String(row.rsvp_ref),
    eventId: Number(row.event_id),
    eventTitle: row.event_title ? String(row.event_title) : undefined,
    eventDate: row.event_date ? dateToIsoDate(row.event_date) : undefined,
    eventTime: row.time_range ? String(row.time_range) : undefined,
    eventLocation: row.event_location ? String(row.event_location) : undefined,
    userId: row.user_id ? Number(row.user_id) : null,
    attendeeName: String(row.attendee_name),
    attendeeEmail: String(row.attendee_email),
    attendeePhone: row.attendee_phone ? String(row.attendee_phone) : null,
    ticketsCount: Number(row.tickets_count),
    totalAmount: toNumber(row.total_amount),
    notes: row.notes ? String(row.notes) : null,
    status: String(row.status),
    createdAt: timestampToIso(row.created_at),
  };
}

export default withErrorHandling(async (req: Request, context) => {
  const idParam = context.params?.id;
  const url = new URL(req.url);
  const user = getAuthUser(req);

  if (idParam) {
    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) return jsonError("Invalid RSVP ID.", 400);

    if (req.method === "PATCH") {
      const auth = requireAuth(req);
      const body = await safeJson<{ action?: string; status?: string }>(req);

      const client = await db.pool.connect();
      try {
        await client.query("BEGIN");
        const rsvpRes = await client.query("SELECT * FROM event_rsvps WHERE id = $1 FOR UPDATE", [id]);
        if (rsvpRes.rows.length === 0) {
          await client.query("ROLLBACK");
          return jsonError("RSVP not found.", 404);
        }
        const current = rsvpRes.rows[0];
        const isOwner =
          Number(current.user_id) === auth.id ||
          String(current.attendee_email).toLowerCase() === auth.email.toLowerCase();
        if (auth.role !== "admin" && !isOwner) {
          await client.query("ROLLBACK");
          return jsonError("Forbidden.", 403);
        }

        const nextStatus = body.action === "cancel" ? "cancelled" : (auth.role === "admin" && ["confirmed", "cancelled", "attended"].includes(body.status || "") ? body.status! : current.status);

        if (current.status !== "cancelled" && nextStatus === "cancelled") {
          await client.query(
            "UPDATE events SET registered_count = GREATEST(0, registered_count - $1), updated_at = NOW() WHERE id = $2",
            [Number(current.tickets_count), Number(current.event_id)]
          );
        } else if (current.status === "cancelled" && nextStatus !== "cancelled") {
          const evRes = await client.query("SELECT capacity, registered_count FROM events WHERE id = $1 FOR UPDATE", [
            Number(current.event_id),
          ]);
          const ev = evRes.rows[0];
          if (ev && Number(ev.registered_count) + Number(current.tickets_count) > Number(ev.capacity)) {
            await client.query("ROLLBACK");
            return jsonError("Not enough remaining seats to reactivate this RSVP.", 409);
          }
          await client.query(
            "UPDATE events SET registered_count = registered_count + $1, updated_at = NOW() WHERE id = $2",
            [Number(current.tickets_count), Number(current.event_id)]
          );
        }

        const updRes = await client.query("UPDATE event_rsvps SET status = $1 WHERE id = $2 RETURNING *", [
          nextStatus,
          id,
        ]);
        await client.query("COMMIT");
        return Response.json({ rsvp: mapRsvp(updRes.rows[0]) });
      } catch (e) {
        await client.query("ROLLBACK");
        throw e;
      } finally {
        client.release();
      }
    }

    return jsonError("Method not allowed", 405);
  }

  if (req.method === "GET") {
    const auth = requireAuth(req);
    const eventId = Number(url.searchParams.get("eventId") || 0);

    if (auth.role === "admin") {
      const rows = eventId > 0
        ? await db.sql`
            SELECT r.*, e.title AS event_title, e.event_date, e.time_range, e.location AS event_location
            FROM event_rsvps r
            JOIN events e ON e.id = r.event_id
            WHERE r.event_id = ${eventId}
            ORDER BY r.created_at DESC
          `
        : await db.sql`
            SELECT r.*, e.title AS event_title, e.event_date, e.time_range, e.location AS event_location
            FROM event_rsvps r
            JOIN events e ON e.id = r.event_id
            ORDER BY r.created_at DESC
          `;
      return Response.json({ rsvps: rows.map((r) => mapRsvp(r as Record<string, unknown>)) });
    }

    const rows = await db.sql`
      SELECT r.*, e.title AS event_title, e.event_date, e.time_range, e.location AS event_location
      FROM event_rsvps r
      JOIN events e ON e.id = r.event_id
      WHERE r.user_id = ${auth.id} OR LOWER(r.attendee_email) = ${auth.email.toLowerCase()}
      ORDER BY r.created_at DESC
    `;
    return Response.json({ rsvps: rows.map((r) => mapRsvp(r as Record<string, unknown>)) });
  }

  if (req.method === "POST") {
    const body = await safeJson<{
      eventId?: number;
      attendeeName?: string;
      attendeeEmail?: string;
      attendeePhone?: string;
      ticketsCount?: number;
      notes?: string;
    }>(req);

    const eventId = Number(body.eventId);
    const attendeeName = (body.attendeeName || "").trim();
    const attendeeEmail = (body.attendeeEmail || "").trim().toLowerCase();
    const attendeePhone = (body.attendeePhone || "").trim() || null;
    const ticketsCount = Math.floor(toNumber(body.ticketsCount, 1));
    const notes = (body.notes || "").trim() || null;

    if (!Number.isInteger(eventId) || eventId <= 0) {
      return jsonError("Valid event ID is required.", 400);
    }
    if (!attendeeName || !isValidEmail(attendeeEmail)) {
      return jsonError("Attendee name and valid email address are required.", 400);
    }
    if (ticketsCount < 1 || ticketsCount > 20) {
      return jsonError("Ticket count must be between 1 and 20.", 400);
    }

    const client = await db.pool.connect();
    try {
      await client.query("BEGIN");
      const evRes = await client.query("SELECT * FROM events WHERE id = $1 FOR UPDATE", [eventId]);
      if (evRes.rows.length === 0 || !evRes.rows[0].is_active) {
        await client.query("ROLLBACK");
        return jsonError("Event not found or no longer active.", 404);
      }
      const ev = evRes.rows[0];
      const remaining = Number(ev.capacity) - Number(ev.registered_count || 0);
      if (ticketsCount > remaining) {
        await client.query("ROLLBACK");
        return jsonError(
          remaining <= 0
            ? "Sorry, this event is fully booked."
            : `Only ${remaining} seat(s) remaining for this event.`,
          409
        );
      }

      const totalAmount = Number((toNumber(ev.ticket_price) * ticketsCount).toFixed(2));
      const rsvpRef = generateRef("EV-EVT");

      const insRes = await client.query(
        `INSERT INTO event_rsvps (rsvp_ref, event_id, user_id, attendee_name, attendee_email, attendee_phone, tickets_count, total_amount, notes, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'confirmed')
         RETURNING *`,
        [rsvpRef, eventId, user?.id ?? null, attendeeName, attendeeEmail, attendeePhone, ticketsCount, totalAmount, notes]
      );

      await client.query(
        "UPDATE events SET registered_count = registered_count + $1, updated_at = NOW() WHERE id = $2",
        [ticketsCount, eventId]
      );

      await client.query("COMMIT");
      const created = insRes.rows[0];
      created.event_title = ev.title;
      created.event_date = ev.event_date;
      created.time_range = ev.time_range;
      created.event_location = ev.location;
      return Response.json({ rsvp: mapRsvp(created) }, { status: 201 });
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
  path: ["/api/event-rsvps", "/api/event-rsvps/:id"],
};
