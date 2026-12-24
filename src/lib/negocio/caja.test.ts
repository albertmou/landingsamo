import assert from "node:assert/strict";
import { test } from "node:test";
import { csvCaja, filasACaja, hoyCR, lineasParaInventario, mesValido, rangoConAnterior, totales } from "./caja.ts";
import { EXAMPLE_INVOICE } from "../../app/demos/inventario/ejemplo.ts";

const filas = [
  { id: "1", tipo: "venta", concepto: "Almuerzos", monto: "85000.00", fecha: "2026-12-10", categoria: null },
  { id: "2", tipo: "gasto", concepto: "Alquiler", monto: 180000, fecha: "2026-12-01", categoria: "Alquiler" },
  { id: "3", tipo: "gasto", concepto: "Algo viejo", monto: 500, fecha: "2026-12-02", categoria: "categoría inventada" },
  { id: "4", tipo: "venta", concepto: "Noviembre", monto: 1000, fecha: "2026-11-30", categoria: null },
];

test("las filas de la base de datos se vuelven movimientos de los motores", () => {
  const e = filasACaja(filas);
  assert.equal(e[0].amount, 85000);
  assert.equal(e[0].category, undefined);
  assert.equal(e[1].category, "Alquiler");
  assert.equal(e[2].category, "Otros", "una categoría desconocida cuenta como Otros");
});

test("totales del mes", () => {
  assert.deepEqual(totales(filasACaja(filas), "2026-12"), { ventas: 85000, gastos: 180500, utilidad: -95500, margen: -112 });
});

test("fechas en hora de Costa Rica", () => {
  // 23 de diciembre a las 8 p. m. en Costa Rica ya es 24 en UTC.
  assert.equal(hoyCR(new Date("2026-12-24T02:00:00Z")), "2026-12-23");
  assert.equal(mesValido("2026-13", new Date("2026-12-24T02:00:00Z")), "2026-12");
  assert.equal(mesValido("2027-01"), "2027-01");
  assert.deepEqual(rangoConAnterior("2027-01"), { desde: "2026-12-01", hasta: "2027-02-01" });
  assert.deepEqual(rangoConAnterior("2026-03"), { desde: "2026-02-01", hasta: "2026-04-01" });
});

test("CSV del mes, en orden y con comillas escapadas", () => {
  const csv = csvCaja(filasACaja([...filas, { id: "5", tipo: "venta", concepto: 'Café "especial"', monto: 1500, fecha: "2026-12-05", categoria: null }]), "2026-12");
  const lineas = csv.slice(1).split("\r\n");
  assert.equal(csv[0], "\uFEFF");
  assert.equal(lineas[0], "fecha,tipo,categoria,concepto,monto");
  assert.equal(lineas[1], '2026-12-01,gasto,"Alquiler","Alquiler",180000');
  assert.ok(lineas.includes('2026-12-05,venta,"","Café ""especial""",1500'));
  assert.equal(lineas.length, 5, "noviembre no entra");
});

test("una factura revisada se convierte en líneas de inventario", () => {
  const l = lineasParaInventario(EXAMPLE_INVOICE);
  assert.equal(l.length, 7);
  assert.deepEqual(l[0], { clave: "pan hamburguesa x 8|paquete", nombre: "Pan hamburguesa x 8", unidad: "paquete", cantidad: 6, costo: 1950 });
  const sinPrecio = lineasParaInventario({ ...EXAMPLE_INVOICE, lineas: [
    { descripcion: "TOMATE", cantidad: 2, unidad: "kilos", precio_unitario: null, total: 3000 },
    { descripcion: "Servilletas", cantidad: null, unidad: null, precio_unitario: null, total: 1500 },
  ] });
  assert.deepEqual(sinPrecio, [{ clave: "tomate|kg", nombre: "TOMATE", unidad: "kg", cantidad: 2, costo: 1500 }]);
});

test("anotar en la caja: valida y limpia", async () => {
  const { revisarMovimiento } = await import("./caja.ts");
  assert.deepEqual(revisarMovimiento({ tipo: "venta", concepto: " Almuerzos  del día ", monto: "12 500", fecha: "2026-12-23", categoria: "Alquiler" }), {
    ok: true,
    datos: { tipo: "venta", concepto: "Almuerzos del día", monto: 12500, fecha: "2026-12-23", categoria: null },
  });
  const r = revisarMovimiento({ tipo: "gasto", concepto: "", monto: "0", fecha: "ayer", categoria: "Viajes" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(Object.keys(r.errores).sort(), ["categoria", "concepto", "fecha", "monto"]);
  assert.equal(revisarMovimiento({ tipo: "gasto", concepto: "Gas", monto: "9500,50", fecha: "2026-12-23", categoria: "Servicios (luz, agua, gas, internet)" }).ok, true);
});
