// main.ts — CLI do ARA 637 · Ponte de Vídeo.
//
//   bin/ara637 demo [--json|--markdown]
//   bin/ara637 ata <arquivo> [--json|--markdown] [--saida ata.md]
//   bin/ara637 grafico [arquivo]
//   bin/ara637 serve [--porta 6370]
//
// A entrada é a transcrição local da reunião (JSON ou texto com
// falantes/tempos). Nada é gravado, transcrito ou enviado: a ata
// sai no terminal ou no arquivo que você indicar.

import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { ataMarkdown, gerarAta, lerReuniao, mascararSegredos, relatorioTexto, ErroAta } from "./ata.ts";
import { ataDemo, relatorioDemo } from "./demo.ts";
import { gerarGrafico } from "./grafico.ts";
import { servir, PORTA_PADRAO, VERSAO } from "./servidor.ts";

export { VERSAO };

const AJUDA = `ARA 637 · Ponte de Vídeo ${VERSAO}
Reuniões gravadas virando atas e tarefas: o projetor roda, a ata acende na tela.

A entrada é a TRANSCRIÇÃO local da reunião — este agente não grava,
não transcreve vídeo/áudio e não entra em reunião nenhuma. Só
processa reunião com consentimento registrado (consentimento: true
no JSON, ou "Consentimento: sim" no texto).

Uso:
  ./bin/ara637 demo                     reunião fictícia fixa, offline
  ./bin/ara637 demo --markdown          a ata da demo em Markdown
  ./bin/ara637 ata <arquivo>            transcrição (JSON ou texto) → ata legível
  ./bin/ara637 ata <arquivo> --markdown ata em Markdown (stdout)
  ./bin/ara637 ata <arquivo> --markdown --saida ata.md
  ./bin/ara637 ata <arquivo> --json     ata em JSON
  ./bin/ara637 grafico                  imprime assets/grafico.svg
  ./bin/ara637 grafico arq.svg          grava o gráfico em arq.svg
  ./bin/ara637 serve                    sala de projeção em http://127.0.0.1:${PORTA_PADRAO}/
  ./bin/ara637 --version                versão
  ./bin/ara637 help                     esta ajuda
`;

function opcao(args: string[], nome: string): string | undefined {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
}

function posicionais(args: string[]): string[] {
  const comValor = new Set(["--saida", "--porta"]);
  const r: string[] = [];
  for (let i = 0; i < args.length; i++) {
    if (comValor.has(args[i])) i++;
    else if (!args[i].startsWith("--")) r.push(args[i]);
  }
  return r;
}

export function executar(argv: string[]): number {
  const [comando, ...args] = argv;
  try {
    switch (comando) {
      case undefined:
      case "help":
      case "--help":
      case "-h":
        console.log(AJUDA);
        return 0;
      case "--version":
      case "-v":
      case "version":
        console.log(`ara637 ${VERSAO}`);
        return 0;
      case "demo": {
        if (args.includes("--json")) {
          console.log(JSON.stringify({ ok: true, ata: ataDemo() }, null, 2));
        } else if (args.includes("--markdown")) {
          process.stdout.write(ataMarkdown(ataDemo()));
        } else {
          process.stdout.write(relatorioDemo());
        }
        return 0;
      }
      case "grafico": {
        const svg = gerarGrafico();
        const destino = posicionais(args)[0];
        if (destino) writeFileSync(destino, svg);
        else process.stdout.write(svg);
        return 0;
      }
      case "serve": {
        const portaBruta = opcao(args, "--porta");
        const porta = portaBruta === undefined ? PORTA_PADRAO : Number(portaBruta);
        if (!Number.isInteger(porta) || porta < 1 || porta > 65535) {
          throw new ErroAta(`porta inválida: ${portaBruta}`);
        }
        servir(porta);
        return 0;
      }
      case "ata": {
        const [arquivo] = posicionais(args);
        if (!arquivo) throw new ErroAta("uso: ata <arquivo> [--markdown|--json] [--saida ata.md]");
        const reuniao = lerReuniao(readFileSync(arquivo, "utf8"));
        const ata = gerarAta(reuniao);
        let saida: string;
        if (args.includes("--json")) {
          saida = JSON.stringify({ ok: true, ata }, null, 2) + "\n";
        } else if (args.includes("--markdown")) {
          saida = ataMarkdown(ata);
        } else {
          saida = relatorioTexto(ata);
        }
        const destino = opcao(args, "--saida");
        if (destino) {
          writeFileSync(destino, saida);
          console.log(`ata gravada em ${mascararSegredos(destino)}: ${ata.decisoes.length} decisões, ${ata.tarefas.length} tarefas, ${ata.pendencias.length} pendências`);
        } else {
          process.stdout.write(saida);
        }
        return 0;
      }
      default:
        console.error(`comando desconhecido: ${mascararSegredos(comando)}\n`);
        console.log(AJUDA);
        return 1;
    }
  } catch (erro) {
    if (erro instanceof ErroAta) {
      console.error(`erro: ${mascararSegredos(erro.message)}`);
      return 1;
    }
    if (erro && typeof erro === "object" && (erro as NodeJS.ErrnoException).code === "ENOENT") {
      console.error(`erro: arquivo não encontrado: ${mascararSegredos(String((erro as NodeJS.ErrnoException).path ?? ""))}`);
      return 1;
    }
    throw erro;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = executar(process.argv.slice(2));
}
