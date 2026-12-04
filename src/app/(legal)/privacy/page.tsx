import type { Metadata } from "next";
import Link from "next/link";
import { SITE } from "@/lib/site";
import { ContactBlock, LegalPage } from "@/components/marketing/legal-page";

export const metadata: Metadata = { title: "Privacy Policy", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy" intro="What we collect, why, and the control you have over it.">
      <p>
        This Privacy Policy explains how <strong>{SITE.operator}</strong>, operating InEdX (&quot;we&quot;,
        &quot;us&quot;), handles personal data when you use the InEdX website and app. We follow India&apos;s Digital
        Personal Data Protection Act, 2023 (&quot;DPDP Act&quot;) and the Information Technology Act, 2000 and its rules.
      </p>

      <h2>1. The short version</h2>
      <ul>
        <li>We collect what we need to run InEdX: your account, your profile and your payment record.</li>
        <li>Your email, phone number, fee range and resume are never shown publicly.</li>
        <li>We don&apos;t sell your data, and we don&apos;t use advertising or tracking cookies.</li>
        <li>You can see, correct or delete your data at any time.</li>
      </ul>

      <h2>2. What we collect</h2>
      <h3>You give us</h3>
      <ul>
        <li><strong>Account details:</strong> name, email address and, if you sign in with Google, your Google profile name and photo.</li>
        <li><strong>Expert profile:</strong> headline, about, work experience, education, certifications, skills, teaching topics, availability, languages, city, profile photo, links, and optionally your phone number and fee range.</li>
        <li><strong>Resume:</strong> the file you upload, if you choose to use the resume reader.</li>
        <li><strong>Institution details:</strong> institution name, city, website, and your designation.</li>
        <li><strong>Messages and reports</strong> you send to us or about other users.</li>
      </ul>
      <h3>Created when you use InEdX</h3>
      <ul>
        <li><strong>Payment record:</strong> amount, date, receipt number and Razorpay order and payment IDs. Card, UPI and bank details are handled by Razorpay; we never see or store them.</li>
        <li><strong>Technical data:</strong> sign-in session cookies, IP address, device and browser type and security logs, used to keep accounts secure.</li>
      </ul>

      <h2>3. Why we use it</h2>
      <ul>
        <li>To create and secure your account, and sign you in.</li>
        <li>To build and show your profile, and let verified Institutions discover Experts.</li>
        <li>To process your membership payment, issue receipts, and handle refunds.</li>
        <li>To verify Institutions and Experts, prevent fraud and abuse, and respond to reports.</li>
        <li>To send service emails such as sign-in codes, receipts and important updates.</li>
        <li>To understand, in aggregate, which skills and regions are represented, so we can improve InEdX.</li>
        <li>To meet legal obligations, such as keeping payment records.</li>
      </ul>
      <p>
        We process your data on the basis of your consent, which you give when you create an account, and for legitimate
        uses allowed under the DPDP Act, such as meeting legal obligations.
      </p>

      <h2>4. What is public</h2>
      <p>
        If your Expert profile is public, anyone with the link can see your name, photo, headline, about, experience,
        education, certifications, highlights, skills, teaching topics, engagement preferences, languages and city. You
        can hide your profile at any time in <em>Profile → Public profile link</em>. Your email, phone, fee range and
        resume are <strong>never</strong> public.
      </p>

      <h2>5. Who we share it with</h2>
      <p>We share data only with service providers who help us run InEdX, under contracts that protect it:</p>
      <ul>
        <li><strong>Supabase</strong>: database, sign-in and file storage (data stored in Mumbai, India).</li>
        <li><strong>Razorpay</strong>: payment processing.</li>
        <li><strong>Google (Gemini API)</strong>: AI used to read your resume and suggest profile details, only when you choose to upload a resume. While InEdX uses Google&apos;s free service tier, Google may use the content it receives to provide and improve its products, and it may be reviewed by people at Google. If you prefer, skip the upload and fill in your profile yourself.</li>
        <li><strong>Vercel</strong>: website hosting.</li>
        <li><strong>Our email provider</strong>: sends sign-in codes and service emails.</li>
      </ul>
      <p>
        When you accept an Institution&apos;s request, we share your contact details with that Institution. We may also
        disclose data where the law requires it. We never sell personal data.
      </p>
      <p>
        Some providers may process data outside India. Where they do, we rely on their contractual commitments to protect
        it to a standard consistent with Indian law.
      </p>

      <h2>6. How long we keep it</h2>
      <ul>
        <li>Account and profile data: while your account is open. When you delete your account, we delete it within 30 days.</li>
        <li>Resumes: until you replace or delete them, or close your account.</li>
        <li>Payment records: for 8 years, as required by Indian tax and accounting law.</li>
        <li>Security logs: up to 12 months.</li>
      </ul>

      <h2>7. Your rights</h2>
      <p>Under the DPDP Act you can:</p>
      <ul>
        <li>ask for a summary of the personal data we hold about you and how we use it;</li>
        <li>correct, complete or update your data (most of it directly in your profile);</li>
        <li>ask us to delete your data and close your account;</li>
        <li>withdraw consent (this may mean we can no longer provide the service);</li>
        <li>nominate someone to exercise these rights if you die or become unable to;</li>
        <li>raise a grievance with us, and then with the Data Protection Board of India if unresolved.</li>
      </ul>
      <p>
        To exercise any right, email <a href={`mailto:${SITE.supportEmail}`}>{SITE.supportEmail}</a> from your account
        email. We respond within 30 days.
      </p>

      <h2>8. Security</h2>
      <p>
        We use encryption in transit (HTTPS), access rules that let each person see only their own private data,
        private storage for resumes, and two-step verification for administrator accounts. No system is perfectly
        secure; if a breach affects you, we will notify you and the authorities as the law requires.
      </p>

      <h2>9. Cookies</h2>
      <p>
        We use only essential cookies, to keep you signed in and protect against misuse. See our{" "}
        <Link href="/cookies">Cookie Policy</Link>.
      </p>

      <h2>10. Children</h2>
      <p>InEdX is for people aged 18 and over. We do not knowingly collect data from children.</p>

      <h2>11. Changes</h2>
      <p>If we change this policy in a significant way, we will tell you by email or on the Platform first.</p>

      <h2>12. Grievance Officer and contact</h2>
      <p>
        Grievance Officer: <strong>{SITE.grievanceOfficer.name}</strong>,{" "}
        <a href={`mailto:${SITE.grievanceOfficer.email}`}>{SITE.grievanceOfficer.email}</a>. We acknowledge complaints
        within 24 hours and aim to resolve them within 15 days.
      </p>
      <ContactBlock />
    </LegalPage>
  );
}
