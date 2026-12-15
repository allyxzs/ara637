// pagina.ts — página-objeto: um projetor de cinema antigo, com os
// dois rolos de filme girando e o feixe de luz atravessando a sala
// escura até a tela de projeção, onde a ata aparece. A transcrição
// entra como "roteiro" embaixo do projetor; a tira de filme corre
// no rodapé. Sem CDN, sem fonte externa.

const TEXTO_DEMO = `Título: Planejamento do lançamento da loja
Data: 2026-12-15
Participantes: Ana, Bruno, Carla
Consentimento: sim
[00:00] Ana: Bom dia, gente. Posso gravar a reunião para gerar a ata?
[00:10] Bruno: Pode sim. O roteiro do vídeo de lançamento está quase pronto.
[01:00] Ana: Decidimos lançar a loja no dia 22, com o escopo fechado de três produtos.
[02:00] Carla: Aprovado o orçamento de divulgação, dentro da verba combinada.
[03:00] Bruno: Eu fico com o roteiro final e vou enviar para revisão até sexta-feira.
[04:00] Carla: Vou montar a página de vendas em 3 dias e te mando o link amanhã.
[05:20] Ana: Bruno precisa confirmar o fornecedor das caixas, isso ficou pendente desde a semana passada.
[06:40] Bruno: Verdade, ainda estamos aguardando a resposta do fornecedor sobre o prazo de entrega.
[07:50] Ana: Então fechado: lançamento dia 22, cada um com sua tarefa e prazo.`;

export function paginaHtml(): string {
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>ARA 637 · Ponte de Vídeo — projetor de cinema</title>
<style>
  * { box-sizing: border-box; }
  body { margin:0; font-family: Georgia, "Times New Roman", serif;
    background:#0e0d12 radial-gradient(ellipse at 78% 30%, #221e2e 0%, #0e0d12 65%);
    color:#f0e6cc; min-height:100vh; overflow-x:hidden; }
  header { text-align:center; padding:24px 16px 2px; }
  header h1 { margin:0; font-size:30px; letter-spacing:.5px; }
  header p { margin:6px 0 0; color:#a89c80; font-style:italic; }
  .sala { display:flex; gap:0; align-items:flex-start; justify-content:center;
    flex-wrap:wrap; padding:20px 16px 8px; max-width:1240px; margin:0 auto; }

  /* ---- projetor ---- */
  .cabine { width:380px; padding-top:6px; }
  .projetor { position:relative; height:250px; }
  .rolo { position:absolute; width:132px; height:132px; border-radius:50%;
    background:radial-gradient(circle, #3a3644 0 18%, #17151e 19% 100%);
    border:5px solid #4c465c; box-shadow:0 14px 28px rgba(0,0,0,.7), inset 0 0 24px #000; }
  .rolo::before { content:""; position:absolute; inset:14px; border-radius:50%;
    background:
      radial-gradient(circle at 50% 12%, #0e0d12 0 13px, transparent 14px),
      radial-gradient(circle at 88% 50%, #0e0d12 0 13px, transparent 14px),
      radial-gradient(circle at 50% 88%, #0e0d12 0 13px, transparent 14px),
      radial-gradient(circle at 12% 50%, #0e0d12 0 13px, transparent 14px);
    animation:girar 7s linear infinite; }
  .rolo-a { left:26px; top:0; }
  .rolo-b { left:196px; top:0; }
  .rolo-b::before { animation-direction:reverse; }
  @keyframes girar { to { transform:rotate(360deg); } }
  .corpo { position:absolute; left:88px; top:128px; width:190px; height:92px;
    background:linear-gradient(160deg,#33303e,#14121a 65%);
    border:3px solid #4c465c; border-radius:14px;
    box-shadow:0 18px 34px rgba(0,0,0,.75); }
  .corpo .lente { position:absolute; right:-34px; top:26px; width:38px; height:38px;
    border-radius:50%; background:radial-gradient(circle at 40% 40%, #ffeeb8, #c9a227 55%, #5c4a10);
    border:4px solid #4c465c; box-shadow:0 0 26px 6px rgba(255,226,140,.55); }
  .corpo .placa { position:absolute; left:16px; top:14px; color:#c9a227;
    font-size:13px; letter-spacing:2px; }
  .corpo .contador { position:absolute; left:16px; bottom:12px; color:#a89c80; font-size:12.5px; }
  .tripe { margin:0 auto; width:220px; height:64px; position:relative; }
  .tripe::before,.tripe::after { content:""; position:absolute; top:0; width:8px; height:70px;
    background:#33303e; border-radius:4px; }
  .tripe::before { left:34px; transform:rotate(14deg); }
  .tripe::after { right:34px; transform:rotate(-14deg); }

  /* ---- feixe de luz ---- */
  .feixe { flex:0 1 150px; height:300px; margin-top:104px; min-width:60px;
    background:linear-gradient(to right, rgba(255,232,160,.34), rgba(255,232,160,.05));
    clip-path:polygon(0 46%, 100% 4%, 100% 96%, 0 56%); }

  /* ---- tela de projeção ---- */
  .tela-moldura { width:470px; }
  .tela { background:#f4ecd4; color:#2c2412; border-radius:6px; min-height:392px;
    padding:22px 26px; box-shadow:0 0 60px rgba(255,238,184,.22), 0 22px 40px rgba(0,0,0,.7);
    border:6px solid #26232e; }
  .tela h2 { margin:0 0 4px; font-size:21px; text-align:center; }
  .tela .sub { text-align:center; color:#7a6a44; font-size:13px; margin-bottom:12px; }
  .tela h3 { margin:14px 0 5px; font-size:15px; letter-spacing:1px; color:#7a2e22; }
  .tela p, .tela li { font-size:14px; line-height:1.5; }
  .tela ul { margin:4px 0; padding-left:20px; }
  .tela .vazio { text-align:center; color:#7a6a44; padding-top:110px; font-style:italic; }
  .rolo-tela { height:14px; margin:0 30px; border-radius:7px;
    background:linear-gradient(#4c465c,#26232e); }

  /* ---- roteiro (transcrição) ---- */
  .roteiro { max-width:900px; margin:8px auto 0; padding:0 16px; }
  .roteiro .folha { background:#efe3c2; color:#33270f; border-radius:4px; padding:18px 22px;
    box-shadow:0 18px 34px rgba(0,0,0,.55); transform:rotate(.4deg); }
  .roteiro h2 { margin:0 0 4px; font-size:18px; }
  .roteiro p { margin:0 0 10px; font-size:13.5px; color:#6b5726; }
  .roteiro textarea { width:100%; height:190px; border:1px solid #b8a06a; border-radius:3px;
    background:rgba(255,252,240,.8); font-family:"Courier New",monospace; font-size:12.5px;
    line-height:1.5; padding:10px; color:#33270f; resize:vertical; }
  .rodar { margin-top:12px; width:100%; padding:12px; font-family:Georgia,serif; font-size:16px;
    background:#17151e; color:#f0e6cc; border:2px solid #c9a227; border-radius:24px; cursor:pointer; }
  .rodar:hover { background:#26232e; }
  .erro { color:#a03a2a; font-weight:bold; min-height:20px; margin-top:8px; font-size:14px; }
  .baixar { display:none; margin-top:10px; text-align:center; }
  .baixar button { font-family:Georgia,serif; font-size:14px; padding:8px 18px;
    background:transparent; color:#33270f; border:2px solid #7a2e22; border-radius:18px; cursor:pointer; }

  /* ---- tira de filme ---- */
  .pelicula { margin:26px 0 0; height:54px; background:#17151e; overflow:hidden;
    border-top:2px solid #26232e; border-bottom:2px solid #26232e; }
  .pelicula .furos { height:14px; background:repeating-linear-gradient(to right,
    transparent 0 10px, #3a3644 10px 26px, transparent 26px 42px); }
  .pelicula .quadros { height:26px; background:repeating-linear-gradient(to right,
    #26232e 0 52px, #17151e 52px 60px); }
  footer { text-align:center; color:#a89c80; font-size:13px; padding:16px 20px 30px; }
</style>
</head>
<body>
<header>
  <h1>ARA 637 · Ponte de Vídeo</h1>
  <p>Reuniões gravadas virando atas e tarefas — o projetor roda, a ata acende na tela.</p>
</header>

<div class="sala">
  <section class="cabine" aria-label="Projetor de cinema antigo">
    <div class="projetor">
      <div class="rolo rolo-a"></div>
      <div class="rolo rolo-b"></div>
      <div class="corpo">
        <div class="placa">PONTE DE VÍDEO</div>
        <div class="contador">127.0.0.1:6370 · 24 quadros/s</div>
        <div class="lente"></div>
      </div>
    </div>
    <div class="tripe"></div>
  </section>

  <div class="feixe" aria-hidden="true"></div>

  <section class="tela-moldura">
    <div class="rolo-tela"></div>
    <div class="tela" id="tela">
      <p class="vazio">A tela está em branco.<br>Coloque o roteiro no projetor e aperte o botão.</p>
    </div>
    <div class="rolo-tela"></div>
  </section>
</div>

<section class="roteiro">
  <div class="folha">
    <h2>Roteiro — a transcrição da reunião</h2>
    <p>Cole a transcrição local, com falantes e tempos (e <em>Consentimento: sim</em>).
    Este agente não grava nem transcreve vídeo: ele lê o que já existe na sua máquina.</p>
    <textarea id="transcricao" spellcheck="false">${TEXTO_DEMO}</textarea>
    <button class="rodar" id="rodar">▶ Rodar o projetor e gerar a ata</button>
    <div class="baixar" id="baixar"><button id="baixar-md">Baixar a ata em Markdown (.md)</button></div>
    <div class="erro" id="erro"></div>
  </div>
</section>

<div class="pelicula" aria-hidden="true"><div class="furos"></div><div class="quadros"></div><div class="furos"></div></div>
<footer>Tudo local e privado: nada sai de 127.0.0.1. O resumo é extrativo — frases da própria
transcrição, nada inventado. Segredos citados na reunião são mascarados na ata.</footer>

<script>
let markdownAtual = '';
function esc(s){ const d=document.createElement('div'); d.textContent=s; return d.innerHTML; }
async function rodar() {
  const erro = document.getElementById('erro');
  erro.textContent = '';
  try {
    const resp = await fetch('/api/ata', {
      method: 'POST', headers: {'Content-Type':'application/json'},
      body: JSON.stringify({texto: document.getElementById('transcricao').value})
    });
    const dados = await resp.json();
    if (!resp.ok) { erro.textContent = dados.erro || 'o projetor engasgou'; return; }
    const a = dados.ata;
    markdownAtual = dados.markdown;
    const lista = (itens, f) => itens.length
      ? '<ul>' + itens.map(f).join('') + '</ul>' : '<p>— nenhuma —</p>';
    document.getElementById('tela').innerHTML =
      '<h2>Ata — ' + esc(a.titulo) + '</h2>' +
      '<div class="sub">' + esc(a.data) + ' · ' + esc(a.participantes.join(', ')) + '</div>' +
      '<p>' + esc(a.resumo) + '</p>' +
      '<h3>DECISÕES</h3>' + lista(a.decisoes, d => '<li>' + esc(d.texto) + ' <em>(' + esc(d.quemDisse) + ')</em></li>') +
      '<h3>TAREFAS</h3>' + lista(a.tarefas, t => '<li>☐ <strong>' + esc(t.responsavel) + '</strong> — ' +
        esc(t.descricao) + (t.prazo ? ' <em>[prazo ' + esc(t.prazo) + ']</em>' : ' <em>[sem prazo]</em>') + '</li>') +
      '<h3>PENDÊNCIAS</h3>' + lista(a.pendencias, p => '<li>' + esc(p.texto) + ' <em>(' + esc(p.quemDisse) + ')</em></li>');
    document.getElementById('baixar').style.display = 'block';
  } catch (e) {
    erro.textContent = 'a película arrebentou: ' + e.message;
  }
}
document.getElementById('rodar').addEventListener('click', rodar);
document.getElementById('baixar-md').addEventListener('click', () => {
  const blob = new Blob([markdownAtual], {type: 'text/markdown'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'ata.md';
  a.click();
  URL.revokeObjectURL(a.href);
});
</script>
</body>
</html>
`;
}
