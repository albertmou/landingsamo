import { simboloInterior, type Simbolo as Nombre } from "@/lib/marca/simbolos";

/** Un símbolo de Costa Rica ilustrado. Es decorativo: lo que significa va escrito al lado. */
export default function Simbolo({ nombre, className = "" }: { nombre: Nombre; className?: string }) {
  return (
    <svg
      viewBox="0 0 320 200"
      preserveAspectRatio="xMidYMid slice"
      className={`simbolo ${className}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: simboloInterior(nombre) }}
    />
  );
}
