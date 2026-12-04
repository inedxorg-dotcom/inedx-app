import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import type { Profile } from "@/lib/auth";

/** Avatar dropdown. Uses <details> so it works without client JavaScript. */
export function AccountMenu({ profile, links = [] }: { profile: Profile; links?: { href: string; label: string }[] }) {
  return (
    <details className="group relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full p-0.5 hover:bg-canvas [&::-webkit-details-marker]:hidden">
        <Avatar name={profile.full_name} email={profile.email} src={profile.avatar_url} size={34} />
        <span className="sr-only">Open account menu</span>
      </summary>
      <div className="absolute right-0 z-30 mt-2 w-64 overflow-hidden rounded-card border border-line bg-white shadow-lg">
        <div className="flex items-center gap-3 border-b border-line p-4">
          <Avatar name={profile.full_name} email={profile.email} src={profile.avatar_url} size={40} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-ink">{profile.full_name || "Your account"}</p>
            <p className="truncate text-xs text-muted">{profile.email}</p>
          </div>
        </div>
        {links.length > 0 && (
          <div className="border-b border-line py-1">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="block px-4 py-2.5 text-sm font-medium text-ink-2 hover:bg-canvas">
                {l.label}
              </Link>
            ))}
          </div>
        )}
        <form action="/auth/signout" method="post">
          <button className="w-full px-4 py-3 text-left text-sm font-medium text-ink-2 hover:bg-canvas">
            Sign out
          </button>
        </form>
      </div>
    </details>
  );
}
