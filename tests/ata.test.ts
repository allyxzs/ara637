import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ataMarkdown,
  detectarResponsavel,
  extrairPrazo,
  gerarAta,
  lerReuniao,
  mascararSegredos,
  validarReuniao,
  ErroAta,
} from "../src/ata.ts";
import { ataDemo, reuniaoDemo } from "../src/demo.ts";

test("demo determinística com decisões, tarefas e pendências", () => {
  assert.deepEqual(ataDemo(), ataDemo());
  const ata = ataDemo();
  assert.equal(ata.decisoes.length, 3);
  assert.equal(ata.tarefas.length, 2);
  assert.equal(ata.pendencias.length, 2);
  assert.equal(ata.duracaoSeg, 470);
});

test("tarefas com responsável e prazo calculado", () => {
  const ata = ataDemo();
  const bruno = ata.tarefas.find((t) => t.responsavel === "Bruno");
  const carla = ata.tarefas.find((t) => t.responsavel === "Carla");
  assert.equal(bruno?.prazo, "2026-12-18"); // sexta-feira
  assert.equal(carla?.prazo, "2026-12-16"); // amanhã (link), antes dos 3 dias da página
});

test("consentimento é obrigatório", () => {
  const reuniao = { ...reuniaoDemo(), consentimento: false };
  assert.throws(() => gerarAta(reuniao), /consentimento/);
});

test("validações da reunião", () => {
  assert.throws(() => validarReuniao(null), ErroAta);
  assert.throws(() => validarReuniao({ titulo: "", data: "2026-12-15", falas: [{}] }), ErroAta);
  assert.throws(
    () => validarReuniao({ titulo: "X", data: "15/12/2026", falas: [{ falante: "Ana", texto: "Oi gente boa" }] }),
    ErroAta,
  );
  assert.throws(
    () => validarReuniao({ titulo: "X", data: "2026-12-15", falas: [] }),
    ErroAta,
  );
});

test("extrairPrazo cobre as formas ditas em reunião", () => {
  const base = "2026-12-15"; // terça
  assert.equal(extrairPrazo("mando amanhã cedo", base), "2026-12-16");
  assert.equal(extrairPrazo("até sexta-feira", base), "2026-12-18");
  assert.equal(extrairPrazo("em 3 dias fica pronto", base), "2026-12-18");
  assert.equal(extrairPrazo("lançamos dia 22", base), "2026-12-22");
  assert.equal(extrairPrazo("vencimento 20/12", base), "2026-12-20");
  assert.equal(extrairPrazo("semana que vem a gente vê", base), "2026-12-22");
  assert.equal(extrairPrazo("sem prazo nenhum", base), null);
});

test("responsável citado vence quem falou", () => {
  assert.equal(
    detectarResponsavel("Bruno fica com o roteiro", "Ana", ["Ana", "Bruno"]),
    "Bruno",
  );
  assert.equal(
    detectarResponsavel("@Carla precisa revisar a página", "Ana", ["Ana", "Carla"]),
    "Carla",
  );
  assert.equal(detectarResponsavel("Eu fico com isso", "Ana", ["Ana", "Bruno"]), "Ana");
});

test("JSON e texto geram a mesma ata", () => {
  const json = readFileSync(new URL("../exemplo/reuniao-exemplo.json", import.meta.url), "utf8");
  const texto = readFileSync(new URL("../exemplo/transcricao-exemplo.txt", import.meta.url), "utf8");
  assert.deepEqual(gerarAta(lerReuniao(json)), gerarAta(lerReuniao(texto)));
});

test("markdown da ata é completo e exportável", () => {
  const md = ataMarkdown(ataDemo());
  for (const marca of ["# Ata — Planejamento", "## Decisões", "## Tarefas", "- [ ] **Bruno**", "## Pendências", "2026-12-18"]) {
    assert.ok(md.includes(marca), `markdown sem ${marca}`);
  }
});

test("resumo é extrativo e segredos são mascarados", () => {
  const ata = ataDemo();
  const transcricao = reuniaoDemo().falas.map((f) => f.texto).join(" ");
  for (const frase of ata.resumo.split(". ").map((s) => s.replace(/\.$/, ""))) {
    assert.ok(transcricao.includes(frase), `frase inventada no resumo: ${frase}`);
  }
  assert.equal(mascararSegredos("token: abcdef123456 ok"), "token: ••••3456 ok");
});

test("alertas: tarefa sem prazo e participante calado", () => {
  const ata = gerarAta({
    titulo: "Alinhamento",
    data: "2026-12-15",
    participantes: ["Ana", "Diego"],
    consentimento: true,
    falas: [{ falante: "Ana", texto: "Vou preparar o material da apresentação quando der." }],
  });
  assert.ok(ata.alertas.some((a) => a.includes("sem prazo")));
  assert.ok(ata.alertas.some((a) => a.includes("Diego")));
  assert.ok(ata.alertas.some((a) => a.includes("nenhuma decisão")));
});
