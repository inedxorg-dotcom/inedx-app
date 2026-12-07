import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { ContactBlock, LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "Terms of Service", alternates: { canonical: "/terms" } };

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" intro="The rules for using InEdX, written to be read.">
      <p>
        These Terms of Service (&quot;Terms&quot;) govern your use of the InEdX website and app (the &quot;Platform&quot;),
        operated by <strong>{SITE.operator}</strong> (&quot;InEdX&quot;, &quot;we&quot;, &quot;us&quot;). By creating an
        account or using the Platform, you agree to these Terms and to our{" "}
        <Link href="/privacy">Privacy Policy</Link>. If you do not agree, please do not use InEdX.
      </p>

      <h2>1. What InEdX does</h2>
      <p>
        InEdX is an online platform that helps universities, colleges and other educational institutions
        (&quot;Institutions&quot;) discover and connect with industry professionals (&quot;Experts&quot;) for guest
        lectures, workshops, faculty development programmes, curriculum reviews, mentoring and similar academic
        engagements (&quot;Engagements&quot;).
      </p>
      <p>
        InEdX is a facilitator. We are not a party to any Engagement, we do not employ Experts, and we do not act as an
        agent for either side. Experts and Institutions agree the scope, schedule, fees and all other terms of an
        Engagement directly between themselves.
      </p>

      <h2>2. Eligibility and accounts</h2>
      <ul>
        <li>You must be at least 18 years old and able to enter into a binding contract under Indian law.</li>
        <li>Institution accounts must be created by an authorised representative using an official email address of the Institution.</li>
        <li>You must give accurate information and keep it up to date. You are responsible for activity on your account and for keeping your sign-in details secure.</li>
        <li>One person may hold only one Expert account. You may not create an account for someone else without their permission.</li>
      </ul>

      <h2>3. Expert membership and payment</h2>
      <ul>
        <li>
          To activate an Expert account you pay a membership fee of <strong>₹{SITE.membershipFeeInr}</strong>{" "}
          (inclusive of any applicable taxes). The fee gives access to Expert features as they exist on the
          Platform.
        </li>
        <li>Payments are processed securely by Razorpay. We do not see or store your card, UPI or bank details.</li>
        <li>
          Refunds are governed by our <Link href="/refunds">Cancellation &amp; Refund Policy</Link>.
        </li>
        <li>InEdX does not charge Experts any commission on fees they earn from Institutions.</li>
        <li>Membership does not guarantee any number of requests, Engagements or income.</li>
      </ul>

      <h2>4. Institutions</h2>
      <ul>
        <li>Verified Institutions currently pay no fee to use the Platform; if this changes, we will give prior notice. We review each Institution before it can contact Experts and may refuse or revoke verification at our discretion.</li>
        <li>Institutions must use Expert information only to arrange Engagements, and not for marketing, resale or any unrelated purpose.</li>
      </ul>

      <h2>5. Profiles, content and verification</h2>
      <ul>
        <li>
          You own the content you add to InEdX, including your profile, resume and photo. You grant us a non-exclusive,
          royalty-free licence to host, display and process that content to operate and promote the Platform, including
          showing your public profile to visitors if you keep it public.
        </li>
        <li>
          Your email address, phone number, fee range and resume are never shown on your public profile. Contact details
          are shared with an Institution only when you accept its request.
        </li>
        <li>
          If you use the resume reader, your resume is processed by an AI service to suggest profile details. You must
          review the suggestions; you are responsible for the accuracy of your profile.
        </li>
        <li>
          The verified badge (&quot;blue tick&quot;) is awarded at our discretion after review. It indicates that we
          have carried out checks we consider reasonable; it is not a guarantee of any person&apos;s skills, conduct or
          qualifications.
        </li>
      </ul>

      <h2>6. Acceptable use</h2>
      <p>You agree not to:</p>
      <ul>
        <li>give false, misleading or plagiarised information, or impersonate any person or organisation;</li>
        <li>harass, abuse, discriminate against or threaten anyone, or post unlawful, obscene or defamatory content;</li>
        <li>use the Platform to send spam or unsolicited advertising, or scrape or copy data from it;</li>
        <li>attempt to access accounts or systems you are not authorised to use, or interfere with the Platform&apos;s security or operation;</li>
        <li>use the Platform for any purpose that breaks Indian law.</li>
      </ul>
      <p>Anyone can report a profile to us. We review reports and may act on them.</p>

      <h2>7. Suspension and termination</h2>
      <p>
        We may suspend or close an account that breaks these Terms, puts other users at risk, or that we are required to
        act on by law. Where reasonable we will tell you why. Fees are not refunded for accounts closed for breaching
        these Terms. You can close your account at any time by writing to{" "}
        <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a>.
      </p>

      <h2>8. Our intellectual property</h2>
      <p>
        The InEdX name, logo, design and software belong to us. You may not copy, modify or use them except as needed to
        use the Platform normally.
      </p>

      <h2>9. Disclaimers</h2>
      <p>
        The Platform is provided &quot;as is&quot; and &quot;as available&quot;. We work hard to keep it reliable and
        secure but do not promise it will be uninterrupted or error-free. We are not responsible for the conduct of
        users, or for the quality, safety or outcome of any Engagement arranged through the Platform.
      </p>

      <h2>10. Limitation of liability</h2>
      <p>
        To the extent permitted by law, InEdX will not be liable for any indirect, incidental or consequential loss, or
        loss of profit, data or opportunity. Our total liability to you for any claim relating to the Platform is limited
        to the amount you paid us in the 12 months before the claim.
      </p>

      <h2>11. Indemnity</h2>
      <p>
        You agree to compensate InEdX for losses arising from your breach of these Terms, your content, or your dealings
        with other users.
      </p>

      <h2>12. Changes to these Terms</h2>
      <p>
        We may update these Terms as the Platform grows. If a change is significant, we will notify you by email or on
        the Platform before it takes effect. Continuing to use InEdX after a change means you accept the updated Terms.
      </p>

      <h2>13. Governing law and disputes</h2>
      <p>
        These Terms are governed by the laws of India. Subject to applicable law, the courts at{" "}
        <strong>{SITE.jurisdictionCity}</strong> have exclusive jurisdiction. Before going to court, please contact us so
        we can try to resolve the issue informally.
      </p>

      <h2>14. Grievances and contact</h2>
      <p>
        In line with the Information Technology Act, 2000 and rules made under it, our Grievance Officer is{" "}
        <strong>{SITE.grievanceOfficer.name}</strong>, reachable at{" "}
        <a href={`mailto:${SITE.grievanceOfficer.email}`}>{SITE.grievanceOfficer.email}</a>. We acknowledge complaints
        within 24 hours and aim to resolve them within 15 days.
      </p>
      <ContactBlock />
    </LegalPage>
  );
}
