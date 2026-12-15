import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { gerarGrafico } from "../src/grafico.ts";

const RAIZ = new URL("..", import.meta.url).pathname;

function rodar(...args: string[]): string {
  return execFileSync(`${RAIZ}bin/ara637`, args, { cwd: RAIZ, encoding: "utf8" });
}

test("--version e help", () => {
  assert.match(rodar("--version"), /ara637 1\.0\.0/);
  assert.match(rodar("help"), /Ponte de Vídeo/);
});

test("demo e ata dos exemplos pela CLI", () => {
  assert.match(rodar("demo"), /Decisões \(3\)/);
  assert.match(rodar("ata", "exemplo/reuniao-exemplo.json"), /Tarefas \(2\)/);
  assert.match(rodar("ata", "exemplo/transcricao-exemplo.txt", "--markdown"), /# Ata —/);
  const json = JSON.parse(rodar("ata", "exemplo/reuniao-exemplo.json", "--json"));
  assert.equal(json.ok, true);
  assert.equal(json.ata.pendencias.length, 2);
});

test("gráfico determinístico e igual ao arquivo", () => {
  assert.equal(gerarGrafico(), gerarGrafico());
  const arquivo = readFileSync(`${RAIZ}assets/grafico.svg`, "utf8");
  assert.equal(arquivo, gerarGrafico());
  assert.equal(rodar("grafico"), arquivo);
});

test("arquivo inexistente falha com mensagem clara", () => {
  assert.throws(() => rodar("ata", "exemplo/nao-existe.json"), /arquivo não encontrado/);
});
