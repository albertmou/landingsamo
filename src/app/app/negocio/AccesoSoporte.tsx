import { darAccesoSoporte, quitarAccesoSoporte } from "../panel-acciones";

export default function AccesoSoporte({ hasta }: { hasta: string | null }) {
  const vigente = hasta && new Date(hasta) > new Date();
  const fecha = vigente ? new Date(hasta).toLocaleString("es-CR", { timeZone: "America/Costa_Rica", dateStyle: "long", timeStyle: "short" }) : "";
  return vigente ? (
    <>
      <p className="app-aviso">Soporte de Deep puede ver tus datos (sin cambiar nada) hasta el {fecha}.</p>
      <form action={quitarAccesoSoporte}><button type="submit" className="btn btn-sm">Quitar el acceso ahora</button></form>
    </>
  ) : (
    <form action={darAccesoSoporte}>
      <p className="app-dato">Si necesitás ayuda con tus datos, podés dejar que soporte de Deep los vea por 48 horas. Solo mira, no cambia nada, y queda registrado.</p>
      <button type="submit" className="btn btn-sm">Dar acceso a soporte por 48 horas</button>
    </form>
  );
}
