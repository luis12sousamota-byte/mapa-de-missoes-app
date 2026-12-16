// PRÉ-VISUALIZAÇÃO DO CONTEÚDO — página só para o professor (endereço: .../#/previa).
// Não aparece nas abas dos alunos.
//
// O que ela faz:
// 1. Mostra os 56 dias da trilha com um sinal: pronto, com problema ou ainda vazio.
// 2. Ao tocar num dia, lista os problemas do arquivo em português (ex.: "Parte 2: falta tarefa")
//    e, se o JSON nem abrir, aponta a linha do erro (vírgula, aspas…).
// 3. Confere se os arquivos de áudio citados existem.
// 4. Abre a missão como o aluno vai ver (5, 10 ou 15 min), mesmo que o dia ainda não tenha chegado.
// 5. "Usar como hoje neste aparelho": faz a tela Hoje mostrar esse dia, só no seu celular, para testar.

import { esc } from '../componentes/util.js';
import { caminhoDaMissao, lerCurso, montarId, lerId, diaDeTeste, definirDiaDeTeste, DIAS_SEMANA, NOMES_MOLDE } from '../conteudo.js';
import { validarMissao, explicarErroDeJson, audiosDaMissao } from '../validador.js';

// Lê o arquivo como texto (sem cache), para conseguir apontar erros de formato.
async function lerArquivo(semana, dia) {
  const caminho = caminhoDaMissao(semana, dia);
  const r = await fetch(caminho, { cache: 'no-store' });
  if (r.status === 404) return { estado: 'vazio', caminho };
  const texto = await r.text();
  try {
    const missao = JSON.parse(texto);
    const problemas = validarMissao(missao, { semana, dia });
    return { estado: problemas.length ? 'problema' : 'pronto', caminho, missao, problemas };
  } catch (erro) {
    return { estado: 'problema', caminho, problemas: [explicarErroDeJson(texto, erro)] };
  }
}

export const telaPrevia = {
  async carregar() {
    const curso = await lerCurso();
    // O Prólogo (semana 0) tem um dia só; as 8 semanas têm 7.
    const grupos = [{ numero: 0, regiao: curso.prologo?.regiao || 'Prólogo', dias: [1], rotulo: 'Prólogo' },
      ...curso.semanas.map((s) => ({ ...s, dias: [1, 2, 3, 4, 5, 6, 7], rotulo: `Semana ${s.numero}` }))];
    const dias = await Promise.all(grupos.flatMap((s) =>
      s.dias.map(async (d) => ({ semana: s.numero, dia: d, ...(await lerArquivo(s.numero, d)) }))));
    return { curso, dias, grupos };
  },

  html(_, { curso, dias, grupos }) {
    const teste = diaDeTeste();
    const conta = (e) => dias.filter((d) => d.estado === e).length;
    return `
      <header>
        <span class="rotulo" style="color:var(--suave)">Só para o professor</span>
        <h1 class="titulo" style="font-size:22px">Pré-visualização do conteúdo</h1>
        <span class="texto-suave">${conta('pronto')} prontos · ${conta('problema')} com problema · ${conta('vazio')} vazios</span>
      </header>

      <div class="cartao" style="gap:6px">
        <span><b>Data de início:</b> ${curso.dataInicio ? esc(curso.dataInicio) : 'ainda não definida (o app mostra o Prólogo)'}</span>
        ${teste ? `<span>Este aparelho está em <b>modo de teste</b>, mostrando ${montarId(teste.semana, teste.dia)} como hoje.</span>
          <button class="botao" id="sairTeste">Voltar ao dia real</button>` : ''}
      </div>

      <div class="legenda-previa">
        <span><i class="ponto pronto"></i>pronto</span><span><i class="ponto problema"></i>com problema</span><span><i class="ponto vazio"></i>vazio</span>
      </div>

      ${grupos.map((s) => `
        <div class="cartao" style="gap:8px">
          <b style="font-size:14px">${s.rotulo} · ${esc(s.regiao)}</b>
          <div class="grade-dias">
            ${dias.filter((d) => d.semana === s.numero).map((d) => `
              <button class="dia-previa ${d.estado}" data-id="${montarId(d.semana, d.dia)}" aria-label="${DIAS_SEMANA[d.dia - 1]}, ${d.estado}">
                ${d.semana === 0 ? 'Abrir' : DIAS_SEMANA[d.dia - 1]}</button>`).join('')}
          </div>
        </div>`).join('')}

      <section id="detalhe" class="cartao" hidden aria-live="polite"></section>
    `;
  },

  ligar(raiz, _, { dias }) {
    raiz.querySelector('#sairTeste')?.addEventListener('click', () => { definirDiaDeTeste(null); location.hash = '#/hoje'; });

    raiz.querySelectorAll('.dia-previa').forEach((b) => b.addEventListener('click', async () => {
      raiz.querySelectorAll('.dia-previa').forEach((x) => x.classList.toggle('selecionado', x === b));
      const { semana, dia } = lerId(b.dataset.id);
      const d = dias.find((x) => x.semana === semana && x.dia === dia);
      const caixa = raiz.querySelector('#detalhe');
      caixa.hidden = false;
      caixa.innerHTML = await detalhe(d);
      caixa.scrollIntoView({ behavior: 'smooth', block: 'start' });
      caixa.querySelector('#usarHoje')?.addEventListener('click', () => { definirDiaDeTeste(b.dataset.id); location.hash = '#/hoje'; });
    }));
  }
};

async function detalhe(d) {
  const id = montarId(d.semana, d.dia);
  const cabecalho = `<b>${id} · ${d.semana === 0 ? 'Prólogo' : `${DIAS_SEMANA[d.dia - 1]} da semana ${d.semana}`}</b><span class="texto-suave" style="font-size:12px">Arquivo: ${esc(d.caminho.replace(/^\//, ''))}</span>`;

  if (d.estado === 'vazio') {
    return `${cabecalho}<span>Este dia ainda não tem arquivo. Crie <b>${esc(d.caminho.replace(/^\//, ''))}</b> seguindo o modelo de outro dia.</span>`;
  }
  if (!d.missao) {
    return `${cabecalho}<div class="problemas"><b>O arquivo não abre:</b><ul>${d.problemas.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>`;
  }

  const m = d.missao;
  // Confere se cada áudio citado existe de verdade no site.
  const audios = await Promise.all(audiosDaMissao(m).map(async (a) => {
    try { const r = await fetch(a, { method: 'HEAD', cache: 'no-store' }); return { a, ok: r.ok }; }
    catch { return { a, ok: false }; }
  }));
  const faltando = audios.filter((x) => !x.ok);

  return `${cabecalho}
    ${d.problemas.length
      ? `<div class="problemas"><b>Problemas para corrigir:</b><ul>${d.problemas.map((p) => `<li>${esc(p)}</li>`).join('')}</ul></div>`
      : '<div class="tudo-certo">Tudo certo com este arquivo.</div>'}
    <span><b>${esc(m.titulo || '(sem título)')}</b> · ${esc(NOMES_MOLDE[m.molde] || m.molde || '')} · ${esc(m.personagem || '')}</span>
    <span class="texto-suave">${(m.camadas || []).length} parte(s) · ${(m.expressoes || []).length} expressões · ${(m.lightning?.questoes || []).length} questões no Lightning</span>
    <span class="texto-suave">Áudios: ${audios.length === 0 ? 'nenhum ainda (o app usa a voz do celular)' : faltando.length ? `${faltando.length} de ${audios.length} não encontrados: ${faltando.map((x) => esc(x.a)).join(', ')}` : `${audios.length} encontrados`}</span>
    <div class="grade-3">
      ${(m.camadas || []).map((_, i) => `<a class="botao" href="#/missao/${id}/${i + 1}/previa">Abrir ${(m.camadas || []).slice(0, i + 1).reduce((s, c) => s + (c.minutos || 0), 0)} min</a>`).join('')}
    </div>
    <button class="botao botao-dourado" id="usarHoje">Usar como "hoje" neste aparelho</button>`;
}
