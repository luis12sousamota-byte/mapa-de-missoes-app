// TELA RANKING — duas abas: "Esta semana" (pódio + lista) e "Você vs. semana passada".
// O ranking recomeça toda segunda às 00h (horário de Brasília).

import { icones } from '../componentes/icones.js';
import { esc } from '../componentes/util.js';
import { ranking } from '../dados-demo.js';

// Quantos dias faltam até a próxima segunda.
function diasAteSegunda() {
  const hoje = new Date().getDay(); // 0 = domingo, 1 = segunda…
  return hoje === 1 ? 7 : (8 - hoje) % 7;
}

function abaSemana() {
  const [p1, p2, p3, ...resto] = ranking.semana;
  const pessoa = (p, tamanho, cor, altura, numero) => `
    <div>
      <div style="width:${tamanho}px;height:${tamanho}px;border-radius:50%;background:var(--madeira-3);border:2px solid ${cor};display:flex;align-items:center;justify-content:center">${icones.escudo(tamanho / 2.2, cor)}</div>
      <b style="font-size:13px;${p.eu ? 'color:var(--dourado)' : ''}">${esc(p.apelido)}${p.eu ? ' (você)' : ''}</b>
      <span class="texto-suave" style="font-size:12px">${p.xp} XP</span>
      <div class="pedestal" style="height:${altura}px;color:${cor};font-size:${numero === 1 ? 26 : 20}px">${numero}</div>
    </div>`;
  return `
    <div class="podio">
      ${pessoa(p2, 48, '#BFC3C7', 64, 2)}
      ${pessoa(p1, 56, '#E2C27A', 88, 1)}
      ${pessoa(p3, 48, '#C98B5A', 48, 3)}
    </div>
    <div style="display:flex;flex-direction:column;gap:6px">
      ${resto.map((p, i) => `
        <div class="linha-ranking ${p.eu ? 'eu' : ''}">
          <span class="titulo" style="width:20px;color:var(--suave)">${i + 4}</span>
          <span class="cresce">${esc(p.apelido)}${p.eu ? ' (você)' : ''}</span>
          <span style="font-size:13px;color:var(--suave-2)">${p.xp} XP</span>
        </div>`).join('')}
    </div>`;
}

function abaComparacao() {
  return `
    <div class="cartao-claro">
      <span class="rotulo" style="color:var(--marrom-rotulo)">Você vs. semana passada</span>
      ${ranking.comparacao.map((c) => {
        const maior = Math.max(c.agora, c.antes) || 1;
        const dif = c.agora - c.antes;
        return `
          <div style="display:flex;flex-direction:column;gap:4px">
            <div class="linha entre" style="font-size:14px"><span>${esc(c.rotulo)}</span>
              <b style="color:var(--teal)">${c.agora} ${dif > 0 ? `(+${dif})` : dif < 0 ? `(${dif})` : '(igual)'}</b></div>
            <div class="linha"><span style="width:76px;font-size:12px">Esta semana</span><div class="barra"><div style="width:${(c.agora / maior) * 100}%"></div></div></div>
            <div class="linha"><span style="width:76px;font-size:12px">Passada</span><div class="barra"><div style="width:${(c.antes / maior) * 100}%;background:#A89270"></div></div></div>
          </div>`;
      }).join('')}
    </div>`;
}

export const telaRanking = {
  html() {
    const d = diasAteSegunda();
    return `
      <header>
        <h1 class="titulo" style="font-size:22px">Ranking da semana</h1>
        <span class="italico" style="font-size:16px;color:var(--suave-2)">Recomeça segunda às 00h · falta${d > 1 ? 'm' : ''} ${d} dia${d > 1 ? 's' : ''}</span>
      </header>
      <div class="abas" role="tablist">
        <button role="tab" aria-selected="true" data-aba="semana">Esta semana</button>
        <button role="tab" aria-selected="false" data-aba="comparacao">Você vs. semana passada</button>
      </div>
      <div id="conteudoRanking" role="tabpanel">${abaSemana()}</div>
    `;
  },
  ligar(raiz) {
    const botoes = raiz.querySelectorAll('[data-aba]');
    botoes.forEach((b) => b.addEventListener('click', () => {
      botoes.forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      raiz.querySelector('#conteudoRanking').innerHTML = b.dataset.aba === 'semana' ? abaSemana() : abaComparacao();
    }));
  }
};
