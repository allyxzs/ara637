// servidor.ts — HTTP local do ARA 637, só em 127.0.0.1:6370.
// Serve a sala de projeção e a API JSON da ata. Nenhuma rota grava
// nada em disco nem toca a rede externa.

import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { ataMarkdown, gerarAta, lerReuniao, lerReuniaoTexto, validarReuniao, ErroAta } from "./ata.ts";
import { ataDemo, reuniaoDemo } from "./demo.ts";
import { paginaHtml } from "./pagina.ts";

export const PORTA_PADRAO = 6370;
export const VERSAO = "1.0.0";
const LIMITE_CORPO = 1024 * 1024;

function responderJson(res: ServerResponse, status: number, dados: unknown): void {
  const corpo = JSON.stringify(dados);
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "content-length": Buffer.byteLength(corpo),
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
    "x-frame-options": "DENY",
    "referrer-policy": "no-referrer",
  });
  res.end(corpo);
}

async function lerCorpo(req: IncomingMessage): Promise<string> {
  const pedacos: Buffer[] = [];
  let total = 0;
  for await (const pedaco of req) {
    const buffer = pedaco as Buffer;
    total += buffer.length;
    if (total > LIMITE_CORPO) throw new ErroAta("corpo da requisição grande demais (máx. 1 MiB)");
    pedacos.push(buffer);
  }
  return Buffer.concat(pedacos).toString("utf8");
}

export function criarServidor(): Server {
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const caminho = url.pathname;
    try {
      if (caminho === "/") {
        if (req.method !== "GET") {
          return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        }
        const html = paginaHtml();
        res.writeHead(200, {
          "content-type": "text/html; charset=utf-8",
          "content-length": Buffer.byteLength(html),
          "cache-control": "no-store",
          "content-security-policy":
            "default-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'",
        });
        return res.end(html);
      }
      if (caminho === "/api/health") {
        if (req.method !== "GET") {
          return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        }
        return responderJson(res, 200, {
          ok: true, agente: "ara637", porta: PORTA_PADRAO,
          nome: "Ponte de Vídeo", versao: VERSAO, rede_externa: false,
        });
      }
      if (caminho === "/api/demo") {
        if (req.method !== "GET") {
          return responderJson(res, 405, { ok: false, erro: "método não permitido" });
        }
        const ata = ataDemo();
        return responderJson(res, 200, {
          ok: true, reuniao: reuniaoDemo(), ata, markdown: ataMarkdown(ata),
        });
      }
      if (caminho === "/api/ata") {
        if (req.method !== "POST") {
          return responderJson(res, 405, { ok: false, erro: "use POST /api/ata" });
        }
        const corpo = await lerCorpo(req);
        let reuniao;
        let envelope: unknown;
        try {
          envelope = JSON.parse(corpo);
        } catch {
          envelope = undefined;
        }
        if (envelope && typeof envelope === "object" &&
            typeof (envelope as Record<string, unknown>).texto === "string") {
          reuniao = lerReuniaoTexto((envelope as Record<string, string>).texto);
        } else if (envelope && typeof envelope === "object") {
          reuniao = validarReuniao(envelope);
        } else {
          reuniao = lerReuniao(corpo);
        }
        const ata = gerarAta(reuniao);
        return responderJson(res, 200, { ok: true, ata, markdown: ataMarkdown(ata) });
      }
      return responderJson(res, 404, { ok: false, erro: `rota não encontrada: ${caminho}` });
    } catch (erro) {
      if (erro instanceof ErroAta) {
        return responderJson(res, 400, { ok: false, erro: erro.message });
      }
      return responderJson(res, 500, { ok: false, erro: "erro interno" });
    }
  });
}

export function servir(porta: number = PORTA_PADRAO): Server {
  const servidor = criarServidor();
  servidor.listen(porta, "127.0.0.1", () => {
    console.log(`ARA 637 · Ponte de Vídeo projetando em http://127.0.0.1:${porta}/`);
    console.log("Apague a luz da sala. Ctrl+C encerra a sessão.");
  });
  return servidor;
}
