// TELA MISSÃO — segue a estrutura da missão demo, que funcionou bem com os alunos.
//
// Endereço: #/missao/<id>/<camadas escolhidas>  (ex.: #/missao/s03-d1/2 = "10 minutos")
//
// ETAPA 1 · PREPARAÇÃO
//   Objetivo da missão → "Como fazer" em 3 passos → (vídeo, se o molde tiver) →
//   Expressões da missão (cada uma com áudio, tradução, exemplo e tradução do exemplo).
//
// ETAPA 2 · CONVERSA (no estilo do WhatsApp)
//   A Emma "digita", manda um texto e depois uma MENSAGEM DE VOZ com a pergunta.
//   Embaixo do áudio, três ajudas: Ouvir mais devagar · Transcrição · Dicas para responder.
//   Depois vem a tarefa ("Sua missão: …") e o aluno responde por ÁUDIO ou TEXTO.
//   A Emma reage à resposta e aparece o painel: checklist, resposta-modelo,
//   enviar à comunidade e, se o aluno escolheu 10 ou 15 min, a próxima parte.
//   Com 5 min a missão termina na 1ª parte; com 10 min, na 2ª; com 15 min, na 3ª.
//
// O XP aqui ainda é só visual; no Passo 4 ele passa a ser salvo no Supabase.

import { icones, retrato } from '../componentes/icones.js';
import { esc, mostrarXp, tocar, tocarComProgresso, duracaoFala, formatarTempo, onda, horaAgora } from '../componentes/util.js';
import { criarGravador, podeGravar, compartilhar, baixar } from '../componentes/gravador.js';
import { lerId, lerMissao, lerCurso, diaAtual, liberado, NOMES_MOLDE, infoSemana, lerBarril, lerEstrategias } from '../conteudo.js';
import { registrarXp, partesFeitas, hojeBR } from '../dados.js';

const XP_COMUNIDADE = 5;
const CORES_PASSOS = ['var(--dourado)', 'var(--teal)', 'var(--verde)', 'var(--cobre)', 'var(--dourado-escuro)'];

// Deixa em destaque, dentro de um texto, as expressões da missão.
function destacar(html, expressoes) {
  (expressoes || []).forEach((e) => String(e.t).split(' / ').forEach((parte) => {
    const chave = parte.replace(/…/g, '').trim();
    if (chave.length < 3) return;
    html = html.replace(new RegExp(chave.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), (achado) => `<mark>${achado}</mark>`);
  }));
  return html;
}
const NOMES = { emma: 'Emma', leo: 'Leo' };

export const telaMissao = {
  telaCheia: true,

  // Lê o id do endereço (#/missao/s01-d1/2), confere se o dia já foi liberado e abre o JSON.
  async carregar(param) {
    const [id, partes, origem] = String(param || '').split('/');
    const pos = lerId(id);
    if (!pos) return { erro: 'Missão não encontrada.' };
    const hoje = await diaAtual();
    // A página de pré-visualização (#/previa) pode abrir qualquer dia, para você conferir antes.
    if (origem !== 'previa' && !liberado(pos.semana, pos.dia, hoje)) return { erro: 'Esta missão ainda não foi liberada.' };
    const [missao, curso, feitas] = await Promise.all([lerMissao(pos.semana, pos.dia), lerCurso(), partesFeitas(id)]);
    if (!missao) return { erro: 'Esta missão ainda está sendo preparada.' };
    // Conteúdos do Barril e técnica da semana: só carrega se a missão usar.
    const [barril, estrategias] = await Promise.all([
      (missao.barril || []).length ? lerBarril() : [],
      missao.estrategia ? lerEstrategias() : []
    ]);
    const conteudos = (missao.barril || []).map((c) => barril.find((b) => b.codigo === c)).filter(Boolean);
    const tecnica = estrategias.find((t) => t.id === missao.estrategia) || null;
    return { missao, partes, feitas, semana: infoSemana(curso, pos.semana), conteudos, tecnica };
  },

  html(_, dados) {
    if (dados.erro) {
      return `<div style="padding:24px 16px;display:flex;flex-direction:column;gap:12px">
        <h1 class="titulo" style="font-size:20px">${esc(dados.erro)}</h1>
        <a class="botao botao-dourado" href="#/hoje">Voltar para Hoje</a></div>`;
    }
    const m = dados.missao;
    return `
      <div class="missao-topo">
        <a href="#/hoje" class="botao-icone" style="border:none" aria-label="Sair da missão">${icones.fechar()}</a>
        <div class="cresce">
          <div class="titulo" style="font-size:16px">${esc(m.titulo)}</div>
          <div class="texto-suave" id="rotuloEtapa" style="font-size:12px"></div>
        </div>
        <div class="linha" style="gap:4px;background:var(--madeira-2);border:1px solid var(--borda-forte);border-radius:999px;padding:6px 10px">
          ${icones.estrela(14, '#E2C27A')}<span class="xp" style="font-size:13px" id="xpSessao">0 XP</span>
        </div>
      </div>
      <div class="missao-segmentos" id="segmentos"></div>
      <div id="etapa" class="etapa"></div>
    `;
  },

  ligar(raiz, _, dados) {
    if (dados.erro) return;
    const m = dados.missao;
    const semanaAtual = dados.semana;
    const nome = NOMES[m.personagem] || 'Emma';
    // Quantas partes (camadas) o aluno escolheu na tela Hoje: 5 min = 1, 10 min = 2, 15 min = 3.
    // A missão termina quando ele completa essas partes; não há botão para ir além.
    const alvo = Math.min(m.camadas.length, Math.max(1, Number(dados.partes) || 1));
    const minutosTotais = m.camadas.slice(0, alvo).reduce((soma, c) => soma + c.minutos, 0);

    // ----- de onde começar -----
    // Se o aluno já fez partes desta missão (ex.: fez a de 5 min e agora escolheu 10 min),
    // a conversa começa direto na primeira parte que falta. Se já fez todas as escolhidas,
    // começa do início, só para praticar (sem XP de novo).
    const feitas = new Set(dados.feitas || []);
    let inicio = 0;
    while (inicio < alvo && feitas.has(inicio + 1)) inicio++;
    const tudoFeito = inicio >= alvo;
    if (tudoFeito) inicio = 0;

    // ----- estado -----
    let camada = inicio;
    let respondeu = false;
    let ultima = null;          // { tipo: 'audio', blob } ou { tipo: 'texto', texto }
    let xpSessao = 0;
    let compartilhou = false;
    let pararSom = null;        // para o áudio que estiver tocando
    let limparGravacao = null;  // desliga o microfone ao sair da tela
    const temporizadores = [];  // "digitando…" etc.; cancelados ao sair da tela

    const $ = (s) => raiz.querySelector(s);
    const esperar = (ms) => new Promise((ok) => temporizadores.push(setTimeout(ok, ms)));

    // Registra o XP no banco. Só soma e anima se for XP novo (refazer não dá XP de novo).
    async function somarXp(qtd, registro) {
      const novo = await registrarXp(registro);
      if (!novo) return;
      xpSessao += qtd;
      $('#xpSessao').textContent = `${xpSessao} XP`;
      mostrarXp(qtd);
    }

    function desenharTopo(etapa) {
      const c = m.camadas[camada];
      $('#rotuloEtapa').textContent = etapa === 'prep'
        ? `Missão de ${minutosTotais} min`
        : `Parte ${camada + 1} de ${alvo} · missão de ${minutosTotais} min`;
      if (etapa === 'prep' && !tudoFeito && inicio > 0) $('#rotuloEtapa').textContent = `Missão de ${minutosTotais} min · continua da parte ${inicio + 1}`;
      // Só aparecem as partes que o aluno escolheu (5 min = 1, 10 min = 2, 15 min = 3).
      $('#segmentos').style.gridTemplateColumns = `repeat(${alvo}, minmax(0, 1fr))`;
      $('#segmentos').innerHTML = m.camadas.slice(0, alvo).map((_, i) => `<div class="${(etapa !== 'prep' && i <= camada) || (!tudoFeito && feitas.has(i + 1)) ? 'feito' : ''}"></div>`).join('');
    }

    // =====================================================================
    // ETAPA 1 · PREPARAÇÃO
    // =====================================================================
    function mostrarPreparacao() {
      desenharTopo('prep');
      const v = m.video;
      // Os passos do "Como fazer" mudam conforme o que a missão tem (texto, vídeo…).
      const conteudos = dados.conteudos || [];
      const tecnica = dados.tecnica;
      const passos = [
        ...(m.molde === 'revisao' ? [['Revise os flashcards da semana', 'Na aba Estudo, deck desta semana. Leva uns 3 minutos']] : []),
        ...(conteudos.length ? [[conteudos.length > 1 ? 'Escolha um conteúdo' : 'Abra o conteúdo', tecnica ? `Use a técnica: ${esc(tecnica.nome)}` : 'Assista ou ouça uns minutos, sem pressão']] : []),
        ...(m.leitura ? [['Leia o texto', 'Ouça também, se quiser, e repare nas expressões destacadas']] : []),
        ...(v ? [['Assista ao vídeo', esc(v.instrucao || 'Preste atenção em como as pessoas falam')]] : []),
        ['Aprenda as expressões', 'Ouça cada uma e leia o exemplo'],
        [`Ouça a ${nome}`, 'Se precisar, use: mais devagar, transcrição e dicas'],
        [`Responda a ${nome}`, 'Por áudio ou texto, falando de você']
      ];
      $('#etapa').innerHTML = `
        <div class="prep">
          <span class="rotulo" style="color:var(--suave)">${esc(semanaAtual.rotulo)} · ${esc(semanaAtual.regiao)} · ${esc(NOMES_MOLDE[m.molde] || m.molde)}</span>
          ${tudoFeito ? '<div class="marco">Você já completou esta missão. Pode refazer para praticar (sem XP novo).</div>'
            : inicio > 0 ? `<div class="marco">Você já fez ${inicio === 1 ? 'a parte 1' : `as partes 1 a ${inicio}`}. A conversa continua da parte ${inicio + 1}.</div>` : ''}
          <div class="objetivo"><b>Objetivo:</b> no fim desta missão, você vai conseguir <b>${esc(m.objetivo)}</b>, por áudio ou texto.</div>

          <h2 class="subtitulo">Como fazer</h2>
          <ol class="passos-missao">
            ${passos.map((p, i) => `<li><span class="n" style="background:${CORES_PASSOS[i % CORES_PASSOS.length]}">${i + 1}</span><div><b>${p[0]}</b><small>${p[1]}</small></div></li>`).join('')}
          </ol>

          ${m.leitura ? `
            <h2 class="subtitulo">Leia</h2>
            <article class="leitura">
              <div class="linha entre">
                <b class="leitura-titulo">${esc(m.leitura.titulo || '')}</b>
                <button class="botao-icone" id="ouvirLeitura" aria-label="Ouvir o texto">${icones.som()}</button>
              </div>
              ${m.leitura.autor ? `<span class="texto-suave" style="font-size:13px">${esc(m.leitura.autor)}</span>` : ''}
              ${m.leitura.texto.split(/\n\s*\n/).map((par) => `<p>${destacar(esc(par), m.expressoes)}</p>`).join('')}
              ${(m.leitura.glossario || []).length ? `
                <details class="glossario"><summary>Palavras úteis do texto</summary>
                  ${m.leitura.glossario.map((g) => `<div><b>${esc(g.t)}</b> · ${esc(g.pt)}</div>`).join('')}
                </details>` : ''}
            </article>` : ''}

          ${v ? `
            <h2 class="subtitulo">Assista</h2>
            <p class="texto-suave" style="margin:0;font-size:14px">${esc(v.instrucao || '')}</p>
            <iframe class="video" src="https://www.youtube-nocookie.com/embed/${esc(v.id)}?rel=0&playsinline=1${v.inicio ? `&start=${v.inicio}` : ''}${v.fim ? `&end=${v.fim}` : ''}" title="Vídeo da missão" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>` : ''}

          ${m.molde === 'revisao' ? `<a class="botao" href="#/estudo">Abrir os flashcards (aba Estudo)</a>` : ''}

          ${tecnica ? `
            <h2 class="subtitulo">Técnica da semana: ${esc(tecnica.nome)}</h2>
            <ol class="tecnica-passos">${tecnica.passos.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>
            <p class="texto-suave" style="margin:0;font-size:13px">Ela fica guardada no Grimório de Técnicas, no seu perfil.</p>` : ''}

          ${conteudos.length ? `
            <h2 class="subtitulo">${conteudos.length > 1 ? 'Escolha um destes conteúdos' : 'Conteúdo da missão'}</h2>
            ${m.instrucaoBarril ? `<p class="texto-suave" style="margin:0;font-size:14px">${esc(m.instrucaoBarril)}</p>` : ''}
            ${conteudos.map((b) => `
              <a class="conteudo-missao" href="${esc(b.link)}" target="_blank" rel="noopener">
                <span class="rotulo" style="color:var(--suave)">${esc(b.tipo)} · ${esc(b.nivel)}</span>
                <b>${esc(b.titulo)}</b>
                <span class="texto-suave" style="font-size:14px">${esc(b.porque)}</span>
                <span class="abrir">Abrir ↗</span>
              </a>`).join('')}` : ''}

          <h2 class="subtitulo">Expressões da missão</h2>
          ${m.expressoes.map((e, i) => `
            <div class="expressao-item">
              <div class="cresce">
                <div class="expressao-t">${esc(e.t)}</div>
                <div class="expressao-pt">${esc(e.pt)}</div>
                <div class="expressao-ex">“${esc(e.ex)}”<i>${esc(e.exPt)}</i></div>
              </div>
              <button class="botao-icone" data-ouvir="${i}" aria-label="Ouvir o exemplo">${icones.som()}</button>
            </div>`).join('')}

          <button class="botao botao-dourado" id="irConversa" style="margin-top:8px;min-height:54px">Ir para a conversa com a ${nome}</button>
        </div>`;

      $('#etapa').querySelectorAll('[data-ouvir]').forEach((b) => b.addEventListener('click', () => {
        const e = m.expressoes[Number(b.dataset.ouvir)];
        tocar({ audio: e.audio, texto: e.ex });
      }));
      $('#ouvirLeitura')?.addEventListener('click', () => tocar({ audio: m.leitura.audio, texto: m.leitura.texto }));
      $('#irConversa').addEventListener('click', mostrarConversa);
    }

    // =====================================================================
    // ETAPA 2 · CONVERSA
    // =====================================================================
    function mostrarConversa() {
      pararSom?.();
      desenharTopo('chat');
      window.scrollTo(0, 0);
      $('#etapa').innerHTML = `
        <section class="chat" aria-label="Conversa com ${nome}">
          <div class="chat-topo">
            <div style="width:38px;height:38px;border-radius:50%;overflow:hidden;flex-shrink:0">${retrato(m.personagem, 38)}</div>
            <div class="cresce"><div style="font-size:16px;font-weight:600">${nome}</div><small id="statusContato">online</small></div>
          </div>
          <div class="chat-mensagens" id="mensagens" aria-live="polite">
            <span class="chat-data">HOJE</span>
          </div>
          <div class="chat-barra" id="barra" hidden></div>
        </section>
        <section class="painel-missao" id="painel" hidden></section>`;
      iniciarCamada();
    }

    // ----- peças da conversa -----
    const mensagens = () => $('#mensagens');
    function rolarParaBaixo() { requestAnimationFrame(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })); }
    function adicionar(html) {
      mensagens().insertAdjacentHTML('beforeend', html);
      rolarParaBaixo();
      return mensagens().lastElementChild;
    }

    async function digitando(ms) {
      $('#statusContato').textContent = 'digitando…';
      const bolinhas = adicionar('<div class="balao dela digitando" aria-label="digitando"><i></i><i></i><i></i></div>');
      await esperar(ms);
      bolinhas.remove();
      $('#statusContato').textContent = 'online';
    }

    // Balão de voz: botão play, "onda" que acende conforme toca, duração.
    function balaoVoz({ texto, audio, velocidade = 1, rotulo = '', de = m.personagem }) {
      const balao = adicionar(`
        <div class="balao dela">
          ${rotulo}
          <div class="balao-audio">
            <div style="width:40px;height:40px;border-radius:50%;overflow:hidden;flex-shrink:0">${retrato(de, 40)}</div>
            <button class="play" aria-label="Ouvir mensagem de voz">${icones.play()}</button>
            <div class="onda">${onda(26, 1.7)}</div>
          </div>
          <span class="hora">${formatarTempo(duracaoFala(texto, velocidade))} · ${horaAgora()}</span>
        </div>`);
      const botao = balao.querySelector('.play');
      const barras = [...balao.querySelectorAll('.onda span')];
      let tocando = false;
      botao.addEventListener('click', () => {
        if (tocando) { pararSom?.(); return; }
        pararSom?.();
        tocando = true;
        botao.innerHTML = icones.pausa();
        pararSom = tocarComProgresso({
          audio, texto, velocidade,
          aoAvancar: (p) => barras.forEach((b, i) => b.classList.toggle('ouvida', i / barras.length <= p)),
          aoTerminar: () => { tocando = false; botao.innerHTML = icones.play(); pararSom = null; }
        });
      });
      return balao;
    }

    // ----- uma camada da conversa -----
    async function iniciarCamada() {
      const c = m.camadas[camada];
      respondeu = false;
      ultima = null;
      $('#painel').hidden = true;

      if (camada === inicio) adicionar(`<span class="chat-aviso">Responda por <b>áudio (+${c.xpAudio} XP)</b> ou por <b>texto (+${c.xpTexto} XP)</b></span>`);
      await digitando(900);
      adicionar(`<div class="balao dela">${esc(c.abertura)}<span class="hora">${horaAgora()}</span></div>`);
      await digitando(1000);
      balaoVoz({ texto: c.fala, audio: c.audio });

      // As três ajudas
      const ajudas = adicionar(`
        <div class="ajudas">
          <button class="ajuda" data-ajuda="lento">Ouvir mais devagar</button>
          <button class="ajuda" data-ajuda="transcricao">Transcrição</button>
          <button class="ajuda" data-ajuda="dicas">Dicas para responder</button>
        </div>`);
      ajudas.querySelectorAll('.ajuda').forEach((b) => b.addEventListener('click', () => usarAjuda(b.dataset.ajuda, b, ajudas)));

      adicionar(`<div class="tarefa"><span class="rotulo">Sua missão</span><div>${c.tarefa}</div></div>`);
      montarBarra();
    }

    function usarAjuda(tipo, botao, ajudas) {
      const c = m.camadas[camada];
      if (botao.classList.contains('usada') && tipo !== 'lento') return;
      botao.classList.add('usada');
      let painelAjuda = '';

      if (tipo === 'lento') {
        // Usa o arquivo lento do ElevenLabs, se existir; senão toca o normal a 75% da velocidade.
        const balao = balaoVoz({
          texto: c.fala,
          audio: c.audioLento || c.audio,
          velocidade: c.audioLento ? 1 : 0.75,
          rotulo: '<span class="rotulo" style="color:#027EB5;font-size:11px;display:block;margin-bottom:4px">Versão mais devagar</span>'
        });
        ajudas.parentNode.insertBefore(balao, ajudas.nextSibling);
        balao.querySelector('.play').click();
        return;
      }
      if (tipo === 'transcricao') {
        // Destaca na transcrição as expressões da missão.
        let texto = esc(c.fala);
        m.expressoes.forEach((e) => e.t.split(' / ').forEach((parte) => {
          const chave = parte.replace('…', '').trim();
          if (!chave) return;
          texto = texto.replace(new RegExp(chave.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), (achado) => `<mark>${achado}</mark>`);
        }));
        painelAjuda = `<div class="painel-ajuda"><span class="rotulo">Transcrição</span><div>${texto}</div></div>`;
      }
      if (tipo === 'dicas') {
        painelAjuda = `
          <div class="painel-ajuda">
            <span class="rotulo">Use na sua resposta</span>
            ${m.expressoes.map((e) => `<div class="dica"><b>${esc(e.t)}</b> · ${esc(e.pt)}</div>`).join('')}
            <span class="rotulo" style="margin-top:8px">Vocabulário extra</span>
            ${c.dicas.map((d) => `<div class="dica"><b>${esc(d.t)}</b> · ${esc(d.pt)}<i>“${esc(d.ex)}”</i></div>`).join('')}
          </div>`;
      }
      const tarefas = mensagens().querySelectorAll('.tarefa');
      tarefas[tarefas.length - 1].insertAdjacentHTML('beforebegin', painelAjuda);
      rolarParaBaixo();
    }

    // ----- barra de resposta (igual ao WhatsApp: o botão é microfone; vira "enviar" quando há texto) -----
    function montarBarra() {
      const barra = $('#barra');
      barra.hidden = false;
      barra.innerHTML = `
        <div class="chat-campo">
          <label for="campoTexto" class="oculto-visual">Responda em inglês</label>
          <textarea id="campoTexto" rows="1" placeholder="Responda em inglês…"></textarea>
        </div>
        <button class="chat-microfone" id="acao" aria-label="Gravar áudio">${icones.microfone()}</button>`;

      const campo = $('#campoTexto');
      const acao = $('#acao');
      campo.addEventListener('input', () => {
        campo.style.height = 'auto';
        campo.style.height = Math.min(campo.scrollHeight, 120) + 'px';
        const temTexto = !!campo.value.trim();
        acao.innerHTML = temTexto ? icones.enviar(22, '#FFFFFF') : icones.microfone();
        acao.setAttribute('aria-label', temTexto ? 'Enviar resposta escrita' : 'Gravar áudio');
      });
      acao.addEventListener('click', () => {
        if (respondeu) return;
        if (campo.value.trim()) responderComTexto(campo.value.trim());
        else comecarGravacao();
      });
    }

    function comecarGravacao() {
      if (!podeGravar()) { adicionar('<span class="chat-aviso">Este navegador não grava áudio. Escreva sua resposta.</span>'); return; }
      const gravador = criarGravador({
        aoTerminar: responderComAudio,
        aoErrar: (msg) => { adicionar(`<span class="chat-aviso">${esc(msg)}</span>`); montarBarra(); }
      });
      limparGravacao = () => gravador.cancelar();
      gravador.iniciar().then((ok) => {
        if (!ok) return;
        const barra = $('#barra');
        barra.innerHTML = `
          <div class="gravacao">
            <span class="ponto-gravando"></span>
            <span class="tempo-gravando" id="tempoGravando">0:00</span>
            <div class="nivel" id="nivel">${'<i></i>'.repeat(14)}</div>
            <button class="cancelar" id="cancelarGravacao">Cancelar</button>
          </div>
          <button class="chat-microfone" id="enviarGravacao" aria-label="Enviar áudio">${icones.enviar(22, '#FFFFFF')}</button>`;
        const barras = [...barra.querySelectorAll('#nivel i')];
        const relogio = setInterval(() => {
          const t = $('#tempoGravando');
          if (!t) { clearInterval(relogio); return; }
          t.textContent = formatarTempo(gravador.segundosGravados());
          const n = gravador.nivel();
          barras.forEach((b) => { b.style.height = `${4 + Math.random() * n * 22}px`; });
        }, 120);
        $('#cancelarGravacao').addEventListener('click', () => { clearInterval(relogio); gravador.cancelar(); montarBarra(); });
        $('#enviarGravacao').addEventListener('click', () => { clearInterval(relogio); gravador.parar(); });
      });
    }

    function responderComTexto(texto) {
      ultima = { tipo: 'texto', texto };
      adicionar(`<div class="balao minha">${esc(texto)}<span class="hora">${horaAgora()} ${icones.tiques()}</span></div>`);
      depoisDaResposta(m.camadas[camada].xpTexto);
    }

    function responderComAudio({ blob, segundos, url }) {
      ultima = { tipo: 'audio', blob };
      const balao = adicionar(`
        <div class="balao minha">
          <div class="balao-audio">
            <button class="play" aria-label="Ouvir sua resposta">${icones.play()}</button>
            <div class="onda">${onda(26, 2.3)}</div>
            <div style="width:40px;height:40px;border-radius:50%;background:var(--madeira-3);display:flex;align-items:center;justify-content:center;flex-shrink:0">${icones.escudo(22)}</div>
          </div>
          <span class="hora">${formatarTempo(segundos)} · ${horaAgora()} ${icones.tiques()}</span>
        </div>`);
      const botao = balao.querySelector('.play');
      const barras = [...balao.querySelectorAll('.onda span')];
      const player = new Audio(url);
      player.ontimeupdate = () => {
        const p = player.duration && isFinite(player.duration) ? player.currentTime / player.duration : 0;
        barras.forEach((b, i) => b.classList.toggle('ouvida', i / barras.length <= p));
      };
      player.onended = () => { botao.innerHTML = icones.play(); pararSom = null; };
      botao.addEventListener('click', () => {
        if (player.paused) {
          pararSom?.();
          player.currentTime = 0;
          player.play();
          botao.innerHTML = icones.pausa();
          pararSom = () => { player.pause(); botao.innerHTML = icones.play(); pararSom = null; };
        } else pararSom?.();
      });
      depoisDaResposta(m.camadas[camada].xpAudio);
    }

    async function depoisDaResposta(xp) {
      respondeu = true;
      limparGravacao = null;
      $('#barra').hidden = true;
      somarXp(xp, { chave: `missao:${m.id}:p${camada + 1}`, tipo: 'missao', quantidade: xp, missao: m.id, parte: camada + 1 });
      await digitando(1300);
      adicionar(`<div class="balao dela">${esc(m.camadas[camada].respostaEmma)}<span class="hora">${horaAgora()}</span></div>`);
      desenharPainel();
    }

    // ----- painel depois da resposta -----
    function desenharPainel() {
      const c = m.camadas[camada];
      // Só há próxima parte se o aluno escolheu mais tempo (10 ou 15 min) e ainda não chegou nela.
      const temProxima = camada + 1 < alvo;
      const proxima = temProxima ? m.camadas[camada + 1] : null;
      const painel = $('#painel');

      painel.hidden = false;
      painel.innerHTML = `
        <div class="checklist" role="group" aria-label="Confira sua resposta">
          <div class="linha entre"><b style="font-size:14px">Confira sua resposta</b>
            <button class="botao" id="verModelo" style="min-height:36px;border:none;color:var(--teal);padding:0">Ver resposta-modelo</button></div>
          ${c.checklist.map((item, i) => `<label><input type="checkbox" id="ck${i}">${esc(item)}</label>`).join('')}
          <div class="modelo" id="modelo" hidden>
            <div class="linha entre"><b style="font-size:13px">Resposta-modelo</b>
              <button class="botao-icone" id="ouvirModelo" style="width:36px;height:36px;border-color:var(--teal)" aria-label="Ouvir a resposta-modelo">${icones.som(16)}</button></div>
            <div>${esc(c.respostaModelo)}</div>
          </div>
        </div>
        <div class="linha" style="flex-wrap:wrap;gap:6px" role="group" aria-label="Quero feedback em">
          <span style="font-size:13px;color:var(--marrom-rotulo)">Feedback em:</span>
          ${['pronúncia', 'vocabulário', 'fluência'].map((f) => `<label style="font-size:13px;display:flex;align-items:center;gap:4px;min-height:32px"><input type="checkbox" class="feedback" value="${f}" style="accent-color:var(--teal)">${f}</label>`).join('')}
        </div>
        <div class="grade-2">
          <button class="botao-acao botao-escuro" id="comunidade">Enviar à comunidade<small>${compartilhou ? 'já enviado hoje' : `+${XP_COMUNIDADE} XP`}</small></button>
          ${temProxima
            ? `<button class="botao-acao botao-teal" id="aprofundar">Próxima parte · ${proxima.minutos} min<small>+${proxima.xpAudio} XP</small></button>`
            : `<a class="botao-acao botao-teal" href="#/hoje">Concluir missão<small>${xpSessao} XP nesta missão</small></a>`}
        </div>`;

      $('#verModelo').addEventListener('click', () => { const x = $('#modelo'); x.hidden = !x.hidden; });
      $('#ouvirModelo').addEventListener('click', () => tocar({ texto: c.respostaModelo }));
      $('#comunidade').addEventListener('click', enviarComunidade);
      $('#aprofundar')?.addEventListener('click', aprofundar);
      rolarParaBaixo();
    }

    // Legenda com a etiqueta da missão (#S03D1) e o tipo de feedback pedido.
    function legenda() {
      const pedidos = [...raiz.querySelectorAll('.feedback:checked')].map((i) => i.value);
      const etiqueta = `#S${String(m.semana).padStart(2, '0')}D${m.dia}`;
      return `${etiqueta} · ${semanaAtual.regiao} · ${m.titulo}${pedidos.length ? `\nQuero feedback em: ${pedidos.join(', ')}` : ''}`;
    }

    async function enviarComunidade() {
      const texto = ultima.tipo === 'texto' ? `${legenda()}\n\n${ultima.texto}` : legenda();
      const resultado = await compartilhar({ blob: ultima.tipo === 'audio' ? ultima.blob : null, texto, nomeArquivo: `missao-${m.id}` });
      const aviso = $('#comunidade small');
      if (resultado === 'ok') {
        // XP de comunidade: uma vez por dia, em qualquer missão.
        if (!compartilhou) { compartilhou = true; somarXp(XP_COMUNIDADE, { chave: `comunidade:${hojeBR()}`, tipo: 'comunidade', quantidade: XP_COMUNIDADE, missao: m.id }); }
        aviso.textContent = 'enviado';
      } else if (resultado === 'falhou' && ultima.tipo === 'audio') {
        baixar(ultima.blob, `missao-${m.id}`); // plano B
        aviso.textContent = 'áudio baixado: envie pelo WhatsApp';
      }
    }

    function aprofundar() {
      camada++;
      desenharTopo('chat');
      $('#painel').hidden = true;
      adicionar(`<span class="chat-data">Parte ${camada + 1} de ${alvo}</span>`);
      iniciarCamada();
    }

    // ----- começo -----
    mostrarPreparacao();

    // Limpeza ao sair da tela: para o som, desliga o microfone, cancela os "digitando…".
    return () => {
      pararSom?.();
      limparGravacao?.();
      temporizadores.forEach(clearTimeout);
      speechSynthesis?.cancel();
    };
  }
};
