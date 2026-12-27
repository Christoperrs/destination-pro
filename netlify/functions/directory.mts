import type { Config } from "@netlify/functions";
import { db, parseJsonArray, slugify, timestampToIso, toNumber } from "./_lib/db.mts";
import { getAuthUser, jsonError, requireAdmin, safeJson, withErrorHandling } from "./_lib/auth.mts";

const VALID_CATEGORIES = new Set(["business", "farm", "artisan", "resident"]);

function mapListing(row: Record<string, unknown>) {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    name: String(row.name),
    category: String(row.category),
    description: String(row.description),
    phone: row.phone ? String(row.phone) : null,
    email: row.email ? String(row.email) : null,
    address: row.address ? String(row.address) : null,
    website: row.website ? String(row.website) : null,
    openingHours: row.opening_hours ? String(row.opening_hours) : null,
    image: String(row.image),
    products: parseJsonArray<string>(row.products),
    lat: row.lat !== null && row.lat !== undefined ? toNumber(row.lat) : null,
    lng: row.lng !== null && row.lng !== undefined ? toNumber(row.lng) : null,
    ownerUserId: row.owner_user_id ? Number(row.owner_user_id) : null,
    approvalStatus: String(row.approval_status),
    isFeatured: Boolean(row.is_featured),
    createdAt: timestampToIso(row.created_at),
  };
}

export default withErrorHandling(async (req: Request, context) => {
  const idParam = context.params?.id;
  const url = new URL(req.url);
  const user = getAuthUser(req);

  if (idParam) {
    const id = Number(idParam);
    const isNumeric = Number.isInteger(id) && id > 0;

    if (req.method === "GET") {
      const rows = isNumeric
        ? await db.sql`SELECT * FROM directory_listings WHERE id = ${id} LIMIT 1`
        : await db.sql`SELECT * FROM directory_listings WHERE slug = ${idParam} LIMIT 1`;
      if (rows.length === 0) return jsonError("Listing not found.", 404);
      const listing = rows[0] as Record<string, unknown>;
      if (listing.approval_status !== "approved" && user?.role !== "admin" && Number(listing.owner_user_id) !== user?.id) {
        return jsonError("Listing not found.", 404);
      }
      return Response.json({ listing: mapListing(listing) });
    }

    if (req.method === "PUT") {
      requireAdmin(req);
      if (!isNumeric) return jsonError("Invalid listing ID.", 400);
      const body = await safeJson<Record<string, unknown>>(req);
      const existing = await db.sql`SELECT * FROM directory_listings WHERE id = ${id} LIMIT 1`;
      if (existing.length === 0) return jsonError("Listing not found.", 404);
      const cur = existing[0] as Record<string, unknown>;

      const name = body.name !== undefined ? String(body.name).trim() : String(cur.name);
      const category = body.category !== undefined ? String(body.category).trim() : String(cur.category);
      const description = body.description !== undefined ? String(body.description).trim() : String(cur.description);
      const phone = body.phone !== undefined ? (String(body.phone || "").trim() || null) : (cur.phone as string | null);
      const email = body.email !== undefined ? (String(body.email || "").trim() || null) : (cur.email as string | null);
      const address = body.address !== undefined ? (String(body.address || "").trim() || null) : (cur.address as string | null);
      const website = body.website !== undefined ? (String(body.website || "").trim() || null) : (cur.website as string | null);
      const openingHours = body.openingHours !== undefined ? (String(body.openingHours || "").trim() || null) : (cur.opening_hours as string | null);
      const image = body.image !== undefined ? String(body.image).trim() : String(cur.image);
      const products = body.products !== undefined ? JSON.stringify(Array.isArray(body.products) ? body.products : []) : JSON.stringify(parseJsonArray(cur.products));
      const lat = body.lat !== undefined ? (body.lat === null || body.lat === "" ? null : toNumber(body.lat)) : (cur.lat as number | null);
      const lng = body.lng !== undefined ? (body.lng === null || body.lng === "" ? null : toNumber(body.lng)) : (cur.lng as number | null);
      const approvalStatus = body.approvalStatus && ["approved", "pending", "rejected"].includes(String(body.approvalStatus))
        ? String(body.approvalStatus)
        : String(cur.approval_status);
      const isFeatured = body.isFeatured !== undefined ? Boolean(body.isFeatured) : Boolean(cur.is_featured);

      if (!name || !description || !VALID_CATEGORIES.has(category)) {
        return jsonError("Name, description, and valid category are required.", 400);
      }

      const [updated] = await db.sql`
        UPDATE directory_listings
        SET name = ${name},
            category = ${category},
            description = ${description},
            phone = ${phone},
            email = ${email},
            address = ${address},
            website = ${website},
            opening_hours = ${openingHours},
            image = ${image},
            products = ${products}::jsonb,
            lat = ${lat},
            lng = ${lng},
            approval_status = ${approvalStatus},
            is_featured = ${isFeatured},
            updated_at = NOW()
        WHERE id = ${id}
        RETURNING *
      `;
      return Response.json({ listing: mapListing(updated as Record<string, unknown>) });
    }

    if (req.method === "DELETE") {
      requireAdmin(req);
      if (!isNumeric) return jsonError("Invalid listing ID.", 400);
      const rows = await db.sql`DELETE FROM directory_listings WHERE id = ${id} RETURNING id`;
      if (rows.length === 0) return jsonError("Listing not found.", 404);
      return Response.json({ deleted: true, id });
    }

    return jsonError("Method not allowed", 405);
  }

  if (req.method === "GET") {
    const category = url.searchParams.get("category") || "";
    const search = (url.searchParams.get("search") || "").trim().toLowerCase();
    const showAll = url.searchParams.get("all") === "true" && user?.role === "admin";
    const statusFilter = url.searchParams.get("status") || "";

    const rows = await db.sql`
      SELECT * FROM directory_listings
      WHERE (${showAll} = TRUE OR approval_status = 'approved')
        AND (${showAll && statusFilter !== ""} = FALSE OR approval_status = ${statusFilter})
        AND (${category === ""} = TRUE OR category = ${category})
        AND (${search === ""} = TRUE OR LOWER(name) LIKE ${"%" + search + "%"} OR LOWER(description) LIKE ${"%" + search + "%"})
      ORDER BY CASE WHEN approval_status = 'pending' THEN 0 ELSE 1 END, is_featured DESC, id ASC
    `;
    return Response.json({ listings: rows.map((r) => mapListing(r as Record<string, unknown>)) });
  }

  if (req.method === "POST") {
    const body = await safeJson<Record<string, unknown>>(req);
    const name = String(body.name || "").trim();
    const category = String(body.category || "").trim();
    const description = String(body.description || "").trim();
    const phone = String(body.phone || "").trim() || null;
    const email = String(body.email || "").trim() || null;
    const address = String(body.address || "").trim() || null;
    const website = String(body.website || "").trim() || null;
    const openingHours = String(body.openingHours || "").trim() || null;
    const image =
      String(body.image || "").trim() ||
      "https://images.pexels.com/photos/2474661/pexels-photo-2474661.jpeg";
    const products = JSON.stringify(
      Array.isArray(body.products)
        ? body.products.map((p) => String(p).trim()).filter(Boolean)
        : typeof body.products === "string"
        ? body.products.split(",").map((p) => p.trim()).filter(Boolean)
        : []
    );
    const lat = body.lat !== undefined && body.lat !== null && body.lat !== "" ? toNumber(body.lat) : 34.0522;
    const lng = body.lng !== undefined && body.lng !== null && body.lng !== "" ? toNumber(body.lng) : -118.2437;

    if (!name || !description || !VALID_CATEGORIES.has(category)) {
      return jsonError("Listing name, description, and valid category are required.", 400);
    }

    const isAdmin = user?.role === "admin";
    const approvalStatus = isAdmin ? "approved" : "pending";
    const isFeatured = isAdmin ? Boolean(body.isFeatured) : false;
    const slug = `${slugify(name) || "listing"}-${Math.floor(Math.random() * 900 + 100)}`;

    const [row] = await db.sql`
      INSERT INTO directory_listings (
        slug, name, category, description, phone, email, address, website, opening_hours,
        image, products, lat, lng, owner_user_id, approval_status, is_featured
      ) VALUES (
        ${slug}, ${name}, ${category}, ${description}, ${phone}, ${email}, ${address}, ${website}, ${openingHours},
        ${image}, ${products}::jsonb, ${lat}, ${lng}, ${user?.id ?? null}, ${approvalStatus}, ${isFeatured}
      )
      RETURNING *
    `;
    return Response.json(
      {
        listing: mapListing(row as Record<string, unknown>),
        message: isAdmin
          ? "Directory listing created and published."
          : "Your listing has been submitted and is pending review by the village office.",
      },
      { status: 201 }
    );
  }

  return jsonError("Method not allowed", 405);
});

export const config: Config = {
  path: ["/api/directory", "/api/directory/:id"],
};
