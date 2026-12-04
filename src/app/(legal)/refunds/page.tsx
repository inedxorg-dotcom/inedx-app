import type { Metadata } from "next";
import { SITE } from "@/lib/site";
import { ContactBlock, LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "Cancellation & Refund Policy", alternates: { canonical: "/refunds" } };

export default function RefundsPage() {
  const fee = `₹${SITE.membershipFeeInr}`;
  return (
    <LegalPage title="Cancellation & Refund Policy" intro="Clear rules for the one-time expert membership fee.">
      <h2>1. What you pay for</h2>
      <p>
        InEdX charges Experts a one-time membership fee of <strong>{fee}</strong> (inclusive of any applicable taxes).
        It activates lifetime access to Expert features. There are no subscriptions or renewals. Institution accounts
        are free.
      </p>
      <p>
        Payments are processed securely by Razorpay. On your bank, card or UPI statement the payment may appear under
        the name <strong>&quot;{SITE.statementName}&quot;</strong>, the registered brand of InEdX&apos;s operator,{" "}
        {SITE.operator}.
      </p>

      <h2>2. Cancellation</h2>
      <p>
        Because membership is a one-time purchase, there is nothing to cancel on a recurring basis. You can close your
        account at any time by writing to <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>.
      </p>

      <h2>3. Refunds</h2>
      <p>
        Your membership is activated the moment your payment succeeds, giving you immediate access to Expert
        features. For this reason <strong>the membership fee is non-refundable once your membership is active</strong>,
        except in the cases below or where required by law.
      </p>
      <ul>
        <li>
          <strong>Duplicate payments:</strong> if you were charged more than once for the same membership, we refund
          every extra payment in full.
        </li>
        <li>
          <strong>Failed activation:</strong> if money was deducted but your membership was not activated, we either
          activate it or refund the full {fee}, whichever you prefer.
        </li>
        <li>
          <strong>Accounts closed for misuse:</strong> no refund is due if we suspend or close an account for breaking
          our Terms of Service.
        </li>
      </ul>
      <p>Please read the membership details before paying. If you have any questions, contact us first.</p>

      <h2>4. How to request a refund</h2>
      <p>
        Email <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a> from your account email address with the
        subject <em>&quot;Refund request&quot;</em>, your receipt number or Razorpay payment ID (find it under{" "}
        <em>Account → Payment receipt</em>).
      </p>

      <h2>5. Timelines</h2>
      <p>
        We approve eligible requests within 2 working days. Refunds go back to the original payment method through
        Razorpay and usually reach you within <strong>5–7 working days</strong> of approval, depending on your bank.
      </p>

      <h2>6. Contact</h2>
      <ContactBlock />
    </LegalPage>
  );
}
