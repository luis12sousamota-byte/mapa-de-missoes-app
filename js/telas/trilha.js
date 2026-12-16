// TELA TRILHA — o mapa das 8 semanas.
// Semanas já feitas aparecem resumidas, a semana atual aparece aberta com os 7 dias,
// e as próximas aparecem fechadas com cadeado.

import { icones } from '../componentes/icones.js';
import { esc } from '../componentes/util.js';
import { trilha } from '../dados-demo.js';

export const telaTrilha = {
  html() {
    const atual = trilha.find((s) => s.atual);
    const feitasDias = trilha.filter((s) => s.concluida).length * 7 + 1;

    const blocos = trilha.map((s) => {
      if (s.concluida) {
        return `
          <div class="cartao" style="flex-direction:row;align-items:center;gap:12px;padding:10px 12px">
            <div style="width:36px;height:36px;border-radius:50%;background:var(--dourado-escuro);display:flex;align-items:center;justify-content:center">${icones.check()}</div>
            <div><b style="font-size:14px">Semana ${s.numero} · ${esc(s.regiao)}</b><div class="texto-suave" style="font-size:12px">Concluída</div></div>
          </div>
          ${s.marco ? `<div class="marco">${esc(s.marco)}</div>` : ''}`;
      }
      if (s.atual) {
        const dias = s.dias.map((d) => {
          const conteudo = d.estado === 'hoje'
            ? `<span class="bolinha">${icones.play(18, '#1E1611')}</span>`
            : d.estado === 'feito'
              ? `<span class="bolinha">${icones.check()}</span>`
              : d.estado === 'opcional'
                ? '<span class="bolinha"></span>'
                : `<span class="bolinha">${icones.cadeado(16)}</span>`;
          const texto = `<span>${esc(d.rotulo)}${d.detalhe ? `<small>${esc(d.detalhe)}</small>` : ''}</span>`;
          const classe = `dia ${d.estado}`;
          // Só dá para abrir o dia de hoje e os dias já feitos.
          return d.id && (d.estado === 'hoje' || d.estado === 'feito')
            ? `<a class="${classe}" href="#/missao/${d.id}/1">${conteudo}${texto}</a>`
            : `<div class="${classe}">${conteudo}${texto}</div>`;
        }).join('');
        return `
          <div class="linha entre" style="margin-top:4px">
            <h2 class="titulo" style="font-size:17px;color:var(--dourado)">Semana ${s.numero} · ${esc(s.regiao)}</h2>
            <span class="texto-suave" style="font-size:12px">${esc(s.habilidade)}</span>
          </div>
          <div class="trilha-dias">${dias}</div>`;
      }
      return `<div class="semana-fechada linha">${icones.cadeado(18, '#8A7556')}<span>Semana ${s.numero} · ${esc(s.regiao)}</span></div>`;
    }).join('');

    return `
      <header>
        <h1 class="titulo" style="font-size:22px">A Trilha</h1>
        <span class="italico" style="font-size:16px;color:var(--suave-2)">Semana ${atual.numero} de 8 · ${feitasDias - 1} de 56 missões</span>
      </header>
      ${blocos}
    `;
  }
};
