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

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function PayButton({ triedBefore = false }: { triedBefore?: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [showCheck, setShowCheck] = useState(triedBefore);

  function activated() {
    router.replace("/expert/setup?welcome=1");
    router.refresh();
  }

  /**
   * Asks our server to check with Razorpay. UPI apps can take a few seconds to confirm,
   * so after the payment window closes we try a few times before giving up.
   */
  async function checkPayment(tries: number[]) {
    setChecking(true);
    setShowCheck(true);
    setError(null);
    setNote(null);
    for (const delay of tries) {
      if (delay) await wait(delay);
      const res = await fetch("/api/payments/check", { method: "POST" }).catch(() => null);
      const out = res ? await res.json().catch(() => ({})) : {};
      if (res?.ok && out.activated) return activated();
    }
    setChecking(false);
    setNote(
      "We couldn't find a completed payment yet. If money left your account, wait a minute and press “Already paid?” again. Otherwise, pay below.",
    );
  }

  async function pay() {
    setError(null);
    setNote(null);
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
      description: "Expert membership",
      image: `${window.location.origin}/brand/inedx-mark.png`,
      prefill: { name: order.name, email: order.email },
      theme: { color: "#203FBE" },
      // Closed the window (or came back from the UPI app): the payment may still have gone through.
      modal: {
        ondismiss: () => {
          setBusy(false);
          void checkPayment([0, 4000, 8000]);
        },
      },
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
        if (!v.ok) {
          setBusy(false);
          // Our own check with Razorpay is the backup for a failed confirmation.
          void checkPayment([2000, 5000, 10000]);
          return;
        }
        activated();
      },
    });
    rzp.on("payment.failed", (r) => {
      setError(r.error?.description ?? "The payment didn't go through. You have not been charged.");
    });
    rzp.open();
  }

  return (
    <div className="flex flex-col gap-3">
      {note && (
        <p role="status" className="rounded-lg bg-canvas px-3.5 py-2.5 text-sm text-ink-2">
          {note}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-danger-soft px-3.5 py-2.5 text-sm text-danger">
          {error}
        </p>
      )}
      <Button size="lg" fullWidth onClick={pay} loading={busy} disabled={checking}>
        Pay ₹299 and activate
      </Button>
      {showCheck && (
        <Button variant="secondary" fullWidth onClick={() => checkPayment([0])} loading={checking} disabled={busy}>
          Already paid? Check my payment
        </Button>
      )}
      <p className="text-center text-xs text-muted">Secure payment by Razorpay · UPI, cards, net banking, wallets</p>
    </div>
  );
}
