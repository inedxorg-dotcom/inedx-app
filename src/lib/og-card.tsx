import { ImageResponse } from "next/og";

/** The 1200 × 630 card shown when an InEdX link is shared on WhatsApp, LinkedIn, X and others. */
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_ALT = "InEdX: verified industry experts for universities, colleges and educational institutions";

export function ogCard() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          color: "white",
          background: "radial-gradient(70% 90% at 100% 0%, #203fbe 0%, transparent 60%), radial-gradient(60% 80% at 0% 100%, rgba(19,163,138,0.55) 0%, transparent 70%)",
          backgroundColor: "#0b1f66",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 64, height: 64, borderRadius: 18, background: "white", color: "#203fbe", fontSize: 34, fontWeight: 800 }}>iX</div>
          <div style={{ fontSize: 40, fontWeight: 800, letterSpacing: -1 }}>InEdX</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.04, letterSpacing: -2 }}>Industry experts,</div>
          <div style={{ fontSize: 76, fontWeight: 800, lineHeight: 1.04, letterSpacing: -2, color: "#5eead4", marginTop: -20 }}>in every classroom.</div>
          <div style={{ fontSize: 30, color: "rgba(255,255,255,0.8)", maxWidth: 900, lineHeight: 1.35 }}>
            Verified industry professionals for guest lectures, workshops, FDPs and mentoring at India&apos;s universities, colleges and institutions.
          </div>
        </div>
        <div style={{ display: "flex", gap: 14, fontSize: 24, fontWeight: 600 }}>
          {["Verified both ways", "0% commission", "inedx.org"].map((t) => (
            <div key={t} style={{ display: "flex", padding: "10px 22px", borderRadius: 999, background: "rgba(255,255,255,0.12)", border: "1px solid rgba(255,255,255,0.25)" }}>
              {t}
            </div>
          ))}
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
