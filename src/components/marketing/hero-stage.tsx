"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/*
 * The hero scene: an expert profile, an institution's request and the "accepted" moment,
 * layered in 3D. It follows the pointer (mouse / trackpad) and floats gently on phones.
 * Effects: search expand, skeleton handoff, button-to-progress, velocity tilt.
 * The person and institution shown are samples, not real accounts.
 */

const STAGE_W = 520;
const STAGE_H = 500;

type Phase = "loading" | "pending" | "progress" | "accepted";

export function HeroStage({ className }: { className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const [phase, setPhase] = useState<Phase>("loading");

  // Fit the 520 × 500 stage to the space it has.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => el.style.setProperty("--s", String(Math.min(1, e.contentRect.width / STAGE_W))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The little story: skeleton → profile → request → accept (progress) → accepted, then again.
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setPhase("accepted");
      return;
    }
    const timers: number[] = [];
    const at = (ms: number, p: Phase) => timers.push(window.setTimeout(() => setPhase(p), ms));
    const run = (offset: number) => {
      at(offset + 0, "pending");
      at(offset + 2600, "progress");
      at(offset + 3700, "accepted");
    };
    at(0, "loading");
    run(900);
    const loop = window.setInterval(() => run(0), 8200);
    return () => {
      timers.forEach(clearTimeout);
      clearInterval(loop);
    };
  }, []);

  // 3D: the scene turns toward the pointer and leans with its speed.
  useEffect(() => {
    const host = wrap.current;
    const el = scene.current;
    if (!host || !el) return;
    if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let lastX = 0;
    let lastT = 0;
    let tgt = { x: 0, y: 0, v: 0 };
    const cur = { x: 0, y: 0, v: 0 };
    const tick = () => {
      cur.x += (tgt.x - cur.x) * 0.08;
      cur.y += (tgt.y - cur.y) * 0.08;
      cur.v += (tgt.v - cur.v) * 0.1;
      tgt.v *= 0.9;
      el.style.setProperty("--px", cur.x.toFixed(3));
      el.style.setProperty("--py", cur.y.toFixed(3));
      el.style.setProperty("--pv", cur.v.toFixed(3));
      const still = Math.abs(tgt.x - cur.x) + Math.abs(tgt.y - cur.y) + Math.abs(cur.v) < 0.002;
      raf = still ? 0 : requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    // Listen on the whole hero so the scene reacts before the pointer reaches it.
    const zone = host.closest("section") ?? host;
    const move = (e: Event) => {
      const p = e as PointerEvent;
      const r = host.getBoundingClientRect();
      const now = performance.now();
      const v = lastT ? (p.clientX - lastX) / Math.max(8, now - lastT) : 0;
      lastX = p.clientX;
      lastT = now;
      tgt = {
        x: Math.max(-1, Math.min(1, (p.clientX - (r.left + r.width / 2)) / (r.width / 1.2))),
        y: Math.max(-1, Math.min(1, (p.clientY - (r.top + r.height / 2)) / (r.height / 1.2))),
        v: Math.max(-1, Math.min(1, v)),
      };
      kick();
    };
    const leave = () => {
      tgt = { x: 0, y: 0, v: 0 };
      lastT = 0;
      kick();
    };
    zone.addEventListener("pointermove", move);
    zone.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      zone.removeEventListener("pointermove", move);
      zone.removeEventListener("pointerleave", leave);
    };
  }, []);

  const loaded = phase !== "loading";

  return (
    <div
      ref={wrap}
      role="img"
      aria-label="Illustration: a verified expert's InEdX profile, a session request from an institution, and the request being accepted. Sample data."
      className={cn("relative w-full [--s:0.66] min-[400px]:[--s:0.74] sm:[--s:1]", className)}
      style={{ aspectRatio: `${STAGE_W} / ${STAGE_H}` }}
    >
      <div
        className="absolute top-0 left-1/2 origin-top"
        style={{ width: STAGE_W, height: STAGE_H, transform: `translateX(-50%) scale(var(--s, 1))` }}
        aria-hidden="true"
      >
        {/* Glow and floor sit behind the 3D scene */}
        <div className="absolute inset-x-6 top-10 bottom-4 rounded-[48px] bg-[radial-gradient(60%_60%_at_60%_40%,rgb(32_63_190/0.22),transparent_70%),radial-gradient(45%_45%_at_25%_75%,rgb(19_163_138/0.2),transparent_70%)] blur-2xl" />

        <div className="stage-float absolute inset-0 [perspective:1400px]">
          <div ref={scene} className="hero-scene absolute inset-0 [transform-style:preserve-3d]">
            {/* floor grid for depth */}
            <div className="absolute inset-x-4 top-[38%] bottom-0 rounded-[40px] border border-brand/10 bg-[linear-gradient(rgb(32_63_190/0.06)_1px,transparent_1px),linear-gradient(90deg,rgb(32_63_190/0.06)_1px,transparent_1px)] bg-[size:28px_28px] [mask-image:radial-gradient(70%_70%_at_50%_40%,#000,transparent)] [transform:translateZ(-80px)_rotateX(58deg)]" />

            {/* Search expand */}
            <div className="layer absolute top-4 left-6 [--z:70px]">
              <div className="search-expand flex h-12 items-center gap-2.5 overflow-hidden rounded-full bg-white pr-5 pl-3.5 shadow-[0_18px_40px_-16px_rgb(16_24_40/0.35)] ring-1 ring-line">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                    <circle cx="11" cy="11" r="6.5" />
                    <path d="m16 16 4 4" />
                  </svg>
                </span>
                <span className="search-text text-[15px] font-semibold whitespace-nowrap text-ink">Machine learning</span>
                <span className="search-text rounded-full bg-canvas px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-ink-2 [animation-delay:120ms]">Bengaluru · Online</span>
              </div>
            </div>

            {/* Expert profile: skeleton hands off to the real card */}
            <div className="layer absolute top-[84px] left-4 w-[300px] [--z:10px]">
              <div className="relative overflow-hidden rounded-[22px] bg-white shadow-[0_40px_80px_-30px_rgb(11_31_102/0.45)] ring-1 ring-line">
                <div className="h-[74px] bg-[linear-gradient(120deg,#0b1f66,#203fbe_55%,#13a38a)]" />
                <div className="relative px-5 pb-5">
                  <div className="-mt-9 flex items-end justify-between">
                    <span className={cn("flex size-[72px] items-center justify-center rounded-full border-4 border-white text-2xl font-extrabold text-white transition-colors duration-500", loaded ? "bg-[linear-gradient(135deg,#13a38a,#203fbe)]" : "skeleton bg-canvas")}>
                      <span className={cn("transition-opacity duration-500", loaded ? "opacity-100" : "opacity-0")}>AR</span>
                    </span>
                    <span className={cn("mb-1 rounded-full bg-teal-soft px-2.5 py-1 text-[11px] font-bold tracking-wide text-teal-text uppercase transition-opacity duration-500", loaded ? "opacity-100" : "opacity-0")}>Sample profile</span>
                  </div>
                  <Handoff loaded={loaded} w="w-40" h="h-5" className="mt-3">
                    <p className="flex items-center gap-1.5 text-lg leading-tight font-bold text-ink">
                      Ananya Rao <Tick />
                    </p>
                  </Handoff>
                  <Handoff loaded={loaded} w="w-56" h="h-4" className="mt-1.5" delay={80}>
                    <p className="text-[13.5px] leading-snug text-muted">Head of Data Science · Fintech</p>
                  </Handoff>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {["Machine learning", "FDPs", "Careers"].map((t, i) => (
                      <Handoff key={t} loaded={loaded} w="w-20" h="h-6" pill delay={140 + i * 60}>
                        <span className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand">{t}</span>
                      </Handoff>
                    ))}
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
                    {["Guest lectures", "Workshops", "Online & on campus"].map((a, i) => (
                      <Handoff key={a} loaded={loaded} w="w-full" h="h-8" delay={300 + i * 60}>
                        <p className="text-[13px] leading-tight font-bold text-ink">{a}</p>
                      </Handoff>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Session request with button-to-progress */}
            <div className={cn("layer absolute top-[268px] right-2 w-[276px] [--z:90px] transition-[opacity,translate] duration-700 ease-[cubic-bezier(0.2,0.8,0.2,1)]", loaded ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0")}>
              <div className="rounded-[20px] bg-white p-4 shadow-[0_40px_70px_-24px_rgb(11_31_102/0.5)] ring-1 ring-line">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-9 items-center justify-center rounded-xl bg-navy text-white">
                    <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
                      <path d="M3 10 12 5l9 5-9 5-9-5Z" />
                      <path d="M7 12.5V16c1.5 1.4 3 2 5 2s3.5-.6 5-2v-3.5" />
                    </svg>
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold tracking-wide text-teal-text uppercase">New session request</p>
                    <p className="truncate text-[13px] font-semibold text-ink">Dept. of Computer Science</p>
                  </div>
                </div>
                <p className="mt-3 text-[15px] leading-snug font-bold text-ink">Guest lecture: AI in Banking</p>
                <p className="mt-0.5 text-[13px] text-muted">On campus · 2 hours · Verified institution</p>
                <div className="mt-3.5 flex gap-2">
                  <span className="flex h-10 flex-1 items-center justify-center rounded-full border border-line-strong text-[13px] font-semibold text-ink-2">Decline</span>
                  <span
                    className={cn(
                      "relative flex h-10 flex-[1.4] items-center justify-center overflow-hidden rounded-full text-[13px] font-semibold text-white transition-colors duration-300",
                      phase === "accepted" ? "bg-teal" : "bg-brand",
                    )}
                  >
                    <span
                      className="absolute inset-y-0 left-0 bg-white/25"
                      style={{
                        width: phase === "progress" ? "100%" : "0%",
                        transition: phase === "progress" ? "width 1000ms cubic-bezier(0.4,0,0.2,1)" : "none",
                      }}
                    />
                    <span className="relative flex items-center gap-1.5">
                      {phase === "accepted" ? (
                        <>
                          <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                            <path className="animate-check" d="m5 12.5 4.5 4.5L19 7.5" />
                          </svg>
                          Accepted
                        </>
                      ) : phase === "progress" ? (
                        "Accepting…"
                      ) : (
                        "Accept"
                      )}
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* Accepted toast */}
            <div className="layer absolute bottom-6 left-10 [--z:140px]">
              <div
                className={cn(
                  "flex items-center gap-3 rounded-2xl bg-navy py-3 pr-5 pl-3 text-white shadow-[0_30px_60px_-20px_rgb(11_31_102/0.7)] transition-all duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
                  phase === "accepted" ? "translate-y-0 scale-100 opacity-100" : "translate-y-3 scale-90 opacity-0",
                )}
              >
                <span className="flex size-8 items-center justify-center rounded-full bg-teal">
                  <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 12.5 4.5 4.5L19 7.5" />
                  </svg>
                </span>
                <span>
                  <span className="block text-[13.5px] font-bold">Session confirmed</span>
                  <span className="block text-xs text-white/70">Contact details now shared</span>
                </span>
              </div>
            </div>

            {/* 0% commission chip */}
            <div className="layer absolute top-[30px] right-6 [--z:40px]">
              <div className="rounded-2xl bg-white px-4 py-3 text-center shadow-[0_18px_40px_-16px_rgb(16_24_40/0.3)] ring-1 ring-line">
                <p className="text-2xl leading-none font-extrabold text-brand">0%</p>
                <p className="mt-1 text-[11px] font-semibold text-muted">commission</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Skeleton handoff: a grey placeholder that dissolves into the real content. */
function Handoff({
  loaded,
  w,
  h,
  pill = false,
  delay = 0,
  className,
  children,
}: {
  loaded: boolean;
  w: string;
  h: string;
  pill?: boolean;
  delay?: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("relative", className)}>
      <div
        className={cn("transition-[opacity,filter,translate] duration-500 ease-out", loaded ? "translate-y-0 opacity-100 blur-0" : "translate-y-1 opacity-0 blur-[3px]")}
        style={{ transitionDelay: `${delay}ms` }}
      >
        {children}
      </div>
      <div
        className={cn("skeleton absolute top-0 left-0 transition-opacity duration-300", w, h, pill ? "rounded-full" : "rounded-md", loaded ? "opacity-0" : "opacity-100")}
        style={{ transitionDelay: `${delay}ms` }}
      />
    </div>
  );
}

function Tick() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" className="shrink-0">
      <path fill="#203FBE" d="M12 1.5l2.6 2 3.2-.3 1 3.1 2.8 1.6-.8 3.1 1.6 2.8-2.4 2.1-.1 3.3-3.2.7-1.8 2.7-3-1.3-3 1.3-1.8-2.7-3.2-.7-.1-3.3L.8 14l1.6-2.8-.8-3.1 2.8-1.6 1-3.1 3.2.3z" />
      <path d="M7.5 12.3l3 3 6-6.3" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
