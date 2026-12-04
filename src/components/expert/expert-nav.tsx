"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const items = [
  { href: "/expert", label: "Home" },
  { href: "/expert/profile", label: "Profile" },
];

export function ExpertNav() {
  const pathname = usePathname();
  return (
    <>
      {items.map((i) => {
        const active = i.href === "/expert" ? pathname === "/expert" : pathname.startsWith(i.href);
        return (
          <Link
            key={i.href}
            href={i.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-16 items-center border-b-2 px-3 text-sm font-semibold",
              active ? "border-brand text-ink" : "border-transparent text-muted hover:text-ink",
            )}
          >
            {i.label}
          </Link>
        );
      })}
    </>
  );
}
