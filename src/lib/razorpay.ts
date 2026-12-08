import "server-only";
import crypto from "node:crypto";

function keys() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) throw new Error("Razorpay keys are not set.");
  return { keyId, keySecret };
}

export function razorpayKeyId() {
  return keys().keyId;
}

export type RazorpayOrder = { id: string; amount: number; currency: string; receipt: string; status: string };

/** Creates an order on Razorpay. Amount is in paise. */
export async function createRazorpayOrder(amountPaise: number, receipt: string, notes: Record<string, string>) {
  const { keyId, keySecret } = keys();
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ amount: amountPaise, currency: "INR", receipt, notes }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Razorpay order failed (${res.status}).`);
  return (await res.json()) as RazorpayOrder;
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

/** Checkout success: signature = HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string) {
  const expected = crypto.createHmac("sha256", keys().keySecret).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqual(expected, signature);
}

/** Webhooks: signature = HMAC_SHA256(raw body, webhook secret). */
export function verifyWebhookSignature(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}

function authHeader() {
  const { keyId, keySecret } = keys();
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
}

export type RazorpayPayment = { id: string; status: string; amount: number; currency: string; method?: string };

/** Every payment attempt on an order, straight from Razorpay. */
export async function fetchOrderPayments(orderId: string): Promise<RazorpayPayment[]> {
  const res = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}/payments`, {
    headers: { Authorization: authHeader() },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Razorpay order lookup failed (${res.status}).`);
  const body = (await res.json()) as { items?: RazorpayPayment[] };
  return body.items ?? [];
}

/** Captures a payment the bank approved but Razorpay has not taken yet (e.g. a late UPI approval). */
export async function capturePayment(paymentId: string, amountPaise: number, currency = "INR"): Promise<RazorpayPayment> {
  const res = await fetch(`https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}/capture`, {
    method: "POST",
    headers: { Authorization: authHeader(), "Content-Type": "application/json" },
    body: JSON.stringify({ amount: amountPaise, currency }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Razorpay capture failed (${res.status}).`);
  return (await res.json()) as RazorpayPayment;
}
