"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const items = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/institutions", label: "Institutions" },
  { href: "/admin/directory", label: "Directory" },
  { href: "/admin/requests", label: "Requests" },
  { href: "/admin/openings", label: "Openings" },
  { href: "/admin/experts", label: "Experts" },
  { href: "/admin/payments", label: "Payments" },
  { href: "/admin/members", label: "Members" },
  { href: "/admin/reports", label: "Reports" },
  { href: "/admin/problems", label: "Problems" },
  { href: "/admin/audit", label: "Audit log" },
  { href: "/admin/account", label: "My account" },
];

export function AdminNav({ counts }: { counts: { institutions: number; reports: number; directory?: number } }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Admin" className="flex gap-1 overflow-x-auto lg:flex-col">
      {items.map((item) => {
        const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
        const count =
          item.href === "/admin/institutions"
            ? counts.institutions
            : item.href === "/admin/reports"
              ? counts.reports
              : item.href === "/admin/directory"
                ? (counts.directory ?? 0)
                : 0;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-10 shrink-0 items-center justify-between gap-3 rounded-lg px-3 text-sm transition-colors",
              active ? "bg-white/12 font-semibold text-white" : "font-medium text-white/70 hover:bg-white/8 hover:text-white",
            )}
          >
            {item.label}
            {count > 0 && (
              <span className="rounded-full bg-[#FEC84B] px-2 py-0.5 text-xs font-semibold text-navy">{count}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
