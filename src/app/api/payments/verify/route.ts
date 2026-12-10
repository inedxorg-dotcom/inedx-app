import { after, NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth";
import { verifyCheckoutSignature } from "@/lib/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendWelcomeEmail } from "@/lib/email";
import { sendPaidAlert } from "@/lib/notify";
import { reportError } from "@/lib/alerts";

const bodySchema = z.object({
  orderId: z.string().min(1).max(64),
  paymentId: z.string().min(1).max(64),
  signature: z.string().min(1).max(256),
});

/** Called by the browser after Razorpay checkout succeeds. Activates the membership. */
export async function POST(request: Request) {
  const { user } = await getSession();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  const { orderId, paymentId, signature } = parsed.data;

  if (!verifyCheckoutSignature(orderId, paymentId, signature)) {
    await reportError({
      where: "Payment check failed (signature did not match)",
      error: "Razorpay checkout signature mismatch",
      details: { Order: orderId, Payment: paymentId, "User id": user.id },
    });
    return NextResponse.json({ error: "We couldn't verify this payment." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data: payment } = await admin
    .from("payments")
    .select("profile_id")
    .eq("razorpay_order_id", orderId)
    .maybeSingle();
  if (!payment || payment.profile_id !== user.id) {
    return NextResponse.json({ error: "This payment does not belong to your account." }, { status: 403 });
  }

  const { data: receipt, error } = await admin.rpc("confirm_membership_payment", {
    p_order_id: orderId,
    p_payment_id: paymentId,
    p_raw: { source: "checkout" },
  });
  if (error) {
    await reportError({
      where: "PAID BUT NOT ACTIVATED (checkout)",
      error,
      details: { Order: orderId, Payment: paymentId, "User id": user.id, "What to do": "Activate this expert from the admin console" },
    });
    return NextResponse.json({ error: "Payment received, but activation failed. Contact support." }, { status: 500 });
  }

  // Welcome email after the response, so checkout stays fast. Sent at most once per order.
  after(() => Promise.all([sendWelcomeEmail(orderId), sendPaidAlert(orderId)]));
  return NextResponse.json({ ok: true, receipt });
}
