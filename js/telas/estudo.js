// TELA ESTUDO — Flashcards e Caderno (desbloqueia na semana 2).
//
// FLASHCARDS: um deck por semana (das missões já liberadas) + "Meu deck" (do caderno).
//   Sessão de revisão: vê a frente → "Mostrar resposta" → "Errei" ou "Acertei".
// CADERNO: dois tipos de entrada:
//   Expressão (expressão + significado/exemplo) → vira flashcard sozinha.
//   Anotação livre → só vira flashcard se o aluno tocar em "Transformar em flashcard".

import { icones } from '../componentes/icones.js';
import { esc } from '../componentes/util.js';
import { lerCurso } from '../conteudo.js';
import { estudoLiberado, montarDecks, cartoesParaHoje, responderCartao, listarAnotacoes, salvarAnotacao, atualizarAnotacao, apagarAnotacao } from '../estudo.js';

export const telaEstudo = {
  async carregar() {
    if (!(await estudoLiberado())) return { trancado: true };
    const curso = await lerCurso();
    const decks = await montarDecks(curso);
    const pendentes = await Promise.all(decks.map((d) => cartoesParaHoje(d.cartoes)));
    return { decks: decks.map((d, i) => ({ ...d, pendentes: pendentes[i] })), anotacoes: await listarAnotacoes() };
  },

  html(param, dados) {
    if (dados.trancado) {
      return `
        <header><h1 class="titulo" style="font-size:22px">Estudo</h1></header>
        <div class="cartao cadeado">
          <div style="display:flex;justify-content:center">${icones.cadeado(40, '#C9A24A')}</div>
          <h2 class="titulo" style="font-size:18px">Caderno do Explorador</h2>
          <p class="texto-suave" style="margin:0">Desbloqueia na semana 2. Aqui você vai anotar expressões que viram flashcards sozinhas e revisar os decks de cada semana.</p>
        </div>`;
    }
    const aba = param === 'caderno' ? 'caderno' : 'flashcards';
    return `
      <header><h1 class="titulo" style="font-size:22px">Estudo</h1></header>
      <div class="abas" role="tablist">
        <a role="tab" class="aba-link" aria-selected="${aba === 'flashcards'}" href="#/estudo/flashcards">Flashcards</a>
        <a role="tab" class="aba-link" aria-selected="${aba === 'caderno'}" href="#/estudo/caderno">Caderno</a>
      </div>
      <div id="conteudoEstudo">${aba === 'flashcards' ? listaDecks(dados.decks) : caderno(dados.anotacoes)}</div>`;
  },

  ligar(raiz, param, dados) {
    if (dados.trancado) return;
    if (param === 'caderno') ligarCaderno(raiz);
    else ligarDecks(raiz, dados.decks);
  }
};

// ---------------- FLASHCARDS ----------------
function listaDecks(decks) {
  const total = decks.reduce((s, d) => s + d.pendentes.length, 0);
  return `
    <div class="cartao-claro" style="gap:8px">
      <span class="rotulo" style="color:var(--marrom-rotulo)">Revisão de hoje</span>
      <b style="font-size:20px">${total ? `${total} ${total > 1 ? 'cartões' : 'cartão'} para revisar` : 'Tudo revisado por hoje!'}</b>
      ${total ? '<button class="botao botao-escuro" data-revisar="todos">Revisar tudo</button>' : '<span style="font-size:14px">Volte amanhã: os cartões reaparecem no tempo certo para você não esquecer.</span>'}
    </div>
    ${decks.map((d) => `
      <div class="cartao linha entre">
        <div><b>${esc(d.nome)}</b><div class="texto-suave">${d.cartoes.length} ${d.cartoes.length === 1 ? 'cartão' : 'cartões'} · ${d.pendentes.length} para hoje</div></div>
        ${d.pendentes.length ? `<button class="botao" data-revisar="${d.id}" style="min-height:40px">Revisar</button>` : ''}
      </div>`).join('')}
    ${decks.find((d) => d.id === 'meu')?.cartoes.length ? '' : '<span class="texto-suave">Seu deck pessoal começa vazio: anote expressões no Caderno e elas aparecem aqui.</span>'}
    <section id="sessao" hidden></section>`;
}

function ligarDecks(raiz, decks) {
  raiz.querySelectorAll('[data-revisar]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.revisar;
    const fila = id === 'todos' ? decks.flatMap((d) => d.pendentes) : decks.find((d) => d.id === id).pendentes;
    sessao(raiz, [...fila]);
  }));
}

function sessao(raiz, fila) {
  const caixa = raiz.querySelector('#conteudoEstudo');
  let acertos = 0;
  const total = fila.length;

  const mostrar = () => {
    const c = fila[0];
    if (!c) {
      caixa.innerHTML = `
        <div class="cartao" style="text-align:center;gap:10px;padding:24px">
          <b style="font-size:20px">Revisão concluída</b>
          <span class="texto-suave">${acertos} de ${total} de primeira. Os que você errou voltam amanhã.</span>
          <a class="botao botao-dourado" href="#/estudo/flashcards">Voltar aos decks</a>
        </div>`;
      return;
    }
    caixa.innerHTML = `
      <div class="texto-suave" style="text-align:center">${total - fila.length + 1} de ${total}</div>
      <div class="flashcard">
        <div class="flashcard-frente">${esc(c.frente)}</div>
        <div class="flashcard-verso" hidden>${esc(c.verso)}</div>
      </div>
      <button class="botao botao-dourado" id="virar" style="min-height:54px">Mostrar resposta</button>
      <div class="grade-2" id="respostas" hidden>
        <button class="botao" id="errei" style="border-color:var(--cobre);color:var(--cobre);min-height:54px">Errei</button>
        <button class="botao botao-teal" id="acertei" style="min-height:54px">Acertei</button>
      </div>
      <a href="#/estudo/flashcards" style="text-align:center;color:var(--suave);font-size:14px">Parar por agora</a>`;
    caixa.querySelector('#virar').addEventListener('click', () => {
      caixa.querySelector('.flashcard-verso').hidden = false;
      caixa.querySelector('#virar').hidden = true;
      caixa.querySelector('#respostas').hidden = false;
    });
    caixa.querySelector('#acertei').addEventListener('click', async () => { acertos++; await responderCartao(c, true); fila.shift(); mostrar(); });
    caixa.querySelector('#errei').addEventListener('click', async () => { await responderCartao(c, false); fila.shift(); mostrar(); });
  };
  mostrar();
}

// ---------------- CADERNO ----------------
function caderno(anotacoes) {
  return `
    <form id="formAnotacao" class="cartao" style="gap:10px">
      <div class="abas" role="radiogroup" aria-label="Tipo de anotação">
        <button type="button" role="radio" aria-selected="true" data-tipo="expressao">Expressão</button>
        <button type="button" role="radio" aria-selected="false" data-tipo="livre">Anotação livre</button>
      </div>
      <div id="camposExpressao" style="display:flex;flex-direction:column;gap:8px">
        <label for="frente" class="texto-suave">Expressão em inglês</label>
        <input id="frente" class="campo" placeholder="Ex.: I'm into…" maxlength="120">
        <label for="verso" class="texto-suave">Significado e exemplo</label>
        <input id="verso" class="campo" placeholder="Ex.: eu curto… — I'm into podcasts." maxlength="240">
        <small class="texto-suave">Vira flashcard automaticamente.</small>
      </div>
      <div id="camposLivre" hidden>
        <label for="texto" class="texto-suave">Sua anotação</label>
        <textarea id="texto" class="campo" rows="4" style="padding:12px" maxlength="1000"></textarea>
      </div>
      <button class="botao botao-dourado" type="submit">Salvar no caderno</button>
    </form>

    <div id="listaAnotacoes" style="display:flex;flex-direction:column;gap:8px">
      ${anotacoes.length ? anotacoes.map(itemAnotacao).join('') : '<span class="texto-suave">Seu caderno está vazio. Anote as expressões que você quer lembrar!</span>'}
    </div>`;
}

function itemAnotacao(a) {
  const ehCartao = a.frente && a.verso;
  return `
    <div class="cartao anotacao" data-id="${a.id}">
      ${a.tipo === 'livre' && a.texto ? `<p style="margin:0;white-space:pre-line">${esc(a.texto)}</p>` : ''}
      ${ehCartao ? `<div><b>${esc(a.frente)}</b><div class="texto-suave">${esc(a.verso)}</div></div>` : ''}
      <div class="linha entre">
        <span class="rotulo" style="color:${ehCartao ? 'var(--verde)' : 'var(--suave)'};font-size:11px">${ehCartao ? 'No seu deck de flashcards' : 'Anotação livre'}</span>
        <div class="linha">
          ${!ehCartao ? `<button class="botao" data-virar="${a.id}" style="min-height:36px;font-size:13px">Transformar em flashcard</button>` : ''}
          <button class="botao" data-apagar="${a.id}" style="min-height:36px;font-size:13px;border:none;color:var(--cobre)">Apagar</button>
        </div>
      </div>
      <div class="virar-cartao" hidden>
        <input class="campo" placeholder="Frente (em inglês)" data-frente>
        <input class="campo" placeholder="Verso (significado e exemplo)" data-verso>
        <button class="botao botao-teal" data-confirmar="${a.id}">Criar flashcard</button>
      </div>
    </div>`;
}

function ligarCaderno(raiz) {
  let tipo = 'expressao';
  const $ = (s) => raiz.querySelector(s);
  const recarregar = () => window.dispatchEvent(new HashChangeEvent('hashchange'));

  raiz.querySelectorAll('[data-tipo]').forEach((b) => b.addEventListener('click', () => {
    tipo = b.dataset.tipo;
    raiz.querySelectorAll('[data-tipo]').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    $('#camposExpressao').hidden = tipo !== 'expressao';
    $('#camposLivre').hidden = tipo !== 'livre';
  }));

  $('#formAnotacao').addEventListener('submit', async (e) => {
    e.preventDefault();
    const dados = tipo === 'expressao'
      ? { tipo, frente: $('#frente').value.trim(), verso: $('#verso').value.trim() }
      : { tipo, texto: $('#texto').value.trim() };
    if (tipo === 'expressao' && (!dados.frente || !dados.verso)) return;
    if (tipo === 'livre' && !dados.texto) return;
    if (await salvarAnotacao(dados)) recarregar();
  });

  raiz.querySelectorAll('[data-apagar]').forEach((b) => b.addEventListener('click', async () => {
    if (await apagarAnotacao(Number(b.dataset.apagar))) recarregar();
  }));
  raiz.querySelectorAll('[data-virar]').forEach((b) => b.addEventListener('click', () => {
    b.closest('.anotacao').querySelector('.virar-cartao').hidden = false;
  }));
  raiz.querySelectorAll('[data-confirmar]').forEach((b) => b.addEventListener('click', async () => {
    const caixa = b.closest('.anotacao');
    const frente = caixa.querySelector('[data-frente]').value.trim();
    const verso = caixa.querySelector('[data-verso]').value.trim();
    if (frente && verso && await atualizarAnotacao(Number(b.dataset.confirmar), { frente, verso })) recarregar();
  }));
}
