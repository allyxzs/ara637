# Changelog

## 1.0.0 — 2026-12-15

- Lançamento do ARA 637 · Ponte de Vídeo (TypeScript, Node 22+ com
  type stripping, zero dependências), família 6xx de Automação &
  Integrações: reuniões gravadas virando atas e tarefas, do jeito
  local e privado.
- Entrada é a transcrição local já feita (JSON ou texto com
  falantes e tempos `[mm:ss]`): o agente não grava, não transcreve
  vídeo/áudio e não entra em reunião nenhuma. Sem consentimento
  registrado, ele recusa projetar a reunião.
- Ata estruturada: pauta, resumo extrativo com frases da própria
  transcrição, decisões, tarefas com responsável (quem falou ou quem
  foi citado) e prazo calculado ("até sexta-feira", "em 3 dias",
  "amanhã"), pendências, participação por pessoa e alertas (tarefa
  sem prazo, participante sem fala, reunião sem decisão).
- Exportação em Markdown (CLI `--markdown --saida ata.md` e botão na
  página) e JSON; segredos citados na reunião mascarados na ata.
- Projetor de cinema antigo com rolos de filme girando, feixe de luz
  e tela de projeção em `127.0.0.1:6370`. API `/api/health`,
  `/api/demo` e `POST /api/ata`.
- CLI `demo`, `ata`, `serve`, `grafico`, `--version` e `help`;
  gráfico SVG gerado pelo próprio código, determinístico byte a byte.
