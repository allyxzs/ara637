// grafico.ts — SVG determinístico da ata da demo: participação por
// pessoa (barras de filme), decisões/tarefas/pendências em contagem.
// Gerado pelo próprio código; make check faz diff byte a byte.

import { ataDemo } from "./demo.ts";

function escapar(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function gerarGrafico(): string {
  const ata = ataDemo();
  const maxPalavras = Math.max(...ata.participacao.map((p) => p.palavras), 1);
  const partes: string[] = [];
  partes.push(`<svg xmlns="http://www.w3.org/2000/svg" width="820" height="460" viewBox="0 0 820 460">`);
  partes.push(`<rect width="820" height="460" fill="#0e0d12"/>`);
  // furos da película nas bordas
  for (let y = 18; y < 460; y += 36) {
    partes.push(`<rect x="14" y="${y}" width="16" height="22" rx="3" fill="#26232e"/>`);
    partes.push(`<rect x="790" y="${y}" width="16" height="22" rx="3" fill="#26232e"/>`);
  }
  partes.push(`<text x="60" y="56" font-family="Georgia,serif" font-size="26" fill="#f0e6cc">ARA 637 · Ponte de Vídeo — a reunião em números</text>`);
  partes.push(`<text x="60" y="84" font-family="Georgia,serif" font-size="15" fill="#a89c80">${escapar(ata.titulo)} · ${ata.data} · ${ata.participantes.join(", ")}</text>`);

  partes.push(`<text x="60" y="130" font-family="Georgia,serif" font-size="16" fill="#f0e6cc">Quem falou (palavras na transcrição)</text>`);
  ata.participacao.forEach((p, i) => {
    const y = 146 + i * 40;
    const largura = Math.round((p.palavras / maxPalavras) * 520);
    partes.push(`<rect x="60" y="${y}" width="${largura}" height="24" rx="4" fill="#c9a227"/>`);
    partes.push(`<text x="72" y="${y + 17}" font-family="Georgia,serif" font-size="14" fill="#0e0d12">${escapar(p.falante)}: ${p.palavras} palavras · ${p.falas} falas</text>`);
  });

  const baseY = 146 + ata.participacao.length * 40 + 26;
  const quadros: [string, number, string][] = [
    ["decisões", ata.decisoes.length, "#3e6b3a"],
    ["tarefas", ata.tarefas.length, "#c9a227"],
    ["pendências", ata.pendencias.length, "#a03a2a"],
  ];
  quadros.forEach(([rotulo, n, cor], i) => {
    const x = 60 + i * 240;
    partes.push(`<rect x="${x}" y="${baseY}" width="210" height="92" rx="8" fill="#17151e" stroke="${cor}" stroke-width="3"/>`);
    partes.push(`<text x="${x + 105}" y="${baseY + 46}" text-anchor="middle" font-family="Georgia,serif" font-size="34" fill="#f0e6cc">${n}</text>`);
    partes.push(`<text x="${x + 105}" y="${baseY + 74}" text-anchor="middle" font-family="Georgia,serif" font-size="15" fill="#a89c80">${rotulo}</text>`);
  });
  partes.push(`<text x="60" y="${baseY + 128}" font-family="Georgia,serif" font-size="14" fill="#a89c80">pauta: ${escapar(ata.pauta.join(", "))}</text>`);
  partes.push(`</svg>`);
  return partes.join("\n") + "\n";
}
