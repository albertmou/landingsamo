import assert from "node:assert/strict";
import { test } from "node:test";
import { analyze, estimateClose, type Entry } from "../../app/demos/caja/insights.ts";
import { cambiarEstado, espaciosLibres, porRecordar, reprogramar, reservar, type Cita, type Horario } from "./citas.ts";
import { canjearPremio, cumpleaneros, darCupon, ficha, normalizarTelefono, registrarVisita, usarCupon, type Cliente } from "./clientes.ts";
import { ordenesDeCompra } from "./compras.ts";
import { diasEntre, sumarDias } from "./fechas.ts";
import { audiencia, marcarEnviado, prepararCampana, resultados } from "./marketing.ts";
import { atenderCita, cancelarPedido, cierreDelDia, hacerTarea, recibirPedido, tareasDelDia, venderA, type Negocio } from "./negocio.ts";
import { crearPedido, mensajePedido } from "./pedidos.ts";

const HOY = "2026-12-23"; // miércoles
const AHORA = { fecha: HOY, hora: "10:10" };
const cliente = (telefono: string, dias: number[], extra: Partial<Cliente> = {}): Cliente => ({
  id: `c-${telefono}`, nombre: "Ana Mora", telefono, acepta: true, sellosUsados: 0, cupones: [],
  visitas: dias.map((d, i) => ({ ref: `${telefono}-${i}`, fecha: sumarDias(HOY, -d), monto: 1000, detalle: "" })), ...extra,
});
const catalogo = [{ id: "a", name: "Casado", price: 3500 }, { id: "b", name: "Fresco", price: 1000 }];
const horario: Horario = { 3: [["09:00", "12:00"], ["13:00", "15:00"]], 4: [["09:00", "12:00"]] };
const corte = { id: "corte", nombre: "Corte", minutos: 60, precio: 6000 };
const negocio = (extra: Partial<Negocio> = {}): Negocio => ({
  nombre: "Prueba", caja: [], minimos: { pan: 5 }, recetas: { a: [{ producto: "pan", cantidad: 2 }] }, pedidos: [], servicios: [corte],
  productos: [{ key: "pan", nombre: "Pan", unidad: "unid", existencias: 8, ultimoCosto: 100, proveedor: "El Valle", actualizado: HOY }],
  horario, citas: [], clientes: [], campanas: [], publicaciones: [], sucesos: [], ...extra,
});
const pedido = (carrito: Record<string, number>, telefono = "00000001") =>
  crearPedido(catalogo, carrito, { id: "1", nombre: "Ana", telefono, notas: "" }, AHORA);

test("fechas: cruza meses y años", () => {
  assert.equal(sumarDias("2026-12-31", 1), "2027-01-01");
  assert.equal(diasEntre("2026-12-30", "2027-01-02"), 3);
});

test("pedido: el total sale del catálogo e ignora lo que no existe", () => {
  const p = pedido({ a: 2, b: 1, falso: 9 });
  assert.equal(p.total, 8000);
  assert.match(mensajePedido(p, "Prueba"), /2 x Casado/);
  assert.throws(() => pedido({ a: 0 }));
  assert.throws(() => pedido({ a: -1 }));
  assert.throws(() => pedido({ a: 1.5 }));
});

test("pedido: anota venta, inventario, visita y aviso; no entra dos veces", () => {
  const n = recibirPedido(negocio(), pedido({ a: 2 }));
  assert.equal(n.caja[0].amount, 7000);
  assert.equal(n.productos[0].existencias, 4);
  assert.equal(n.clientes[0].visitas.length, 1);
  assert.ok(n.sucesos[0].pasos.some((x) => x.includes("queda poco de Pan")));
  assert.equal(recibirPedido(n, n.pedidos[0]), n);
});

test("pedido cancelado: deja todo como estaba y no se cancela dos veces", () => {
  const n = cancelarPedido(recibirPedido(negocio(), pedido({ a: 2 })), "1", AHORA);
  assert.equal(n.caja.length, 0);
  assert.equal(n.productos[0].existencias, 8);
  assert.equal(n.clientes[0].visitas.length, 0);
  assert.equal(cancelarPedido(n, "1", AHORA), n);
});

test("pedido sin teléfono: se vende igual y no crea cliente", () => {
  assert.equal(recibirPedido(negocio(), pedido({ b: 1 }, "")).clientes.length, 0);
});

test("compras: una orden por proveedor, hasta el doble del mínimo", () => {
  const n = negocio();
  assert.equal(ordenesDeCompra(n.productos, { pan: 5 }, "X").length, 0);
  const [o] = ordenesDeCompra([{ ...n.productos[0], existencias: 3.5 }], { pan: 5 }, "X");
  assert.equal(o.lineas[0].cantidad, 7);
  assert.equal(o.estimado, 700);
});

test("citas: respeta horario, almuerzo, hora actual y choques", () => {
  assert.deepEqual(espaciosLibres([], horario, 60, HOY, AHORA), ["10:30", "11:00", "13:00", "13:30", "14:00"]);
  const datos = { id: "x", nombre: "Ana", telefono: "00000001", fecha: "2026-12-24", hora: "10:00" };
  const citas = reservar([], horario, corte, datos, AHORA);
  assert.deepEqual(espaciosLibres(citas, horario, 60, "2026-12-24", AHORA), ["09:00", "11:00"]);
  assert.throws(() => reservar(citas, horario, corte, { ...datos, id: "y", hora: "10:30" }, AHORA));
  assert.deepEqual(espaciosLibres([], horario, 60, "2026-12-25", AHORA), []); // cerrado
  assert.deepEqual(espaciosLibres([], horario, 60, "2026-12-16", AHORA), []); // pasado
});

test("citas: cancelar libera el espacio; mover pide confirmar otra vez", () => {
  const datos = { id: "x", nombre: "Ana", telefono: "00000001", fecha: "2026-12-24", hora: "10:00" };
  let citas: Cita[] = reservar([], horario, corte, datos, AHORA);
  assert.equal(porRecordar(citas, HOY).length, 1);
  citas = cambiarEstado(citas, "x", "confirmada");
  citas = reprogramar(citas, horario, "x", "2026-12-24", "10:30", AHORA); // se traslapa consigo misma: vale
  assert.equal(citas[0].estado, "pendiente");
  citas = cambiarEstado(citas, "x", "cancelada");
  assert.ok(espaciosLibres(citas, horario, 60, "2026-12-24", AHORA).includes("10:30"));
  assert.throws(() => cambiarEstado(citas, "x", "cumplida"));
});

test("cita atendida: entra a la caja y al historial una sola vez", () => {
  const citas = reservar([], horario, corte, { id: "x", nombre: "Ana", telefono: "00000001", fecha: HOY, hora: "11:00" }, AHORA);
  const n = atenderCita(negocio({ citas }), "x", AHORA);
  assert.equal(n.caja[0].amount, 6000);
  assert.equal(n.clientes[0].visitas.length, 1);
  assert.throws(() => atenderCita(n, "x", AHORA));
});

test("clientes: teléfono y segmentos", () => {
  assert.equal(normalizarTelefono("+506 8888-0000"), "88880000");
  assert.equal(normalizarTelefono("5068-8888"), "50688888");
  assert.equal(normalizarTelefono("123"), null);
  assert.equal(ficha(cliente("1", [2]), HOY).segmento, "nuevo");
  assert.equal(ficha(cliente("1", [2, 9, 16]), HOY).segmento, "frecuente");
  assert.equal(ficha(cliente("1", [20, 23, 26]), HOY).segmento, "alejandose");
  assert.equal(ficha(cliente("1", [30, 40, 50]), HOY).segmento, "alejandose");
  assert.equal(ficha(cliente("1", [31, 40, 50]), HOY).segmento, "dormido");
});

test("clientes: la misma persona no se duplica por escribir distinto el número", () => {
  const v = { ref: "r1", fecha: HOY, monto: 1, detalle: "" };
  let c = registrarVisita([], { nombre: "Ana", telefono: "0000-0001" }, v);
  c = registrarVisita(c, { nombre: "Ana", telefono: "506 00000001" }, { ...v, ref: "r2" });
  assert.equal(c.length, 1);
  assert.equal(c[0].visitas.length, 2);
  assert.equal(c[0].acepta, false); // sin permiso explícito no hay promociones
});

test("clientes: sellos y cupones", () => {
  const c = cliente("00000123", [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(ficha(c, HOY).premio, true);
  assert.equal(ficha(canjearPremio(c), HOY).sellos, 1);
  assert.throws(() => canjearPremio(canjearPremio(c)));
  const { cliente: d, cupon } = darCupon(c, { motivo: "Promo", descuento: 10, dias: 5 }, HOY);
  assert.equal(darCupon(d, { motivo: "Promo", descuento: 10, dias: 5 }, HOY).cliente, d);
  assert.throws(() => usarCupon(d, cupon.codigo, "2026-12-29"));
  assert.throws(() => usarCupon(usarCupon(d, cupon.codigo, HOY), cupon.codigo, HOY));
});

test("clientes: cumpleaños que cruzan el año", () => {
  const c = [cliente("1", [], { cumple: "01-02" }), cliente("2", [], { cumple: "03-10" })];
  assert.equal(cumpleaneros(c, "2026-12-30")[0].fecha, "2027-01-02");
  assert.equal(cumpleaneros(c, "2026-12-30").length, 1);
});

test("marketing: solo a quien dio permiso, con cupón propio y resultados", () => {
  const lista = [cliente("00000001", [40]), cliente("00000002", [45], { acepta: false }), cliente("00000003", [1])];
  assert.equal(audiencia(lista, "dormido", HOY).length, 1);
  const datos = { id: "k", nombre: "Regreso", publico: "dormido" as const, texto: "Hola {nombre}: {cupon}, {descuento}", descuento: 20 };
  const r = prepararCampana(lista, datos, "Prueba", HOY);
  assert.match(r.campana.envios[0].mensaje, /^Hola Ana: REG0011, 20%$/);
  assert.equal(r.clientes[0].cupones.length, 1);
  assert.throws(() => prepararCampana(lista, { ...datos, texto: "Hola {nombr}" }, "P", HOY));
  assert.throws(() => prepararCampana(lista, { ...datos, descuento: undefined }, "P", HOY));
  const enviada = marcarEnviado(r.campana, "c-00000001", HOY);
  assert.equal(resultados(enviada, r.clientes).volvieron, 0);
  const volvio = registrarVisita(r.clientes, { nombre: "Ana", telefono: "00000001" }, { ref: "z", fecha: sumarDias(HOY, 3), monto: 5000, detalle: "" });
  assert.deepEqual(resultados(enviada, volvio), { enviados: 1, volvieron: 1, ventas: 5000 });
});

test("tareas: salen con mensaje y no se repiten al hacerlas", () => {
  const n = negocio({
    clientes: [cliente("00000001", [40]), cliente("00000002", [1], { cumple: "12-24" }), cliente("00000003", [60], { acepta: false })],
    citas: reservar([], horario, corte, { id: "x", nombre: "Luis Rojas", telefono: "00000004", fecha: "2026-12-24", hora: "09:00" }, AHORA),
    publicaciones: [{ id: "p", fecha: HOY, red: "Instagram", texto: "Promo", hecha: false }],
  });
  const tareas = tareasDelDia(n, HOY);
  assert.deepEqual(tareas.map((t) => t.tipo).sort(), ["cita", "cliente", "cumple", "publicacion"]);
  assert.equal(tareasDelDia(tareas.reduce((x, t) => hacerTarea(x, t, HOY), n), HOY).length, 0);
});

test("venta con cupón: descuenta, lo gasta y no cobra si el cupón falla", () => {
  const { cliente: c, cupon } = darCupon(cliente("00000001", [1]), { motivo: "¡Año nuevo!", descuento: 10, dias: 5 }, HOY);
  assert.equal(cupon.codigo, "ANO0011");
  const n = venderA(negocio({ clientes: [c] }), c.id, { id: "1", monto: 5000, detalle: "", codigo: "ano0011" }, AHORA);
  assert.equal(n.caja[0].amount, 4500);
  assert.equal(n.clientes[0].visitas.length, 2);
  assert.throws(() => venderA(n, c.id, { id: "2", monto: 5000, detalle: "", codigo: "ANO0011" }, AHORA));
  assert.throws(() => venderA(n, c.id, { id: "3", monto: 0, detalle: "" }, AHORA));
});

test("cierre: suma solo lo de hoy", () => {
  const n = recibirPedido(negocio({ caja: [{ id: "g", type: "gasto", concept: "Gas", amount: 2000, date: HOY }, { id: "v", type: "venta", concept: "Ayer", amount: 9999, date: "2026-12-22" }] }), pedido({ a: 2 }));
  const c = cierreDelDia(n, HOY);
  assert.deepEqual([c.ventas, c.gastos, c.queda, c.pedidos], [7000, 2000, 5000, 1]);
});

test("caja: a inicio de mes no alarma por el alquiler ya pagado", () => {
  const lista: Entry[] = [
    { id: "1", type: "gasto", concept: "Alquiler", amount: 300000, date: "2026-12-02", category: "Alquiler" },
    { id: "2", type: "venta", concept: "Ventas", amount: 100000, date: "2026-12-02" },
  ];
  assert.ok(analyze(lista, "2026-12", "2026-12-03").every((i) => i.tone !== "alert"));
  assert.equal(estimateClose(lista, "2026-12", "2026-12-03"), null);
  assert.ok(analyze(lista, "2026-12", "2026-12-31").some((i) => i.id === "loss"));
});
