"use client";

import { useEffect, useState } from "react";

type Channel = { name: string; href: (url: string, text: string, subject: string) => string; bg: string; icon: React.ReactNode };

const e = encodeURIComponent;

const CHANNELS: Channel[] = [
  {
    name: "WhatsApp",
    href: (u, t) => `https://wa.me/?text=${e(`${t}\n${u}`)}`,
    bg: "#25D366",
    icon: <path fill="#fff" d="M12 3.2a8.8 8.8 0 0 0-7.6 13.2L3.2 20.8l4.5-1.2A8.8 8.8 0 1 0 12 3.2zm4.9 12.4c-.2.6-1.2 1.2-1.7 1.2-.5.1-1 .3-3.3-.7-2.8-1.2-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z" />,
  },
  {
    name: "Email",
    href: (u, t, s) => `mailto:?subject=${e(s)}&body=${e(`${t}\n\n${u}`)}`,
    bg: "#EA4335",
    icon: <path fill="none" stroke="#fff" strokeWidth="1.8" strokeLinejoin="round" d="M4.5 6.5h15v11h-15zm0 .5 7.5 6 7.5-6" />,
  },
  {
    name: "LinkedIn",
    href: (u) => `https://www.linkedin.com/sharing/share-offsite/?url=${e(u)}`,
    bg: "#0A66C2",
    icon: <path fill="#fff" d="M6.9 9.3H4.5V19h2.4zM5.7 5a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8zM19.5 13.7c0-2.6-1.4-4.6-3.9-4.6-1.3 0-2.2.7-2.6 1.3V9.3h-2.3V19h2.4v-5c0-1.3.6-2.3 1.8-2.3 1.1 0 1.6.9 1.6 2.3v5h2.4z" />,
  },
  {
    name: "X",
    href: (u, t) => `https://x.com/intent/post?text=${e(t)}&url=${e(u)}`,
    bg: "#000000",
    icon: <path fill="#fff" d="M16.6 5h2.3l-5 5.8L19.8 19h-4.6l-3.6-4.7L7.5 19H5.2l5.4-6.2L5 5h4.7l3.2 4.3zm-.8 12.6h1.3L8.3 6.3H6.9z" />,
  },
  {
    name: "Facebook",
    href: (u) => `https://www.facebook.com/sharer/sharer.php?u=${e(u)}`,
    bg: "#1877F2",
    icon: <path fill="#fff" d="M13.3 20v-6.6h2.2l.4-2.6h-2.6V9.2c0-.7.3-1.4 1.4-1.4H16V5.6c-.2 0-1-.1-2-.1-2 0-3.3 1.2-3.3 3.4v2H8.5v2.6h2.2V20z" />,
  },
  {
    name: "Telegram",
    href: (u, t) => `https://t.me/share/url?url=${e(u)}&text=${e(t)}`,
    bg: "#229ED9",
    icon: <path fill="#fff" d="M18.7 5.3 3.9 11c-1 .4-1 1 0 1.3l3.8 1.2 1.4 4.5c.2.5.4.6.8.6.3 0 .5-.1.7-.3l2-1.9 4 2.9c.7.4 1.3.2 1.4-.7l2.5-11.9c.3-1.1-.4-1.6-1.8-1.4zm-2.4 3-7 6.3-.3 3-1.3-4.3 8-5.2c.4-.2.8-.1.6.2z" />,
  },
  {
    name: "Messages",
    href: (u, t) => `sms:?&body=${e(`${t} ${u}`)}`,
    bg: "#34C759",
    icon: <path fill="#fff" d="M12 5c-4.4 0-8 2.9-8 6.5 0 2 1.1 3.8 2.9 5L6 19.5l3.4-1.8c.8.2 1.7.3 2.6.3 4.4 0 8-2.9 8-6.5S16.4 5 12 5z" />,
  },
];

export function ShareGrid({ url, text, subject }: { url: string; text: string; subject: string }) {
  const [copied, setCopied] = useState<"link" | "message" | null>(null);
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare(typeof navigator !== "undefined" && !!navigator.share), []);

  async function copy(what: "link" | "message") {
    try {
      await navigator.clipboard.writeText(what === "link" ? url : `${text}\n${url}`);
      setCopied(what);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      /* clipboard blocked: the link is visible to copy by hand */
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* the link itself */}
      <div className="flex items-center gap-2 rounded-2xl border border-line-strong bg-white p-1.5 pl-4">
        <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-ink select-all">{url.replace(/^https?:\/\//, "")}</span>
        <button
          type="button"
          onClick={() => copy("link")}
          className="h-10 shrink-0 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-hover active:scale-[0.98]"
        >
          {copied === "link" ? "Copied ✓" : "Copy link"}
        </button>
      </div>

      {canShare && (
        <button
          type="button"
          onClick={() => navigator.share({ title: subject, text, url }).catch(() => {})}
          className="flex h-12 items-center justify-center gap-2 rounded-full bg-ink text-[15px] font-semibold text-white active:scale-[0.99]"
        >
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 3v12M7 8l5-5 5 5" />
            <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
          </svg>
          Share using your phone
        </button>
      )}

      <ul className="grid grid-cols-4 gap-x-2 gap-y-4 sm:grid-cols-8">
        {CHANNELS.map((c) => (
          <li key={c.name}>
            <a
              href={c.href(url, text, subject)}
              target={c.href(url, text, subject).startsWith("http") ? "_blank" : undefined}
              rel="noopener noreferrer"
              className="group flex flex-col items-center gap-1.5 text-center"
            >
              <span className="flex size-14 items-center justify-center rounded-full shadow-sm transition-transform group-active:scale-95 group-hover:-translate-y-0.5" style={{ background: c.bg }}>
                <svg viewBox="0 0 24 24" className="size-7" aria-hidden="true">
                  {c.icon}
                </svg>
              </span>
              <span className="text-xs font-medium text-ink-2">{c.name}</span>
            </a>
          </li>
        ))}
        <li>
          <button type="button" onClick={() => copy("message")} className="group flex w-full flex-col items-center gap-1.5 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-canvas text-ink-2 shadow-sm ring-1 ring-line transition-transform group-active:scale-95 group-hover:-translate-y-0.5">
              <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                <rect x="8" y="8" width="12" height="12" rx="2" />
                <path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" />
              </svg>
            </span>
            <span className="text-xs font-medium text-ink-2">{copied === "message" ? "Copied ✓" : "Copy text"}</span>
          </button>
        </li>
      </ul>
    </div>
  );
}
