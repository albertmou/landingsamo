import { C, palabraInterior } from "@/lib/marca/rueda";

/** La palabra "deep". Toma el color del texto; el acento pinta las dos ruedas. */
export default function Logo({ acento = C.carreta }: { acento?: string }) {
  return (
    <svg
      viewBox="0 0 279 128"
      className="palabra"
      role="img"
      aria-label="Deep"
      dangerouslySetInnerHTML={{ __html: palabraInterior(acento) }}
    />
  );
}
