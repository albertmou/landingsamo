import assert from "node:assert/strict";
import { test } from "node:test";
import { colones } from "../motores/fechas.ts";
import { enlaceCatalogo, lineasDelCarrito, mensajeDelPedido, porCategoria, recetaDesdeFormulario, revisarArticulo, totalCarrito } from "./catalogo.ts";

test("artículo: valida y limpia", () => {
  assert.deepEqual(revisarArticulo({ nombre: " Casado  con pollo ", precio: "3 500", categoria: " Almuerzos ", descripcion: "" }), {
    ok: true,
    datos: { nombre: "Casado con pollo", precio: 3500, categoria: "Almuerzos", descripcion: null },
  });
  const r = revisarArticulo({ nombre: "", precio: "", categoria: "x".repeat(41) });
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(Object.keys(r.errores).sort(), ["categoria", "nombre", "precio"]);
  assert.equal(revisarArticulo({ nombre: "Agua", precio: "0" }).ok, true, "un precio de cero se permite (cortesía)");
});

test("receta desde el formulario: suma repetidos e ignora lo inválido", () => {
  const r = recetaDesdeFormulario(["pan|unid", "carne|kg", "", "pan|unid", "inventado|kg"], ["1", "0,15", "3", "1", "2"], ["pan|unid", "carne|kg"]);
  assert.deepEqual(r, [{ producto: "pan|unid", cantidad: 2 }, { producto: "carne|kg", cantidad: 0.15 }]);
});

test("catálogo agrupado y carrito", () => {
  const cat = [
    { id: "a", nombre: "Hamburguesa", descripcion: null, categoria: "Comidas", precio: 4000 },
    { id: "b", nombre: "Refresco", descripcion: null, categoria: "Bebidas", precio: 1200 },
    { id: "c", nombre: "Galleta", descripcion: null, categoria: null, precio: 500 },
  ];
  assert.deepEqual(porCategoria(cat).map(([c, xs]) => [c, xs.length]), [["Comidas", 1], ["Bebidas", 1], ["Productos", 1]]);
  assert.equal(totalCarrito(cat, { a: 2, b: 1 }), 9200);
  assert.deepEqual(lineasDelCarrito({ a: 2, b: 0, c: 80 }), [{ articulo_id: "a", cantidad: 2 }, { articulo_id: "c", cantidad: 50 }]);
});

test("mensaje de WhatsApp y enlace del catálogo", () => {
  const m = mensajeDelPedido({ negocio: "Soda Ana", lineas: [{ articuloId: "a", nombre: "Hamburguesa", cantidad: 2, precio: 4000 }], total: 8000, nombre: "Luis", notas: "" });
  assert.equal(m.split("\n")[1], `- 2 x Hamburguesa (${colones(8000)})`);
  assert.ok(!m.includes("Notas"));
  assert.equal(enlaceCatalogo("https://deep.cr/", "soda-ana-1a2b3"), "https://deep.cr/n/soda-ana-1a2b3");
});
