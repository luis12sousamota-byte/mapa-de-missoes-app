// Telas menores: Estudo (bloqueada até a semana 2), Barril, Perfil e Instalar.

import { icones } from '../componentes/icones.js';
import { esc } from '../componentes/util.js';
import { estaInstalado, ehIphone, podeInstalarComUmToque, instalarAgora } from '../componentes/instalacao.js';
import { resumoDoAluno, sair, modoDemo } from '../dados.js';
import { avatarHtml } from '../componentes/avatar.js';
import { lerBarril } from '../conteudo.js';

// ---------- ESTUDO ----------
// Caderno e Flashcards chegam como desbloqueio da semana 2 (Passo 8).
export const telaEstudo = {
  html() {
    return `
      <header><h1 class="titulo" style="font-size:22px">Estudo</h1></header>
      <div class="cartao cadeado">
        <div style="display:flex;justify-content:center">${icones.cadeado(40, '#C9A24A')}</div>
        <h2 class="titulo" style="font-size:18px">Caderno do Explorador</h2>
        <p class="texto-suave" style="margin:0">Desbloqueia na semana 2. Aqui você vai anotar expressões que viram flashcards sozinhas e revisar os decks de cada semana.</p>
      </div>`;
  }
};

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
  async carregar() { return { aluno: await resumoDoAluno() }; },
  html(_, { aluno }) {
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
      <div class="cartao"><b>Conquistas e gráficos</b><span class="texto-suave">Chegam nas semanas 2 e 3 da trilha.</span></div>
      <a class="botao" href="#/instalar">Como instalar o app</a>
      ${modoDemo() ? '<span class="texto-suave" style="text-align:center">Modo demonstração: login e dados reais ainda não configurados.</span>' : '<button class="botao" id="sair" style="border-color:var(--cobre);color:var(--cobre)">Sair</button>'}`;
  },
  ligar(raiz) {
    raiz.querySelector('#sair')?.addEventListener('click', async () => { await sair(); location.hash = '#/entrar'; });
  }
};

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
