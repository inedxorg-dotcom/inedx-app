import { SITE } from "@/lib/site";

/*
 * Structured data (JSON-LD) for search engines and AI answer engines:
 * who InEdX is, what it offers, its price, and its FAQ in machine-readable form.
 */

export function siteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "https://inedx.org").replace(/\/$/, "");
}

export function LandingStructuredData({ faq }: { faq: { q: string; a: string }[] }) {
  const url = siteUrl();
  const org = `${url}/#organization`;
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": org,
        name: SITE.name,
        url,
        logo: `${url}/icons/icon-512.png`,
        slogan: SITE.tagline,
        description: SITE.description,
        email: SITE.supportEmail,
        address: { "@type": "PostalAddress", addressLocality: "Bengaluru", addressRegion: "Karnataka", postalCode: "560073", addressCountry: "IN" },
        areaServed: { "@type": "Country", name: "India" },
        contactPoint: [{ "@type": "ContactPoint", contactType: "customer support", email: SITE.supportEmail, areaServed: "IN", availableLanguage: ["English"] }],
      },
      {
        "@type": "WebSite",
        "@id": `${url}/#website`,
        url,
        name: SITE.name,
        description: SITE.description,
        publisher: { "@id": org },
        inLanguage: "en-IN",
      },
      {
        "@type": "Service",
        "@id": `${url}/#service`,
        name: "InEdX industry expert network",
        serviceType: "Connecting educational institutions with verified industry experts",
        description:
          "Universities, colleges and educational institutions in India find verified industry experts for guest lectures, workshops, faculty development programmes (FDPs), curriculum review, mentoring and placement training.",
        provider: { "@id": org },
        areaServed: { "@type": "Country", name: "India" },
        audience: [
          { "@type": "EducationalAudience", educationalRole: "Universities, colleges and educational institutions" },
          { "@type": "Audience", audienceType: "Industry professionals and experts" },
        ],
        offers: [
          {
            "@type": "Offer",
            name: "Expert membership",
            price: String(SITE.membershipFeeInr),
            priceCurrency: "INR",
            description: "Professional expert profile, AI profile setup from your resume, public profile link and requests from verified institutions. 0% commission on fees.",
            url: `${url}/signup?as=expert`,
          },
          {
            "@type": "Offer",
            name: "Institution account",
            price: "0",
            priceCurrency: "INR",
            description: "Verified institutions currently pay no fee to search experts and send session requests.",
            url: `${url}/signup?as=institution`,
          },
        ],
      },
      {
        "@type": "FAQPage",
        "@id": `${url}/#faq`,
        mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };
  // Escape "<" so the JSON can never close the script tag early.
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
