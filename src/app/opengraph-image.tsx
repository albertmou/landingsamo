import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { siteDescription } from "./site";

export const alt = "Deep: diseño, desarrollo y estrategia para emprendedores";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Mismas fuentes que el sitio (tomadas de DeepBug), embebidas en la imagen.
const font = (file: string) => readFile(join(process.cwd(), "src/app/og", file));

export default async function OpengraphImage() {
  const [fraunces, grotesk] = await Promise.all([
    font("Fraunces-Light.ttf"),
    font("SpaceGrotesk-Regular.ttf"),
  ]);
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
          background: "#0a0a0b",
          color: "#f4f2ee",
          fontFamily: "Space Grotesk",
        }}
      >
        <div style={{ fontSize: 26, color: "#7fb0cf", letterSpacing: 8 }}>DISEÑO · DESARROLLO · ESTRATEGIA</div>
        <div style={{ display: "flex", fontSize: 160, fontFamily: "Fraunces", fontWeight: 300, lineHeight: 1.1, letterSpacing: -4 }}>
          Deep<span style={{ color: "#7fb0cf" }}>.</span>
        </div>
        <div style={{ fontSize: 36, color: "#9a9a9f", marginTop: 24, maxWidth: 900 }}>
          {siteDescription}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Fraunces", data: fraunces, weight: 300, style: "normal" },
        { name: "Space Grotesk", data: grotesk, weight: 400, style: "normal" },
      ],
    },
  );
}
