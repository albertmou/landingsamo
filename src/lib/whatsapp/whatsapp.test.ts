import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { avanza, configWhatsapp, cuerpoPlantilla, enviarPlantilla, estadosDelAviso, firmaValida } from "./whatsapp.ts";

const m = { id: "1", telefono: "87776666", plantilla: "recordatorio_cita", parametros: ["Luis", "Corte", "Barbería Ana", "mañana", "9:00 a. m."], texto: "" };
const config = configWhatsapp({ WHATSAPP_TOKEN: "t", WHATSAPP_PHONE_NUMBER_ID: "123", WHATSAPP_API_URL: "http://meta.test/" })!;

test("sin token no hay WhatsApp automático", () => {
  assert.equal(configWhatsapp({}), null);
  assert.equal(config.base, "http://meta.test");
});

test("plantilla con parámetros en orden y número con el 506", () => {
  const c = cuerpoPlantilla(m, "es");
  assert.equal(c.to, "50687776666");
  assert.deepEqual(c.template.components[0].parameters.map((p) => p.text), m.parametros);
});

test("envío: éxito, error que no se reintenta y error que sí", async () => {
  const llamadas: string[] = [];
  const falso = (estado: number, cuerpo: object) => (async (url: string | URL | Request) => { llamadas.push(String(url)); return new Response(JSON.stringify(cuerpo), { status: estado }); }) as typeof fetch;
  assert.deepEqual(await enviarPlantilla(m, config, falso(200, { messages: [{ id: "wamid.1" }] })), { ok: true, id: "wamid.1" });
  assert.equal(llamadas[0], "http://meta.test/123/messages");
  assert.deepEqual(await enviarPlantilla(m, config, falso(400, { error: { message: "Template not found" } })), { ok: false, error: "Template not found", reintentar: false });
  assert.equal((await enviarPlantilla(m, config, falso(503, {}))).ok, false);
  const r = await enviarPlantilla(m, config, falso(503, {}));
  assert.ok(!r.ok && r.reintentar);
});

test("firma de los avisos de Meta", () => {
  const cuerpo = '{"entry":[]}';
  const firma = "sha256=" + createHmac("sha256", "secreto").update(cuerpo).digest("hex");
  assert.equal(firmaValida(cuerpo, firma, "secreto"), true);
  assert.equal(firmaValida(cuerpo + " ", firma, "secreto"), false);
  assert.equal(firmaValida(cuerpo, firma, undefined), false);
  assert.equal(firmaValida(cuerpo, null, "secreto"), false);
});

test("estados del aviso, sin retroceder", () => {
  const aviso = { entry: [{ changes: [{ value: { statuses: [{ id: "w1", status: "delivered" }, { id: "w2", status: "failed", errors: [{ title: "x", message: "Número sin WhatsApp" }] }, { id: "w3", status: "raro" }] } }] }] };
  assert.deepEqual(estadosDelAviso(aviso), [{ id: "w1", estado: "entregado" }, { id: "w2", estado: "fallido", error: "Número sin WhatsApp" }]);
  assert.equal(avanza("leido", "entregado"), false);
  assert.equal(avanza("enviado", "leido"), true);
  assert.equal(avanza("leido", "fallido"), false);
});
