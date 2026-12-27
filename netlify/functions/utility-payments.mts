import type { Config } from "@netlify/functions";
import { db, generateRef, isValidEmail, timestampToIso, toNumber } from "./_lib/db.mts";
import { getAuthUser, jsonError, requireAdmin, requireAuth, safeJson, withErrorHandling } from "./_lib/auth.mts";

const VALID_UTILITY_TYPES = new Set(["electricity", "water", "sanitation", "village_levy"]);
const VALID_METHODS = new Set(["bank_transfer", "qris", "credit_card", "e_wallet"]);

function mapPayment(row: Record<string, unknown>) {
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
}

// Deterministic bill estimation based on account number + type + period
function computeEstimatedBill(accountNumber: string, utilityType: string, billingPeriod: string): number {
  let hash = 0;
  const seed = `${accountNumber.toUpperCase()}|${utilityType}|${billingPeriod}`;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 10000;
  }
  switch (utilityType) {
    case "electricity":
      return Number((32 + (hash % 55) + 0.5).toFixed(2));
    case "water":
      return Number((18 + (hash % 24)).toFixed(2));
    case "sanitation":
      return 12.0;
    case "village_levy":
      return 15.0;
    default:
      return 25.0;
  }
}

export default withErrorHandling(async (req: Request, context) => {
  const idParam = context.params?.id;
  const url = new URL(req.url);
  const user = getAuthUser(req);

  if (idParam) {
    requireAdmin(req);
    const id = Number(idParam);
    if (!Number.isInteger(id) || id <= 0) return jsonError("Invalid payment ID.", 400);
    if (req.method !== "PATCH") return jsonError("Method not allowed", 405);

    const body = await safeJson<{ status?: string }>(req);
    const nextStatus = ["paid", "pending", "failed", "refunded"].includes(body.status || "")
      ? body.status!
      : "refunded";
    const rows = await db.sql`
      UPDATE utility_payments SET status = ${nextStatus} WHERE id = ${id} RETURNING *
    `;
    if (rows.length === 0) return jsonError("Payment record not found.", 404);
    return Response.json({ payment: mapPayment(rows[0] as Record<string, unknown>) });
  }

  if (req.method === "GET") {
    const lookupAccount = (url.searchParams.get("lookupAccount") || "").trim().toUpperCase();
    if (lookupAccount) {
      const utilityType = url.searchParams.get("utilityType") || "electricity";
      const billingPeriod = url.searchParams.get("billingPeriod") || new Date().toISOString().slice(0, 7);
      if (!VALID_UTILITY_TYPES.has(utilityType)) {
        return jsonError("Invalid utility type.", 400);
      }

      const [existing] = await db.sql<{ receipt_ref: string; status: string }>`
        SELECT receipt_ref, status FROM utility_payments
        WHERE UPPER(account_number) = ${lookupAccount}
          AND utility_type = ${utilityType}
          AND billing_period = ${billingPeriod}
          AND status = 'paid'
        LIMIT 1
      `;

      const [feeSetting] = await db.sql<{ value: string }>`
        SELECT value FROM village_settings WHERE key = 'utility_admin_fee' LIMIT 1
      `;
      const adminFee = feeSetting ? toNumber(feeSetting.value, 1.5) : 1.5;
      const amount = computeEstimatedBill(lookupAccount, utilityType, billingPeriod);

      return Response.json({
        accountNumber: lookupAccount,
        utilityType,
        billingPeriod,
        amount,
        adminFee,
        totalDue: Number((amount + adminFee).toFixed(2)),
        alreadyPaid: Boolean(existing),
        paidReceiptRef: existing?.receipt_ref || null,
      });
    }

    const auth = requireAuth(req);
    const rows =
      auth.role === "admin"
        ? await db.sql`SELECT * FROM utility_payments ORDER BY created_at DESC`
        : await db.sql`
            SELECT * FROM utility_payments
            WHERE user_id = ${auth.id} OR LOWER(payer_email) = ${auth.email.toLowerCase()}
            ORDER BY created_at DESC
          `;
    return Response.json({ payments: rows.map((r) => mapPayment(r as Record<string, unknown>)) });
  }

  if (req.method === "POST") {
    const body = await safeJson<{
      accountNumber?: string;
      payerName?: string;
      payerEmail?: string;
      payerPhone?: string;
      utilityType?: string;
      billingPeriod?: string;
      amount?: number;
      paymentMethod?: string;
    }>(req);

    const accountNumber = String(body.accountNumber || "").trim().toUpperCase();
    const payerName = String(body.payerName || "").trim();
    const payerEmail = String(body.payerEmail || "").trim().toLowerCase();
    const payerPhone = String(body.payerPhone || "").trim() || null;
    const utilityType = String(body.utilityType || "").trim();
    const billingPeriod = String(body.billingPeriod || "").trim() || new Date().toISOString().slice(0, 7);
    const paymentMethod = String(body.paymentMethod || "").trim();

    if (!accountNumber || accountNumber.length < 4) {
      return jsonError("Please enter a valid account or meter number.", 400);
    }
    if (!payerName || !isValidEmail(payerEmail)) {
      return jsonError("Payer name and valid email address are required.", 400);
    }
    if (!VALID_UTILITY_TYPES.has(utilityType)) {
      return jsonError("Invalid utility type.", 400);
    }
    if (!VALID_METHODS.has(paymentMethod)) {
      return jsonError("Please select a valid payment method.", 400);
    }

    const [feeSetting] = await db.sql<{ value: string }>`
      SELECT value FROM village_settings WHERE key = 'utility_admin_fee' LIMIT 1
    `;
    const adminFee = feeSetting ? toNumber(feeSetting.value, 1.5) : 1.5;
    const computedAmount = computeEstimatedBill(accountNumber, utilityType, billingPeriod);
    const amount = body.amount && toNumber(body.amount) > 0 ? Number(toNumber(body.amount).toFixed(2)) : computedAmount;
    const totalPaid = Number((amount + adminFee).toFixed(2));
    const receiptRef = generateRef("EV-PAY");

    const [row] = await db.sql`
      INSERT INTO utility_payments (
        receipt_ref, user_id, account_number, payer_name, payer_email, payer_phone,
        utility_type, billing_period, amount, admin_fee, total_paid, payment_method, status, paid_at
      ) VALUES (
        ${receiptRef}, ${user?.id ?? null}, ${accountNumber}, ${payerName}, ${payerEmail}, ${payerPhone},
        ${utilityType}, ${billingPeriod}, ${amount}, ${adminFee}, ${totalPaid}, ${paymentMethod}, 'paid', NOW()
      )
      RETURNING *
    `;

    return Response.json({ payment: mapPayment(row as Record<string, unknown>) }, { status: 201 });
  }

  return jsonError("Method not allowed", 405);
});

export const config: Config = {
  path: ["/api/utility-payments", "/api/utility-payments/:id"],
};
