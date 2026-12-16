// BOAS-VINDAS — 3 telas curtas que aparecem uma vez, logo depois de criar o explorador.
// 1. Uma missão por dia  2. Você escolhe o tempo (5, 10 ou 15 min) e ganha XP
// 3. A comunidade (grupo do WhatsApp) — com o botão para entrar no grupo.

import { icones } from '../componentes/icones.js';
import { LINK_GRUPO_WHATSAPP } from '../config.js';

const TELAS = [
  {
    titulo: 'Uma missão por dia',
    texto: 'Todo dia, uma missão nova abre à meia-noite. Você ouve, aprende as expressões e responde à Emma falando de você.',
    icone: () => icones.trilha(56).replace('stroke="currentColor"', 'stroke="#E2C27A"')
  },
  {
    titulo: 'Você escolhe o tempo',
    texto: 'Tem 5 minutos? Faça a parte 1. Tem mais tempo? Faça 10 ou 15 e ganhe mais XP. O ranking da turma recomeça toda segunda.',
    icone: () => icones.chama()
  },
  {
    titulo: 'Você não está sozinho',
    texto: 'Depois de responder, toque em "Enviar à comunidade": seu áudio vai para o grupo da turma, onde o Luis e os colegas dão feedback.',
    icone: () => icones.escudo(56)
  }
];

export const telaBoasVindas = {
  html() {
    return `
      <div class="entrada boas-vindas">
        <div id="slide"></div>
        <div class="pontos" id="pontos" aria-hidden="true">${TELAS.map(() => '<i></i>').join('')}</div>
        <button class="botao botao-dourado" id="seguir" style="min-height:54px">Próximo</button>
        <a href="#/hoje" id="pular" style="text-align:center;color:var(--suave);font-size:14px;min-height:36px">Pular</a>
      </div>`;
  },
  ligar(raiz) {
    let i = 0;
    const desenhar = () => {
      const t = TELAS[i];
      const ultimo = i === TELAS.length - 1;
      raiz.querySelector('#slide').innerHTML = `
        <div class="cartao" style="align-items:center;text-align:center;gap:14px;padding:28px 18px">
          <div style="transform:scale(1.6);height:56px;display:flex;align-items:center">${t.icone()}</div>
          <h1 class="titulo" style="font-size:22px">${t.titulo}</h1>
          <p style="margin:0;font-size:16px;color:var(--suave-2)">${t.texto}</p>
          ${ultimo && LINK_GRUPO_WHATSAPP ? `<a class="botao botao-teal" href="${LINK_GRUPO_WHATSAPP}" target="_blank" rel="noopener" style="width:100%">Entrar no grupo da turma</a>` : ''}
        </div>`;
      raiz.querySelectorAll('#pontos i').forEach((p, j) => p.classList.toggle('ativo', j === i));
      raiz.querySelector('#seguir').textContent = ultimo ? 'Começar a jornada' : 'Próximo';
      raiz.querySelector('#pular').hidden = ultimo;
    };
    raiz.querySelector('#seguir').addEventListener('click', () => {
      if (i < TELAS.length - 1) { i++; desenhar(); } else location.hash = '#/hoje';
    });
    desenhar();
  }
};
