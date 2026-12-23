import { ruedaInterior } from "@/lib/marca/rueda";

/** Rueda de un nombre, en SVG. Es decorativa: el nombre siempre va escrito cerca. */
export default function Rueda({ nombre, className }: { nombre: string; className?: string }) {
  return (
    <svg
      viewBox="-102 -102 204 204"
      className={className}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ruedaInterior(nombre) }}
    />
  );
}
