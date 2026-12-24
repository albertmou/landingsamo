import assert from "node:assert/strict";
import { test } from "node:test";
import { clientesConFicha } from "./agenda.ts";
import { destinatarios, mensajePara, resultadosCampana, revisarCampana } from "./marketing.ts";

const hoy = "2027-03-10";
test("revisar una campaña", () => {
  const ok = revisarCampana({ nombre: " Vuelta a clases ", publico: "dormido", texto: "Hola {nombre}, {descuento} con {cupon}", descuento: "10", dias: "" }, hoy);
  assert.deepEqual(ok, { ok: true, datos: { nombre: "Vuelta a clases", publico: "dormido", texto: "Hola {nombre}, {descuento} con {cupon}", descuento: 10, dias: 15, enviar_en: hoy } });
  const mal = revisarCampana({ nombre: "", texto: "Hola {nombr}", enviar_en: "2027-03-01" }, hoy);
  assert.ok(!mal.ok && mal.errores.nombre && mal.errores.texto?.includes("{nombr}") && mal.errores.enviar_en);
  const sinDescuento = revisarCampana({ nombre: "X", texto: "Tu cupón {cupon}" }, hoy);
  assert.ok(!sinDescuento.ok && sinDescuento.errores.descuento);
});

test("solo a quienes aceptan, del grupo elegido", () => {
  const cs = clientesConFicha(
    [{ id: "a", nombre: "Ana", telefono: "88880001", cumple: null, acepta: true, sellos_usados: 0, creado_en: "" },
     { id: "b", nombre: "Beto", telefono: "88880002", cumple: null, acepta: false, sellos_usados: 0, creado_en: "" },
     { id: "c", nombre: "Caro", telefono: "88880003", cumple: null, acepta: true, sellos_usados: 0, creado_en: "" }],
    [{ cliente_id: "a", ref: "1", fecha: "2027-01-01", monto: 1, detalle: "" }, { cliente_id: "b", ref: "2", fecha: "2027-01-01", monto: 1, detalle: "" }, { cliente_id: "c", ref: "3", fecha: "2027-03-09", monto: 1, detalle: "" }],
    hoy);
  assert.deepEqual(destinatarios(cs, "dormido").map((c) => c.id), ["a"]);
  assert.deepEqual(destinatarios(cs, "todos").map((c) => c.id), ["a", "c"]);
  assert.equal(mensajePara({ nombre: "Ana Mora" }, "Hola {nombre}: {descuento} en {negocio} con {cupon}", "Soda", { codigo: "VUE2X4K", descuento: 10, vence: "2027-03-25" }), "Hola Ana: 10% en Soda con VUE2X4K");
});

test("resultados: volvieron en los 30 días siguientes", () => {
  const r = resultadosCampana(
    [{ cliente_id: "a", enviado_en: "2027-03-01" }, { cliente_id: "b", enviado_en: "2027-03-01" }, { cliente_id: "c", enviado_en: null }],
    [{ cliente_id: "a", fecha: "2027-03-05", monto: "4500.00" }, { cliente_id: "a", fecha: "2027-03-01", monto: 999 }, { cliente_id: "b", fecha: "2027-05-01", monto: 1 }],
  );
  assert.deepEqual(r, { enviados: 2, total: 3, volvieron: 1, ventas: 4500 });
});
