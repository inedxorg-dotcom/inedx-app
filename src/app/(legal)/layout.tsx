import { getSession } from "@/lib/auth";
import { SiteHeader } from "@/components/marketing/site-header";
import { SiteFooter } from "@/components/marketing/site-footer";
import { CookieNotice } from "@/components/marketing/cookie-notice";

export default async function LegalLayout({ children }: { children: React.ReactNode }) {
  const { user } = await getSession();
  return (
    <div className="flex min-h-screen flex-col bg-white">
      <SiteHeader signedIn={!!user} />
      <main className="flex-1">{children}</main>
      <SiteFooter />
      <CookieNotice />
    </div>
  );
}
