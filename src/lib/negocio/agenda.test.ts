import assert from "node:assert/strict";
import { test } from "node:test";
import {
  clientesConFicha, diasConEspacio, duracion, horarioDesdeFilas, horarioDesdeFormulario, libres, mensajeRecordatorio, revisarCliente, revisarServicio,
} from "./agenda.ts";

const horario = horarioDesdeFilas([
  { dia: 1, abre: "14:00:00", cierra: "18:00:00" },
  { dia: 1, abre: "09:00:00", cierra: "12:00:00" },
]);

test("horario desde la base de datos: tramos ordenados por día", () => {
  assert.deepEqual(horario, { 1: [["09:00", "12:00"], ["14:00", "18:00"]] });
});

test("espacios libres respetan lo ocupado, el cierre y la hora actual", () => {
  // 2027-02-01 es lunes
  const ahora = { fecha: "2027-02-01", hora: "09:10" };
  const ocupado = [{ fecha: "2027-02-01", hora: "10:00:00", minutos: 60 }];
  assert.deepEqual(libres(ocupado, horario, 60, "2027-02-01", ahora), ["11:00", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00"]);
  assert.deepEqual(diasConEspacio(ocupado, horario, 60, ahora, 8), ["2027-02-01", "2027-02-08"], "solo los lunes abre");
});

test("horario desde el formulario", () => {
  const r = horarioDesdeFormulario({ "abierto-1": "si", "abre-1": "08:00", "cierra-1": "12:00", "abre2-1": "13:00", "cierra2-1": "17:00", "abierto-6": "si", "abre-6": "08:00", "cierra-6": "12:00" });
  assert.equal(r.ok, true);
  if (r.ok) assert.deepEqual(r.filas.map((f) => `${f.dia} ${f.abre}-${f.cierra}`), ["1 08:00-12:00", "1 13:00-17:00", "6 08:00-12:00"]);
  const mal = horarioDesdeFormulario({ "abierto-2": "si", "abre-2": "12:00", "cierra-2": "08:00" });
  assert.equal(mal.ok, false);
  const cruce = horarioDesdeFormulario({ "abierto-3": "si", "abre-3": "08:00", "cierra-3": "12:00", "abre2-3": "11:00", "cierra2-3": "15:00" });
  assert.equal(cruce.ok, false);
});

test("servicio, cliente y textos", () => {
  assert.deepEqual(revisarServicio({ nombre: " Corte ", minutos: "30", precio: "6 000" }), { ok: true, datos: { nombre: "Corte", minutos: 30, precio: 6000 } });
  assert.equal(revisarServicio({ nombre: "", minutos: "3", precio: "" }).ok, false);
  assert.deepEqual(revisarCliente({ nombre: "Luis", telefono: "+506 8777-6666", cumple: "1990-03-14" }), { ok: true, datos: { nombre: "Luis", telefono: "87776666", cumple: "03-14" } });
  assert.equal(revisarCliente({ nombre: "Luis", telefono: "123" }).ok, false);
  assert.equal(duracion(90), "1 h 30 min");
  assert.match(mensajeRecordatorio({ nombre: "Luis Mora", fecha: "2027-02-02", hora: "09:00:00", servicio: "Corte" }, "Barbería Ana", "2027-02-01"), /^Hola Luis, .* mañana a las 9:00 a\. m\. ¿Nos confirmás/);
});

test("clientes con su ficha", () => {
  const [c] = clientesConFicha(
    [{ id: "1", nombre: "Luis", telefono: "87776666", cumple: null, acepta: true, sellos_usados: 0, creado_en: "" }],
    [1, 8, 15].map((d) => ({ cliente_id: "1", ref: `r${d}`, fecha: `2027-01-${String(d).padStart(2, "0")}`, monto: "5000.00", detalle: "" })),
    "2027-01-20",
  );
  assert.equal(c.ficha.segmento, "frecuente");
  assert.equal(c.ficha.gastado, 15000);
  assert.equal(c.ficha.sellos, 3);
});
