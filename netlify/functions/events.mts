import type { Config } from "@netlify/functions";
import { dateToIsoDate, db, isValidDateString, slugify, timestampToIso, toNumber } from "./_lib/db.mts";
import { getAuthUser, jsonError, requireAdmin, safeJson, withErrorHandling } from "./_lib/auth.mts";

const VALID_CATEGORIES = new Set(["cultural", "community", "religious", "recreational"]);

function mapEvent(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    title: String(row.title),
    description: String(row.description),
    eventDate: dateToIsoDate(row.event_date),
    timeRange: String(row.time_range),
    location: String(row.location),
    lat: row.lat !== null && row.lat !== undefined ? toNumber(row.lat) : null,
    lng: row.lng !== null && row.lng !== undefined ? toNumber(row.lng) : null,
    image: String(row.image),
    category: String(row.category),
    capacity: Number(row.capacity),
    registeredCount: Number(row.registered_count || 0),
    ticketPrice: toNumber(row.ticket_price),
    organizer: String(row.organizer || "Emerald Valley Tourism Board"),
    isFeatured: Boolean(row.is_featured),
    isActive: Boolean(row.is_active),
    createdAt: timestampToIso(row.created_at),
  };
}

export default withErrorHandling(async (req: Request, context) => {
  const idParam = context.params?.id;
  const url = new URL(req.url);

  if (idParam) {
    const id = Number(idParam);
    const isNumeric = Number.isInteger(id) && id > 0;

    if (req.method === "GET") {
      const rows = isNumeric
        ? await db.sql`SELECT * FROM events WHERE id = ${id} LIMIT 1`
        : await db.sql`SELECT * FROM events WHERE slug = ${idParam} LIMIT 1`;
      if (rows.length === 0) return jsonError("Event not found.", 404);
      return Response.json({ event: mapEvent(rows[0] as Record<string, unknown>) });
    }

    if (req.method === "PUT") {
      requireAdmin(req);
      if (!isNumeric) return jsonError("Invalid event ID.", 400);
      const body = await safeJson<Record<string, unknown>>(req);
      const title = String(body.title || "").trim();
      const description = String(body.description || "").trim();
      const eventDate = String(body.eventDate || "").trim();
      const timeRange = String(body.timeRange || "").trim();
      const location = String(body.location || "").trim();
      const image = String(body.image || "").trim();
      const category = String(body.category || "").trim();
      if (!title || !description || !isValidDateString(eventDate) || !timeRange || !location || !VALID_CATEGORIES.has(category)) {
        return jsonError("Missing or invalid required event fields.", 400);
      }

      const lat = body.lat !== undefined && body.lat !== null ? toNumber(body.lat) : null;
      const lng = body.lng !== undefined && body.lng !== null ? toNumber(body.lng) : null;
      const capacity = Math.max(1, Math.floor(toNumber(body.capacity, 100)));
      const ticketPrice = Math.max(0, toNumber(body.ticketPrice, 0));
      const organizer = String(body.organizer || "Emerald Valley Tourism Board").trim();
      const isFeatured = Boolean(body.isFeatured);
      const isActive = body.isActive === undefined ? true : Boolean(body.isActive);

      const rows = await db.sql`
        UPDATE events
        SET title = ${title},
            description = ${description},
            event_date = ${eventDate},
            time_range = ${timeRange},
            location = ${location},
            lat = ${lat},
            lng = ${lng},
            image = ${image},
            category = ${category},
            capacity = ${capacity},
            ticket_price = ${ticketPrice},
            organizer = ${organizer},
            is_featured = ${isFeatured},
            is_active = ${isActive},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      if (rows.length === 0) return jsonError("Event not found.", 404);
      return Response.json({ event: mapEvent(rows[0] as Record<string, unknown>) });
    }

    if (req.method === "DELETE") {
      requireAdmin(req);
      if (!isNumeric) return jsonError("Invalid event ID.", 400);
      const rows = await db.sql`DELETE FROM events WHERE id = ${id} RETURNING id`;
      if (rows.length === 0) return jsonError("Event not found.", 404);
      return Response.json({ deleted: true, id });
    }

    return jsonError("Method not allowed", 405);
  }

  if (req.method === "GET") {
    const category = url.searchParams.get("category") || "";
    const search = (url.searchParams.get("search") || "").trim().toLowerCase();
    const includeInactive = url.searchParams.get("all") === "true" && getAuthUser(req)?.role === "admin";

    const rows = await db.sql`
      SELECT * FROM events
      WHERE (${includeInactive} = TRUE OR is_active = TRUE)
        AND (${category === ""} = TRUE OR category = ${category})
        AND (${search === ""} = TRUE OR LOWER(title) LIKE ${"%" + search + "%"} OR LOWER(description) LIKE ${"%" + search + "%"} OR LOWER(location) LIKE ${"%" + search + "%"})
      ORDER BY is_featured DESC, event_date ASC
    `;
    return Response.json({ events: rows.map((r) => mapEvent(r as Record<string, unknown>)) });
  }

  if (req.method === "POST") {
    requireAdmin(req);
    const body = await safeJson<Record<string, unknown>>(req);
    const title = String(body.title || "").trim();
    const description = String(body.description || "").trim();
    const eventDate = String(body.eventDate || "").trim();
    const timeRange = String(body.timeRange || "").trim();
    const location = String(body.location || "").trim();
    const image = String(body.image || "").trim();
    const category = String(body.category || "").trim();
    if (!title || !description || !isValidDateString(eventDate) || !timeRange || !location || !image || !VALID_CATEGORIES.has(category)) {
      return jsonError("Missing or invalid required event fields.", 400);
    }

    const slug = `${slugify(title) || "event"}-${Math.floor(Math.random() * 900 + 100)}`;
    const lat = body.lat !== undefined && body.lat !== null ? toNumber(body.lat) : null;
    const lng = body.lng !== undefined && body.lng !== null ? toNumber(body.lng) : null;
    const capacity = Math.max(1, Math.floor(toNumber(body.capacity, 100)));
    const ticketPrice = Math.max(0, toNumber(body.ticketPrice, 0));
    const organizer = String(body.organizer || "Emerald Valley Tourism Board").trim();
    const isFeatured = Boolean(body.isFeatured);

    const [row] = await db.sql`
      INSERT INTO events (slug, title, description, event_date, time_range, location, lat, lng, image, category, capacity, ticket_price, organizer, is_featured)
      VALUES (${slug}, ${title}, ${description}, ${eventDate}, ${timeRange}, ${location}, ${lat}, ${lng}, ${image}, ${category}, ${capacity}, ${ticketPrice}, ${organizer}, ${isFeatured})
      RETURNING *
    `;
    return Response.json({ event: mapEvent(row as Record<string, unknown>) }, { status: 201 });
  }

  return jsonError("Method not allowed", 405);
});

export const config: Config = {
  path: ["/api/events", "/api/events/:id"],
};
