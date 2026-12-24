import assert from "node:assert/strict";
import { test } from "node:test";
import {
  destinoSeguro,
  enlaceInvitacion,
  enlaceWhatsapp,
  mensajeError,
  mensajeInvitacion,
  revisarCodigo,
  revisarCorreo,
  revisarInvitacion,
  revisarNegocio,
} from "./cuentas.ts";

test("crear negocio: limpia los datos válidos", () => {
  const r = revisarNegocio({ nombre: "  Soda   La Esquina ", tipo: "soda", telefono: "8888-1111" });
  assert.deepEqual(r, { ok: true, datos: { nombre: "Soda La Esquina", tipo: "soda", telefono: "88881111" } });
});

test("crear negocio: el teléfono es opcional", () => {
  const r = revisarNegocio({ nombre: "Pulpería Don Beto", tipo: "pulperia", telefono: "" });
  assert.equal(r.ok && r.datos.telefono, null);
});

test("crear negocio: explica cada campo que falta", () => {
  const r = revisarNegocio({ nombre: "A", tipo: "banco", telefono: "123" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(Object.keys(r.errores).sort(), ["nombre", "telefono", "tipo"]);
});

test("invitar: pide nombre y un rol válido", () => {
  assert.deepEqual(revisarInvitacion({ nombre: " Caro ", rol: "empleado" }), { ok: true, datos: { nombre: "Caro", rol: "empleado" } });
  const r = revisarInvitacion({ nombre: "", rol: "admin" });
  assert.equal(r.ok, false);
  if (!r.ok) assert.ok(r.errores.nombre && r.errores.rol);
});

test("correo y código", () => {
  assert.equal(revisarCorreo(" Ana@Ejemplo.CR "), "ana@ejemplo.cr");
  assert.equal(revisarCorreo("ana@ejemplo"), null);
  assert.equal(revisarCodigo("123 456"), "123456");
  assert.equal(revisarCodigo("12345"), null);
});

test("después de entrar solo se va a rutas internas", () => {
  assert.equal(destinoSeguro("/invitacion/abc"), "/invitacion/abc");
  assert.equal(destinoSeguro("https://otro-sitio.com"), "/app");
  assert.equal(destinoSeguro("//otro-sitio.com"), "/app");
  assert.equal(destinoSeguro("/\\otro-sitio.com"), "/app");
  assert.equal(destinoSeguro(undefined), "/app");
});

test("la invitación arma su enlace y su mensaje de WhatsApp", () => {
  const enlace = enlaceInvitacion("https://deep.cr/", "abc123");
  assert.equal(enlace, "https://deep.cr/invitacion/abc123");
  const texto = mensajeInvitacion({ nombre: "Caro", negocio: "Soda Ana", rol: "empleado", enlace });
  assert.match(texto, /^Hola, Caro\. Soda Ana te invita a su equipo en Deep\./);
  assert.ok(texto.endsWith(enlace));
  assert.equal(enlaceWhatsapp("hola", "8888-1111"), "https://wa.me/50688881111?text=hola");
  assert.equal(enlaceWhatsapp("hola mundo"), "https://wa.me/?text=hola%20mundo");
});

test("los errores de la base de datos se explican sin jerga", () => {
  assert.equal(mensajeError({ code: "P0001", message: "Llegaste al máximo de 3 negocios por cuenta" }), "Llegaste al máximo de 3 negocios por cuenta");
  assert.equal(mensajeError({ code: "42501", message: "new row violates row-level security policy" }), "No tenés permiso para hacer eso en este negocio.");
  assert.equal(mensajeError({ code: "XX000", message: "boom" }), "Algo salió mal. Intentá de nuevo en un momento.");
});
