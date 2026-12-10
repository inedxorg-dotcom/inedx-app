import "server-only";
import { after } from "next/server";
import { reportError } from "@/lib/alerts";
import { sendWelcomeEmail } from "@/lib/email";
import { sendPaidAlert } from "@/lib/notify";
import { capturePayment, fetchOrderPayments } from "@/lib/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";

export type PaymentCheck = {
  /** The membership is now active (or already was). */
  activated: boolean;
  /** Payment orders this person started and never finished. */
  pending: number;
  /** Razorpay refunded an attempt (e.g. the bank approved it too late). */
  refunded: boolean;
};

const LOOKBACK_DAYS = 30;
const MAX_ORDERS = 5;

/**
 * Asks Razorpay directly whether this person paid for any order we still show as unpaid,
 * and activates the membership if so. Covers payments where the browser never came back
 * (UPI app switch, closed tab) and the webhook didn't arrive. Safe to call any number of times.
 */
export async function syncPendingPayments(profileId: string): Promise<PaymentCheck> {
  const admin = createAdminClient();
  const since = new Date(Date.now() - LOOKBACK_DAYS * 86_400_000).toISOString();
  const { data: orders } = await admin
    .from("payments")
    .select("razorpay_order_id, amount_paise")
    .eq("profile_id", profileId)
    .eq("purpose", "expert_membership")
    .eq("status", "created")
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(MAX_ORDERS);

  const result: PaymentCheck = { activated: false, pending: orders?.length ?? 0, refunded: false };

  for (const o of orders ?? []) {
    try {
      const attempts = await fetchOrderPayments(o.razorpay_order_id);
      let paid = attempts.find((p) => p.status === "captured");
      const approved = attempts.find((p) => p.status === "authorized");
      if (!paid && approved) paid = await capturePayment(approved.id, approved.amount, approved.currency);
      if (attempts.some((p) => p.status === "refunded")) result.refunded = true;
      if (!paid || paid.status !== "captured") continue;

      const { error } = await admin.rpc("confirm_membership_payment", {
        p_order_id: o.razorpay_order_id,
        p_payment_id: paid.id,
        p_raw: { source: "razorpay_check" },
      });
      if (error) throw new Error(error.message);
      after(() => Promise.all([sendWelcomeEmail(o.razorpay_order_id), sendPaidAlert(o.razorpay_order_id)]));
      return { ...result, activated: true };
    } catch (e) {
      await reportError({
        where: "Payment check with Razorpay failed",
        error: e,
        details: { Order: o.razorpay_order_id, "User id": profileId, "What to do": "Open Admin → Experts and press Check payment" },
      });
    }
  }
  return result;
}
