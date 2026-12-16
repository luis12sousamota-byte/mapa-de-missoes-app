// TELA MISSÃO — input + conversa no estilo de app de mensagens + painel de conferência.
//
// Endereço: #/missao/<id>/<camadas escolhidas>  (ex.: #/missao/s03-d1/2 = "10 minutos")
// Fluxo de cada camada:
//   1. a Emma (ou o Leo) manda a mensagem;
//   2. o aluno responde por ÁUDIO (microfone) ou TEXTO (campo de digitação);
//   3. ganha XP e aparece o painel: checklist, resposta-modelo, enviar à comunidade, aprofundar.
// O XP aqui ainda é só visual; no Passo 4 ele passa a ser salvo no Supabase.

import { icones, retrato } from '../componentes/icones.js';
import { esc, mostrarXp, tocar, onda, horaAgora } from '../componentes/util.js';
import { criarGravador, podeGravar, compartilhar, baixar } from '../componentes/gravador.js';
import { missaoDoDia, semanaAtual } from '../dados-demo.js';

const XP_COMUNIDADE = 5;
const NOMES = { emma: 'Emma', leo: 'Leo' };

export const telaMissao = {
  telaCheia: true,

  html(param) {
    const m = missaoDoDia; // no Passo 3: buscar a missão pelo id que vem no endereço
    const nome = NOMES[m.personagem] || 'Emma';
    return `
      <div class="missao-topo">
        <a href="#/hoje" class="botao-icone" style="border:none" aria-label="Sair da missão">${icones.fechar()}</a>
        <div class="cresce">
          <div class="titulo" style="font-size:16px">${esc(m.titulo)}</div>
          <div class="texto-suave" id="rotuloCamada" style="font-size:12px"></div>
        </div>
        <div class="linha" style="gap:4px;background:var(--madeira-2);border:1px solid var(--borda-forte);border-radius:999px;padding:6px 10px">
          ${icones.estrela(14, '#E2C27A')}<span class="xp" style="font-size:13px" id="xpSessao">0 XP</span>
        </div>
      </div>
      <div class="missao-segmentos" id="segmentos"></div>

      <div class="input-missao" id="input"></div>

      <section class="chat" aria-label="Conversa com ${nome}">
        <div class="chat-topo">
          <div style="width:38px;height:38px;border-radius:50%;overflow:hidden;flex-shrink:0">${retrato(m.personagem, 38)}</div>
          <div class="cresce"><div style="font-size:16px;font-weight:600">${nome}</div><small>online</small></div>
        </div>
        <div class="chat-mensagens" id="mensagens" aria-live="polite">
          <span class="chat-data">HOJE</span>
        </div>
        <div class="chat-barra" id="barra">
          <form class="chat-campo" id="formTexto">
            <label for="campoTexto" class="oculto-visual">Escreva sua resposta</label>
            <input id="campoTexto" autocomplete="off" placeholder="Escreva sua resposta">
            <button class="chat-enviar" type="submit" aria-label="Enviar resposta escrita">${icones.enviar()}</button>
          </form>
          <button class="chat-microfone" id="microfone" aria-label="Gravar resposta em áudio">${icones.microfone()}</button>
        </div>
      </section>

      <section class="painel-missao" id="painel" hidden></section>
    `;
  },

  ligar(raiz, param) {
    const m = missaoDoDia;
    const [, alvoTexto] = String(param || '').split('/');
    const alvo = Math.min(3, Math.max(1, Number(alvoTexto) || 1)); // quantas camadas o aluno escolheu

    // ----- estado da missão -----
    let camada = 0;          // camada atual (0, 1 ou 2)
    let respondeu = false;
    let ultima = null;       // { tipo: 'audio', blob } ou { tipo: 'texto', texto }
    let xpSessao = 0;
    let compartilhou = false;
    let audioTocando = null;
    let limparGravador = null; // função que desliga o microfone ao sair da tela

    const $ = (s) => raiz.querySelector(s);
    const mensagens = $('#mensagens');
    const painel = $('#painel');

    function somarXp(qtd) {
      xpSessao += qtd;
      $('#xpSessao').textContent = `${xpSessao} XP`;
      mostrarXp(qtd);
    }

    // ----- topo: camadas -----
    function desenharTopo() {
      const c = m.camadas[camada];
      $('#rotuloCamada').textContent = `Camada ${camada + 1} de ${m.camadas.length} · ${c.minutos} min`;
      $('#segmentos').innerHTML = m.camadas.map((_, i) => `<div class="${i <= camada ? 'feito' : ''}"></div>`).join('');
    }

    // ----- input (vídeo, texto ou nada) -----
    function desenharInput() {
      const inp = m.camadas[camada].input;
      const caixa = $('#input');
      if (!inp) { caixa.innerHTML = ''; return; }
      if (inp.tipo === 'youtube' && inp.videoId) {
        // youtube-nocookie: versão do YouTube que não grava cookies de rastreamento antes do play.
        const ini = inp.inicio ? `&start=${inp.inicio}` : '';
        const fim = inp.fim ? `&end=${inp.fim}` : '';
        caixa.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${esc(inp.videoId)}?rel=0&playsinline=1${ini}${fim}" title="Vídeo da missão" allow="encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
      } else {
        // Sem vídeo (ou vídeo fora do ar): mostra o plano B em texto, com botão de ouvir.
        caixa.innerHTML = `
          <div class="cartao">
            <div class="linha entre"><span class="rotulo" style="color:var(--verde)">Leia ou ouça</span>
              <button class="botao-icone" id="ouvirInput" aria-label="Ouvir o texto">${icones.som()}</button></div>
            <p style="margin:0;font-size:15px">${esc(inp.planoB)}</p>
          </div>`;
        $('#ouvirInput').addEventListener('click', () => tocar({ texto: inp.planoB }));
      }
    }

    // ----- balões da conversa -----
    function adicionar(html) {
      mensagens.insertAdjacentHTML('beforeend', html);
      mensagens.lastElementChild.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }

    function mensagensDaCamada() {
      const c = m.camadas[camada];
      if (camada === 0) {
        adicionar(`<span class="chat-aviso">Responda por <b>áudio (+${c.xpAudio} XP)</b> ou por <b>texto (+${c.xpTexto} XP)</b></span>`);
      }
      c.mensagens.forEach((msg, i) => {
        const id = `msg${camada}-${i}`;
        // Mensagem de voz (o áudio do ElevenLabs entra no Passo 3; por enquanto, a voz do celular)
        adicionar(`
          <div class="balao dela">
            <div class="balao-audio">
              <div style="width:40px;height:40px;border-radius:50%;overflow:hidden;flex-shrink:0">${retrato(msg.de, 40)}</div>
              <button class="play" data-ouvir="${id}" aria-label="Ouvir mensagem de ${NOMES[msg.de]}">${icones.play()}</button>
              <div class="onda">${onda(24, 1.7 + i)}</div>
            </div>
            <span class="hora">${horaAgora()}</span>
          </div>
          <div class="balao dela">${esc(msg.texto)}<span class="hora">${horaAgora()}</span></div>`);
        mensagens.querySelector(`[data-ouvir="${id}"]`).addEventListener('click', () => tocar({ audio: msg.audio, texto: msg.texto }));
      });
    }

    // ----- respostas do aluno -----
    function responderComTexto(texto) {
      if (respondeu || !texto.trim()) return;
      ultima = { tipo: 'texto', texto: texto.trim() };
      adicionar(`<div class="balao minha">${esc(ultima.texto)}<span class="hora">${horaAgora()} ${icones.tiques()}</span></div>`);
      concluirResposta(m.camadas[camada].xpTexto);
    }

    function responderComAudio({ blob, segundos, url }) {
      ultima = { tipo: 'audio', blob };
      const id = `minha${camada}`;
      const dur = `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
      adicionar(`
        <div class="balao minha">
          <div class="balao-audio">
            <button class="play" data-meu="${id}" aria-label="Ouvir sua resposta">${icones.play()}</button>
            <div class="onda">${onda(24, 2.3)}</div>
            <div style="width:40px;height:40px;border-radius:50%;background:var(--madeira-3);display:flex;align-items:center;justify-content:center;flex-shrink:0">${icones.escudo(22)}</div>
          </div>
          <span class="hora">${dur} · ${horaAgora()} ${icones.tiques()}</span>
        </div>`);
      const botao = mensagens.querySelector(`[data-meu="${id}"]`);
      const player = new Audio(url);
      botao.addEventListener('click', () => {
        if (audioTocando && audioTocando !== player) audioTocando.pause();
        if (player.paused) { player.play(); audioTocando = player; botao.innerHTML = icones.pausa(); }
        else { player.pause(); botao.innerHTML = icones.play(); }
      });
      player.addEventListener('ended', () => { botao.innerHTML = icones.play(); });
      concluirResposta(m.camadas[camada].xpAudio);
    }

    function concluirResposta(xp) {
      respondeu = true;
      somarXp(xp);
      $('#barra').hidden = true;
      desenharPainel();
    }

    // ----- painel de conferência -----
    function desenharPainel() {
      const c = m.camadas[camada];
      const temProxima = camada + 1 < m.camadas.length;
      const proxima = temProxima ? m.camadas[camada + 1] : null;
      const sugerida = camada + 1 < alvo; // o aluno escolheu mais tempo do que já fez

      painel.hidden = false;
      painel.innerHTML = `
        <div class="checklist" role="group" aria-label="Confira sua resposta">
          <div class="linha entre"><b style="font-size:14px">Confira sua resposta</b>
            <button class="botao" id="verModelo" style="min-height:36px;border:none;color:var(--teal);padding:0">Ver resposta-modelo</button></div>
          ${c.checklist.map((item, i) => `<label><input type="checkbox" id="ck${i}">${esc(item)}</label>`).join('')}
          <div class="modelo" id="modelo" hidden>${esc(c.respostaModelo)}</div>
        </div>
        <div class="linha" style="flex-wrap:wrap;gap:6px" role="group" aria-label="Quero feedback em">
          <span style="font-size:13px;color:var(--marrom-rotulo)">Feedback em:</span>
          ${['pronúncia', 'vocabulário', 'fluência'].map((f) => `<label style="font-size:13px;display:flex;align-items:center;gap:4px;min-height:32px"><input type="checkbox" class="feedback" value="${f}" style="accent-color:var(--teal)">${f}</label>`).join('')}
        </div>
        <div class="grade-2">
          <button class="botao-acao botao-escuro" id="comunidade">Enviar à comunidade<small>${compartilhou ? 'já enviado hoje' : `+${XP_COMUNIDADE} XP`}</small></button>
          ${temProxima
            ? `<button class="botao-acao botao-teal" id="aprofundar">${sugerida ? 'Continuar' : 'Aprofundar'} · ${proxima.minutos} min<small>+${proxima.xpAudio} XP</small></button>`
            : `<a class="botao-acao botao-teal" href="#/hoje">Concluir missão<small>${xpSessao} XP hoje</small></a>`}
        </div>
        ${temProxima && !sugerida ? `<a href="#/hoje" style="text-align:center;font-size:14px;color:var(--marrom-rotulo);min-height:32px">Terminar por hoje</a>` : ''}
      `;

      painel.querySelector('#verModelo').addEventListener('click', () => {
        const caixa = painel.querySelector('#modelo');
        caixa.hidden = !caixa.hidden;
      });
      painel.querySelector('#comunidade').addEventListener('click', enviarComunidade);
      painel.querySelector('#aprofundar')?.addEventListener('click', aprofundar);
      painel.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }

    // Monta a legenda com a etiqueta da missão (#S03D1) e o tipo de feedback pedido.
    function legenda() {
      const pedidos = [...painel.querySelectorAll('.feedback:checked')].map((i) => i.value);
      const etiqueta = `#S${String(m.semana).padStart(2, '0')}D${m.dia}`;
      const pergunta = m.camadas[camada].mensagens.at(-1)?.texto || '';
      return `${etiqueta} · ${semanaAtual.regiao}\n“${pergunta}”${pedidos.length ? `\nQuero feedback em: ${pedidos.join(', ')}` : ''}`;
    }

    async function enviarComunidade() {
      const texto = ultima.tipo === 'texto' ? `${legenda()}\n\n${ultima.texto}` : legenda();
      const resultado = await compartilhar({ blob: ultima.tipo === 'audio' ? ultima.blob : null, texto, nomeArquivo: `missao-${m.id}` });
      if (resultado === 'ok') {
        if (!compartilhou) { compartilhou = true; somarXp(XP_COMUNIDADE); }
        painel.querySelector('#comunidade small').textContent = 'enviado';
      } else if (resultado === 'falhou' && ultima.tipo === 'audio') {
        baixar(ultima.blob, `missao-${m.id}`); // plano B: baixa o áudio para mandar pelo WhatsApp
        painel.querySelector('#comunidade small').textContent = 'áudio baixado: envie pelo WhatsApp';
      }
    }

    function aprofundar() {
      camada++;
      respondeu = false;
      ultima = null;
      painel.hidden = true;
      $('#barra').hidden = false;
      desenharTopo();
      desenharInput();
      mensagensDaCamada();
    }

    // ----- barra de resposta -----
    $('#formTexto').addEventListener('submit', (e) => {
      e.preventDefault();
      const campo = $('#campoTexto');
      responderComTexto(campo.value);
      campo.value = '';
      campo.blur();
    });

    const botaoMic = $('#microfone');
    if (!podeGravar()) {
      botaoMic.hidden = true; // aparelho sem gravador: fica só a resposta escrita
    } else {
      const gravador = criarGravador({
        aoTerminar: responderComAudio,
        aoErrar: (msg) => adicionar(`<span class="chat-aviso">${esc(msg)}</span>`)
      });
      botaoMic.addEventListener('click', async () => {
        if (gravador.gravando()) {
          gravador.parar();
          botaoMic.classList.remove('gravando');
          botaoMic.innerHTML = icones.microfone();
          $('#formTexto').hidden = false;
          $('#avisoGravando')?.remove();
        } else if (!respondeu && await gravador.iniciar()) {
          botaoMic.classList.add('gravando');
          botaoMic.innerHTML = icones.parar();
          botaoMic.setAttribute('aria-label', 'Parar a gravação');
          $('#formTexto').hidden = true;
          $('#barra').insertAdjacentHTML('afterbegin', '<span class="chat-gravando cresce" id="avisoGravando">Gravando… toque para parar</span>');
        }
      });
      // Se o aluno sair da tela gravando, desliga o microfone.
      limparGravador = () => gravador.parar();
    }

    // ----- começo -----
    desenharTopo();
    desenharInput();
    mensagensDaCamada();

    return () => { limparGravador?.(); audioTocando?.pause(); speechSynthesis?.cancel(); };
  }
};
