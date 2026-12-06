import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { VerifiedTick } from "@/components/ui/badge";
import { MapPinIcon } from "@/components/app/icons";
import { cn } from "@/lib/cn";

/** LinkedIn-style profile header: cover band, overlapping photo, name, headline, location. */
export function ProfileHero({
  name,
  email,
  avatarUrl,
  verified,
  headline,
  city,
  industry,
  children,
  photoHref,
  className,
}: {
  name: string;
  email: string;
  avatarUrl: string | null;
  verified: boolean;
  headline: string | null;
  city: string | null;
  industry: string | null;
  children?: React.ReactNode;
  photoHref?: string;
  className?: string;
}) {
  const photo = <Avatar name={name} email={email} src={avatarUrl} size={88} className="ring-4 ring-white" />;
  return (
    <section className={cn("overflow-hidden surface", className)}>
      <HeroCover className="h-24 sm:h-28" />
      <div className="px-5 pb-5 sm:px-6">
        <div className="relative z-10 -mt-11 mb-3 w-fit rounded-full">{photoHref ? <Link href={photoHref} aria-label="Change photo">{photo}</Link> : photo}</div>
        <div className="flex items-center gap-1.5">
          <h1 className="text-xl font-bold tracking-tight text-ink sm:text-2xl">{name}</h1>
          {verified && <VerifiedTick size={20} />}
        </div>
        <p className="mt-1 text-[15px] leading-snug text-ink-2">{headline || "Add a headline so institutions know what you do"}</p>
        {(city || industry) && (
          <p className="mt-2 flex items-center gap-1.5 text-sm text-muted">
            <MapPinIcon className="size-4 shrink-0" />
            {[city, industry].filter(Boolean).join(" · ")}
          </p>
        )}
        {children && <div className="mt-4">{children}</div>}
      </div>
    </section>
  );
}

/** The expert's own cover photo, or the navy InEdX band with brand glow and a subtle dot pattern. */
export function HeroCover({ className, src }: { className?: string; src?: string | null }) {
  if (src) {
    return (
      <div className={cn("relative overflow-hidden bg-navy", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" className="absolute inset-0 h-full w-full object-cover" />
      </div>
    );
  }
  return (
    <div className={cn("relative overflow-hidden bg-navy", className)}>
      <div className="absolute inset-0 bg-[radial-gradient(120%_140%_at_100%_0%,#203fbe_0%,transparent_55%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(70%_120%_at_0%_100%,rgba(19,163,138,0.45)_0%,transparent_60%)]" />
      <svg className="absolute inset-0 h-full w-full opacity-[0.12]" aria-hidden="true">
        <defs>
          <pattern id="hero-dots" width="18" height="18" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1.2" fill="white" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hero-dots)" />
      </svg>
    </div>
  );
}
