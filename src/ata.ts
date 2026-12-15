// ata.ts — núcleo do ARA 637 · Ponte de Vídeo.
//
// Entrada: a transcrição LOCAL de uma reunião gravada (JSON ou texto
// com falantes e tempos), já feita por você ou pela sua ferramenta.
// Este agente não grava, não transcreve vídeo/áudio e não entra em
// reunião nenhuma — ele lê a transcrição que já existe na sua
// máquina e a projeta como ata estruturada: decisões, tarefas com
// responsável e prazo, pendências, pauta e resumo, com exportação
// em Markdown.
//
// Consentimento: reunião só é processada com `consentimento: true`
// declarado. Sem isso, recusa — gravar gente sem avisar não vira ata.

export interface Fala {
  falante: string;
  texto: string;
  inicioSeg?: number;
}

export interface Reuniao {
  titulo: string;
  data: string; // AAAA-MM-DD
  participantes: string[];
  consentimento: boolean;
  falas: Fala[];
}

export interface Decisao {
  texto: string;
  quemDisse: string;
  trecho: string;
}

export interface Tarefa {
  descricao: string;
  responsavel: string;
  prazo: string | null; // AAAA-MM-DD
  trecho: string;
}

export interface Pendencia {
  texto: string;
  quemDisse: string;
  trecho: string;
}

export interface Ata {
  titulo: string;
  data: string;
  participantes: string[];
  duracaoSeg: number | null;
  pauta: string[];
  resumo: string;
  decisoes: Decisao[];
  tarefas: Tarefa[];
  pendencias: Pendencia[];
  participacao: { falante: string; falas: number; palavras: number }[];
  alertas: string[];
  origem: string;
}

export class ErroAta extends Error {}

// ---------- normalização ----------

export function normalizar(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

export function palavrasDe(s: string): string[] {
  return normalizar(s).split(/[^a-z0-9]+/).filter(Boolean);
}

const RE_SEGREDO =
  /\b(token|senha|chave[_ ]?api|api[_ ]?key|segredo)\b(\s*[:=]\s*|\s+)(\S+)/gi;

export function mascararSegredos(s: string): string {
  return s.replace(RE_SEGREDO, (_m, rotulo, sep, valor) => {
    const ultimos = valor.length > 4 ? valor.slice(-4) : valor;
    return `${rotulo}${sep}••••${ultimos}`;
  });
}

// ---------- leitura da entrada ----------

function ehObjeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function validarReuniao(dados: unknown): Reuniao {
  if (!ehObjeto(dados)) throw new ErroAta("a reunião precisa ser um objeto JSON");
  const titulo = dados.titulo;
  const data = dados.data;
  if (typeof titulo !== "string" || titulo.trim() === "") {
    throw new ErroAta("reunião sem título: a ata precisa saber do que se tratou");
  }
  if (typeof data !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(data)) {
    throw new ErroAta(`data inválida ${JSON.stringify(data)}: use AAAA-MM-DD`);
  }
  if (!Array.isArray(dados.falas) || dados.falas.length === 0) {
    throw new ErroAta("transcrição sem falas: nada para projetar");
  }
  const falas: Fala[] = dados.falas.map((f, i) => {
    if (!ehObjeto(f) || typeof f.falante !== "string" || typeof f.texto !== "string" ||
        f.falante.trim() === "" || f.texto.trim() === "") {
      throw new ErroAta(`fala ${i + 1} sem falante ou sem texto`);
    }
    const inicio = f.inicio_seg ?? f.inicioSeg;
    return {
      falante: f.falante.trim(),
      texto: f.texto.trim(),
      inicioSeg: typeof inicio === "number" ? inicio : undefined,
    };
  });
  const participantes = Array.isArray(dados.participantes)
    ? dados.participantes.filter((p): p is string => typeof p === "string" && p.trim() !== "")
    : [];
  return {
    titulo: titulo.trim(),
    data,
    participantes: participantes.length > 0 ? participantes : [...new Set(falas.map((f) => f.falante))],
    consentimento: dados.consentimento === true,
    falas,
  };
}

// Formato texto:
//   Título: Planejamento do lançamento
//   Data: 2026-12-15
//   Participantes: Ana, Bruno, Carla
//   Consentimento: sim
//   [00:12] Ana: Bom dia, gente…
//   Bruno: Eu fico com o roteiro até sexta.
export function lerReuniaoTexto(texto: string): Reuniao {
  const bruto: Record<string, unknown> = { falas: [] as unknown[] };
  const falas = bruto.falas as unknown[];
  for (const linhaBruta of texto.split("\n")) {
    const linha = linhaBruta.trim();
    if (linha === "" || linha.startsWith("#")) continue;
    const cab = linha.match(/^(t[ií]tulo|data|participantes|consentimento)\s*:\s*(.+)$/i);
    if (cab && falas.length === 0) {
      const chave = normalizar(cab[1]);
      const valor = cab[2].trim();
      if (chave === "titulo") bruto.titulo = valor;
      else if (chave === "data") bruto.data = valor;
      else if (chave === "participantes") {
        bruto.participantes = valor.split(",").map((p) => p.trim()).filter(Boolean);
      } else if (chave === "consentimento") {
        const v = normalizar(valor);
        bruto.consentimento = v === "sim" || v === "true" || v === "registrado";
      }
      continue;
    }
    const comTempo = linha.match(/^\[(\d{1,2}):(\d{2})(?::(\d{2}))?\]\s*([^:]{1,60}):\s*(.+)$/);
    if (comTempo) {
      const a = Number(comTempo[1]);
      const b = Number(comTempo[2]);
      const inicioSeg = comTempo[3] !== undefined
        ? a * 3600 + b * 60 + Number(comTempo[3])
        : a * 60 + b;
      falas.push({ falante: comTempo[4].trim(), texto: comTempo[5].trim(), inicio_seg: inicioSeg });
      continue;
    }
    const simples = linha.match(/^([^:]{1,60}):\s*(.+)$/);
    if (simples) {
      falas.push({ falante: simples[1].trim(), texto: simples[2].trim() });
      continue;
    }
    throw new ErroAta(`linha não reconhecida na transcrição: ${JSON.stringify(linha)}`);
  }
  return validarReuniao(bruto);
}

export function lerReuniao(texto: string): Reuniao {
  const aparado = texto.trim();
  if (aparado.startsWith("{")) {
    let dados: unknown;
    try {
      dados = JSON.parse(aparado);
    } catch {
      throw new ErroAta("JSON da reunião inválido");
    }
    return validarReuniao(dados);
  }
  return lerReuniaoTexto(texto);
}

// ---------- prazos relativos ----------

const DIAS_SEMANA: Record<string, number> = {
  domingo: 0, segunda: 1, terca: 2, quarta: 3, quinta: 4, sexta: 5, sabado: 6,
};

function formatarData(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function somarDias(base: Date, dias: number): Date {
  const d = new Date(base.getTime());
  d.setUTCDate(d.getUTCDate() + dias);
  return d;
}

/** "amanhã", "até sexta-feira", "em 3 dias", "dia 20", "20/12" → AAAA-MM-DD. */
export function extrairPrazo(frase: string, dataBase: string): string | null {
  const base = new Date(`${dataBase}T00:00:00Z`);
  const n = normalizar(frase);
  if (/\bhoje\b/.test(n)) return formatarData(base);
  if (/\bamanha\b/.test(n)) return formatarData(somarDias(base, 1));
  if (n.includes("semana que vem") || n.includes("proxima semana")) {
    return formatarData(somarDias(base, 7));
  }
  const emDias = n.match(/\bem\s+(\d{1,2})\s+dias?\b/);
  if (emDias) return formatarData(somarDias(base, Number(emDias[1])));
  const dataBR = n.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (dataBR) {
    let ano = dataBR[3] ? Number(dataBR[3]) : base.getUTCFullYear();
    if (ano < 100) ano += 2000;
    let d = new Date(Date.UTC(ano, Number(dataBR[2]) - 1, Number(dataBR[1])));
    if (!dataBR[3] && d < base) d = new Date(Date.UTC(ano + 1, Number(dataBR[2]) - 1, Number(dataBR[1])));
    return formatarData(d);
  }
  const diaMes = n.match(/\bdia\s+(\d{1,2})(?:\/(\d{1,2}))?\b/);
  if (diaMes) {
    const mes = diaMes[2] ? Number(diaMes[2]) - 1 : base.getUTCMonth();
    let d = new Date(Date.UTC(base.getUTCFullYear(), mes, Number(diaMes[1])));
    if (d <= base) d = new Date(Date.UTC(base.getUTCFullYear(), mes + 1, Number(diaMes[1])));
    return formatarData(d);
  }
  for (const [nome, dia] of Object.entries(DIAS_SEMANA)) {
    if (n.includes(nome)) {
      let delta = (dia - base.getUTCDay() + 7) % 7;
      if (delta === 0) delta = 7; // "até sexta" dito na sexta = sexta que vem
      return formatarData(somarDias(base, delta));
    }
  }
  return null;
}

// ---------- extração ----------

export function frasesDe(texto: string): string[] {
  return texto
    .split(/[.!?]+/)
    .map((p) => p.trim())
    .filter((p) => palavrasDe(p).length >= 3);
}

const MARCADORES_DECISAO = [
  "decidimos", "ficou decidido", "fica decidido", "aprovado", "aprovamos",
  "vamos com", "fechado", "combinado", "definido", "escolhemos",
];

const MARCADORES_PENDENCIA = [
  "pendente", "pendencia", "aguardando", "em aberto", "falta ", "faltam ",
  "depende de", "ainda nao sabemos", "precisamos confirmar",
];

const MARCADORES_TAREFA = [
  "vou ", "eu fico", "fico com", "fica com", "tarefa:", "preciso ",
  "precisa ", "responsavel por", "encarregado", "eu preparo", "eu envio",
  "eu mando", "eu reviso", "eu monto", "eu escrevo", "eu ligo",
];

function contemAlgum(fraseNorm: string, marcadores: string[]): boolean {
  return marcadores.some((m) => fraseNorm.includes(m));
}

/** Quem é o responsável: nome citado ("Bruno fica com…", "@Carla")
 *  ou quem falou, quando a promessa é em primeira pessoa. */
export function detectarResponsavel(
  frase: string,
  falante: string,
  participantes: string[],
): string {
  const norm = ` ${normalizar(frase)} `;
  for (const nome of participantes) {
    const primeiro = normalizar(nome).split(" ")[0];
    if (norm.includes(`@${primeiro}`) || norm.includes(` ${primeiro} fica`) ||
        norm.includes(` ${primeiro} precisa`) || norm.includes(` ${primeiro} vai`)) {
      return nome;
    }
  }
  return falante;
}

const TOPICOS: { nome: string; palavras: string[] }[] = [
  { nome: "lançamento e prazos", palavras: ["lancamento", "prazo", "entrega", "cronograma"] },
  { nome: "produto e escopo", palavras: ["produto", "escopo", "funcionalidade", "versao"] },
  { nome: "orçamento", palavras: ["orcamento", "custo", "verba", "preco"] },
  { nome: "equipe e papéis", palavras: ["equipe", "responsavel", "contratar", "papel"] },
  { nome: "clientes e vendas", palavras: ["cliente", "vendas", "mercado", "usuario"] },
  { nome: "riscos e bloqueios", palavras: ["risco", "bloqueio", "problema", "atraso"] },
];

export function detectarPauta(reuniao: Reuniao): string[] {
  const contagem = new Map<string, number>();
  for (const fala of reuniao.falas) {
    const pals = new Set(palavrasDe(fala.texto));
    for (const topico of TOPICOS) {
      if (topico.palavras.some((p) => pals.has(p))) {
        contagem.set(topico.nome, (contagem.get(topico.nome) ?? 0) + 1);
      }
    }
  }
  return [...contagem.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([nome]) => nome);
}

const CHAVES_RESUMO = new Set([
  "decidimos", "decidido", "aprovado", "prazo", "lancamento", "entrega",
  "orcamento", "combinado", "fechado", "pendente", "risco",
]);

/** Resumo EXTRATIVO: as 3 frases de maior peso, na ordem dita. */
export function resumir(reuniao: Reuniao): string {
  const candidatas: { ordem: number; peso: number; frase: string }[] = [];
  let ordem = 0;
  for (const fala of reuniao.falas) {
    for (const frase of frasesDe(fala.texto)) {
      let peso = 0;
      for (const p of palavrasDe(frase)) if (CHAVES_RESUMO.has(p)) peso += 2;
      candidatas.push({ ordem: ordem++, peso, frase: mascararSegredos(frase) });
    }
  }
  if (candidatas.length === 0) return "Transcrição sem frases aproveitáveis para resumo.";
  const escolhidas = [...candidatas]
    .sort((a, b) => b.peso - a.peso || a.ordem - b.ordem)
    .slice(0, 3)
    .sort((a, b) => a.ordem - b.ordem);
  return escolhidas.map((c) => `${c.frase}.`).join(" ");
}

export function gerarAta(reuniao: Reuniao): Ata {
  if (!reuniao.consentimento) {
    throw new ErroAta(
      "consentimento não registrado: declare consentimento=true (JSON) ou 'Consentimento: sim' (texto) " +
        "só se a gravação foi consentida por quem participou — sem isso a Ponte de Vídeo não projeta a reunião",
    );
  }
  const decisoes: Decisao[] = [];
  const tarefas: Tarefa[] = [];
  const pendencias: Pendencia[] = [];
  const vistos = new Set<string>();

  for (const fala of reuniao.falas) {
    for (const frase of frasesDe(fala.texto)) {
      const norm = ` ${normalizar(frase)} `;
      const chave = `${normalizar(fala.falante)}|${norm}`;
      if (vistos.has(chave)) continue;
      const trecho = mascararSegredos(frase);
      if (contemAlgum(norm, MARCADORES_DECISAO)) {
        decisoes.push({ texto: trecho, quemDisse: fala.falante, trecho });
        vistos.add(chave);
      } else if (contemAlgum(norm, MARCADORES_PENDENCIA)) {
        pendencias.push({ texto: trecho, quemDisse: fala.falante, trecho });
        vistos.add(chave);
      } else if (contemAlgum(norm, MARCADORES_TAREFA)) {
        tarefas.push({
          descricao: trecho,
          responsavel: detectarResponsavel(frase, fala.falante, reuniao.participantes),
          prazo: extrairPrazo(frase, reuniao.data),
          trecho,
        });
        vistos.add(chave);
      }
    }
  }

  const porFalante = new Map<string, { falante: string; falas: number; palavras: number }>();
  for (const fala of reuniao.falas) {
    const atual = porFalante.get(fala.falante) ?? { falante: fala.falante, falas: 0, palavras: 0 };
    atual.falas += 1;
    atual.palavras += palavrasDe(fala.texto).length;
    porFalante.set(fala.falante, atual);
  }
  const participacao = [...porFalante.values()].sort(
    (a, b) => b.palavras - a.palavras || a.falante.localeCompare(b.falante),
  );

  const tempos = reuniao.falas.map((f) => f.inicioSeg).filter((t): t is number => t !== undefined);
  const duracaoSeg = tempos.length >= 2 ? Math.max(...tempos) - Math.min(...tempos) : null;

  const alertas: string[] = [];
  if (decisoes.length === 0) alertas.push("nenhuma decisão detectada: reunião sem decisão é só conversa — confira a transcrição");
  if (tarefas.some((t) => t.prazo === null)) {
    alertas.push("há tarefa sem prazo dito na reunião: combine a data antes de ela virar pendência");
  }
  const calados = reuniao.participantes.filter((p) => !porFalante.has(p));
  if (calados.length > 0) {
    alertas.push(`participante(s) sem fala na transcrição: ${calados.join(", ")}`);
  }

  return {
    titulo: reuniao.titulo,
    data: reuniao.data,
    participantes: reuniao.participantes,
    duracaoSeg,
    pauta: detectarPauta(reuniao),
    resumo: resumir(reuniao),
    decisoes,
    tarefas,
    pendencias,
    participacao,
    alertas,
    origem: "transcrição local fornecida pelo usuário (este agente não grava nem transcreve vídeo)",
  };
}

// ---------- saídas ----------

export function ataMarkdown(ata: Ata): string {
  const linhas: string[] = [];
  linhas.push(`# Ata — ${ata.titulo}`, "");
  linhas.push(`- **Data:** ${ata.data}`);
  linhas.push(`- **Participantes:** ${ata.participantes.join(", ")}`);
  if (ata.duracaoSeg !== null) {
    linhas.push(`- **Duração (pelos tempos da transcrição):** ${Math.floor(ata.duracaoSeg / 60)}min${String(ata.duracaoSeg % 60).padStart(2, "0")}s`);
  }
  if (ata.pauta.length > 0) linhas.push(`- **Pauta:** ${ata.pauta.join(", ")}`);
  linhas.push("", "## Resumo", "", ata.resumo, "");
  linhas.push("## Decisões", "");
  if (ata.decisoes.length === 0) linhas.push("- _Nenhuma decisão detectada._");
  for (const d of ata.decisoes) linhas.push(`- ${d.texto} _(${d.quemDisse})_`);
  linhas.push("", "## Tarefas", "");
  if (ata.tarefas.length === 0) linhas.push("- _Nenhuma tarefa detectada._");
  for (const t of ata.tarefas) {
    linhas.push(`- [ ] **${t.responsavel}** — ${t.descricao}${t.prazo ? ` _(prazo: ${t.prazo})_` : " _(sem prazo dito)_"}`);
  }
  linhas.push("", "## Pendências", "");
  if (ata.pendencias.length === 0) linhas.push("- _Nenhuma pendência detectada._");
  for (const p of ata.pendencias) linhas.push(`- ${p.texto} _(${p.quemDisse})_`);
  linhas.push("", "## Participação", "");
  for (const p of ata.participacao) {
    linhas.push(`- ${p.falante}: ${p.falas} fala(s), ${p.palavras} palavras`);
  }
  if (ata.alertas.length > 0) {
    linhas.push("", "## Alertas", "");
    for (const a of ata.alertas) linhas.push(`- ⚠ ${a}`);
  }
  linhas.push("", `---`, `_Gerada pelo ARA 637 · Ponte de Vídeo a partir de ${ata.origem}._`, "");
  return linhas.join("\n");
}

export function relatorioTexto(ata: Ata): string {
  const linhas: string[] = [];
  linhas.push(`ARA 637 · Ponte de Vídeo — ata da reunião`);
  linhas.push(`${ata.titulo} · ${ata.data} · ${ata.participantes.join(", ")}`);
  if (ata.pauta.length > 0) linhas.push(`Pauta: ${ata.pauta.join(", ")}`);
  linhas.push("", "Resumo (extrativo, frases da própria transcrição):", `  ${ata.resumo}`, "");
  linhas.push(`Decisões (${ata.decisoes.length}):`);
  for (const d of ata.decisoes) linhas.push(`  • ${d.texto} (${d.quemDisse})`);
  linhas.push("", `Tarefas (${ata.tarefas.length}):`);
  for (const t of ata.tarefas) {
    linhas.push(`  ☐ ${t.responsavel} — ${t.descricao}${t.prazo ? ` [prazo ${t.prazo}]` : " [sem prazo]"}`);
  }
  linhas.push("", `Pendências (${ata.pendencias.length}):`);
  for (const p of ata.pendencias) linhas.push(`  • ${p.texto} (${p.quemDisse})`);
  for (const a of ata.alertas) linhas.push(`⚠ ${a}`);
  linhas.push("", `Origem: ${ata.origem}.`);
  return linhas.join("\n") + "\n";
}
