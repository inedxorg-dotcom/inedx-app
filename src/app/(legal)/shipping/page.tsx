import type { Metadata } from "next";
import { SITE } from "@/lib/site";
import { ContactBlock, LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "Delivery Policy", alternates: { canonical: "/shipping" } };

export default function ShippingPage() {
  return (
    <LegalPage title="Shipping & Delivery Policy" intro="InEdX is a fully digital service. Nothing is shipped.">
      <h2>1. No physical goods</h2>
      <p>
        InEdX sells only a digital service, the Expert membership. We do not ship any physical product, so there are no
        shipping charges or delivery addresses involved.
      </p>

      <h2>2. When you get access</h2>
      <p>
        Your Expert membership is activated <strong>instantly</strong> after your payment of ₹{SITE.membershipFeeInr} is
        confirmed by Razorpay, usually within a few seconds. You can then build your profile straight away. A receipt is
        available in your account under <em>Account → Payment receipt</em>.
      </p>

      <h2>3. If activation is delayed</h2>
      <p>
        In rare cases, such as a bank delay, activation can take up to 30 minutes. If your membership is still not
        active after that, email <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a> with your Razorpay
        payment ID and we will activate it or refund you within 2 working days.
      </p>

      <h2>4. Contact</h2>
      <ContactBlock />
    </LegalPage>
  );
}
