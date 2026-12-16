// Telas menores: Estudo (bloqueada até a semana 2), Barril, Perfil e Instalar.

import { icones } from '../componentes/icones.js';
import { esc } from '../componentes/util.js';
import { estaInstalado, ehIphone, podeInstalarComUmToque, instalarAgora } from '../componentes/instalacao.js';
import { aluno } from '../dados-demo.js';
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
// Biblioteca curada, com filtro por nível. Vem do arquivo conteudo/barril.json.
export const telaBarril = {
  async carregar() { return { barril: await lerBarril() }; },
  html() {
    return `
      <header>
        <h1 class="titulo" style="font-size:22px">Barril de Conteúdos</h1>
        <span class="italico" style="font-size:16px;color:var(--suave-2)">O que assistir, ouvir e ler, escolhido a dedo</span>
      </header>
      <div class="filtros" role="group" aria-label="Filtrar por nível">
        ${['Todos', 'A2', 'B1'].map((n, i) => `<button aria-pressed="${i === 0}" data-nivel="${n}">${n}</button>`).join('')}
      </div>
      <div id="listaBarril" style="display:flex;flex-direction:column;gap:10px"></div>`;
  },
  ligar(raiz, _, { barril }) {
    const lista = raiz.querySelector('#listaBarril');
    const desenhar = (nivel) => {
      // Um item "A2-B1" aparece tanto no filtro A2 quanto no B1.
      const itens = barril.filter((b) => nivel === 'Todos' || String(b.nivel).includes(nivel));
      lista.innerHTML = itens.map((b) => `
        <a class="cartao" href="${esc(b.link)}" target="_blank" rel="noopener" style="text-decoration:none;color:inherit">
          <div class="linha entre"><span class="rotulo" style="color:var(--verde)">${esc(b.tipo)} · ${esc(b.nivel)}</span>${icones.linkExterno()}</div>
          <b style="font-size:16px">${esc(b.titulo)}</b>
          <span class="texto-suave">${esc(b.porque)}</span>
        </a>`).join('');
    };
    const botoes = raiz.querySelectorAll('[data-nivel]');
    botoes.forEach((b) => b.addEventListener('click', () => {
      botoes.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      desenhar(b.dataset.nivel);
    }));
    desenhar('Todos');
  }
};

// ---------- PERFIL ----------
export const telaPerfil = {
  html() {
    return `
      <header class="linha" style="gap:14px">
        <div class="avatar" style="width:64px;height:64px">${icones.escudo(32)}</div>
        <div><h1 class="titulo" style="font-size:22px">${esc(aluno.apelido)}</h1><span class="texto-suave">Explorador da turma fundadora</span></div>
      </header>
      <div class="grade-3">
        <div class="status"><span class="status-numero" style="color:#F7A54A">${aluno.streak}</span><span class="status-legenda">dias seguidos</span></div>
        <div class="status"><span class="status-numero" style="color:var(--dourado)">${aluno.xpSemana}</span><span class="status-legenda">XP da semana</span></div>
        <div class="status"><span class="status-numero" style="color:var(--dourado)">${aluno.posicao}º</span><span class="status-legenda">no ranking</span></div>
      </div>
      <div class="cartao"><b>Grimório de Técnicas</b><span class="texto-suave">As técnicas de estudo que você aprende às quintas ficam guardadas aqui.</span></div>
      <div class="cartao"><b>Conquistas e gráficos</b><span class="texto-suave">Chegam nas semanas 2 e 3 da trilha.</span></div>
      <a class="botao" href="#/instalar">Como instalar o app</a>`;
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
