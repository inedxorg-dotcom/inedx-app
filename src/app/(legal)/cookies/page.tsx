import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "Cookie Policy", alternates: { canonical: "/cookies" } };

export default function CookiesPage() {
  return (
    <LegalPage title="Cookie Policy" intro="We keep it simple: only the cookies InEdX needs to work.">
      <h2>1. What cookies are</h2>
      <p>
        Cookies are small text files a website stores in your browser. Similar technologies, such as local storage, work
        the same way.
      </p>

      <h2>2. Cookies we use</h2>
      <p>InEdX uses only <strong>strictly necessary</strong> cookies:</p>
      <ul>
        <li>
          <strong>Sign-in session</strong> (<code>sb-…-auth-token</code>): keeps you signed in and protects your account.
          Lasts until you sign out or the session expires.
        </li>
        <li>
          <strong>Cookie notice</strong> (local storage <code>inedx-cookie-notice</code>): remembers that you&apos;ve seen
          this notice.
        </li>
        <li>
          <strong>Payment security</strong>: during checkout, Razorpay may set its own cookies to process your payment and
          prevent fraud. These are governed by Razorpay&apos;s privacy policy.
        </li>
      </ul>
      <p>
        We do <strong>not</strong> use advertising, analytics-for-advertising or cross-site tracking cookies, and we do
        not sell data.
      </p>

      <h2>3. Managing cookies</h2>
      <p>
        You can clear or block cookies in your browser settings. If you block essential cookies, you won&apos;t be able
        to sign in.
      </p>

      <h2>4. More information</h2>
      <p>
        See our <Link href="/privacy">Privacy Policy</Link>, or write to{" "}
        <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>.
      </p>
    </LegalPage>
  );
}
