"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

/*
 * Small, dependency-free motion helpers for the website.
 * They write CSS variables straight to the element (no React re-renders), run only
 * for a mouse or trackpad, and switch off for people who ask for reduced motion.
 */

function canAnimate() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(pointer: fine)").matches && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Magnetic button: the button leans gently toward the pointer, then springs back. */
export function Magnetic({ children, className, strength = 0.28 }: { children: React.ReactNode; className?: string; strength?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !canAnimate()) return;
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) * strength;
      const y = (e.clientY - (r.top + r.height / 2)) * strength * 1.3;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    };
    const leave = () => (el.style.transform = "");
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [strength]);
  return (
    <span ref={ref} className={cn("magnetic inline-flex", className)}>
      {children}
    </span>
  );
}

/**
 * Velocity tilt: the card turns in 3D toward the pointer and leans with how fast it moves,
 * then settles back with a spring. A soft light follows the pointer across the surface.
 */
export function Tilt({ children, className, max = 7 }: { children: React.ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !canAnimate()) return;
    let raf = 0;
    let lastX = 0;
    let lastT = 0;
    let target = { rx: 0, ry: 0, skew: 0 };
    const cur = { rx: 0, ry: 0, skew: 0 };
    const tick = () => {
      cur.rx += (target.rx - cur.rx) * 0.12;
      cur.ry += (target.ry - cur.ry) * 0.12;
      cur.skew += (target.skew - cur.skew) * 0.1;
      target.skew *= 0.9; // velocity lean fades out on its own
      el.style.setProperty("--rx", `${cur.rx.toFixed(2)}deg`);
      el.style.setProperty("--ry", `${cur.ry.toFixed(2)}deg`);
      el.style.setProperty("--rz", `${cur.skew.toFixed(2)}deg`);
      const still = Math.abs(target.rx - cur.rx) + Math.abs(target.ry - cur.ry) + Math.abs(cur.skew) < 0.02;
      raf = still ? 0 : requestAnimationFrame(tick);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      const now = performance.now();
      const v = lastT ? (e.clientX - lastX) / Math.max(8, now - lastT) : 0;
      lastX = e.clientX;
      lastT = now;
      target = { rx: (0.5 - py) * max, ry: (px - 0.5) * max, skew: Math.max(-2.5, Math.min(2.5, v * 1.6)) };
      el.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      el.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
      el.dataset.hover = "1";
      kick();
    };
    const leave = () => {
      target = { rx: 0, ry: 0, skew: 0 };
      lastT = 0;
      delete el.dataset.hover;
      kick();
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [max]);
  return (
    <div ref={ref} className={cn("tilt", className)}>
      {children}
    </div>
  );
}

/** Spotlight: a soft glow follows the pointer inside any child marked data-spot. One listener for the whole group. */
export function SpotlightGroup({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !canAnimate()) return;
    const move = (e: PointerEvent) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>("[data-spot]");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--sx", `${e.clientX - r.left}px`);
      card.style.setProperty("--sy", `${e.clientY - r.top}px`);
    };
    el.addEventListener("pointermove", move);
    return () => el.removeEventListener("pointermove", move);
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
