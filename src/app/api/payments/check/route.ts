import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { syncPendingPayments } from "@/lib/payments";

/** "Already paid?": asks Razorpay about this expert's unfinished payments and activates if paid. */
export async function POST() {
  const { user, profile } = await getSession();
  if (!user || !profile) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (profile.role !== "expert" || profile.status !== "active") {
    return NextResponse.json({ error: "Only expert accounts can activate a membership." }, { status: 403 });
  }
  const check = await syncPendingPayments(user.id);
  return NextResponse.json(check);
}
