import { ImageResponse } from "next/og";
import { siteDescription } from "./site";

export const alt = "Tkyo: diseño, desarrollo y estrategia para emprendedores";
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
          justifyContent: "center",
          padding: "80px",
          background: "#0b0b0f",
          color: "#f4f4f5",
        }}
      >
        <div style={{ fontSize: 32, color: "#ff4d6d" }}>$ ./bienvenidos</div>
        <div style={{ display: "flex", fontSize: 160, fontWeight: 700, lineHeight: 1.1 }}>
          Tkyo<span style={{ color: "#ff4d6d" }}>.</span>
        </div>
        <div style={{ fontSize: 36, color: "#a1a1aa", marginTop: 24, maxWidth: 900 }}>
          {siteDescription}
        </div>
      </div>
    ),
    size,
  );
}
