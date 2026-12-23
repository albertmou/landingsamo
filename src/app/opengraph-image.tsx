import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { C, palabraInterior, ruedaInterior } from "@/lib/marca/rueda";

export const alt = "Deep: que tu negocio ruede sin enredos";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const font = (file: string) => readFile(join(process.cwd(), "src/app/og", file));
const svg = (viewBox: string, interior: string) =>
  `data:image/svg+xml;base64,${Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${interior}</svg>`,
  ).toString("base64")}`;

export default async function OpengraphImage() {
  const [gabarito, atkinson] = await Promise.all([font("Gabarito-ExtraBold.ttf"), font("Atkinson-Regular.ttf")]);
  const rueda = svg("-102 -102 204 204", ruedaInterior("Deep"));
  const palabra = svg("0 0 279 128", palabraInterior(C.carreta).replaceAll("currentColor", C.petroleo));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: C.celeste,
          color: C.petroleo,
          fontFamily: "Atkinson",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={rueda} width={680} height={680} alt="" style={{ position: "absolute", right: -130, top: -25 }} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={palabra} width={235} height={108} alt="" />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 84, fontFamily: "Gabarito", lineHeight: 1.02, letterSpacing: -2, maxWidth: 560 }}>
            Que tu negocio ruede sin enredos
          </div>
          <div style={{ fontSize: 31, marginTop: 24, maxWidth: 520, lineHeight: 1.35 }}>
            Pedidos por WhatsApp, caja e inventario desde tu celular.
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Gabarito", data: gabarito, weight: 800, style: "normal" },
        { name: "Atkinson", data: atkinson, weight: 400, style: "normal" },
      ],
    },
  );
}
