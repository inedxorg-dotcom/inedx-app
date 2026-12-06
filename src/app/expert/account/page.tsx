import type { Metadata } from "next";
import Link from "next/link";
import { requireExpert } from "@/lib/expert";
import { displayName } from "@/lib/names";
import { SITE } from "@/lib/site";
import { Avatar } from "@/components/ui/avatar";
import { VerifiedTick } from "@/components/ui/badge";
import { SetPasswordForm } from "@/components/app/set-password-form";
import { HelpAndTourRows, InstallRow } from "@/components/app/app-actions";
import {
  ChevronRight,
  DocIcon,
  EyeIcon,
  HelpIcon,
  LinkIcon,
  LogoutIcon,
  PencilIcon,
  ReceiptIcon,
  ShieldIcon,
  ShareIcon,
} from "@/components/app/icons";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const { profile, expert } = await requireExpert();
  const name = displayName(profile.full_name) ?? "Your account";

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-5">
      <h1 className="text-2xl font-bold tracking-tight text-ink">Account</h1>

      <Link href="/expert/profile" className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4 hover:bg-canvas sm:p-5">
        <Avatar name={profile.full_name} email={profile.email} src={profile.avatar_url} size={56} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p className="truncate text-lg font-semibold text-ink">{name}</p>
            {profile.is_verified && <VerifiedTick />}
          </div>
          <p className="truncate text-sm text-muted">{profile.email}</p>
          <p className="mt-1 inline-flex rounded-full bg-teal-soft px-2 py-0.5 text-xs font-semibold text-teal-text">Active member</p>
        </div>
        <ChevronRight className="size-5 shrink-0 text-subtle" />
      </Link>

      <Group title="Profile">
        <Row href="/expert/profile" icon={<PencilIcon />} label="Edit profile" />
        {expert.is_public && <Row href={`/e/${expert.slug}`} external icon={<EyeIcon />} label="View public profile" />}
        <Row href="/expert/profile#link" icon={<LinkIcon />} label="Profile link and visibility" hint={expert.is_public ? "Public" : "Hidden"} />
        <Row href="/expert/invite" icon={<ShareIcon />} label="Invite people" />
      </Group>

      <InstallRow />

      {profile.is_admin && (
        <section className="rounded-2xl border border-brand/25 bg-white p-4 sm:p-5">
          <h2 className="text-base font-semibold text-ink">Admin console</h2>
          <p className="mt-1 text-sm text-muted">
            Set a password for the admin console. After signing in there, you&apos;ll add a 6-digit code from an
            authenticator app.
          </p>
          <div className="mt-4">
            <SetPasswordForm />
          </div>
          <Link
            href="/admin"
            className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-full border border-brand text-[15px] font-semibold text-brand hover:bg-brand-soft"
          >
            Open admin console
          </Link>
        </section>
      )}

      <Group title="Membership">
        <Row href="/expert/receipt" icon={<ReceiptIcon />} label="Payment receipt" />
        <Row href="/refunds" icon={<ShieldIcon />} label="Cancellation & refund policy" />
      </Group>

      <Group title="Help & legal">
        <HelpAndTourRows />
        <Row href="/contact" icon={<HelpIcon />} label="Contact support" hint={SITE.supportEmail} />
        <Row href="/terms" icon={<DocIcon />} label="Terms of Service" />
        <Row href="/privacy" icon={<ShieldIcon />} label="Privacy Policy" />
      </Group>

      <form action="/auth/signout" method="post">
        <button className="flex w-full items-center justify-center gap-2 rounded-2xl border border-line bg-white py-3.5 text-[15px] font-semibold text-danger hover:bg-danger-soft">
          <LogoutIcon className="size-5" />
          Sign out
        </button>
      </form>

      <p className="text-center text-xs text-subtle">InEdX · {SITE.tagline}</p>
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 px-1 text-xs font-semibold tracking-wide text-subtle uppercase">{title}</h2>
      <ul className="overflow-hidden rounded-2xl border border-line bg-white">{children}</ul>
    </section>
  );
}

function Row({ href, icon, label, hint, external }: { href: string; icon: React.ReactElement<{ className?: string }>; label: string; hint?: string; external?: boolean }) {
  return (
    <li className="border-b border-line last:border-0">
      <Link href={href} target={external ? "_blank" : undefined} className="flex items-center gap-3.5 px-4 py-3.5 hover:bg-canvas">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-canvas text-ink-2 [&>svg]:size-5">{icon}</span>
        <span className="min-w-0 flex-1 text-[15px] font-medium text-ink">{label}</span>
        {hint && <span className="hidden truncate text-sm text-muted sm:block">{hint}</span>}
        <ChevronRight className="size-4 shrink-0 text-subtle" />
      </Link>
    </li>
  );
}
