"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";

/*
 * Photo editor, like LinkedIn's: drag to position, zoom with the slider, a pinch or the mouse wheel.
 * Everything happens on the device; only the final cropped picture is uploaded.
 */

export type Crop = { x: number; y: number; scale: number; vw: number; vh: number };

type Props = {
  src: string; // object URL of the chosen picture
  aspect: number; // width / height of the frame (1 for a photo, 4 for a cover)
  shape: "circle" | "rect";
  onChange?: (crop: Crop, img: HTMLImageElement) => void;
};

const MAX_ZOOM = 4;

export function ImageCropper({ src, aspect, shape, onChange }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [vw, setVw] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const pinch = useRef<{ dist: number; zoom: number } | null>(null);

  const vh = vw / aspect;

  // Load the picture.
  useEffect(() => {
    const i = new Image();
    i.onload = () => setImg(i);
    i.src = src;
  }, [src]);

  // Frame size follows the available width.
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setVw(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const base = img && vw ? Math.max(vw / img.naturalWidth, vh / img.naturalHeight) : 1; // smallest scale that fills the frame
  const scale = base * zoom;

  const clamp = useCallback(
    (p: { x: number; y: number }, s: number) => {
      if (!img) return p;
      const w = img.naturalWidth * s;
      const h = img.naturalHeight * s;
      return { x: Math.min(0, Math.max(vw - w, p.x)), y: Math.min(0, Math.max(vh - h, p.y)) };
    },
    [img, vw, vh],
  );

  // Start centred when the picture or frame size is known.
  useEffect(() => {
    if (!img || !vw) return;
    const s = Math.max(vw / img.naturalWidth, vh / img.naturalHeight);
    setZoom(1);
    setPos({ x: (vw - img.naturalWidth * s) / 2, y: (vh - img.naturalHeight * s) / 2 });
  }, [img, vw, vh]);

  // Zoom around a point in the frame (the centre by default), keeping that point still.
  const zoomTo = useCallback(
    (next: number, at?: { x: number; y: number }) => {
      const z = Math.min(MAX_ZOOM, Math.max(1, next));
      const c = at ?? { x: vw / 2, y: vh / 2 };
      setPos((p) => {
        const s0 = base * zoom;
        const s1 = base * z;
        const ix = (c.x - p.x) / s0;
        const iy = (c.y - p.y) / s0;
        return clamp({ x: c.x - ix * s1, y: c.y - iy * s1 }, s1);
      });
      setZoom(z);
    },
    [base, zoom, vw, vh, clamp],
  );

  useEffect(() => {
    if (img && vw) onChange?.({ x: pos.x, y: pos.y, scale, vw, vh }, img);
  }, [img, pos, scale, vw, vh, onChange]);

  const local = (e: { clientX: number; clientY: number }) => {
    const r = box.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  const onPointerDown = (e: React.PointerEvent) => {
    box.current?.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setDragging(true);
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      pinch.current = { dist: Math.hypot(a.x - b.x, a.y - b.y), zoom };
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && pinch.current) {
      const [a, b] = [...pointers.current.values()];
      const mid = local({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 });
      zoomTo(pinch.current.zoom * (Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.dist), mid);
      return;
    }
    setPos((p) => clamp({ x: p.x + e.clientX - prev.x, y: p.y + e.clientY - prev.y }, scale));
  };
  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size < 2) pinch.current = null;
    if (pointers.current.size === 0) setDragging(false);
  };

  // Mouse wheel / trackpad zoom (desktop). Needs a non-passive listener to stop the page scrolling.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoomTo(zoom * Math.exp(-e.deltaY * 0.0015), local(e));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoom, zoomTo]);

  const onKey = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 30 : 10;
    const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    if (moves[e.key]) {
      e.preventDefault();
      setPos((p) => clamp({ x: p.x + moves[e.key][0], y: p.y + moves[e.key][1] }, scale));
    } else if (e.key === "+" || e.key === "=") zoomTo(zoom + 0.1);
    else if (e.key === "-") zoomTo(zoom - 0.1);
  };

  return (
    <div className="flex flex-col gap-4">
      <div
        ref={box}
        role="application"
        aria-label="Drag to position the picture. Use the arrow keys to move, plus and minus to zoom."
        tabIndex={0}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onKeyDown={onKey}
        className={cn(
          "relative w-full touch-none overflow-hidden rounded-xl bg-[#111827] select-none focus-visible:ring-4 focus-visible:ring-brand/30 focus-visible:outline-none",
          dragging ? "cursor-grabbing" : "cursor-grab",
        )}
        style={{ height: vh || undefined, aspectRatio: vh ? undefined : String(aspect) }}
      >
        {img && vw > 0 && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt=""
            draggable={false}
            className="pointer-events-none absolute top-0 left-0 max-w-none"
            style={{ width: img.naturalWidth * scale, height: img.naturalHeight * scale, transform: `translate(${pos.x}px, ${pos.y}px)` }}
          />
        )}
        {!img && <div className="absolute inset-0 animate-pulse bg-white/5" />}

        {/* guide */}
        {shape === "circle" ? (
          <div className="pointer-events-none absolute inset-[6%] rounded-full shadow-[0_0_0_9999px_rgb(0_0_0/0.55)] ring-2 ring-white/90" />
        ) : (
          <div className="pointer-events-none absolute inset-0 ring-2 ring-white/90 ring-inset" />
        )}
        <div
          aria-hidden="true"
          className={cn("pointer-events-none absolute inset-0 transition-opacity duration-150", dragging ? "opacity-100" : "opacity-0")}
          style={{
            backgroundImage:
              "linear-gradient(to right, rgb(255 255 255 / 0.35) 1px, transparent 1px), linear-gradient(to bottom, rgb(255 255 255 / 0.35) 1px, transparent 1px)",
            backgroundSize: "33.333% 33.333%",
            backgroundPosition: "-1px -1px",
          }}
        />
      </div>

      <div className="flex items-center gap-3">
        <button type="button" onClick={() => zoomTo(zoom - 0.25)} aria-label="Zoom out" className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-canvas">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M5 12h14" />
          </svg>
        </button>
        <input
          type="range"
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          value={zoom}
          onChange={(e) => zoomTo(Number(e.target.value))}
          aria-label="Zoom"
          className="h-2 flex-1 cursor-pointer accent-[#203FBE]"
        />
        <button type="button" onClick={() => zoomTo(zoom + 0.25)} aria-label="Zoom in" className="flex size-9 shrink-0 items-center justify-center rounded-full text-ink-2 hover:bg-canvas">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M5 12h14M12 5v14" />
          </svg>
        </button>
      </div>
      <p className="-mt-2 text-center text-sm text-muted">Drag to position · pinch or slide to zoom</p>
    </div>
  );
}

/** Draws the framed part of the picture at the given output size and returns a JPEG. */
export async function renderCrop(img: HTMLImageElement, c: Crop, outW: number, shape: "circle" | "rect"): Promise<Blob> {
  // The circle guide sits 6% inside the frame, so a photo is cut from that inner square.
  const inset = shape === "circle" ? 0.06 : 0;
  const fx = c.vw * inset;
  const fy = c.vh * inset;
  const fw = c.vw * (1 - 2 * inset);
  const fh = c.vh * (1 - 2 * inset);
  const outH = Math.round(outW * (fh / fw));
  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.imageSmoothingQuality = "high";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(img, (fx - c.x) / c.scale, (fy - c.y) / c.scale, fw / c.scale, fh / c.scale, 0, 0, outW, outH);
  return new Promise<Blob>((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), "image/jpeg", 0.9));
}
