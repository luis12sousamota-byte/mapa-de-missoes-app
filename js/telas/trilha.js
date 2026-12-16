// TELA TRILHA — o mapa das 8 semanas, montado a partir do curso.json e dos arquivos de cada dia.
// - Semanas anteriores: aparecem fechadas, com a opção de abrir e rever as missões.
// - Semana atual: aberta, com os 7 dias (o de hoje brilha).
// - Semanas futuras: com cadeado.
// "Feito" de verdade (com o progresso do aluno) chega no Passo 4.

import { icones } from '../componentes/icones.js';
import { esc } from '../componentes/util.js';
import { diaAtual, lerCurso, lerMissao, liberado, montarId, NOMES_MOLDE, DIAS_SEMANA, ehOpcional } from '../conteudo.js';

// Funções que chegam como desbloqueio ao longo da trilha.
const DESBLOQUEIOS = {
  2: 'Desbloqueia: Caderno, Flashcards, Conquistas e Lembretes',
  3: 'Desbloqueia: Gráficos de progresso'
};

export const telaTrilha = {
  async carregar() {
    const [hoje, curso] = await Promise.all([diaAtual(), lerCurso()]);
    // Lê os arquivos das semanas já liberadas (até a atual).
    const semanas = await Promise.all(curso.semanas.map(async (s) => {
      if (s.numero > hoje.semana) return { ...s, dias: null };
      const dias = await Promise.all([1, 2, 3, 4, 5, 6, 7].map((d) => lerMissao(s.numero, d).catch(() => null)));
      return { ...s, dias };
    }));
    const prologo = await lerMissao(0, 1).catch(() => null);
    return { hoje, semanas, prologo, curso };
  },

  html(_, { hoje, semanas, prologo, curso }) {
    const blocos = semanas.map((s) => {
      const marco = DESBLOQUEIOS[s.numero] ? `<div class="marco">Semana ${s.numero} · ${DESBLOQUEIOS[s.numero]}</div>` : '';
      if (!s.dias) {
        return `${marco}<div class="semana-fechada linha">${icones.cadeado(18, '#8A7556')}<span>Semana ${s.numero} · ${esc(s.regiao)}</span></div>`;
      }
      const atual = s.numero === hoje.semana;
      const dias = `<div class="trilha-dias">${s.dias.map((m, i) => dia(s.numero, i + 1, m, hoje)).join('')}</div>`;
      if (atual) {
        return `${marco}
          <div class="linha entre" style="margin-top:4px">
            <h2 class="titulo" style="font-size:17px;color:var(--dourado)">Semana ${s.numero} · ${esc(s.regiao)}</h2>
            <span class="texto-suave" style="font-size:12px">${esc(s.tema)}</span>
          </div>${dias}`;
      }
      return `${marco}
        <details class="cartao semana-passada">
          <summary class="linha" style="gap:12px">
            <span style="width:36px;height:36px;border-radius:50%;background:var(--dourado-escuro);display:flex;align-items:center;justify-content:center">${icones.check()}</span>
            <span class="cresce"><b style="font-size:14px">Semana ${s.numero} · ${esc(s.regiao)}</b><span class="texto-suave" style="display:block;font-size:12px">Toque para rever as missões</span></span>
          </summary>${dias}
        </details>`;
    }).join('');

    const missoesLiberadas = Math.max(0, (hoje.semana - 1) * 7 + hoje.dia);
    const cartaoPrologo = prologo ? `
      <a class="cartao" href="#/missao/s00-d1/${prologo.camadas.length}" style="flex-direction:row;align-items:center;gap:12px;text-decoration:none;color:inherit;${hoje.semana === 0 ? 'border-color:var(--dourado)' : ''}">
        <span style="width:36px;height:36px;border-radius:50%;background:${hoje.semana === 0 ? 'var(--dourado)' : 'var(--dourado-escuro)'};display:flex;align-items:center;justify-content:center">${icones.play(16, '#1E1611')}</span>
        <span class="cresce"><b style="font-size:14px">Prólogo · ${esc(curso.prologo?.regiao || '')}</b><span class="texto-suave" style="display:block;font-size:12px">${esc(prologo.titulo)}</span></span>
      </a>` : '';
    return `
      <header>
        <h1 class="titulo" style="font-size:22px">A Trilha</h1>
        <span class="italico" style="font-size:16px;color:var(--suave-2)">${hoje.semana === 0
          ? `A expedição começa ${hoje.faltam ? `em ${hoje.faltam} dia${hoje.faltam > 1 ? 's' : ''}` : 'em breve'} · 8 semanas, 56 missões`
          : `Semana ${hoje.semana} de ${semanas.length} · ${missoesLiberadas} de ${semanas.length * 7} missões liberadas`}</span>
      </header>
      ${cartaoPrologo}
      ${blocos}`;
  }
};

function dia(semana, d, m, hoje) {
  const ehHoje = semana === hoje.semana && d === hoje.dia;
  const aberto = liberado(semana, d, hoje);
  const opcional = ehOpcional(d);
  const nomeMolde = m ? NOMES_MOLDE[m.molde] || m.molde : '';
  const rotulo = `${DIAS_SEMANA[d - 1]}${nomeMolde ? ` · ${esc(nomeMolde)}` : ''}`;
  const detalhe = !m ? (aberto ? 'Em preparação' : '')
    : ehHoje ? `Hoje · ${esc(m.titulo)}`
    : aberto ? esc(m.titulo)
    : (semana === hoje.semana && d === hoje.dia + 1 ? 'Abre amanhã' : '');
  const estado = ehHoje ? 'hoje' : opcional ? 'opcional' : aberto ? 'feito' : 'fechado';
  const bolinha = ehHoje ? `<span class="bolinha">${icones.play(18, '#1E1611')}</span>`
    : opcional ? '<span class="bolinha"></span>'
    : aberto ? `<span class="bolinha">${icones.play(16, '#1E1611')}</span>`
    : `<span class="bolinha">${icones.cadeado(16)}</span>`;
  const texto = `<span>${rotulo}${opcional ? ' <small style="display:inline;color:var(--verde)">· bônus</small>' : ''}${detalhe ? `<small>${detalhe}</small>` : ''}</span>`;
  return m && aberto
    ? `<a class="dia ${estado}" href="#/missao/${montarId(semana, d)}/1">${bolinha}${texto}</a>`
    : `<div class="dia ${estado}">${bolinha}${texto}</div>`;
}
