"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/*
 * The InEdX ad film: a 25-second story drawn with the real InEdX design.
 * Every frame is a pure function of time `t`, so the same film plays in the hero
 * and can be recorded frame-by-frame into an MP4 for social media.
 * People and colleges in it are samples, not real accounts.
 */

export const FILM_MS = 27_500;
const W = 540; // the film is drawn on a 540 × 540 stage and scaled to fit

const SCENES = [
  { from: 0, to: 1900 },
  { from: 1900, to: 7600 },
  { from: 7600, to: 12000 },
  { from: 12000, to: 17500 },
  { from: 17500, to: 21000 },
  { from: 21000, to: FILM_MS },
];

const c01 = (x: number) => Math.min(1, Math.max(0, x));
const ease = (x: number) => 1 - Math.pow(1 - c01(x), 3);
const prog = (t: number, a: number, b: number) => ease((t - a) / (b - a));
/** Opacity of something shown between a and b, fading in and out. */
const vis = (t: number, a: number, b: number, f = 350) => Math.min(prog(t, a, a + f), 1 - prog(t, b - f, b));

const NAVY = "#0b1f66";
const BRAND = "#203fbe";
const TEAL = "#13a38a";

/** The film at time t (ms). */
export function AdFilmFrame({ t }: { t: number }) {
  return (
    <div className="relative overflow-hidden font-sans text-ink" style={{ width: W, height: W, background: "#f3f5f9", wordSpacing: "0.05em" }}>
      {t < SCENES[1].to + 400 && <SearchScene t={t} />}
      {t > SCENES[2].from - 400 && t < SCENES[2].to + 400 && <ProfileScene t={t} />}
      {t > SCENES[3].from - 400 && t < SCENES[3].to + 400 && <RequestScene t={t} />}
      {t > SCENES[4].from - 400 && t < SCENES[4].to + 400 && <ReachScene t={t} />}
      {t < SCENES[1].from + 400 && <TitleScene t={t} />}
      {t > SCENES[5].from - 500 && <EndScene t={t} />}
      <Captions t={t} />
    </div>
  );
}

// ------------------------------------------------------------------ scenes

function TitleScene({ t }: { t: number }) {
  const o = 1 - prog(t, 1700, 2200);
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-10 text-center" style={{ background: NAVY, opacity: o, wordSpacing: "0.12em" }}>
      <Glow />
      <p className="relative font-[family-name:var(--font-display)] text-[40px] leading-[1.1] font-extrabold tracking-tight text-white" style={{ opacity: prog(t, 100, 600), transform: `translateY(${(1 - prog(t, 100, 600)) * 16}px)` }}>
        Need an industry expert
      </p>
      <p className="relative mt-1 font-[family-name:var(--font-display)] text-[40px] leading-[1.1] font-extrabold tracking-tight" style={{ color: "#5eead4", opacity: prog(t, 550, 1050), transform: `translateY(${(1 - prog(t, 550, 1050)) * 16}px)` }}>
        for your campus?
      </p>
    </div>
  );
}

function SearchScene({ t }: { t: number }) {
  const q = "Cloud security";
  const typed = q.slice(0, Math.round(q.length * c01((t - 2400) / 1100)));
  const o = 1 - prog(t, SCENES[1].to - 200, SCENES[1].to + 300);
  const results = [
    { n: "Ananya Rao", i: "AR", h: "Cloud Architect · 14 years", c: "Bengaluru", tags: ["Cloud security", "DevOps"], bg: NAVY },
    { n: "Vikram Shetty", i: "VS", h: "Security Lead, fintech · 11 years", c: "Bengaluru", tags: ["Cloud security", "Zero trust"], bg: TEAL },
    { n: "Meera Iyer", i: "MI", h: "Head of Infrastructure · 18 years", c: "Bengaluru", tags: ["Cloud security", "AWS"], bg: BRAND },
  ];
  const tap = prog(t, 6700, 6900) - prog(t, 6950, 7150);
  return (
    <div className="absolute inset-0" style={{ opacity: o }}>
      <AppBar title="Find experts" who="Verified engineering college" />
      <div className="px-6 pt-5">
        <div className="flex h-12 items-center gap-2.5 rounded-full border-2 bg-white px-4 text-[17px]" style={{ borderColor: t > 2300 ? BRAND : "#d0d5dd", boxShadow: t > 2300 ? "0 0 0 5px rgb(32 63 190 / 0.1)" : "none" }}>
          <svg viewBox="0 0 24 24" className="size-5 text-subtle" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <span className="text-ink">{typed}</span>
          {t > 2300 && t < 3700 && <span className="-ml-2 h-5 w-0.5 animate-pulse" style={{ background: BRAND }} />}
        </div>
        <div className="mt-3 flex gap-2" style={{ opacity: prog(t, 3700, 4000) }}>
          {["Bengaluru", "In person", "Blue tick"].map((c) => (
            <span key={c} className="rounded-full px-3 py-1 text-[13px] font-semibold" style={{ background: "#eef1fc", color: BRAND }}>
              {c} ×
            </span>
          ))}
        </div>
        <p className="mt-4 text-[13px] font-semibold text-ink-2" style={{ opacity: prog(t, 4100, 4400) }}>
          3 verified experts for “cloud security”
        </p>
        <div className="mt-2 flex flex-col gap-2.5">
          {results.map((r, i) => {
            const p = prog(t, 4300 + i * 300, 4800 + i * 300);
            const hot = i === 0 && t > 6600;
            return (
              <div
                key={r.n}
                className="flex items-center gap-3 rounded-2xl bg-white p-3.5"
                style={{
                  opacity: p,
                  transform: `translateY(${(1 - p) * 24}px) scale(${hot ? 1 - tap * 0.03 : 1})`,
                  boxShadow: hot ? `0 0 0 3px ${BRAND}, 0 8px 24px rgb(16 24 40 / 0.12)` : "0 1px 3px rgb(16 24 40 / 0.08)",
                }}
              >
                <Initials text={r.i} bg={r.bg} size={52} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1 text-[16px] font-bold tracking-tight">
                    {r.n} <Tick size={16} />
                  </p>
                  <p className="text-[13px] text-ink-2">{r.h}</p>
                  <div className="mt-1.5 flex gap-1.5">
                    {r.tags.map((x, j) => (
                      <span key={x} className="rounded-full px-2 py-0.5 text-[11px] font-semibold" style={j === 0 ? { background: "#eef1fc", color: BRAND } : { background: "#f3f5f9", color: "#344054" }}>
                        {x}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="text-[12px] text-subtle">{r.c}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function ProfileScene({ t }: { t: number }) {
  const a = SCENES[2].from;
  const inP = prog(t, a - 300, a + 300);
  const o = Math.min(inP, 1 - prog(t, SCENES[2].to - 200, SCENES[2].to + 300));
  const pressed = t > 10100 && t < 10350;
  const sent = t > 10350;
  return (
    <div className="absolute inset-0" style={{ opacity: o, transform: `translateX(${(1 - inP) * 40}px)` }}>
      <AppBar title="Expert profile" who="Verified engineering college" />
      <div className="mx-6 mt-5 overflow-hidden rounded-2xl bg-white shadow-[0_1px_3px_rgb(16_24_40/0.08)]">
        <div className="relative h-24" style={{ background: `linear-gradient(120deg, ${NAVY}, ${BRAND} 70%, ${TEAL})` }} />
        <div className="px-5 pb-5">
          <div className="relative z-10 -mt-11 w-fit rounded-full ring-4 ring-white">
            <Initials text="AR" bg={NAVY} size={88} />
          </div>
          <p className="mt-2 flex items-center gap-1.5 font-[family-name:var(--font-display)] text-[26px] font-extrabold tracking-tight">
            Ananya Rao <Tick size={22} />
          </p>
          <p className="text-[15px] text-ink-2">Cloud Architect · 14 years · Bengaluru</p>
          <div className="mt-3 flex flex-wrap gap-1.5" style={{ opacity: prog(t, a + 500, a + 900) }}>
            {["Guest lectures", "Workshops", "FDP"].map((x) => (
              <span key={x} className="rounded-full px-3 py-1 text-[12px] font-semibold" style={{ background: "#eef1fc", color: BRAND }}>
                {x}
              </span>
            ))}
          </div>
          <p className="mt-4 text-[12px] font-bold tracking-wide text-muted uppercase" style={{ opacity: prog(t, a + 900, a + 1300) }}>
            Can teach
          </p>
          <div className="mt-1.5 flex flex-wrap gap-1.5" style={{ opacity: prog(t, a + 1000, a + 1400) }}>
            {["Cloud security", "Careers in cloud", "DevOps culture"].map((x) => (
              <span key={x} className="rounded-full px-3 py-1 text-[12px] font-semibold" style={{ background: "#e7f6f3", color: "#0e7f6b" }}>
                {x}
              </span>
            ))}
          </div>
          <div
            className="mt-5 flex h-12 items-center justify-center gap-2 rounded-full text-[16px] font-semibold text-white transition-colors"
            style={{ background: sent ? "#067647" : BRAND, transform: `scale(${pressed ? 0.96 : 1})`, opacity: prog(t, a + 1500, a + 1900) }}
          >
            {sent ? "✓ Request sent" : "Send request"}
          </div>
        </div>
      </div>
    </div>
  );
}

function RequestScene({ t }: { t: number }) {
  const a = SCENES[3].from;
  const inP = prog(t, a - 300, a + 300);
  const o = Math.min(inP, 1 - prog(t, SCENES[3].to - 200, SCENES[3].to + 300));
  const banner = prog(t, a + 400, a + 800) - prog(t, a + 1900, a + 2300);
  const card = prog(t, a + 1600, a + 2100);
  const pressed = t > 14500 && t < 14750;
  const accepted = t > 14750;
  return (
    <div className="absolute inset-0 flex items-center justify-center" style={{ opacity: o, background: `linear-gradient(160deg, #eef1fc, #f3f5f9 60%)` }}>
      {/* phone */}
      <div className="relative h-[440px] w-[250px] overflow-hidden rounded-[38px] border-[7px] border-ink bg-[#f3f5f9] shadow-[0_24px_60px_rgb(11_31_102/0.25)]" style={{ transform: `translateY(${(1 - inP) * 40}px)` }}>
        <div className="mx-auto mt-2 h-4 w-20 rounded-full bg-ink" />
        <div className="px-3.5 pt-3">
          <p className="text-[11px] text-muted">Good morning,</p>
          <p className="font-[family-name:var(--font-display)] text-[20px] font-extrabold tracking-tight">Ananya</p>
        </div>
        {/* notification */}
        <div className="absolute inset-x-2 top-2 z-10 flex items-center gap-2 rounded-2xl bg-white/95 p-2.5 shadow-lg" style={{ transform: `translateY(${(banner - 1) * 90}px)`, opacity: banner }}>
          <span className="flex size-8 items-center justify-center rounded-lg text-[11px] font-black text-white" style={{ background: NAVY }}>
            iX
          </span>
          <span className="min-w-0">
            <span className="block text-[11px] font-bold">New request on InEdX</span>
            <span className="block truncate text-[10px] text-muted">Guest lecture · Verified engineering college</span>
          </span>
        </div>
        <div className="mx-3 mt-3 rounded-2xl bg-white p-3.5 shadow-[0_1px_3px_rgb(16_24_40/0.1)]" style={{ opacity: card, transform: `translateY(${(1 - card) * 20}px)` }}>
          {!accepted ? (
            <>
              <p className="text-[10px] font-bold tracking-wide uppercase" style={{ color: BRAND }}>
                New request
              </p>
              <p className="mt-1 text-[14px] leading-snug font-bold">Guest lecture: Cloud careers for final-year B.Tech</p>
              <p className="mt-1 text-[11px] text-muted">Verified engineering college · Mysuru · In person · 120 students</p>
              <div className="mt-3 flex gap-1.5">
                <span className="flex h-8 flex-1 items-center justify-center rounded-full text-[12px] font-semibold text-white" style={{ background: BRAND, transform: `scale(${pressed ? 0.93 : 1})` }}>
                  Accept
                </span>
                <span className="flex h-8 flex-1 items-center justify-center rounded-full border border-line-strong text-[12px] font-semibold text-ink-2">Decline</span>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center py-2 text-center">
              <span className="flex size-12 items-center justify-center rounded-full" style={{ background: "#ecfdf3", transform: `scale(${0.6 + 0.4 * prog(t, 14750, 15100)})` }}>
                <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="#067647" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m5 12.5 4.5 4.5L19 7.5" strokeDasharray="24" strokeDashoffset={24 * (1 - prog(t, 14850, 15250))} />
                </svg>
              </span>
              <p className="mt-2 text-[15px] font-bold">Request accepted</p>
              <p className="mt-0.5 text-[11px] text-muted">Contact details shared with the college</p>
            </div>
          )}
        </div>
        <div className="mx-3 mt-3 grid grid-cols-2 gap-2" style={{ opacity: card }}>
          {[
            ["14", "Profile views"],
            ["22", "In searches"],
          ].map(([v, l]) => (
            <div key={l} className="rounded-xl bg-white p-2.5 shadow-[0_1px_3px_rgb(16_24_40/0.08)]">
              <p className="text-[20px] leading-none font-bold">{v}</p>
              <p className="mt-1 text-[10px] text-muted">{l}</p>
            </div>
          ))}
        </div>
        <div className="mx-3 mt-2 rounded-xl bg-white p-2.5 shadow-[0_1px_3px_rgb(16_24_40/0.08)]" style={{ opacity: card }}>
          <p className="text-[11px] font-bold">Activity</p>
          <p className="mt-1.5 text-[10px] leading-snug text-ink-2">A verified university in Bengaluru viewed your profile</p>
        </div>
        {accepted && <FilmConfetti t={t - 14750} />}
      </div>
    </div>
  );
}

function ReachScene({ t }: { t: number }) {
  const a = SCENES[4].from;
  const inP = prog(t, a - 300, a + 300);
  const o = Math.min(inP, 1 - prog(t, SCENES[4].to - 300, SCENES[4].to + 200));
  const count = (n: number, d: number) => Math.round(n * prog(t, a + 300 + d, a + 1700 + d));
  const feed = [
    ["A verified university in Bengaluru viewed your profile", "#eef1fc", BRAND, "M4 21V8l8-5 8 5v13M9 21v-6h6v6"],
    ["You appeared in 6 searches for “cloud security”", "#e7f6f3", "#0e7f6b", "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4"],
    ["You got the blue tick", "#eef1fc", BRAND, "M5 12.5l4.5 4.5L19 7.5"],
  ] as const;
  return (
    <div className="absolute inset-0" style={{ opacity: o }}>
      <AppBar title="Home" who="Ananya Rao" />
      <div className="px-6 pt-5">
        <p className="font-[family-name:var(--font-display)] text-[22px] font-extrabold tracking-tight">Your week</p>
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          {[
            [count(14, 0), "Profile views", "↑ 5 vs last week"],
            [count(22, 150), "In searches", "this week"],
            [count(1, 300), "New request", "Reply now"],
          ].map(([v, l, n], i) => (
            <div key={i} className="rounded-2xl bg-white p-3.5 shadow-[0_1px_3px_rgb(16_24_40/0.08)]" style={{ boxShadow: i === 2 ? `0 0 0 2px rgb(32 63 190 / 0.3)` : undefined }}>
              <p className="text-[30px] leading-none font-bold tabular-nums" style={{ color: i === 2 ? BRAND : undefined }}>
                {v}
              </p>
              <p className="mt-2 text-[12px] font-medium text-ink-2">{l}</p>
              <p className="text-[11px] font-semibold" style={{ color: i === 0 ? "#0e7f6b" : i === 2 ? BRAND : "#667085" }}>
                {n}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-2xl bg-white p-4 shadow-[0_1px_3px_rgb(16_24_40/0.08)]">
          <p className="text-[15px] font-bold">Activity</p>
          {feed.map(([text, bg, fg, d], i) => {
            const p = prog(t, a + 1200 + i * 350, a + 1600 + i * 350);
            return (
              <div key={text} className="mt-3 flex items-center gap-3" style={{ opacity: p, transform: `translateX(${(1 - p) * 16}px)` }}>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full" style={{ background: bg, color: fg }}>
                  <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d={d} />
                  </svg>
                </span>
                <span className="text-[13px] leading-snug text-ink">{text}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function EndScene({ t }: { t: number }) {
  const a = SCENES[5].from;
  const o = prog(t, a - 500, a);
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center" style={{ background: NAVY, opacity: o }}>
      <Glow />
      <p className="relative font-[family-name:var(--font-display)] text-[64px] leading-none font-extrabold tracking-tight text-white" style={{ transform: `scale(${0.9 + 0.1 * prog(t, a - 300, a + 400)})` }}>
        InEd<span style={{ color: TEAL }}>X</span>
      </p>
      <p className="relative mt-4 font-[family-name:var(--font-display)] text-[26px] leading-tight font-bold text-white" style={{ opacity: prog(t, a + 300, a + 800) }}>
        Industry experts, in every classroom.
      </p>
      <div className="relative mt-7 flex flex-col gap-2.5" style={{ opacity: prog(t, a + 900, a + 1400) }}>
        <span className="rounded-full bg-white px-6 py-2.5 text-[16px] font-bold" style={{ color: NAVY }}>
          Experts: join and get invited
        </span>
        <span className="rounded-full px-6 py-2.5 text-[16px] font-bold text-white ring-2 ring-white/40">Institutions: find verified experts</span>
      </div>
      <p className="relative mt-7 text-[20px] font-semibold tracking-wide" style={{ color: "#5eead4", opacity: prog(t, a + 1500, a + 2000) }}>
        inedx.org
      </p>
    </div>
  );
}

function Captions({ t }: { t: number }) {
  const lines: [number, number, string][] = [
    [2100, 7400, "Colleges search verified experts by topic and city"],
    [7800, 11800, "Open a profile. Send a request in a few clicks."],
    [12200, 17300, "Experts accept the requests they like"],
    [17700, 20800, "Watch your reach grow every week"],
  ];
  return (
    <>
      {lines.map(([a, b, text]) => {
        const o = vis(t, a, b);
        if (o <= 0) return null;
        return (
          <div key={text} className="absolute inset-x-0 bottom-5 flex justify-center px-6" style={{ opacity: o, transform: `translateY(${(1 - o) * 10}px)` }}>
            <span className="rounded-full px-5 py-2.5 text-center text-[16px] leading-snug font-semibold text-white shadow-lg" style={{ background: "rgb(16 24 40 / 0.88)" }}>
              {text}
            </span>
          </div>
        );
      })}
      <span className="absolute bottom-1 left-3 text-[10px] font-medium text-subtle" style={{ opacity: t > SCENES[1].from && t < SCENES[5].from ? 0.8 : 0 }}>
        Sample profiles
      </span>
    </>
  );
}

// ------------------------------------------------------------------ pieces

function AppBar({ title, who }: { title: string; who: string }) {
  return (
    <div className="flex h-14 items-center justify-between border-b border-line bg-white px-6">
      <span className="flex items-center gap-2">
        <span className="font-[family-name:var(--font-display)] text-[18px] font-extrabold" style={{ color: NAVY }}>
          InEd<span style={{ color: TEAL }}>X</span>
        </span>
        <span className="text-[14px] font-semibold text-ink-2">· {title}</span>
      </span>
      <span className="text-[11px] text-muted">{who}</span>
    </div>
  );
}

function Initials({ text, bg, size }: { text: string; bg: string; size: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full font-bold text-white" style={{ width: size, height: size, background: bg, fontSize: size * 0.36 }}>
      {text}
    </span>
  );
}

function Tick({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path fill={BRAND} d="M12 1.5l2.6 1.9 3.2-.1 1 3 2.7 1.8-1 3.1 1 3.1-2.7 1.8-1 3-3.2-.1L12 22.5l-2.6-1.9-3.2.1-1-3-2.7-1.8 1-3.1-1-3.1 2.7-1.8 1-3 3.2.1z" />
      <path d="M7.5 12.3l3 3 6-6.3" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Glow() {
  return (
    <div aria-hidden="true" className="absolute inset-0" style={{ background: "radial-gradient(70% 60% at 100% 0%, rgb(32 63 190 / 0.9), transparent 60%), radial-gradient(60% 60% at 0% 100%, rgb(19 163 138 / 0.45), transparent 60%)" }} />
  );
}

function FilmConfetti({ t }: { t: number }) {
  const colors = [BRAND, TEAL, "#f5b700", "#4d8bff", "#ff6b6b"];
  return (
    <div className="pointer-events-none absolute inset-0">
      {Array.from({ length: 34 }, (_, i) => {
        const r = (n: number) => {
          const x = Math.sin(i * 9301 + n * 49297) * 233280;
          return x - Math.floor(x);
        };
        const life = c01((t - r(1) * 200) / (1300 + r(2) * 700));
        if (life <= 0 || life >= 1) return null;
        return (
          <span
            key={i}
            className="absolute"
            style={{
              left: `${r(3) * 100}%`,
              top: 40 + life * 380,
              width: 6,
              height: r(4) > 0.6 ? 6 : 10,
              borderRadius: r(4) > 0.6 ? 6 : 2,
              background: colors[i % colors.length],
              opacity: 1 - life,
              transform: `translateX(${(r(5) - 0.5) * 120 * life}px) rotate(${(r(6) - 0.5) * 900 * life}deg)`,
            }}
          />
        );
      })}
    </div>
  );
}

// ------------------------------------------------------------------ player

/** Plays the film in a loop, scaled to its container. Pauses when off screen, and shows a still frame for reduced motion. */
export function AdFilm({ className }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [t, setT] = useState(9800); // a meaningful still before playback starts
  const [playing, setPlaying] = useState(false);
  const [sound, setSound] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);
  const tRef = useRef(0);
  const [inView, setInView] = useState(true);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setT(0);
    setPlaying(true);
  }, []);

  useEffect(() => {
    if (!playing || !inView) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      setT((x) => (x + (now - last)) % FILM_MS);
      last = now;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, inView]);

  tRef.current = t;

  // Voiceover and music, kept in step with the film. Only loads when someone asks for sound.
  useEffect(() => {
    const a = audio.current;
    if (!a) return;
    if (sound && playing && inView) {
      a.currentTime = tRef.current / 1000;
      void a.play().catch(() => setSound(false));
    } else a.pause();
  }, [sound, playing, inView]);

  useEffect(() => {
    const a = audio.current;
    if (!a || !sound || !playing) return;
    const drift = Math.abs(a.currentTime * 1000 - t);
    if (drift > 300 && drift < FILM_MS - 300) a.currentTime = t / 1000; // re-sync after a stall
    if (t < 200 && a.currentTime > 1) {
      a.currentTime = 0; // film looped
      void a.play().catch(() => {});
    }
  }, [t, sound, playing]);

  const toggleSound = () => {
    if (!audio.current) {
      audio.current = new Audio("/media/inedx-ad-audio.m4a");
      audio.current.preload = "auto";
    }
    if (!sound) {
      setT(0); // start the story from the beginning with sound
      setPlaying(true);
    }
    setSound((x) => !x);
  };

  useEffect(() => () => audio.current?.pause(), []);

  const scene = SCENES.findIndex((s) => t >= s.from && t < s.to);

  return (
    <div className={cn("relative", className)}>
      <div ref={box} className="relative aspect-square w-full overflow-hidden rounded-[28px] bg-canvas shadow-[0_30px_80px_-20px_rgb(11_31_102/0.35)] ring-1 ring-black/5">
        <div aria-hidden="true" className="absolute top-0 left-0 origin-top-left" style={{ transform: `scale(${scale})` }}>
          <AdFilmFrame t={t} />
        </div>
        {/* story-style progress */}
        <div className="absolute inset-x-3 top-3 flex gap-1" aria-hidden="true">
          {SCENES.map((s, i) => (
            <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-black/10">
              <span
                className="block h-full rounded-full bg-white/90 shadow"
                style={{ width: `${i < scene ? 100 : i > scene ? 0 : ((t - s.from) / (s.to - s.from)) * 100}%`, background: i === scene || i < scene ? (scene === 0 || scene === 5 ? "#fff" : BRAND) : undefined }}
              />
            </span>
          ))}
        </div>
        <button
          type="button"
          onClick={toggleSound}
          aria-label={sound ? "Turn sound off" : "Turn sound on"}
          aria-pressed={sound}
          className={cn(
            "absolute top-6 left-3 flex h-9 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold backdrop-blur transition",
            sound ? "bg-ink/60 text-white hover:bg-ink/75" : "animate-pulse bg-white/90 text-ink shadow-md hover:bg-white",
          )}
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor" />
            {sound ? <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" /> : <path d="m17 9 5 5m0-5-5 5" />}
          </svg>
          {sound ? "Sound on" : "Tap for sound"}
        </button>
        <button
          type="button"
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? "Pause video" : "Play video"}
          className="absolute top-6 right-3 flex size-9 items-center justify-center rounded-full bg-ink/60 text-white backdrop-blur hover:bg-ink/85"
        >
          {playing ? (
            <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="ml-0.5 size-4" fill="currentColor" aria-hidden="true">
              <path d="M7 5v14l12-7z" />
            </svg>
          )}
        </button>
      </div>
      <p className="sr-only">
        A short video: a college searches InEdX for a cloud security expert in Bengaluru, opens a verified expert&apos;s profile and sends a
        request; the expert accepts it, and sees their profile views and search appearances grow.
      </p>
    </div>
  );
}
