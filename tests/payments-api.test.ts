import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";

// ---- simulated sign-in and database (no real Supabase calls) ----
const session = vi.hoisted(() => ({ current: { user: null as null | { id: string }, profile: null as null | Record<string, unknown> } }));
const db = vi.hoisted(() => ({ paymentOwner: null as null | string, rpcError: null as null | object, rpcCalls: [] as unknown[] }));

vi.mock("@/lib/auth", () => ({ getSession: async () => session.current }));
// Welcome email: record which orders it was sent for; run `after` work straight away.
const mail = vi.hoisted(() => ({ sentFor: [] as string[] }));
vi.mock("@/lib/email", () => ({ sendWelcomeEmail: async (orderId: string) => void mail.sentFor.push(orderId) }));
vi.mock("next/server", async (orig) => ({ ...(await orig<typeof import("next/server")>()), after: (fn: () => unknown) => void fn() }));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: db.paymentOwner ? { profile_id: db.paymentOwner, id: "p1" } : null }),
        }),
      }),
    }),
    rpc: async (_name: string, args: unknown) => {
      db.rpcCalls.push(args);
      return { data: "INX-2026-000001", error: db.rpcError };
    },
  }),
}));

import { POST as verify } from "@/app/api/payments/verify/route";
import { POST as webhook } from "@/app/api/payments/webhook/route";
import { POST as order } from "@/app/api/payments/order/route";

const sign = (data: string, secret: string) => crypto.createHmac("sha256", secret).update(data).digest("hex");
const json = (body: unknown) =>
  new Request("http://x/api", { method: "POST", body: JSON.stringify(body), headers: { "content-type": "application/json" } });

beforeEach(() => {
  process.env.RAZORPAY_KEY_ID = "rzp_test_unit";
  process.env.RAZORPAY_KEY_SECRET = "unit-secret";
  process.env.RAZORPAY_WEBHOOK_SECRET = "hook-secret";
  session.current = { user: { id: "user-1" }, profile: { role: "expert", status: "active" } };
  db.paymentOwner = "user-1";
  db.rpcError = null;
  db.rpcCalls = [];
  mail.sentFor = [];
});

describe("POST /api/payments/order", () => {
  it("refuses signed-out visitors", async () => {
    session.current = { user: null, profile: null };
    expect((await order()).status).toBe(401);
  });
  it("refuses non-expert accounts", async () => {
    session.current.profile = { role: "institution", status: "active" };
    expect((await order()).status).toBe(403);
  });
  it("refuses suspended accounts", async () => {
    session.current.profile = { role: "expert", status: "suspended" };
    expect((await order()).status).toBe(403);
  });
});

describe("POST /api/payments/verify", () => {
  const good = { orderId: "order_1", paymentId: "pay_1", signature: sign("order_1|pay_1", "unit-secret") };

  it("refuses signed-out visitors", async () => {
    session.current = { user: null, profile: null };
    expect((await verify(json(good))).status).toBe(401);
  });
  it("rejects malformed requests", async () => {
    expect((await verify(json({ orderId: "x" }))).status).toBe(400);
    expect((await verify(new Request("http://x", { method: "POST", body: "not json" }))).status).toBe(400);
  });
  it("rejects a forged signature and does not activate anything", async () => {
    const res = await verify(json({ ...good, signature: sign("order_1|pay_1", "attacker") }));
    expect(res.status).toBe(400);
    expect(db.rpcCalls).toHaveLength(0);
  });
  it("rejects someone else's order", async () => {
    db.paymentOwner = "someone-else";
    expect((await verify(json(good))).status).toBe(403);
    expect(db.rpcCalls).toHaveLength(0);
  });
  it("activates the membership for a genuine payment", async () => {
    const res = await verify(json(good));
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ ok: true, receipt: "INX-2026-000001" });
    expect(db.rpcCalls).toEqual([{ p_order_id: "order_1", p_payment_id: "pay_1", p_raw: { source: "checkout" } }]);
    expect(mail.sentFor).toEqual(["order_1"]);
  });
  it("reports a clear error if activation fails", async () => {
    db.rpcError = { message: "boom" };
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await verify(json(good))).status).toBe(500);
    expect(mail.sentFor).toEqual([]); // no welcome email if activation failed
  });
});

describe("POST /api/payments/webhook", () => {
  const paid = JSON.stringify({
    event: "order.paid",
    payload: { order: { entity: { id: "order_1" } }, payment: { entity: { id: "pay_1" } } },
  });
  const hook = (body: string, sig: string) =>
    new Request("http://x", { method: "POST", body, headers: { "x-razorpay-signature": sig } });

  it("rejects requests not signed by Razorpay", async () => {
    expect((await webhook(hook(paid, "bad"))).status).toBe(400);
    expect(db.rpcCalls).toHaveLength(0);
  });
  it("ignores other events", async () => {
    const other = JSON.stringify({ event: "payment.failed" });
    const res = await webhook(hook(other, sign(other, "hook-secret")));
    expect(await res.json()).toMatchObject({ ok: true, ignored: "payment.failed" });
  });
  it("ignores orders InEdX never created", async () => {
    db.paymentOwner = null;
    const res = await webhook(hook(paid, sign(paid, "hook-secret")));
    expect(await res.json()).toMatchObject({ ignored: "unknown order" });
    expect(db.rpcCalls).toHaveLength(0);
  });
  it("activates the membership for a genuine order.paid event", async () => {
    const res = await webhook(hook(paid, sign(paid, "hook-secret")));
    expect(res.status).toBe(200);
    expect(db.rpcCalls).toEqual([{ p_order_id: "order_1", p_payment_id: "pay_1", p_raw: { source: "webhook" } }]);
    expect(mail.sentFor).toEqual(["order_1"]);
  });
});
