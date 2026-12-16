// Telas menores: Barril, Perfil e Instalar.

import { icones } from '../componentes/icones.js';
import { esc } from '../componentes/util.js';
import { estaInstalado, ehIphone, podeInstalarComUmToque, instalarAgora } from '../componentes/instalacao.js';
import { resumoDoAluno, sair, modoDemo, meuHistorico } from '../dados.js';
import { conquistasDoAluno, resumirHistorico, xpPorDia } from '../conquistas.js';
import { diaAtual } from '../conteudo.js';
import { EMBLEMAS } from '../componentes/avatar.js';
import { suportaLembretes, estadoLembrete, ativarLembrete, desativarLembrete } from '../lembretes.js';
import { avatarHtml } from '../componentes/avatar.js';
import { lerBarril } from '../conteudo.js';

// ---------- BARRIL ----------
// Biblioteca curada (conteudo/barril.json), com filtros por nível e por categoria.
export const telaBarril = {
  async carregar() { return { barril: await lerBarril() }; },
  html(_, { barril }) {
    const categorias = [...new Set(barril.map((b) => b.categoria).filter(Boolean))];
    return `
      <header>
        <h1 class="titulo" style="font-size:22px">Barril de Conteúdos</h1>
        <span class="italico" style="font-size:16px;color:var(--suave-2)">${barril.length} conteúdos para assistir, ouvir e ler, escolhidos a dedo</span>
      </header>
      <div class="filtros" role="group" aria-label="Filtrar por nível">
        ${['Todos', 'A1', 'A2', 'B1'].map((n, i) => `<button aria-pressed="${i === 0}" data-nivel="${n}">${n === 'Todos' ? 'Todos os níveis' : n}</button>`).join('')}
      </div>
      <div class="filtros" role="group" aria-label="Filtrar por categoria">
        ${['Todas', ...categorias].map((c, i) => `<button aria-pressed="${i === 0}" data-categoria="${esc(c)}">${esc(c === 'Todas' ? 'Todas as categorias' : c)}</button>`).join('')}
      </div>
      <span class="texto-suave" id="contagemBarril"></span>
      <div id="listaBarril" style="display:flex;flex-direction:column;gap:10px"></div>`;
  },
  ligar(raiz, _, { barril }) {
    const lista = raiz.querySelector('#listaBarril');
    let nivel = 'Todos';
    let categoria = 'Todas';

    // Um item "A2-B1" aparece nos filtros A2 e B1; "A1-B1" aparece nos três.
    const ORDEM = ['A1', 'A2', 'B1'];
    const cobre = (faixa, n) => {
      const [ini, fim = ini] = String(faixa).split('-');
      return ORDEM.indexOf(n) >= ORDEM.indexOf(ini) && ORDEM.indexOf(n) <= ORDEM.indexOf(fim);
    };

    const desenhar = () => {
      const itens = barril.filter((b) => (nivel === 'Todos' || cobre(b.nivel, nivel)) && (categoria === 'Todas' || b.categoria === categoria));
      raiz.querySelector('#contagemBarril').textContent = `${itens.length} conteúdo${itens.length === 1 ? '' : 's'}`;
      lista.innerHTML = itens.map((b) => `
        <a class="cartao" href="${esc(b.link)}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">
          <div class="linha entre"><span class="rotulo" style="color:var(--verde)">${esc(b.tipo)} · ${esc(b.nivel)}</span>${icones.linkExterno()}</div>
          <b style="font-size:16px">${esc(b.titulo)}</b>
          <span class="texto-suave">${esc(b.porque)}</span>
        </a>`).join('');
    };

    const grupo = (atributo, definir) => {
      const botoes = raiz.querySelectorAll(`[data-${atributo}]`);
      botoes.forEach((b) => b.addEventListener('click', () => {
        botoes.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        definir(b.dataset[atributo]);
        desenhar();
      }));
    };
    grupo('nivel', (v) => { nivel = v; });
    grupo('categoria', (v) => { categoria = v; });
    desenhar();
  }
};

// ---------- PERFIL ----------
export const telaPerfil = {
  async carregar() {
    const [aluno, historico, hoje, lembrete] = await Promise.all([resumoDoAluno(), meuHistorico(), diaAtual(), estadoLembrete().catch(() => null)]);
    return { aluno, historico, hoje, lembrete };
  },
  html(_, { aluno, historico, hoje, lembrete }) {
    // Conquistas abrem na semana 2 e gráficos na semana 3 (ou no modo de teste).
    const conquistasAbertas = hoje.semana >= 2 || hoje.teste;
    const graficosAbertos = hoje.semana >= 3 || hoje.teste;
    return `
      <header class="linha" style="gap:14px">
        ${avatarHtml(aluno.avatar, 64)}
        <div class="cresce"><h1 class="titulo" style="font-size:22px">${esc(aluno.apelido)}</h1><span class="texto-suave">Explorador da turma fundadora</span></div>
        <a class="botao" href="#/explorador" style="min-height:40px;font-size:13px">Editar</a>
      </header>
      <div class="grade-3">
        <div class="status"><span class="status-numero" style="color:#F7A54A">${aluno.streak}</span><span class="status-legenda">dias seguidos</span></div>
        <div class="status"><span class="status-numero" style="color:var(--dourado)">${aluno.xpSemana}</span><span class="status-legenda">XP da semana</span></div>
        <div class="status"><span class="status-numero" style="color:var(--dourado)">${aluno.posicao}º</span><span class="status-legenda">no ranking</span></div>
      </div>
      <div class="cartao"><b>Grimório de Técnicas</b><span class="texto-suave">As técnicas de estudo que você aprende às quintas ficam guardadas aqui.</span></div>
      ${conquistasAbertas ? secaoLembrete(lembrete) : '<div class="cartao linha">' + icones.cadeado(18, '#C9A24A') + '<span><b>Lembrete diário</b><br><span class="texto-suave">Desbloqueia na semana 2.</span></span></div>'}
      ${conquistasAbertas ? secaoConquistas(historico) : '<div class="cartao linha">' + icones.cadeado(18, '#C9A24A') + '<span><b>Conquistas</b><br><span class="texto-suave">Desbloqueiam na semana 2.</span></span></div>'}
      ${graficosAbertos ? secaoGraficos(historico) : '<div class="cartao linha">' + icones.cadeado(18, '#C9A24A') + '<span><b>Gráficos de progresso</b><br><span class="texto-suave">Desbloqueiam na semana 3.</span></span></div>'}
      <a class="botao" href="#/instalar">Como instalar o app</a>
      ${modoDemo() ? '<span class="texto-suave" style="text-align:center">Modo demonstração: login e dados reais ainda não configurados.</span>' : '<button class="botao" id="sair" style="border-color:var(--cobre);color:var(--cobre)">Sair</button>'}`;
  },
  ligar(raiz) {
    raiz.querySelector('#sair')?.addEventListener('click', async () => { await sair(); location.hash = '#/entrar'; });

    const aviso = (t) => { const a = raiz.querySelector('#avisoLembrete'); if (a) { a.hidden = !t; a.textContent = t || ''; } };
    raiz.querySelector('#ativarLembrete')?.addEventListener('click', async (e) => {
      e.target.disabled = true;
      const r = await ativarLembrete(Number(raiz.querySelector('#horaLembrete').value));
      e.target.disabled = false;
      if (r === 'ok') window.dispatchEvent(new HashChangeEvent('hashchange'));
      else if (r === 'negado') aviso('Você não permitiu notificações. Libere nas configurações do celular (Notificações > Mapa de Missões) e tente de novo.');
      else aviso('Não deu para ativar agora. Tente de novo.');
    });
    raiz.querySelector('#desativarLembrete')?.addEventListener('click', async () => {
      if (await desativarLembrete()) window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
  }
};

// Lembrete diário: escolher a hora e ligar/desligar.
function secaoLembrete(lembrete) {
  const iphoneNaoInstalado = /iphone|ipad/i.test(navigator.userAgent) && !(window.navigator.standalone === true);
  if (!suportaLembretes() || iphoneNaoInstalado) {
    return `<div class="cartao"><b>Lembrete diário</b><span class="texto-suave">${iphoneNaoInstalado
      ? 'No iPhone, os lembretes funcionam com o app instalado na tela inicial. Instale e abra pelo ícone.'
      : 'Este navegador não recebe notificações. Os lembretes continuam no grupo do WhatsApp.'}</span></div>`;
  }
  const horas = Array.from({ length: 18 }, (_, i) => i + 6); // das 6h às 23h
  return `
    <section class="cartao" aria-labelledby="tituloLembrete">
      <b id="tituloLembrete">Lembrete diário</b>
      ${lembrete
        ? `<span>Ligado às <b>${lembrete.hora}h</b>. Só chega se você ainda não fez a missão do dia.</span>
           <button class="botao" id="desativarLembrete">Desligar lembrete</button>`
        : `<span class="texto-suave">Escolha a hora e o app te avisa, se você ainda não tiver feito a missão.</span>
           <div class="linha">
             <label for="horaLembrete" class="oculto-visual">Hora do lembrete</label>
             <select id="horaLembrete" class="campo" style="flex:1">${horas.map((h) => `<option value="${h}" ${h === 19 ? 'selected' : ''}>${h}h</option>`).join('')}</select>
             <button class="botao botao-dourado" id="ativarLembrete">Ativar</button>
           </div>`}
      <p id="avisoLembrete" class="mensagem" hidden></p>
    </section>`;
}

function emblemaConquista(nome, ganha) {
  const cor = ganha ? '#E2C27A' : '#6B5038';
  return `<span class="emblema-conquista ${ganha ? 'ganha' : ''}"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="${cor}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${EMBLEMAS[nome] || EMBLEMAS.estrela}</svg></span>`;
}

function secaoConquistas(historico) {
  const lista = conquistasDoAluno(historico);
  const ganhas = lista.filter((c) => c.ganha).length;
  return `
    <section class="cartao" aria-labelledby="tituloConquistas">
      <div class="linha entre"><b id="tituloConquistas">Conquistas</b><span class="texto-suave">${ganhas} de ${lista.length}</span></div>
      <div class="grade-conquistas">
        ${lista.map((c) => `
          <div class="conquista ${c.ganha ? 'ganha' : ''}">
            ${emblemaConquista(c.emblema, c.ganha)}
            <b>${esc(c.nome)}</b>
            <small>${esc(c.desc)}</small>
          </div>`).join('')}
      </div>
    </section>`;
}

// Gráfico de barras simples (SVG): XP por dia nas últimas 2 semanas, com os totais acima.
function secaoGraficos(historico) {
  const r = resumirHistorico(historico);
  const dias = xpPorDia(historico, 14);
  const maior = Math.max(30, ...dias.map((d) => d.xp));
  const L = 320, A = 120, larg = L / dias.length;
  const barras = dias.map((d, i) => {
    const h = Math.round((d.xp / maior) * (A - 22));
    const x = i * larg + 3;
    const rotulo = (dias.length - 1 - i) % 3 === 0 ? `<text x="${x + (larg - 6) / 2}" y="${A - 4}" text-anchor="middle" font-size="9" fill="#A8916C">${d.dia.slice(8)}/${d.dia.slice(5, 7)}</text>` : '';
    return `<rect x="${x}" y="${A - 16 - h}" width="${larg - 6}" height="${Math.max(h, d.xp ? 2 : 0)}" rx="3" fill="${i === dias.length - 1 ? '#E2C27A' : '#C9A24A'}" opacity="${d.xp ? 1 : 0.25}"><title>${d.dia}: ${d.xp} XP</title></rect>${rotulo}`;
  }).join('');
  return `
    <section class="cartao" aria-labelledby="tituloGraficos">
      <b id="tituloGraficos">Seu progresso</b>
      <div class="grade-3">
        <div class="status"><span class="status-numero" style="color:var(--dourado)">${r.partes}</span><span class="status-legenda">partes de missão</span></div>
        <div class="status"><span class="status-numero" style="color:var(--dourado)">${r.partes * 5}</span><span class="status-legenda">minutos de prática</span></div>
        <div class="status"><span class="status-numero" style="color:var(--dourado)">${r.diasAtivos}</span><span class="status-legenda">dias com missão</span></div>
      </div>
      <span class="texto-suave">XP por dia nas últimas 2 semanas</span>
      <svg viewBox="0 0 ${L} ${A}" width="100%" role="img" aria-label="Gráfico de XP por dia nas últimas duas semanas">${barras}</svg>
      <span class="texto-suave" style="font-size:13px">Total: ${r.xpTotal} XP desde o começo da jornada.</span>
    </section>`;
}

// ---------- INSTALAR ----------
// Android: botão que abre a instalação do próprio Chrome.
// iPhone: passo a passo, porque o Safari não tem botão de instalar.
export const telaInstalar = {
  html() {
    if (estaInstalado()) {
      return `<header><h1 class="titulo" style="font-size:22px">Tudo certo</h1></header>
        <div class="cartao"><span>O Mapa já está instalado neste celular.</span><a class="botao botao-dourado" href="#/hoje">Voltar para Hoje</a></div>`;
    }
    const iphone = `
      <div class="cartao">
        <b>No iPhone (Safari)</b>
        <ol class="passos">
          <li>Toque no botão <b>Compartilhar</b> (o quadrado com a seta para cima), na barra do Safari.</li>
          <li>Role a lista e toque em <b>Adicionar à Tela de Início</b>.</li>
          <li>Toque em <b>Adicionar</b>. O ícone do Mapa aparece na sua tela inicial.</li>
        </ol>
        <span class="texto-suave">Use o Safari: em outros navegadores do iPhone essa opção pode não aparecer.</span>
      </div>`;
    const android = `
      <div class="cartao">
        <b>No Android (Chrome)</b>
        <button class="botao botao-dourado" id="instalarJa" ${podeInstalarComUmToque() ? '' : 'hidden'}>Instalar agora</button>
        <ol class="passos">
          <li>Toque nos <b>três pontinhos</b> no canto de cima do Chrome.</li>
          <li>Toque em <b>Instalar app</b> (ou <b>Adicionar à tela inicial</b>).</li>
          <li>Confirme. O ícone do Mapa aparece na sua tela inicial.</li>
        </ol>
      </div>`;
    return `
      <header>
        <h1 class="titulo" style="font-size:22px">Instale o Mapa</h1>
        <span class="italico" style="font-size:16px;color:var(--suave-2)">Abra direto da tela inicial, em tela cheia, como um app.</span>
      </header>
      ${ehIphone() ? iphone + android : android + iphone}
      <a class="botao" href="#/hoje">Agora não</a>`;
  },
  ligar(raiz) {
    raiz.querySelector('#instalarJa')?.addEventListener('click', async () => {
      if (await instalarAgora()) location.hash = '#/hoje';
    });
  }
};
