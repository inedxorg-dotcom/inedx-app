import crypto from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import { verifyCheckoutSignature, verifyWebhookSignature } from "@/lib/razorpay";

const sign = (data: string, secret: string) => crypto.createHmac("sha256", secret).update(data).digest("hex");

beforeEach(() => {
  process.env.RAZORPAY_KEY_ID = "rzp_test_unit";
  process.env.RAZORPAY_KEY_SECRET = "unit-secret";
  process.env.RAZORPAY_WEBHOOK_SECRET = "hook-secret";
});

describe("checkout signature", () => {
  it("accepts Razorpay's genuine signature", () => {
    const sig = sign("order_1|pay_1", "unit-secret");
    expect(verifyCheckoutSignature("order_1", "pay_1", sig)).toBe(true);
  });
  it("rejects a forged or mismatched signature", () => {
    const sig = sign("order_1|pay_1", "unit-secret");
    expect(verifyCheckoutSignature("order_1", "pay_2", sig)).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_1", sign("order_1|pay_1", "wrong"))).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_1", "short")).toBe(false);
  });
  it("refuses to run without keys", () => {
    delete process.env.RAZORPAY_KEY_SECRET;
    expect(() => verifyCheckoutSignature("o", "p", "s")).toThrow();
  });
});

describe("webhook signature", () => {
  const body = JSON.stringify({ event: "order.paid" });
  it("accepts a genuine webhook", () => expect(verifyWebhookSignature(body, sign(body, "hook-secret"))).toBe(true));
  it("rejects a tampered body", () => expect(verifyWebhookSignature(body + " ", sign(body, "hook-secret"))).toBe(false));
  it("rejects everything when no webhook secret is set", () => {
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    expect(verifyWebhookSignature(body, sign(body, "hook-secret"))).toBe(false);
  });
});
