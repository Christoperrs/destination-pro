import type { Config } from "@netlify/functions";
import { db, timestampToIso } from "./_lib/db.mts";
import { getAuthUser, jsonError, requireAdmin, safeJson, withErrorHandling } from "./_lib/auth.mts";

function mapReview(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    attractionId: row.attraction_id ? Number(row.attraction_id) : null,
    attractionName: row.attraction_name ? String(row.attraction_name) : null,
    userId: row.user_id ? Number(row.user_id) : null,
    authorName: String(row.author_name),
    authorLocation: row.author_location ? String(row.author_location) : null,
    authorAvatar: row.author_avatar ? String(row.author_avatar) : null,
    rating: Number(row.rating),
    comment: String(row.comment),
    isFeaturedTestimonial: Boolean(row.is_featured_testimonial),
    isApproved: Boolean(row.is_approved),
    createdAt: timestampToIso(row.created_at),
  };
}

async function recalcAttractionRating(attractionId: number) {
  const [agg] = await db.sql<{ avg_rating: string | null; cnt: string }>`
    SELECT AVG(rating)::numeric(3,2) AS avg_rating, COUNT(*)::text AS cnt
    FROM reviews
    WHERE attraction_id = ${attractionId} AND is_approved = TRUE
  `;
  const cnt = Number(agg?.cnt || 0);
  const avg = cnt > 0 && agg?.avg_rating ? Number(agg.avg_rating) : 5.0;
  await db.sql`
    UPDATE attractions
    SET rating_avg = ${avg}, review_count = ${cnt}, updated_at = NOW()
    WHERE id = ${attractionId}
  `;
}

export default withErrorHandling(async (req: Request, context) => {
  const idParam = context.params?.id;
  const url = new URL(req.url);
  const user = getAuthUser(req);

  if (idParam) {
    requireAdmin(req);
    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) return jsonError("Invalid review ID.", 400);

    if (req.method === "PATCH") {
      const body = await safeJson<{ isApproved?: boolean; isFeaturedTestimonial?: boolean }>(req);
      const existing = await db.sql`SELECT * FROM reviews WHERE id = ${id} LIMIT 1`;
      if (existing.length === 0) return jsonError("Review not found.", 404);
      const cur = existing[0] as Record<string, unknown>;
      const isApproved = body.isApproved !== undefined ? Boolean(body.isApproved) : Boolean(cur.is_approved);
      const isFeatured =
        body.isFeaturedTestimonial !== undefined
          ? Boolean(body.isFeaturedTestimonial)
          : Boolean(cur.is_featured_testimonial);

      const [updated] = await db.sql`
        UPDATE reviews
        SET is_approved = ${isApproved}, is_featured_testimonial = ${isFeatured}
        WHERE id = ${id}
        RETURNING *
      `;
      if (cur.attraction_id) {
        await recalcAttractionRating(Number(cur.attraction_id));
      }
      return Response.json({ review: mapReview(updated as Record<string, unknown>) });
    }

    if (req.method === "DELETE") {
      const rows = await db.sql`DELETE FROM reviews WHERE id = ${id} RETURNING attraction_id`;
      if (rows.length === 0) return jsonError("Review not found.", 404);
      const attrId = (rows[0] as Record<string, unknown>).attraction_id;
      if (attrId) await recalcAttractionRating(Number(attrId));
      return Response.json({ deleted: true, id });
    }

    return jsonError("Method not allowed", 405);
  }

  if (req.method === "GET") {
    const showAll = url.searchParams.get("all") === "true" && user?.role === "admin";
    const featuredOnly = url.searchParams.get("featured") === "true";
    const attractionId = Number(url.searchParams.get("attractionId") || 0);

    const rows = await db.sql`
      SELECT r.*, a.name AS attraction_name
      FROM reviews r
      LEFT JOIN attractions a ON a.id = r.attraction_id
      WHERE (${showAll} = TRUE OR r.is_approved = TRUE)
        AND (${featuredOnly} = FALSE OR r.is_featured_testimonial = TRUE)
        AND (${attractionId > 0} = FALSE OR r.attraction_id = ${attractionId})
      ORDER BY r.is_featured_testimonial DESC, r.created_at DESC
    `;
    return Response.json({ reviews: rows.map((r) => mapReview(r as Record<string, unknown>)) });
  }

  if (req.method === "POST") {
    const body = await safeJson<{
      attractionId?: number | null;
      authorName?: string;
      authorLocation?: string;
      rating?: number;
      comment?: string;
      website?: string; // honeypot
    }>(req);

    if (body.website && body.website.trim() !== "") {
      return Response.json({ message: "Review submitted." }, { status: 201 });
    }

    const authorName = String(body.authorName || user?.fullName || "").trim();
    const authorLocation = String(body.authorLocation || "").trim() || null;
    const rating = Math.min(5, Math.max(1, Math.round(Number(body.rating || 5))));
    const comment = String(body.comment || "").trim();
    const attractionId = body.attractionId ? Number(body.attractionId) : null;

    if (!authorName || !comment || comment.length < 10) {
      return jsonError("Your name and a comment (at least 10 characters) are required.", 400);
    }

    const isAdmin = user?.role === "admin";
    // Attraction reviews publish immediately & recalculate avg; general story testimonials queue for moderation unless admin
    const isApproved = isAdmin || Boolean(attractionId);

    const [row] = await db.sql`
      INSERT INTO reviews (attraction_id, user_id, author_name, author_location, rating, comment, is_featured_testimonial, is_approved)
      VALUES (${attractionId}, ${user?.id ?? null}, ${authorName}, ${authorLocation}, ${rating}, ${comment}, FALSE, ${isApproved})
      RETURNING *
    `;

    if (attractionId && isApproved) {
      await recalcAttractionRating(attractionId);
    }

    return Response.json(
      {
        review: mapReview(row as Record<string, unknown>),
        message: isApproved
          ? "Thank you! Your review has been published."
          : "Thank you for sharing your story! It will appear on the site once approved by our team.",
      },
      { status: 201 }
    );
  }

  return jsonError("Method not allowed", 405);
});

export const config: Config = {
  path: ["/api/reviews", "/api/reviews/:id"],
};
