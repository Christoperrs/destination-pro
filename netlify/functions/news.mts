import type { Config } from "@netlify/functions";
import { dateToIsoDate, db, isValidDateString, slugify, timestampToIso } from "./_lib/db.mts";
import { getAuthUser, jsonError, requireAdmin, safeJson, withErrorHandling } from "./_lib/auth.mts";

const VALID_CATEGORIES = new Set(["announcement", "update", "emergency", "general"]);

function mapArticle(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    title: String(row.title),
    summary: String(row.summary),
    content: String(row.content),
    publishedDate: dateToIsoDate(row.published_date),
    category: String(row.category),
    image: row.image ? String(row.image) : null,
    authorName: String(row.author_name || "Village Council"),
    isActiveAlert: Boolean(row.is_active_alert),
    isPublished: Boolean(row.is_published),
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
        ? await db.sql`SELECT * FROM news_articles WHERE id = ${id} LIMIT 1`
        : await db.sql`SELECT * FROM news_articles WHERE slug = ${idParam} LIMIT 1`;
      if (rows.length === 0) return jsonError("Article not found.", 404);
      return Response.json({ article: mapArticle(rows[0] as Record<string, unknown>) });
    }

    if (req.method === "PUT") {
      requireAdmin(req);
      if (!isNumeric) return jsonError("Invalid article ID.", 400);
      const existing = await db.sql`SELECT * FROM news_articles WHERE id = ${id} LIMIT 1`;
      if (existing.length === 0) return jsonError("Article not found.", 404);
      const cur = existing[0] as Record<string, unknown>;
      const body = await safeJson<Record<string, unknown>>(req);

      const title = body.title !== undefined ? String(body.title).trim() : String(cur.title);
      const summary = body.summary !== undefined ? String(body.summary).trim() : String(cur.summary);
      const content = body.content !== undefined ? String(body.content).trim() : String(cur.content);
      const publishedDate = body.publishedDate && isValidDateString(String(body.publishedDate))
        ? String(body.publishedDate)
        : dateToIsoDate(cur.published_date);
      const category = body.category !== undefined ? String(body.category).trim() : String(cur.category);
      const image = body.image !== undefined ? (String(body.image || "").trim() || null) : (cur.image as string | null);
      const authorName = body.authorName !== undefined ? String(body.authorName).trim() : String(cur.author_name);
      const isActiveAlert = body.isActiveAlert !== undefined ? Boolean(body.isActiveAlert) : Boolean(cur.is_active_alert);
      const isPublished = body.isPublished !== undefined ? Boolean(body.isPublished) : Boolean(cur.is_published);

      if (!title || !content || !VALID_CATEGORIES.has(category)) {
        return jsonError("Title, content, and valid category are required.", 400);
      }

      const [updated] = await db.sql`
        UPDATE news_articles
        SET title = ${title},
            summary = ${summary || content.slice(0, 160)},
            content = ${content},
            published_date = ${publishedDate},
            category = ${category},
            image = ${image},
            author_name = ${authorName},
            is_active_alert = ${isActiveAlert},
            is_published = ${isPublished},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      return Response.json({ article: mapArticle(updated as Record<string, unknown>) });
    }

    if (req.method === "DELETE") {
      requireAdmin(req);
      if (!isNumeric) return jsonError("Invalid article ID.", 400);
      const rows = await db.sql`DELETE FROM news_articles WHERE id = ${id} RETURNING id`;
      if (rows.length === 0) return jsonError("Article not found.", 404);
      return Response.json({ deleted: true, id });
    }

    return jsonError("Method not allowed", 405);
  }

  if (req.method === "GET") {
    const category = url.searchParams.get("category") || "";
    const search = (url.searchParams.get("search") || "").trim().toLowerCase();
    const alertsOnly = url.searchParams.get("alertsOnly") === "true";
    const includeUnpublished = url.searchParams.get("all") === "true" && getAuthUser(req)?.role === "admin";

    const rows = await db.sql`
      SELECT * FROM news_articles
      WHERE (${includeUnpublished} = TRUE OR is_published = TRUE)
        AND (${alertsOnly} = FALSE OR is_active_alert = TRUE)
        AND (${category === ""} = TRUE OR category = ${category})
        AND (${search === ""} = TRUE OR LOWER(title) LIKE ${"%" + search + "%"} OR LOWER(content) LIKE ${"%" + search + "%"})
      ORDER BY is_active_alert DESC, published_date DESC, id DESC
    `;
    return Response.json({ articles: rows.map((r) => mapArticle(r as Record<string, unknown>)) });
  }

  if (req.method === "POST") {
    requireAdmin(req);
    const body = await safeJson<Record<string, unknown>>(req);
    const title = String(body.title || "").trim();
    const content = String(body.content || "").trim();
    const summary = String(body.summary || "").trim() || content.slice(0, 180);
    const publishedDate = body.publishedDate && isValidDateString(String(body.publishedDate))
      ? String(body.publishedDate)
      : new Date().toISOString().slice(0, 10);
    const category = String(body.category || "").trim();
    const image = String(body.image || "").trim() || null;
    const authorName = String(body.authorName || "Village Council").trim();
    const isActiveAlert = Boolean(body.isActiveAlert);
    const isPublished = body.isPublished === undefined ? true : Boolean(body.isPublished);

    if (!title || !content || !VALID_CATEGORIES.has(category)) {
      return jsonError("Title, content, and valid category are required.", 400);
    }

    const slug = `${slugify(title) || "news"}-${Math.floor(Math.random() * 900 + 100)}`;
    const [row] = await db.sql`
      INSERT INTO news_articles (slug, title, summary, content, published_date, category, image, author_name, is_active_alert, is_published)
      VALUES (${slug}, ${title}, ${summary}, ${content}, ${publishedDate}, ${category}, ${image}, ${authorName}, ${isActiveAlert}, ${isPublished})
      RETURNING *
    `;
    return Response.json({ article: mapArticle(row as Record<string, unknown>) }, { status: 201 });
  }

  return jsonError("Method not allowed", 405);
});

export const config: Config = {
  path: ["/api/news", "/api/news/:id"],
};
