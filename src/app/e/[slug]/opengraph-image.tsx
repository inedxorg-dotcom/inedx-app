import { ImageResponse } from "next/og";
import { loadPublicExpert } from "@/components/expert/public-profile";
import { displayName } from "@/lib/names";

/* The preview card WhatsApp, LinkedIn and others show when a profile link is shared. */

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "InEdX expert profile";

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const e = await loadPublicExpert(slug.toLowerCase());
  const name = (e && displayName(e.full_name)) || "InEdX expert";
  const headline = e?.headline || [e?.current_title, e?.current_company].filter(Boolean).join(" at ") || "Industry expert";
  const topics = (e?.teaching_topics.length ? e.teaching_topics : (e?.skills ?? [])).slice(0, 3);
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const place = [e?.city, e?.years_experience ? `${e.years_experience}+ years experience` : null].filter(Boolean).join("  ·  ");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "linear-gradient(135deg, #0b1f66 0%, #142a8c 60%, #203fbe 100%)",
          padding: "64px 72px",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 30, fontWeight: 700, letterSpacing: -0.5 }}>
          <span style={{ color: "#ffffff" }}>InEd</span>
          <span style={{ color: "#13a38a" }}>X</span>
          <span style={{ marginLeft: 18, fontSize: 22, fontWeight: 500, color: "rgba(255,255,255,0.7)" }}>Industry expert</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", marginTop: 56, gap: 44 }}>
          {e?.avatar_url ? (
            <img src={e.avatar_url} width={220} height={220} alt="" style={{ borderRadius: 220, border: "8px solid rgba(255,255,255,0.9)", objectFit: "cover" }} />
          ) : (
            <div style={{ width: 220, height: 220, borderRadius: 220, background: "#13a38a", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 84, fontWeight: 700 }}>
              {initials}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 66, fontWeight: 800, letterSpacing: -1.5, lineHeight: 1.05 }}>
              {name}
              {e?.is_verified && (
                <svg width="52" height="52" viewBox="0 0 24 24">
                  <path fill="#4d8bff" d="M12 1.5l2.6 1.9 3.2-.1 1 3 2.7 1.8-1 3.1 1 3.1-2.7 1.8-1 3-3.2-.1L12 22.5l-2.6-1.9-3.2.1-1-3-2.7-1.8 1-3.1-1-3.1 2.7-1.8 1-3 3.2.1z" />
                  <path d="M7.5 12.3l3 3 6-6.3" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </div>
            <div style={{ marginTop: 18, fontSize: 32, lineHeight: 1.3, color: "rgba(255,255,255,0.88)", display: "flex" }}>
              {headline.length > 90 ? headline.slice(0, 88) + "…" : headline}
            </div>
            {place && <div style={{ marginTop: 14, fontSize: 24, color: "rgba(255,255,255,0.65)", display: "flex" }}>{place}</div>}
          </div>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, marginTop: "auto" }}>
          {topics.map((t) => (
            <div key={t} style={{ display: "flex", padding: "12px 24px", borderRadius: 999, background: "rgba(19,163,138,0.22)", color: "#9ef0de", fontSize: 24, fontWeight: 600 }}>
              {t.length > 40 ? t.slice(0, 38) + "…" : t}
            </div>
          ))}
        </div>
      </div>
    ),
    size,
  );
}
