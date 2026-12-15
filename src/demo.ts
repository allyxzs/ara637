// demo.ts — reunião fictícia fixa, data de referência 2026-12-15
// (terça-feira). Mesma ata em qualquer máquina, sem rede, sem relógio.

import { gerarAta, relatorioTexto } from "./ata.ts";
import type { Ata, Reuniao } from "./ata.ts";

export function reuniaoDemo(): Reuniao {
  return {
    titulo: "Planejamento do lançamento da loja",
    data: "2026-12-15",
    participantes: ["Ana", "Bruno", "Carla"],
    consentimento: true,
    falas: [
      { falante: "Ana", inicioSeg: 0, texto: "Bom dia, gente. Posso gravar a reunião para gerar a ata?" },
      { falante: "Bruno", inicioSeg: 10, texto: "Pode sim. O roteiro do vídeo de lançamento está quase pronto." },
      { falante: "Ana", inicioSeg: 60, texto: "Decidimos lançar a loja no dia 22, com o escopo fechado de três produtos." },
      { falante: "Carla", inicioSeg: 120, texto: "Aprovado o orçamento de divulgação, dentro da verba combinada." },
      { falante: "Bruno", inicioSeg: 180, texto: "Eu fico com o roteiro final e vou enviar para revisão até sexta-feira." },
      { falante: "Carla", inicioSeg: 240, texto: "Vou montar a página de vendas em 3 dias e te mando o link amanhã." },
      { falante: "Ana", inicioSeg: 320, texto: "Bruno precisa confirmar o fornecedor das caixas, isso ficou pendente desde a semana passada." },
      { falante: "Bruno", inicioSeg: 400, texto: "Verdade, ainda estamos aguardando a resposta do fornecedor sobre o prazo de entrega." },
      { falante: "Ana", inicioSeg: 470, texto: "Então fechado: lançamento dia 22, cada um com sua tarefa e prazo." },
    ],
  };
}

export function ataDemo(): Ata {
  return gerarAta(reuniaoDemo());
}

export function relatorioDemo(): string {
  return relatorioTexto(ataDemo());
}
