"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

type RazorpayResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RazorpayInstance = { open: () => void; on: (event: string, cb: (r: { error?: { description?: string } }) => void) => void };
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

function loadCheckout(): Promise<boolean> {
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export function PayButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function pay() {
    setError(null);
    setBusy(true);

    if (!(await loadCheckout()) || !window.Razorpay) {
      setBusy(false);
      setError("Payment window couldn't load. Check your internet connection and try again.");
      return;
    }

    const res = await fetch("/api/payments/order", { method: "POST" });
    const order = await res.json().catch(() => ({}));
    if (!res.ok) {
      setBusy(false);
      if (res.status === 409) {
        router.refresh();
        return;
      }
      setError(order.error ?? "We couldn't start the payment. Please try again.");
      return;
    }

    const rzp = new window.Razorpay({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      name: "InEdX",
      description: "Expert membership · one-time",
      image: `${window.location.origin}/brand/inedx-mark.png`,
      prefill: { name: order.name, email: order.email },
      theme: { color: "#203FBE" },
      modal: { ondismiss: () => setBusy(false) },
      handler: async (r: RazorpayResponse) => {
        const v = await fetch("/api/payments/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: r.razorpay_order_id,
            paymentId: r.razorpay_payment_id,
            signature: r.razorpay_signature,
          }),
        });
        const out = await v.json().catch(() => ({}));
        if (!v.ok) {
          setBusy(false);
          setError(out.error ?? "Payment received, but we couldn't confirm it. Refresh in a minute.");
          return;
        }
        router.replace("/expert/setup?welcome=1");
        router.refresh();
      },
    });
    rzp.on("payment.failed", (r) => {
      setError(r.error?.description ?? "The payment didn't go through. You have not been charged.");
    });
    rzp.open();
  }

  return (
    <div className="flex flex-col gap-3">
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
          {error}
        </p>
      )}
      <Button size="lg" fullWidth onClick={pay} loading={busy}>
        Pay ₹299 and activate
      </Button>
      <p className="text-center text-xs text-muted">Secure payment by Razorpay · UPI, cards, net banking, wallets</p>
    </div>
  );
}
