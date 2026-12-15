<p align="center">
  <img src="assets/demo.gif" width="820" alt="Projetor de cinema antigo do ARA 637: os rolos giram, o feixe de luz atravessa a sala e a ata aparece linha a linha na tela de projeção">
</p>

<p align="center">
  <img src="assets/logo.svg" width="96" alt="Projetor de cinema com dois rolos de filme e o número 637 no corpo">
</p>

<h1 align="center">ARA 637 · Ponte de Vídeo</h1>

<p align="center"><em>Reuniões gravadas virando atas e tarefas — o projetor roda, a ata acende na tela.</em></p>

<p align="center">
  <img src="assets/print.png" width="820" alt="Projetor antigo com rolos de filme, feixe de luz e tela de projeção mostrando a ata do lançamento da loja">
</p>

A **Ponte de Vídeo** é o agente **637** da família ARA **6xx de
Automação & Integrações**. Ela pega a **transcrição local de uma
reunião gravada** — o texto que você já tem, com falantes e tempos —
e projeta uma **ata estruturada**: pauta, resumo, decisões, tarefas
com responsável e prazo, pendências e participação de cada pessoa,
com **exportação em Markdown**. Tudo **na sua máquina**: TypeScript
no Node 22+ (type stripping nativo), zero dependências, sem nuvem,
sem conta, sem telemetria, servidor só em `127.0.0.1:6370`.

> **O que ela não faz:** não grava reunião, não transcreve vídeo ou
> áudio, não entra em chamada nenhuma e não envia a ata para lugar
> algum. A entrada é a transcrição que já existe; a saída é a ata,
> para você arquivar onde quiser.
>
> **Consentimento:** a ponte só processa reunião com consentimento
> registrado (`"consentimento": true` no JSON ou `Consentimento: sim`
> no texto). Sem isso, ela recusa — gravar gente sem avisar não vira
> ata.

## A reunião de demonstração

`./bin/ara637 demo` roda a reunião fictícia fixa de
[`exemplo/reuniao-exemplo.json`](exemplo/reuniao-exemplo.json)
("Planejamento do lançamento da loja", Ana, Bruno e Carla, em
2026-12-15) e imprime sempre os mesmos valores, em qualquer máquina
ou clone:

| Medida | Valor |
|---|---|
| Decisões | **3** (lançar a loja no dia 22; orçamento aprovado; escopo fechado) |
| Tarefas | **2** — Bruno: roteiro final até **2026-12-18** (sexta-feira); Carla: página de vendas, link até **2026-12-16** (amanhã) |
| Pendências | **2** (fornecedor das caixas, aguardando resposta) |
| Pauta | lançamento e prazos, clientes e vendas, orçamento, produto e escopo |
| Participação | Ana 51 palavras · Bruno 38 · Carla 24 (duração pelos tempos: 7min50s) |

O resumo é **extrativo**: frases da própria transcrição, escolhidas
por peso, nunca texto inventado. Tarefa ganha **responsável** de
quem prometeu ("eu fico com…") ou de quem foi citado ("Bruno fica
com…", "@Carla precisa…"), e **prazo** calculado do que foi dito
("até sexta-feira", "em 3 dias", "amanhã", "dia 22"). Tarefa sem
prazo, participante sem fala e reunião sem decisão viram **alertas**
na ata — porque ata boa aponta o furo, não esconde.

<p align="center">
  <img src="assets/grafico.svg" width="820" alt="Gráfico gerado pelo próprio ARA 637: palavras por participante em barras e quadros com decisões, tarefas e pendências">
</p>

## O formato da transcrição

JSON (ver [`exemplo/reuniao-exemplo.json`](exemplo/reuniao-exemplo.json)):

```json
{
  "titulo": "Planejamento do lançamento da loja",
  "data": "2026-12-15",
  "participantes": ["Ana", "Bruno", "Carla"],
  "consentimento": true,
  "falas": [
    {"falante": "Ana", "inicio_seg": 0, "texto": "Bom dia, gente…"},
    {"falante": "Bruno", "inicio_seg": 180, "texto": "Eu fico com o roteiro…"}
  ]
}
```

Ou texto com metadados (ver
[`exemplo/transcricao-exemplo.txt`](exemplo/transcricao-exemplo.txt)) —
cabeçalhos `Título:`, `Data:`, `Participantes:`, `Consentimento:` e
falas `[mm:ss] Nome: texto` (o tempo é opcional, mas é ele que dá a
duração da reunião na ata).

## Como rodar

Requer Node 22.18+ (zero dependências para instalar):

```sh
./bin/ara637 demo                                       # reunião fictícia, offline
./bin/ara637 ata exemplo/reuniao-exemplo.json           # ata legível
./bin/ara637 ata minha-reuniao.txt --markdown           # ata em Markdown
./bin/ara637 ata minha-reuniao.txt --markdown --saida ata.md
./bin/ara637 ata minha-reuniao.json --json              # ata em JSON
./bin/ara637 serve                                      # sala de projeção em http://127.0.0.1:6370
./bin/ara637 grafico                                    # imprime assets/grafico.svg
make check                                              # testes + gráfico com diff + exemplos
```

Na página web, o objeto é um **projetor de cinema antigo**: os dois
rolos de filme girando, o feixe de luz atravessando a sala escura e
a **tela de projeção** onde a ata acende. Cole a transcrição no
roteiro, aperte "Rodar o projetor" e baixe a ata em `.md` se quiser.

## API local

Só em `127.0.0.1:6370`, sem rede externa, corpo limitado a 1 MiB:

| Rota | O que devolve |
|---|---|
| `GET /api/health` | `{"ok":true,"agente":"ara637","porta":6370,…}` |
| `GET /api/demo` | a reunião fictícia, a ata e o Markdown dela |
| `POST /api/ata` | a reunião em JSON, ou `{"texto":"…"}` no formato texto → `{ok, ata, markdown}` |

## Privacidade

- Nada sai da máquina: sem CDN, sem telemetria, sem chamada externa.
- Segredos citados na reunião (`token: …`, `senha …`) são
  **mascarados** na ata e no resumo.
- A ata não é gravada em disco pelo agente, salvo se você pedir
  `--saida` explicitamente.

## Testes

```sh
make test    # node --test tests/*.test.ts
make check   # + gráfico determinístico (diff) + exemplos JSON e texto
```

Os testes cobrem o núcleo (prazos relativos, responsável citado ×
quem falou, equivalência JSON/texto, resumo extrativo, alertas,
recusa sem consentimento), a exportação em Markdown, a CLI, o
gráfico determinístico e o servidor (health, demo, POST, página,
métodos e rotas erradas).

## Licença

MIT — Copyright (c) 2026 allyxzs. Ver [LICENSE](LICENSE).
