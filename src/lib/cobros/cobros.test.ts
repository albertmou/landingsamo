import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { describir } from "./membresia.ts";
import { enlaceTarjeta, firmaValida, traducirAviso } from "./pasarela.ts";

const s = { plan_id: "negocio", proximo_cobro: "2027-05-24", atrasada_desde: null, solo_lectura_desde: null, borrar_desde: null };

test("cómo se explica cada estado", () => {
  assert.match(describir("piloto", s, 29000, "2027-05-15", "2027-05-24").texto, /24 de mayo \(faltan 9 días\)\. Después, ₡29.000 al mes\.$/);
  assert.equal(describir("atrasada", { ...s, atrasada_desde: "2027-05-25" }, 29000, "2027-05-26", null).titulo, "Pago pendiente");
  assert.match(describir("atrasada", { ...s, atrasada_desde: "2027-05-25" }, 29000, "2027-05-26", null).texto, /antes del .*1 de junio/);
  assert.match(describir("solo_lectura", { ...s, solo_lectura_desde: "2027-06-02" }, 29000, "2027-06-03", null).texto, /se cancela el .*2 de julio/);
  assert.match(describir("cancelada", { ...s, borrar_desde: "2027-07-02" }, 29000, "2027-06-03", null).texto, /exportar tus datos hasta el .*2 de julio/);
});

test("aviso de la pasarela: firma y formato", () => {
  const cuerpo = JSON.stringify({ id: "evt_1", tipo: "pago.aprobado", referencia_negocio: "6f1c2b9e-4b8a-4f6e-9d3a-2c1b0a9f8e7d", monto: 29000, transaccion: "tx_9" });
  const firma = createHmac("sha256", "clave").update(cuerpo).digest("hex");
  assert.equal(firmaValida(cuerpo, firma, "clave"), true);
  assert.equal(firmaValida(cuerpo, "sha256=" + firma, "clave"), true);
  assert.equal(firmaValida(cuerpo, firma, "otra"), false);
  assert.deepEqual(traducirAviso(JSON.parse(cuerpo)), { evento: "evt_1", negocio: "6f1c2b9e-4b8a-4f6e-9d3a-2c1b0a9f8e7d", monto: 29000, referencia: "tx_9", aprobado: true });
  assert.equal(traducirAviso({ id: "x", tipo: "pago.aprobado", referencia_negocio: "no-es-un-id", monto: 1 }), null);
  assert.equal(traducirAviso({ id: "x", tipo: "otro", referencia_negocio: "6f1c2b9e-4b8a-4f6e-9d3a-2c1b0a9f8e7d", monto: 1 }), null);
});

test("enlace de pago con tarjeta", () => {
  assert.equal(enlaceTarjeta("abc", {}), null);
  assert.equal(enlaceTarjeta("abc", { PAGOS_ENLACE_TARJETA: "https://pagos.test/deep?plan=negocio" }), "https://pagos.test/deep?plan=negocio&referencia=abc");
});
