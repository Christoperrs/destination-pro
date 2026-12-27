import type { Config } from "@netlify/functions";
import { db, timestampToIso } from "./_lib/db.mts";
import { getAuthUser, jsonError, requireAdmin, safeJson, withErrorHandling } from "./_lib/auth.mts";

const VALID_CATEGORIES = new Set(["landscape", "culture", "heritage", "community", "wildlife"]);

function mapPhoto(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    title: String(row.title),
    caption: row.caption ? String(row.caption) : null,
    imageUrl: String(row.image_url),
    category: String(row.category),
    photographerName: String(row.photographer_name),
    photographerEmail: row.photographer_email ? String(row.photographer_email) : null,
    userId: row.user_id ? Number(row.user_id) : null,
    likesCount: Number(row.likes_count || 0),
    isApproved: Boolean(row.is_approved),
    createdAt: timestampToIso(row.created_at),
  };
}

export default withErrorHandling(async (req: Request, context) => {
  const idParam = context.params?.id;
  const url = new URL(req.url);
  const user = getAuthUser(req);

  if (idParam) {
    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) return jsonError("Invalid photo ID.", 400);

    if (req.method === "PATCH") {
      const body = await safeJson<{ action?: string; isApproved?: boolean }>(req);
      if (body.action === "like") {
        const rows = await db.sql`
          UPDATE gallery_photos
          SET likes_count = likes_count + 1
          WHERE id = ${id} AND is_approved = TRUE
          RETURNING *
        `;
        if (rows.length === 0) return jsonError("Photo not found.", 404);
        return Response.json({ photo: mapPhoto(rows[0] as Record<string, unknown>) });
      }

      requireAdmin(req);
      const isApproved = Boolean(body.isApproved);
      const rows = await db.sql`
        UPDATE gallery_photos SET is_approved = ${isApproved} WHERE id = ${id} RETURNING *
      `;
      if (rows.length === 0) return jsonError("Photo not found.", 404);
      return Response.json({ photo: mapPhoto(rows[0] as Record<string, unknown>) });
    }

    if (req.method === "DELETE") {
      requireAdmin(req);
      const rows = await db.sql`DELETE FROM gallery_photos WHERE id = ${id} RETURNING id`;
      if (rows.length === 0) return jsonError("Photo not found.", 404);
      return Response.json({ deleted: true, id });
    }

    return jsonError("Method not allowed", 405);
  }

  if (req.method === "GET") {
    const category = url.searchParams.get("category") || "";
    const showAll = url.searchParams.get("all") === "true" && user?.role === "admin";

    const rows = await db.sql`
      SELECT id, title, caption, image_url, category, photographer_name,
             CASE WHEN ${showAll} = TRUE THEN photographer_email ELSE NULL END AS photographer_email,
             user_id, likes_count, is_approved, created_at
      FROM gallery_photos
      WHERE (${showAll} = TRUE OR is_approved = TRUE)
        AND (${category === ""} = TRUE OR category = ${category})
      ORDER BY CASE WHEN is_approved = FALSE THEN 0 ELSE 1 END, created_at DESC, id DESC
    `;
    return Response.json({ photos: rows.map((r) => mapPhoto(r as Record<string, unknown>)) });
  }

  if (req.method === "POST") {
    const body = await safeJson<{
      title?: string;
      caption?: string;
      imageUrl?: string;
      category?: string;
      photographerName?: string;
      photographerEmail?: string;
      website?: string; // honeypot
    }>(req);

    if (body.website && body.website.trim() !== "") {
      return Response.json({ message: "Photo submitted." }, { status: 201 });
    }

    const title = String(body.title || "").trim();
    const caption = String(body.caption || "").trim() || null;
    const imageUrl = String(body.imageUrl || "").trim();
    const category = String(body.category || "landscape").trim();
    const photographerName = String(body.photographerName || user?.fullName || "").trim();
    const photographerEmail = String(body.photographerEmail || user?.email || "").trim().toLowerCase() || null;

    if (!title || !imageUrl || !photographerName || !VALID_CATEGORIES.has(category)) {
      return jsonError("Title, image URL, category, and photographer name are required.", 400);
    }
    if (!/^https?:\/\//i.test(imageUrl)) {
      return jsonError("Image URL must start with http:// or https://.", 400);
    }

    const isAdmin = user?.role === "admin";
    const [row] = await db.sql`
      INSERT INTO gallery_photos (title, caption, image_url, category, photographer_name, photographer_email, user_id, is_approved)
      VALUES (${title}, ${caption}, ${imageUrl}, ${category}, ${photographerName}, ${photographerEmail}, ${user?.id ?? null}, ${isAdmin})
      RETURNING *
    `;

    return Response.json(
      {
        photo: mapPhoto(row as Record<string, unknown>),
        message: isAdmin
          ? "Photo added to the gallery."
          : "Photo submitted! It will appear in the gallery after moderator approval.",
      },
      { status: 201 }
    );
  }

  return jsonError("Method not allowed", 405);
});

export const config: Config = {
  path: ["/api/gallery", "/api/gallery/:id"],
};
