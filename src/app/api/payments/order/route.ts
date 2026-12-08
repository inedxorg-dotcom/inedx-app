import { NextResponse } from "next/server";
import { reportError } from "@/lib/alerts";
import { getSession } from "@/lib/auth";
import { MEMBERSHIP_FEE_PAISE } from "@/lib/expert";
import { syncPendingPayments } from "@/lib/payments";
import { createRazorpayOrder, razorpayKeyId } from "@/lib/razorpay";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/** Starts the ₹299 membership payment: creates a Razorpay order and records it. */
export async function POST() {
  const { user, profile } = await getSession();
  if (!user || !profile) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (profile.role !== "expert" || profile.status !== "active") {
    return NextResponse.json({ error: "Only expert accounts can activate a membership." }, { status: 403 });
  }

  const supabase = await createClient();
  const { data: expert } = await supabase
    .from("expert_profiles")
    .select("membership_status")
    .eq("profile_id", user.id)
    .maybeSingle();
  if (!expert) return NextResponse.json({ error: "Expert profile not found." }, { status: 404 });
  if (expert.membership_status === "active") {
    return NextResponse.json({ error: "Your membership is already active." }, { status: 409 });
  }
  // Never charge twice: if an earlier attempt actually went through, activate that one instead.
  if ((await syncPendingPayments(user.id)).activated) {
    return NextResponse.json({ error: "Your membership is already active." }, { status: 409 });
  }

  try {
    const order = await createRazorpayOrder(MEMBERSHIP_FEE_PAISE, `m-${user.id.slice(0, 8)}-${Date.now()}`, {
      profile_id: user.id,
      purpose: "expert_membership",
    });

    const admin = createAdminClient();
    const { error } = await admin.from("payments").insert({
      profile_id: user.id,
      purpose: "expert_membership",
      amount_paise: MEMBERSHIP_FEE_PAISE,
      razorpay_order_id: order.id,
    });
    if (error) throw new Error(error.message);

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: razorpayKeyId(),
      name: profile.full_name ?? "",
      email: profile.email,
    });
  } catch (e) {
    await reportError({ where: "Payment could not start (Razorpay order)", error: e, details: { "User id": user.id } });
    return NextResponse.json({ error: "We couldn't start the payment. Please try again." }, { status: 500 });
  }
}
