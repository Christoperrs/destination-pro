import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { pathToFileURL } from "node:url";
import { NetlifyDB } from "@netlify/database-dev";
import { build } from "esbuild";

const ROOT = path.resolve(import.meta.dirname, "..");
const MIGRATIONS_DIR = path.join(ROOT, "netlify/database/migrations");
const FUNCTIONS_DIR = path.join(ROOT, "netlify/functions");

async function bundleFunction(name, outDir) {
  const entry = path.join(FUNCTIONS_DIR, `${name}.mts`);
  const outfile = path.join(outDir, `${name}.mjs`);
  await build({
    entryPoints: [entry],
    outfile,
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node22",
    banner: {
      js: `import { createRequire } from "node:module"; const require = createRequire(import.meta.url);`,
    },
    logLevel: "silent",
  });
  return import(pathToFileURL(outfile).href);
}

async function callFn(mod, urlPath, { method = "GET", body, token, params = {} } = {}) {
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const req = new Request(`http://localhost:8888${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const res = await mod.default(req, { params });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json };
}

async function main() {
  console.log("1. Starting embedded Postgres (NetlifyDB)...");
  const db = new NetlifyDB({ logger: () => {} });
  const dbUrl = await db.start();
  process.env.NETLIFY_DB_URL = dbUrl;
  process.env.JWT_SECRET = "verify-script-secret-key-only-for-automated-tests";

  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), "ev-verify-"));

  try {
    console.log("2. Applying SQL migrations from netlify/database/migrations/...");
    const applied = await db.applyMigrations(MIGRATIONS_DIR);
    console.log("   Applied migrations:", applied);
    assert.ok(applied.length >= 2, "Expected at least 2 migrations applied");

    const tableCounts = {};
    for (const table of [
      "users",
      "attractions",
      "events",
      "directory_listings",
      "news_articles",
      "reviews",
      "gallery_photos",
      "village_settings",
      "tour_bookings",
      "event_rsvps",
      "service_requests",
      "utility_payments",
      "newsletter_subscribers",
    ]) {
      const r = await db.query(`SELECT COUNT(*)::int AS c FROM ${table}`);
      tableCounts[table] = r.rows[0].c;
    }
    console.log("   Seeded table counts:", tableCounts);
    assert.equal(tableCounts.users, 2);
    assert.equal(tableCounts.attractions, 8);
    assert.equal(tableCounts.events, 7);
    assert.equal(tableCounts.directory_listings, 6);
    assert.equal(tableCounts.news_articles, 5);
    assert.equal(tableCounts.gallery_photos, 8);

    console.log("3. Bundling Netlify Functions (.mts) with esbuild...");
    const fnNames = [
      "auth-register",
      "auth-login",
      "auth-me",
      "auth-password-reset",
      "attractions",
      "tour-bookings",
      "events",
      "event-rsvps",
      "directory",
      "directory-inquiries",
      "news",
      "services",
      "utility-payments",
      "track",
      "reviews",
      "gallery",
      "newsletter",
      "settings",
      "admin-stats",
      "users",
    ];
    const fns = {};
    for (const name of fnNames) {
      fns[name] = await bundleFunction(name, outDir);
    }

    console.log("4. Testing public read APIs...");
    const attrRes = await callFn(fns.attractions, "/api/attractions");
    assert.equal(attrRes.status, 200);
    assert.equal(attrRes.json.attractions.length, 8);

    const eventsRes = await callFn(fns.events, "/api/events");
    assert.equal(eventsRes.status, 200);
    assert.equal(eventsRes.json.events.length, 7);

    const dirRes = await callFn(fns.directory, "/api/directory");
    assert.equal(dirRes.status, 200);
    assert.equal(dirRes.json.listings.length, 6);

    const alertsRes = await callFn(fns.news, "/api/news?alertsOnly=true");
    assert.equal(alertsRes.status, 200);
    assert.equal(alertsRes.json.articles.length, 1);
    assert.equal(alertsRes.json.articles[0].title, "Heavy Rainfall Warning");

    const galleryRes = await callFn(fns.gallery, "/api/gallery");
    assert.equal(galleryRes.status, 200);
    assert.equal(galleryRes.json.photos.length, 8);

    const revRes = await callFn(fns.reviews, "/api/reviews?featured=true");
    assert.equal(revRes.status, 200);
    assert.equal(revRes.json.reviews.length, 3);

    const setRes = await callFn(fns.settings, "/api/settings");
    assert.equal(setRes.status, 200);
    assert.equal(setRes.json.settings.established_year, "1843");

    console.log("5. Testing auth, registration, profile update & password reset...");
    const adminLogin = await callFn(fns["auth-login"], "/api/auth/login", {
      method: "POST",
      body: { email: "admin@emeraldvalley.com", password: "Admin123!" },
    });
    assert.equal(adminLogin.status, 200);
    assert.equal(adminLogin.json.user.role, "admin");
    const adminToken = adminLogin.json.token;

    const visitorLogin = await callFn(fns["auth-login"], "/api/auth/login", {
      method: "POST",
      body: { email: "visitor@emeraldvalley.com", password: "Visitor123!" },
    });
    assert.equal(visitorLogin.status, 200);
    assert.equal(visitorLogin.json.user.role, "resident");
    const visitorToken = visitorLogin.json.token;

    const regRes = await callFn(fns["auth-register"], "/api/auth/register", {
      method: "POST",
      body: {
        email: "newtraveler@example.com",
        password: "Password123!",
        fullName: "New Traveler",
        role: "visitor",
      },
    });
    assert.equal(regRes.status, 201);
    const travelerToken = regRes.json.token;

    const meRes = await callFn(fns["auth-me"], "/api/auth/me", {
      method: "PUT",
      token: travelerToken,
      body: { fullName: "Updated Traveler", phone: "+1 555 0000" },
    });
    assert.equal(meRes.status, 200);
    assert.equal(meRes.json.user.fullName, "Updated Traveler");

    const fpRes = await callFn(fns["auth-password-reset"], "/api/auth/forgot-password", {
      method: "POST",
      body: { email: "newtraveler@example.com" },
    });
    assert.equal(fpRes.status, 200);
    assert.ok(fpRes.json.resetToken);

    const rpRes = await callFn(fns["auth-password-reset"], "/api/auth/reset-password", {
      method: "POST",
      body: {
        email: "newtraveler@example.com",
        token: fpRes.json.resetToken,
        newPassword: "NewPassword456!",
      },
    });
    assert.equal(rpRes.status, 200);

    const loginAfterReset = await callFn(fns["auth-login"], "/api/auth/login", {
      method: "POST",
      body: { email: "newtraveler@example.com", password: "NewPassword456!" },
    });
    assert.equal(loginAfterReset.status, 200);

    console.log("6. Testing RBAC guards (401 unauthenticated / 403 non-admin)...");
    const statsNoAuth = await callFn(fns["admin-stats"], "/api/admin/stats");
    assert.equal(statsNoAuth.status, 401);
    const statsForbidden = await callFn(fns["admin-stats"], "/api/admin/stats", { token: visitorToken });
    assert.equal(statsForbidden.status, 403);
    const usersForbidden = await callFn(fns.users, "/api/users", { token: visitorToken });
    assert.equal(usersForbidden.status, 403);

    console.log("7. Testing Tour Booking + Payment + Unified Track...");
    const bkRes = await callFn(fns["tour-bookings"], "/api/tour-bookings", {
      method: "POST",
      token: travelerToken,
      body: {
        attractionId: attrRes.json.attractions[0].id,
        visitorName: "Updated Traveler",
        visitorEmail: "newtraveler@example.com",
        visitDate: "2027-06-15",
        timeSlot: "morning",
        visitorsCount: 3,
        includeGuide: true,
        payNow: false,
      },
    });
    assert.equal(bkRes.status, 201);
    const bkId = bkRes.json.booking.id;
    const bkRef = bkRes.json.booking.bookingRef;
    assert.equal(bkRes.json.booking.paymentStatus, "unpaid");

    const bkPay = await callFn(fns["tour-bookings"], `/api/tour-bookings/${bkId}`, {
      method: "PATCH",
      token: travelerToken,
      params: { id: String(bkId) },
      body: { action: "pay", paymentMethod: "credit_card" },
    });
    assert.equal(bkPay.status, 200);
    assert.equal(bkPay.json.booking.paymentStatus, "paid");
    assert.equal(bkPay.json.booking.status, "confirmed");

    const trkTour = await callFn(
      fns.track,
      `/api/track?ref=${encodeURIComponent(bkRef)}&email=newtraveler@example.com`
    );
    assert.equal(trkTour.status, 200);
    assert.equal(trkTour.json.result.status, "confirmed");

    console.log("8. Testing Event RSVP atomic seat count + cancel restore...");
    const danceEvent = eventsRes.json.events.find((e) => e.slug === "traditional-dance-workshop");
    const rsvp1 = await callFn(fns["event-rsvps"], "/api/event-rsvps", {
      method: "POST",
      token: travelerToken,
      body: {
        eventId: danceEvent.id,
        attendeeName: "Updated Traveler",
        attendeeEmail: "newtraveler@example.com",
        ticketsCount: 3,
      },
    });
    assert.equal(rsvp1.status, 201);
    let evCheck = await callFn(fns.events, `/api/events/${danceEvent.id}`, {
      params: { id: String(danceEvent.id) },
    });
    assert.equal(evCheck.json.event.registeredCount, 3);

    // Cancel RSVP -> seats released
    const cancelRes = await callFn(fns["event-rsvps"], `/api/event-rsvps/${rsvp1.json.rsvp.id}`, {
      method: "PATCH",
      token: travelerToken,
      params: { id: String(rsvp1.json.rsvp.id) },
      body: { action: "cancel" },
    });
    assert.equal(cancelRes.status, 200);
    evCheck = await callFn(fns.events, `/api/events/${danceEvent.id}`, {
      params: { id: String(danceEvent.id) },
    });
    assert.equal(evCheck.json.event.registeredCount, 0);

    // Capacity exceeded test via admin small-capacity event
    const smallEv = await callFn(fns.events, "/api/events", {
      method: "POST",
      token: adminToken,
      body: {
        title: "Tiny Tea Tasting",
        description: "Intimate tea workshop for capacity verification.",
        eventDate: "2027-09-12",
        timeRange: "2:00 PM - 3:00 PM",
        location: "Emerald Valley Cafe",
        image: "https://images.pexels.com/photos/1850619/pexels-photo-1850619.jpeg",
        category: "cultural",
        capacity: 2,
        ticketPrice: 5,
      },
    });
    assert.equal(smallEv.status, 201);
    const overRsvp = await callFn(fns["event-rsvps"], "/api/event-rsvps", {
      method: "POST",
      body: {
        eventId: smallEv.json.event.id,
        attendeeName: "Too Many",
        attendeeEmail: "group@example.com",
        ticketsCount: 3,
      },
    });
    assert.equal(overRsvp.status, 409);

    console.log("9. Testing Hall Booking advisory-lock conflict detection (409)...");
    const hall1 = await callFn(fns.services, "/api/services", {
      method: "POST",
      token: travelerToken,
      body: {
        serviceType: "hall_booking",
        applicantName: "Updated Traveler",
        applicantEmail: "newtraveler@example.com",
        subject: "Morning Seminar",
        bookingDate: "2027-11-20",
        bookingSlot: "morning",
        payNow: true,
      },
    });
    assert.equal(hall1.status, 201);

    const hallConflict = await callFn(fns.services, "/api/services", {
      method: "POST",
      body: {
        serviceType: "hall_booking",
        applicantName: "Second Applicant",
        applicantEmail: "second@example.com",
        subject: "Conflicting Full-Day Event",
        bookingDate: "2027-11-20",
        bookingSlot: "full_day",
      },
    });
    assert.equal(hallConflict.status, 409);

    const hallCheck = await callFn(fns.services, "/api/services?checkHallDate=2027-11-20");
    assert.equal(hallCheck.status, 200);
    assert.equal(hallCheck.json.available.morning, false);
    assert.equal(hallCheck.json.available.full_day, false);
    assert.equal(hallCheck.json.available.afternoon, true);

    console.log("10. Testing Utility Lookup, Payment Checkout & Receipt Tracking...");
    const bill = await callFn(
      fns["utility-payments"],
      "/api/utility-payments?lookupAccount=EV-ELC-8801&utilityType=electricity&billingPeriod=2026-12"
    );
    assert.equal(bill.status, 200);
    assert.ok(bill.json.totalDue > 0);

    const pay = await callFn(fns["utility-payments"], "/api/utility-payments", {
      method: "POST",
      token: travelerToken,
      body: {
        accountNumber: "EV-ELC-8801",
        payerName: "Updated Traveler",
        payerEmail: "newtraveler@example.com",
        utilityType: "electricity",
        billingPeriod: "2026-12",
        amount: bill.json.amount,
        paymentMethod: "qris",
      },
    });
    assert.equal(pay.status, 201);
    assert.ok(pay.json.payment.receiptRef.startsWith("EV-PAY-"));

    const trkPay = await callFn(
      fns.track,
      `/api/track?ref=${pay.json.payment.receiptRef}&email=newtraveler@example.com`
    );
    assert.equal(trkPay.status, 200);
    assert.equal(trkPay.json.result.status, "paid");

    console.log("11. Testing Business Registration -> Auto-publish to Directory...");
    const bizReq = await callFn(fns.services, "/api/services", {
      method: "POST",
      token: travelerToken,
      body: {
        serviceType: "business_registration",
        applicantName: "Updated Traveler",
        applicantEmail: "newtraveler@example.com",
        subject: "Valley Honey House",
        details: {
          businessName: "Valley Honey House",
          directoryCategory: "farm",
          businessAddress: "21 Meadow Lane",
          products: "Wildflower honey, beeswax candles",
          description: "Raw mountain honey harvested sustainably.",
        },
      },
    });
    assert.equal(bizReq.status, 201);
    const approveBiz = await callFn(fns.services, `/api/services/${bizReq.json.request.id}`, {
      method: "PATCH",
      token: adminToken,
      params: { id: String(bizReq.json.request.id) },
      body: { status: "approved", adminNotes: "Approved and listed.", publishToDirectory: true },
    });
    assert.equal(approveBiz.status, 200);
    assert.ok(approveBiz.json.publishedListing?.id);

    const dirAfter = await callFn(fns.directory, "/api/directory");
    assert.equal(dirAfter.json.listings.length, 7);

    console.log("12. Testing Newsletter idempotency + Gallery moderation & likes...");
    const nl1 = await callFn(fns.newsletter, "/api/newsletter", {
      method: "POST",
      body: { email: "fan@emeraldvalley.com", name: "Fan" },
    });
    assert.equal(nl1.status, 201);
    const nl2 = await callFn(fns.newsletter, "/api/newsletter", {
      method: "POST",
      body: { email: "fan@emeraldvalley.com" },
    });
    assert.equal(nl2.status, 200);
    assert.equal(nl2.json.alreadySubscribed, true);

    const photoSub = await callFn(fns.gallery, "/api/gallery", {
      method: "POST",
      body: {
        title: "Misty Dawn Bridge",
        imageUrl: "https://images.pexels.com/photos/161864/venice-gondola-boat-italy-161864.jpeg",
        category: "heritage",
        photographerName: "Guest Shooter",
      },
    });
    assert.equal(photoSub.status, 201);
    assert.equal(photoSub.json.photo.isApproved, false);
    const approvePh = await callFn(fns.gallery, `/api/gallery/${photoSub.json.photo.id}`, {
      method: "PATCH",
      token: adminToken,
      params: { id: String(photoSub.json.photo.id) },
      body: { isApproved: true },
    });
    assert.equal(approvePh.status, 200);
    const likePh = await callFn(fns.gallery, `/api/gallery/${photoSub.json.photo.id}`, {
      method: "PATCH",
      params: { id: String(photoSub.json.photo.id) },
      body: { action: "like" },
    });
    assert.equal(likePh.json.photo.likesCount, 1);

    console.log("13. Testing Admin KPI stats endpoint...");
    const statsRes = await callFn(fns["admin-stats"], "/api/admin/stats", { token: adminToken });
    assert.equal(statsRes.status, 200);
    console.log("   Admin Stats Summary:", {
      totalUsers: statsRes.json.stats.totalUsers,
      totalAttractions: statsRes.json.stats.totalAttractions,
      totalDirectory: statsRes.json.stats.totalDirectory,
      totalTourBookings: statsRes.json.stats.totalTourBookings,
      totalRevenue: statsRes.json.stats.totalRevenue,
    });
    assert.ok(statsRes.json.stats.totalRevenue > 0);

    console.log("\nALL BACKEND & DATABASE VERIFICATIONS PASSED!");
  } finally {
    await db.stop();
    fs.rmSync(outDir, { recursive: true, force: true });
  }
  process.exit(0);
}

main().catch((err) => {
  console.error("VERIFICATION FAILED:", err);
  process.exit(1);
});
