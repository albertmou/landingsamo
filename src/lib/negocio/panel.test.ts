import assert from "node:assert/strict";
import { test } from "node:test";
import { clientesConFicha } from "./agenda.ts";
import { mensajeConCupon, primerosPasos, revisarRespaldo, tareasDelDia } from "./panel.ts";

const hoy = "2027-02-10";
const clientes = clientesConFicha(
  [
    { id: "a", nombre: "Ana Mora", telefono: "88880001", cumple: "02-12", acepta: true, sellos_usados: 0, creado_en: "" },
    { id: "b", nombre: "Beto", telefono: "88880002", cumple: null, acepta: true, sellos_usados: 0, creado_en: "" },
    { id: "c", nombre: "Caro", telefono: "88880003", cumple: "02-11", acepta: false, sellos_usados: 0, creado_en: "" },
  ],
  [{ cliente_id: "b", ref: "v", fecha: "2026-12-01", monto: 1000, detalle: "" }, { cliente_id: "a", ref: "w", fecha: "2027-02-09", monto: 1000, detalle: "" }],
  hoy,
);

test("tareas del día: compras, recordatorios, cumpleaños y clientes dormidos", () => {
  const t = tareasDelDia({
    negocio: "Soda Ana", hoy, clientes, cupones: [],
    productos: [
      { clave: "arroz|kg", nombre: "Arroz", unidad: "kg", existencias: "2", minimo: "5", ultimo_costo: "900", proveedor: "El Valle" },
      { clave: "sal|kg", nombre: "Sal", unidad: "kg", existencias: 9, minimo: 1, ultimo_costo: null, proveedor: "El Valle" },
    ],
    citasManana: [{ id: "x", nombre: "Luis Mora", telefono: "87776666", hora: "09:00:00", servicio: "Corte" }],
  });
  assert.deepEqual(t.map((x) => x.id), ["compra-El Valle", "cita-x", "cumple-a", "volver-b"], "Caro no dio permiso: no sale");
  assert.equal(t[0].detalle, "8 kg de Arroz");
  assert.match(t[1].mensaje!, /^Hola Luis, .* mañana a las 9:00 a\. m\. ¿Nos/);
});

test("no repite cupones vigentes", () => {
  const t = tareasDelDia({ negocio: "Soda Ana", hoy, clientes, productos: [], citasManana: [], cupones: [{ cliente_id: "a", motivo: "Cumpleaños" }, { cliente_id: "b", motivo: "Volvé" }] });
  assert.equal(t.length, 0);
  assert.match(mensajeConCupon("cumple", "Ana Mora", "Soda Ana", { codigo: "CUMAB12", descuento: 15, vence: "2027-02-25" }), /^¡Feliz cumpleaños, Ana! .* CUMAB12\./);
});

test("primeros pasos según el tipo de negocio", () => {
  const base = { telefono: null, equipo: 1, articulos: 0, servicios: 1, horarios: 5, movimientos: 3, productos: 0 };
  assert.deepEqual(primerosPasos({ ...base, tipo: "salon" }).filter((p) => !p.hecho).map((p) => p.id), ["telefono", "inventario", "equipo"]);
  assert.equal(primerosPasos({ ...base, tipo: "soda" })[1].id, "catalogo");
});

test("revisar un archivo de respaldo", () => {
  assert.equal(revisarRespaldo("no es json").ok, false);
  assert.equal(revisarRespaldo('{"formato":"otro"}').ok, false);
  const r = revisarRespaldo(JSON.stringify({ formato: "deep-respaldo", version: 1, creado: "2027-02-10T15:00:00Z", negocio: { nombre: "Soda Ana" }, tablas: { productos: [{}, {}], citas: [{}] } }));
  assert.ok(r.ok && r.resumen.startsWith("Soda Ana · ") && r.resumen.endsWith("3 registros"));
});
