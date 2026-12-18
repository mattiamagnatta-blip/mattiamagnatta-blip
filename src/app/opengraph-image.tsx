import { ImageResponse } from "next/og";
import { site } from "@/content";

export const alt = `${site.name}: ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 80,
          background: "#08080a",
          backgroundImage:
            "radial-gradient(circle at 85% 10%, rgba(255,106,61,0.35), transparent 45%)",
          color: "#f4f4f2",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: 72,
              height: 72,
              borderRadius: 18,
              border: "2px solid rgba(255,106,61,0.6)",
              color: "#ff6a3d",
              fontSize: 34,
              fontWeight: 800,
            }}
          >
            {site.initials}
          </div>
          <div style={{ fontSize: 26, color: "#9d9da6" }}>
            {`${site.school} · ${site.classOf}`}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 104, fontWeight: 800, letterSpacing: -4, lineHeight: 1 }}>
            {site.name}
          </div>
          <div style={{ fontSize: 40, color: "#c9c9cf", maxWidth: 960, lineHeight: 1.25 }}>
            {site.tagline}
          </div>
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 24, color: "#ff6a3d" }}>
          AI · Entrepreneurship · Policy · Education
        </div>
      </div>
    ),
    size,
  );
}
