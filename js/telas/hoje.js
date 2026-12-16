// TELA HOJE — a primeira coisa que o aluno vê.
// Ordem (decidida nos mockups): status (streak, XP, ranking) → Missão do dia →
// Lightning Challenge (já com a 1ª questão aberta) → Expressão do dia.
//
// A missão, o Lightning e a Expressão do dia vêm do arquivo JSON do dia de hoje
// (ex.: conteudo/semana-01/dia-1.json). O streak, o XP e o ranking ainda são de
// demonstração até o Passo 4 (Supabase).

import { icones } from '../componentes/icones.js';
import { esc, mostrarXp, tocar } from '../componentes/util.js';
import { estaInstalado } from '../componentes/instalacao.js';
import { resumoDoAluno, registrarXp } from '../dados.js';
import { avatarHtml } from '../componentes/avatar.js';
import { diaAtual, lerMissao, lerCurso, NOMES_MOLDE, DIAS_SEMANA, ehOpcional, montarId, infoSemana } from '../conteudo.js';
import { LINK_GRUPO_WHATSAPP } from '../config.js';

export const telaHoje = {
  async carregar() {
    const hoje = await diaAtual();
    const [curso, missao, aluno] = await Promise.all([lerCurso(), lerMissao(hoje.semana, hoje.dia), resumoDoAluno()]);
    return { hoje, curso, missao, aluno, semana: infoSemana(curso, hoje.semana) };
  },

  html(_, { hoje, missao: m, semana, aluno }) {
    return `
      <header class="linha entre">
        <div>
          <div class="saudacao italico">${saudacao()}, explorador</div>
          <h1 class="nome titulo">${esc(aluno.apelido)}</h1>
        </div>
        <a href="#/perfil" aria-label="Abrir perfil" style="text-decoration:none">${avatarHtml(aluno.avatar, 46)}</a>
      </header>

      ${hoje.teste ? `<a class="faixa-instalar" href="#/previa" style="background:#6B4E2E">Modo de teste: mostrando ${montarId(hoje.semana, hoje.dia)}. Toque para mudar.</a>` : ''}

      ${hoje.antesDoInicio ? `
        <section class="cartao" style="border-color:var(--dourado-escuro)">
          <span class="rotulo" style="color:var(--dourado)">A expedição começa ${hoje.faltam ? `em ${hoje.faltam} dia${hoje.faltam > 1 ? 's' : ''}` : 'em breve'}</span>
          <span style="font-size:14px;color:var(--suave-2)">Enquanto isso, faça o Prólogo: ele prepara você e testa o app no seu celular.</span>
          ${LINK_GRUPO_WHATSAPP ? `<a class="botao botao-teal" href="${LINK_GRUPO_WHATSAPP}" target="_blank" rel="noopener">Entrar no grupo da turma</a>` : ''}
        </section>` : ''}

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
          <span class="status-numero numero-brilhante">${aluno.xpSemana}</span>
          <span class="selo selo-dourado" style="font-size:11px;padding:1px 8px">+${aluno.xpHoje} hoje</span>
        </div>
        <a class="status" href="#/ranking" style="text-decoration:none;color:inherit">
          ${icones.ranking(28).replace('stroke="currentColor"', 'stroke="#E2C27A"')}
          <span class="status-numero" style="color:var(--dourado)">${aluno.posicao}º</span>
          <span class="status-legenda">no ranking</span>
        </a>
      </section>

      ${m ? cartaoMissao(m, hoje, semana) : `
        <section class="cartao-claro">
          <span class="rotulo" style="color:var(--marrom-rotulo)">${hoje.semana === 0 ? 'Prólogo' : `${DIAS_SEMANA[hoje.dia - 1]} · Semana ${hoje.semana}`}</span>
          <h2 class="titulo" style="font-size:20px">Missão em preparação</h2>
          <p style="margin:0;font-size:14px;color:var(--tinta-suave)">A missão de hoje ainda está sendo preparada. Volte mais tarde!</p>
        </section>`}

      ${m?.lightning ? '<section class="cartao" id="lightning" aria-label="Lightning Challenge"></section>' : ''}

      ${m?.expressaoDoDia ? cartaoExpressao(m.expressaoDoDia) : ''}
    `;
  },

  ligar(raiz, _, { missao: m }) {
    if (!m) return;
    const e = m.expressaoDoDia;
    let ganhouExpressao = false;
    raiz.querySelector('#ouvirExpressao')?.addEventListener('click', () => {
      tocar({ audio: e.audio, texto: `${e.texto.replace('…', '')}. ${e.exemplo}` });
      if (!ganhouExpressao) {
        ganhouExpressao = true;
        registrarXp({ chave: `expressao:${m.id}`, tipo: 'expressao', quantidade: 5, missao: m.id }).then((novo) => novo && mostrarXp(5));
      }
    });
    if (m.lightning) montarLightning(raiz.querySelector('#lightning'), m.lightning, m.id);
  }
};

function cartaoMissao(m, hoje, semana) {
  const c = m.camadas;
  // XP acumulado de cada opção de tempo: 5 min = parte 1; 10 min = partes 1+2; 15 min = todas.
  const opcoes = c.map((_, i) => ({
    partes: i + 1,
    minutos: c.slice(0, i + 1).reduce((s, x) => s + x.minutos, 0),
    xp: c.slice(0, i + 1).reduce((s, x) => s + x.xpAudio, 0)
  }));
  return `
    <section class="cartao-claro" aria-labelledby="tituloMissao">
      <div class="linha entre">
        <span class="rotulo" style="color:var(--marrom-rotulo)">${hoje.semana === 0 ? 'Prólogo' : `${ehOpcional(hoje.dia) ? 'Missão bônus' : 'Missão do dia'} · Semana ${hoje.semana}`}${semana?.regiao ? ` · ${esc(semana.regiao)}` : ''}</span>
        <span class="selo selo-teal">${esc(NOMES_MOLDE[m.molde] || m.molde)}</span>
      </div>
      <h2 id="tituloMissao" class="titulo" style="font-size:22px;line-height:1.2">${esc(m.titulo)}</h2>
      <p style="margin:0;font-size:14px;color:var(--tinta-suave)">${esc(m.resumo)}</p>
      <div class="grade-3" style="grid-template-columns:repeat(${opcoes.length},minmax(0,1fr))">
        ${opcoes.map((o, i) => `<a class="botao-tempo ${i === 0 ? 'principal' : ''}" href="#/missao/${m.id}/${o.partes}"><b>${o.minutos} min</b><small>+${o.xp} XP</small></a>`).join('')}
      </div>
    </section>`;
}

function cartaoExpressao(e) {
  return `
    <section class="cartao" aria-labelledby="tituloExpressao">
      <div class="linha entre">
        <span id="tituloExpressao" class="rotulo" style="color:var(--verde)">Expressão do dia</span>
        <span class="xp">+5 XP</span>
      </div>
      <div class="linha entre">
        <span class="expressao">${esc(e.texto)}</span>
        <button class="botao-icone" id="ouvirExpressao" aria-label="Ouvir a expressão">${icones.som()}</button>
      </div>
      <span style="font-size:13px;color:var(--suave)">“${esc(e.exemplo)}”</span>
      <div class="linha entre">
        <span style="font-size:13px;color:var(--suave-2)">${esc(e.significado)}</span>
        ${e.linkExtra ? `<a href="${esc(e.linkExtra)}" target="_blank" rel="noopener" class="linha" style="font-size:13px;font-weight:600;text-decoration:none;gap:4px;min-height:36px">Ver no Mairo Vergara ${icones.linkExterno()}</a>` : ''}
      </div>
    </section>`;
}

// Bom dia / Boa tarde / Boa noite, conforme a hora do celular.
function saudacao() {
  const h = new Date().getHours();
  return h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
}

// ---------- Lightning Challenge ----------
// Como na missão demo: uma questão por vez; ao responder, a certa fica verde, a errada
// vermelha, aparece a explicação e o botão "Próxima". No fim, o placar e o XP.
function montarLightning(caixa, lightning, missaoId) {
  const qs = lightning.questoes;
  let atual = 0;
  let acertos = 0;
  let respondida = false;

  function desenhar() {
    const fim = atual >= qs.length;
    respondida = false;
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
        ${lightning.tema ? `<span class="rotulo" style="color:var(--suave);font-size:11px">${esc(lightning.tema)}</span>` : ''}
        <span style="font-size:15px">${esc(qs[atual].texto)}</span>
        <div class="grade-3" style="grid-template-columns:repeat(${qs[atual].opcoes.length},minmax(0,1fr))">
          ${qs[atual].opcoes.map((o, i) => `<button class="opcao-quiz" data-i="${i}">${esc(o)}</button>`).join('')}
        </div>
        <div id="explicacao" hidden></div>`}
    `;

    caixa.querySelectorAll('.opcao-quiz').forEach((b) => b.addEventListener('click', () => responder(Number(b.dataset.i))));
    caixa.querySelector('#refazer')?.addEventListener('click', () => { atual = 0; acertos = 0; desenhar(); });
  }

  function responder(i) {
    if (respondida) return;
    respondida = true;
    const q = qs[atual];
    const acertou = i === q.certa;
    if (acertou) acertos++;
    caixa.querySelectorAll('.opcao-quiz').forEach((b, j) => {
      if (j === q.certa) b.classList.add('certa');
      else if (j === i) b.classList.add('errada');
    });
    const ultima = atual === qs.length - 1;
    const exp = caixa.querySelector('#explicacao');
    exp.hidden = false;
    exp.className = `explicacao ${acertou ? 'ok' : 'nao'}`;
    exp.innerHTML = `
      <b>${acertou ? 'Boa!' : `Quase! A certa é "${esc(q.opcoes[q.certa])}".`}</b>
      ${q.explicacao ? `<span>${esc(q.explicacao)}</span>` : ''}
      <button class="botao botao-dourado" id="proxima" style="min-height:44px;margin-top:4px">${ultima ? 'Ver resultado' : 'Próxima'}</button>`;
    caixa.querySelector('#proxima').addEventListener('click', () => {
      atual++;
      // O XP do Lightning vale uma vez por dia de missão (refazer é só para treinar).
      if (atual === qs.length) {
        registrarXp({ chave: `lightning:${missaoId}`, tipo: 'lightning', quantidade: lightning.xp, missao: missaoId }).then((novo) => novo && mostrarXp(lightning.xp));
      }
      desenhar();
    });
  }

  desenhar();
}
