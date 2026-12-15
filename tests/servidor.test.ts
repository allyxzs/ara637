import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { criarServidor } from "../src/servidor.ts";

let servidor: Server;
let base: string;

before(async () => {
  servidor = criarServidor();
  await new Promise<void>((resolve) => servidor.listen(0, "127.0.0.1", resolve));
  const endereco = servidor.address();
  if (!endereco || typeof endereco === "string") throw new Error("sem endereço");
  base = `http://127.0.0.1:${endereco.port}`;
});

after(() => servidor.close());

test("health no padrão da família", async () => {
  const resp = await fetch(`${base}/api/health`);
  assert.equal(resp.status, 200);
  const corpo = (await resp.json()) as Record<string, unknown>;
  assert.equal(corpo.ok, true);
  assert.equal(corpo.agente, "ara637");
  assert.equal(corpo.porta, 6370);
});

test("página é a sala de projeção", async () => {
  const resp = await fetch(`${base}/`);
  assert.equal(resp.status, 200);
  const html = await resp.text();
  for (const marca of ["projetor", "rolo", "tela", "Consentimento: sim", "pelicula"]) {
    assert.ok(html.includes(marca), `página sem ${marca}`);
  }
});

test("demo da API traz ata e markdown", async () => {
  const resp = await fetch(`${base}/api/demo`);
  const corpo = (await resp.json()) as { ata: { decisoes: unknown[] }; markdown: string };
  assert.equal(corpo.ata.decisoes.length, 3);
  assert.ok(corpo.markdown.startsWith("# Ata —"));
});

test("POST /api/ata com texto gera ata com prazo", async () => {
  const resp = await fetch(`${base}/api/ata`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      texto:
        "Título: Alinhamento\nData: 2026-12-15\nParticipantes: Ana, Bruno\nConsentimento: sim\n" +
        "Ana: Decidimos seguir com o plano atual.\nBruno: Vou enviar o relatório até sexta-feira.",
    }),
  });
  assert.equal(resp.status, 200);
  const corpo = (await resp.json()) as { ata: { tarefas: { prazo: string }[] } };
  assert.equal(corpo.ata.tarefas[0].prazo, "2026-12-18");
});

test("sem consentimento, a API recusa", async () => {
  const resp = await fetch(`${base}/api/ata`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      titulo: "X", data: "2026-12-15", consentimento: false,
      falas: [{ falante: "Ana", texto: "Oi, gente, tudo bem?" }],
    }),
  });
  assert.equal(resp.status, 400);
  const corpo = (await resp.json()) as { erro: string };
  assert.match(corpo.erro, /consentimento/);
});

test("método e rota errados", async () => {
  assert.equal((await fetch(`${base}/api/health`, { method: "POST" })).status, 405);
  assert.equal((await fetch(`${base}/nada`)).status, 404);
});
