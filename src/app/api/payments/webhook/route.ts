import { after, NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendWelcomeEmail } from "@/lib/email";
import { sendPaidAlert } from "@/lib/notify";
import { reportError } from "@/lib/alerts";

/**
 * Razorpay → InEdX. A safety net: if the expert closes the tab right after paying,
 * the "order.paid" event still activates their membership.
 * Set up in Razorpay → Webhooks: URL https://<app domain>/api/payments/webhook, event order.paid.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!verifyWebhookSignature(raw, signature)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  let event: {
    event?: string;
    payload?: { order?: { entity?: { id?: string } }; payment?: { entity?: { id?: string } } };
  };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 });
  }

  if (event.event !== "order.paid") return NextResponse.json({ ok: true, ignored: event.event });

  const orderId = event.payload?.order?.entity?.id;
  const paymentId = event.payload?.payment?.entity?.id;
  if (!orderId || !paymentId) return NextResponse.json({ error: "Missing ids" }, { status: 400 });

  const admin = createAdminClient();
  const { data: known } = await admin.from("payments").select("id").eq("razorpay_order_id", orderId).maybeSingle();
  if (!known) return NextResponse.json({ ok: true, ignored: "unknown order" });

  const { error } = await admin.rpc("confirm_membership_payment", {
    p_order_id: orderId,
    p_payment_id: paymentId,
    p_raw: { source: "webhook" },
  });
  if (error) {
    await reportError({
      where: "PAID BUT NOT ACTIVATED (Razorpay webhook)",
      error,
      details: { Order: orderId, Payment: paymentId, "What to do": "Activate this expert from the admin console" },
    });
    return NextResponse.json({ error: "Activation failed" }, { status: 500 });
  }
  after(() => Promise.all([sendWelcomeEmail(orderId), sendPaidAlert(orderId)]));
  return NextResponse.json({ ok: true });
}
