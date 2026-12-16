// TELA HOJE — a primeira coisa que o aluno vê.
// Ordem (decidida nos mockups): status (streak, XP, ranking) → Missão do dia →
// Lightning Challenge (já com a 1ª questão aberta) → Expressão do dia.

import { icones } from '../componentes/icones.js';
import { esc, mostrarXp, tocar } from '../componentes/util.js';
import { estaInstalado } from '../componentes/instalacao.js';
import { aluno, missaoDoDia as m, lightning, semanaAtual } from '../dados-demo.js';

export const telaHoje = {
  html() {
    const c = m.camadas;
    // XP acumulado de cada opção de tempo: 5 min = camada 1; 10 min = camadas 1+2; 15 min = todas.
    const xp5 = c[0].xpAudio, xp10 = xp5 + c[1].xpAudio, xp15 = xp10 + c[2].xpAudio;

    return `
      <header class="linha entre">
        <div>
          <div class="saudacao italico">${saudacao()}, explorador</div>
          <h1 class="nome titulo">${esc(aluno.apelido)}</h1>
        </div>
        <a class="avatar" href="#/perfil" aria-label="Abrir perfil">${icones.escudo()}</a>
      </header>

      ${estaInstalado() ? '' : `
        <a class="faixa-instalar" href="#/instalar">
          ${icones.escudo(22, '#F3E7CC')}
          <span class="cresce"><b>Instale o Mapa</b><br><small>Abra direto da tela inicial, em tela cheia.</small></span>
        </a>`}

      <section class="grade-3" aria-label="Seu progresso">
        <div class="status">
          ${icones.chama()}
          <span class="status-numero" style="color:#F7A54A">${aluno.streak}</span>
          <span class="status-legenda">dias seguidos</span>
        </div>
        <div class="status status-xp">
          <span class="estrela" style="top:8px;left:14px">${icones.estrela(10)}</span>
          <span class="estrela atraso" style="top:18px;right:14px">${icones.estrela(8)}</span>
          <span class="status-legenda" style="height:20px;display:flex;align-items:center">XP da semana</span>
          <span class="status-numero numero-brilhante" id="xpSemana">${aluno.xpSemana}</span>
          <span class="selo selo-dourado" style="font-size:11px;padding:1px 8px">+${aluno.xpHoje} hoje</span>
        </div>
        <a class="status" href="#/ranking" style="text-decoration:none;color:inherit">
          ${icones.ranking(28).replace('stroke="currentColor"', 'stroke="#E2C27A"')}
          <span class="status-numero" style="color:var(--dourado)">${aluno.posicao}º</span>
          <span class="status-legenda">no ranking</span>
        </a>
      </section>

      <section class="cartao-claro" aria-labelledby="tituloMissao">
        <div class="linha entre">
          <span class="rotulo" style="color:var(--marrom-rotulo)">Missão do dia · Semana ${semanaAtual.numero}</span>
          <span class="selo selo-teal">${esc(m.molde)}</span>
        </div>
        <h2 id="tituloMissao" class="titulo" style="font-size:22px;line-height:1.2">${esc(m.titulo)}</h2>
        <p style="margin:0;font-size:14px;color:var(--tinta-suave)">${esc(m.resumo)}</p>
        <div class="grade-3">
          <a class="botao-tempo principal" href="#/missao/${m.id}/1"><b>5 min</b><small>+${xp5} XP</small></a>
          <a class="botao-tempo" href="#/missao/${m.id}/2"><b>10 min</b><small>+${xp10} XP</small></a>
          <a class="botao-tempo" href="#/missao/${m.id}/3"><b>15 min</b><small>+${xp15} XP</small></a>
        </div>
      </section>

      <section class="cartao" id="lightning" aria-label="Lightning Challenge"></section>

      <section class="cartao" aria-labelledby="tituloExpressao">
        <div class="linha entre">
          <span id="tituloExpressao" class="rotulo" style="color:var(--verde)">Expressão do dia</span>
          <span class="xp">+5 XP</span>
        </div>
        <div class="linha entre">
          <span class="expressao">${esc(m.expressao.texto)}</span>
          <button class="botao-icone" id="ouvirExpressao" aria-label="Ouvir a expressão">${icones.som()}</button>
        </div>
        <span style="font-size:13px;color:var(--suave)">“${esc(m.expressao.exemplo)}”</span>
        <div class="linha entre">
          <span style="font-size:13px;color:var(--suave-2)">${esc(m.expressao.significado)}</span>
          ${m.expressao.linkExtra ? `<a href="${esc(m.expressao.linkExtra)}" target="_blank" rel="noopener" class="linha" style="font-size:13px;font-weight:600;text-decoration:none;gap:4px;min-height:36px">Ver no Mairo Vergara ${icones.linkExterno()}</a>` : ''}
        </div>
      </section>
    `;
  },

  ligar(raiz) {
    // Expressão do dia: tocar o áudio dá +5 XP uma vez.
    let ganhouExpressao = false;
    raiz.querySelector('#ouvirExpressao').addEventListener('click', () => {
      tocar({ audio: m.expressao.audio, texto: `${m.expressao.texto.replace('…', '')}. ${m.expressao.exemplo}` });
      if (!ganhouExpressao) { ganhouExpressao = true; mostrarXp(5); }
    });

    montarLightning(raiz.querySelector('#lightning'));
  }
};

// Bom dia / Boa tarde / Boa noite, conforme a hora do celular.
function saudacao() {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

// ---------- Lightning Challenge ----------
// Mostra uma questão por vez. Ao tocar numa opção: a certa fica verde, a errada vermelha,
// e depois de um instante vem a próxima. No fim, mostra o placar e dá o XP.
function montarLightning(caixa) {
  const qs = lightning.questoes;
  let atual = 0;
  let acertos = 0;
  let respondida = false;

  function desenhar() {
    const fim = atual >= qs.length;
    const segmentos = qs.map((_, i) => {
      const cor = i < atual ? 'var(--cobre)' : i === atual ? 'var(--dourado)' : 'var(--borda)';
      return `<div style="background:${cor}"></div>`;
    }).join('');

    caixa.innerHTML = `
      <div class="linha">
        ${icones.raio()}
        <span class="cresce" style="font-size:14px;font-weight:600">Lightning Challenge</span>
        <span class="texto-suave" style="font-size:12px">${fim ? qs.length : atual + 1} de ${qs.length}</span>
        <span class="xp">+${lightning.xp} XP</span>
      </div>
      <div class="segmentos" style="grid-template-columns:repeat(${qs.length},minmax(0,1fr))">${segmentos}</div>
      ${fim ? `
        <div class="linha entre" style="min-height:44px">
          <span style="font-weight:600;color:#B8D8C2">Desafio concluído · ${acertos} de ${qs.length}</span>
          <button class="botao" id="refazer" style="min-height:40px;border:none;color:var(--dourado-escuro)">Refazer</button>
        </div>` : `
        <span style="font-size:15px">${esc(qs[atual].texto)}</span>
        <div class="grade-3">
          ${qs[atual].opcoes.map((o, i) => `<button class="opcao-quiz" data-i="${i}">${esc(o)}</button>`).join('')}
        </div>`}
    `;

    caixa.querySelectorAll('.opcao-quiz').forEach((b) => b.addEventListener('click', () => responder(Number(b.dataset.i))));
    caixa.querySelector('#refazer')?.addEventListener('click', () => { atual = 0; acertos = 0; desenhar(); });
  }

  function responder(i) {
    if (respondida) return;
    respondida = true;
    const q = qs[atual];
    if (i === q.certa) acertos++;
    caixa.querySelectorAll('.opcao-quiz').forEach((b, j) => {
      if (j === q.certa) b.classList.add('certa');
      else if (j === i) b.classList.add('errada');
    });
    setTimeout(() => {
      atual++;
      respondida = false;
      if (atual === qs.length) mostrarXp(lightning.xp);
      desenhar();
    }, 900);
  }

  desenhar();
}
