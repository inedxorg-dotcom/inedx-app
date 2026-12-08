import { beforeEach, describe, expect, it, vi } from "vitest";

// Simulated database rows and Razorpay answers (no real calls).
const db = vi.hoisted(() => ({
  orders: [] as { razorpay_order_id: string; amount_paise: number }[],
  rpcCalls: [] as Record<string, unknown>[],
  rpcError: null as null | { message: string },
}));
const rzp = vi.hoisted(() => ({
  attempts: {} as Record<string, { id: string; status: string; amount: number; currency: string }[]>,
  captured: [] as string[],
}));
const mail = vi.hoisted(() => ({ sentFor: [] as string[] }));

vi.mock("server-only", () => ({}));
vi.mock("next/server", () => ({ after: (fn: () => unknown) => void fn() }));
vi.mock("@/lib/alerts", () => ({ reportError: async () => {} }));
vi.mock("@/lib/email", () => ({ sendWelcomeEmail: async (id: string) => void mail.sentFor.push(id) }));
vi.mock("@/lib/razorpay", () => ({
  fetchOrderPayments: async (orderId: string) => rzp.attempts[orderId] ?? [],
  capturePayment: async (id: string, amount: number, currency: string) => {
    rzp.captured.push(id);
    return { id, status: "captured", amount, currency };
  },
}));
vi.mock("@/lib/supabase/admin", () => {
  const chain: Record<string, unknown> = {};
  for (const m of ["select", "eq", "gte", "order"]) chain[m] = () => chain;
  chain.limit = async () => ({ data: db.orders });
  return {
    createAdminClient: () => ({
      from: () => chain,
      rpc: async (_name: string, args: Record<string, unknown>) => {
        db.rpcCalls.push(args);
        return { data: "INX-2026-000099", error: db.rpcError };
      },
    }),
  };
});

import { syncPendingPayments } from "@/lib/payments";

beforeEach(() => {
  db.orders = [{ razorpay_order_id: "order_A", amount_paise: 29900 }];
  db.rpcCalls = [];
  db.rpcError = null;
  rzp.attempts = {};
  rzp.captured = [];
  mail.sentFor = [];
});

describe("syncPendingPayments", () => {
  it("activates when Razorpay shows the order was paid (browser never came back)", async () => {
    rzp.attempts.order_A = [{ id: "pay_1", status: "captured", amount: 29900, currency: "INR" }];
    const r = await syncPendingPayments("user-1");
    expect(r.activated).toBe(true);
    expect(db.rpcCalls[0]).toMatchObject({ p_order_id: "order_A", p_payment_id: "pay_1" });
    expect(mail.sentFor).toEqual(["order_A"]);
  });

  it("captures a bank-approved payment that was not taken yet, then activates", async () => {
    rzp.attempts.order_A = [{ id: "pay_2", status: "authorized", amount: 29900, currency: "INR" }];
    const r = await syncPendingPayments("user-1");
    expect(rzp.captured).toEqual(["pay_2"]);
    expect(r.activated).toBe(true);
  });

  it("does not activate when nobody paid", async () => {
    rzp.attempts.order_A = [{ id: "pay_3", status: "failed", amount: 29900, currency: "INR" }];
    const r = await syncPendingPayments("user-1");
    expect(r).toEqual({ activated: false, pending: 1, refunded: false });
    expect(db.rpcCalls).toHaveLength(0);
  });

  it("reports a refunded attempt so the expert is told to pay again", async () => {
    rzp.attempts.order_A = [{ id: "pay_4", status: "refunded", amount: 29900, currency: "INR" }];
    const r = await syncPendingPayments("user-1");
    expect(r.refunded).toBe(true);
    expect(r.activated).toBe(false);
  });

  it("does nothing when the expert never opened the payment window", async () => {
    db.orders = [];
    expect(await syncPendingPayments("user-1")).toEqual({ activated: false, pending: 0, refunded: false });
  });

  it("does not claim activation if the database step fails", async () => {
    rzp.attempts.order_A = [{ id: "pay_5", status: "captured", amount: 29900, currency: "INR" }];
    db.rpcError = { message: "boom" };
    expect((await syncPendingPayments("user-1")).activated).toBe(false);
  });
});
