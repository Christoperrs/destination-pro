import type { Config } from "@netlify/functions";
import { db, parseJsonArray, slugify, timestampToIso, toNumber } from "./_lib/db.mts";
import { getAuthUser, jsonError, requireAdmin, safeJson, withErrorHandling } from "./_lib/auth.mts";

const VALID_CATEGORIES = new Set(["natural", "cultural", "historical", "recreational"]);

function mapAttraction(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    name: String(row.name),
    description: String(row.description),
    highlights: parseJsonArray<string>(row.highlights),
    image: String(row.image),
    gallery: parseJsonArray<string>(row.gallery),
    category: String(row.category),
    lat: toNumber(row.lat),
    lng: toNumber(row.lng),
    openingHours: String(row.opening_hours),
    entryFee: toNumber(row.entry_fee),
    guideFee: toNumber(row.guide_fee),
    maxDailyVisitors: Number(row.max_daily_visitors),
    featured: Boolean(row.featured),
    isActive: Boolean(row.is_active),
    ratingAvg: toNumber(row.rating_avg, 5),
    reviewCount: Number(row.review_count || 0),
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
        ? await db.sql`SELECT * FROM attractions WHERE id = ${id} LIMIT 1`
        : await db.sql`SELECT * FROM attractions WHERE slug = ${idParam} LIMIT 1`;
      if (rows.length === 0) {
        return jsonError("Attraction not found.", 404);
      }
      const attraction = mapAttraction(rows[0] as Record<string, unknown>);
      const reviews = await db.sql`
        SELECT id, attraction_id, author_name, author_location, author_avatar, rating, comment, is_featured_testimonial, is_approved, created_at
        FROM reviews
        WHERE attraction_id = ${attraction.id} AND is_approved = TRUE
        ORDER BY created_at DESC
      `;
      return Response.json({
        attraction,
        reviews: reviews.map((r) => ({
          id: Number((r as Record<string, unknown>).id),
          attractionId: Number((r as Record<string, unknown>).attraction_id),
          authorName: String((r as Record<string, unknown>).author_name),
          authorLocation: (r as Record<string, unknown>).author_location || null,
          authorAvatar: (r as Record<string, unknown>).author_avatar || null,
          rating: Number((r as Record<string, unknown>).rating),
          comment: String((r as Record<string, unknown>).comment),
          isFeaturedTestimonial: Boolean((r as Record<string, unknown>).is_featured_testimonial),
          isApproved: Boolean((r as Record<string, unknown>).is_approved),
          createdAt: timestampToIso((r as Record<string, unknown>).created_at),
        })),
      });
    }

    if (req.method === "PUT") {
      requireAdmin(req);
      if (!isNumeric) return jsonError("Invalid attraction ID.", 400);
      const body = await safeJson<Record<string, unknown>>(req);
      const name = String(body.name || "").trim();
      const description = String(body.description || "").trim();
      const category = String(body.category || "").trim();
      const image = String(body.image || "").trim();
      if (!name || !description || !VALID_CATEGORIES.has(category) || !image) {
        return jsonError("Name, description, valid category, and image URL are required.", 400);
      }
      const highlights = JSON.stringify(Array.isArray(body.highlights) ? body.highlights : []);
      const gallery = JSON.stringify(Array.isArray(body.gallery) ? body.gallery : []);
      const lat = toNumber(body.lat, 34.0522);
      const lng = toNumber(body.lng, -118.2437);
      const openingHours = String(body.openingHours || "Daily, 8:00 AM - 6:00 PM").trim();
      const entryFee = Math.max(0, toNumber(body.entryFee, 0));
      const guideFee = Math.max(0, toNumber(body.guideFee, 25));
      const maxDailyVisitors = Math.max(1, Math.floor(toNumber(body.maxDailyVisitors, 100)));
      const featured = Boolean(body.featured);
      const isActive = body.isActive === undefined ? true : Boolean(body.isActive);

      const rows = await db.sql`
        UPDATE attractions
        SET name = ${name},
            description = ${description},
            highlights = ${highlights}::jsonb,
            image = ${image},
            gallery = ${gallery}::jsonb,
            category = ${category},
            lat = ${lat},
            lng = ${lng},
            opening_hours = ${openingHours},
            entry_fee = ${entryFee},
            guide_fee = ${guideFee},
            max_daily_visitors = ${maxDailyVisitors},
            featured = ${featured},
            is_active = ${isActive},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      if (rows.length === 0) return jsonError("Attraction not found.", 404);
      return Response.json({ attraction: mapAttraction(rows[0] as Record<string, unknown>) });
    }

    if (req.method === "DELETE") {
      requireAdmin(req);
      if (!isNumeric) return jsonError("Invalid attraction ID.", 400);
      const rows = await db.sql`DELETE FROM attractions WHERE id = ${id} RETURNING id`;
      if (rows.length === 0) return jsonError("Attraction not found.", 404);
      return Response.json({ deleted: true, id });
    }

    return jsonError("Method not allowed", 405);
  }

  if (req.method === "GET") {
    const category = url.searchParams.get("category") || "";
    const search = (url.searchParams.get("search") || "").trim().toLowerCase();
    const featured = url.searchParams.get("featured") === "true";
    const includeInactive = url.searchParams.get("all") === "true" && getAuthUser(req)?.role === "admin";

    const rows = await db.sql`
      SELECT * FROM attractions
      WHERE (${includeInactive} = TRUE OR is_active = TRUE)
        AND (${category === ""} = TRUE OR category = ${category})
        AND (${featured} = FALSE OR featured = TRUE)
        AND (${search === ""} = TRUE OR LOWER(name) LIKE ${"%" + search + "%"} OR LOWER(description) LIKE ${"%" + search + "%"})
      ORDER BY featured DESC, id ASC
    `;
    return Response.json({ attractions: rows.map((r) => mapAttraction(r as Record<string, unknown>)) });
  }

  if (req.method === "POST") {
    requireAdmin(req);
    const body = await safeJson<Record<string, unknown>>(req);
    const name = String(body.name || "").trim();
    const description = String(body.description || "").trim();
    const category = String(body.category || "").trim();
    const image = String(body.image || "").trim();
    if (!name || !description || !VALID_CATEGORIES.has(category) || !image) {
      return jsonError("Name, description, valid category, and image URL are required.", 400);
    }
    const baseSlug = slugify(name) || `attraction-${Date.now()}`;
    const slug = `${baseSlug}-${Math.floor(Math.random() * 900 + 100)}`;
    const highlights = JSON.stringify(Array.isArray(body.highlights) ? body.highlights : []);
    const gallery = JSON.stringify(Array.isArray(body.gallery) ? body.gallery : []);
    const lat = toNumber(body.lat, 34.0522);
    const lng = toNumber(body.lng, -118.2437);
    const openingHours = String(body.openingHours || "Daily, 8:00 AM - 6:00 PM").trim();
    const entryFee = Math.max(0, toNumber(body.entryFee, 0));
    const guideFee = Math.max(0, toNumber(body.guideFee, 25));
    const maxDailyVisitors = Math.max(1, Math.floor(toNumber(body.maxDailyVisitors, 100)));
    const featured = Boolean(body.featured);

    const [row] = await db.sql`
      INSERT INTO attractions (slug, name, description, highlights, image, gallery, category, lat, lng, opening_hours, entry_fee, guide_fee, max_daily_visitors, featured)
      VALUES (${slug}, ${name}, ${description}, ${highlights}::jsonb, ${image}, ${gallery}::jsonb, ${category}, ${lat}, ${lng}, ${openingHours}, ${entryFee}, ${guideFee}, ${maxDailyVisitors}, ${featured})
      RETURNING *
    `;
    return Response.json({ attraction: mapAttraction(row as Record<string, unknown>) }, { status: 201 });
  }

  return jsonError("Method not allowed", 405);
});

export const config: Config = {
  path: ["/api/attractions", "/api/attractions/:id"],
};
