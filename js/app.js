// O "maestro" do app: decide qual tela mostrar.
//
// Usamos rotas com # no endereço (ex.: .../#/ranking). Isso tem duas vantagens:
// 1. funciona em qualquer hospedagem sem configuração extra;
// 2. o botão "voltar" do celular funciona naturalmente entre as telas.
//
// Cada tela é um objeto com:
//   html(param)        → devolve o HTML da tela
//   ligar(raiz, param) → (opcional) liga os botões; pode devolver uma função de "limpeza"
//   telaCheia          → (opcional) true esconde a barra de navegação (usado na Missão)

import { icones } from './componentes/icones.js';
import { RESERVAR_ESPACO_SELO } from './config.js';
import { telaHoje } from './telas/hoje.js';
import { telaMissao } from './telas/missao.js';
import { telaTrilha } from './telas/trilha.js';
import { telaRanking } from './telas/ranking.js';
import { telaEstudo, telaBarril, telaPerfil, telaInstalar } from './telas/outras.js';

const rotas = {
  hoje: telaHoje,
  missao: telaMissao,
  trilha: telaTrilha,
  ranking: telaRanking,
  estudo: telaEstudo,
  barril: telaBarril,
  perfil: telaPerfil,
  instalar: telaInstalar
};

// As 5 abas da barra de baixo.
const ABAS = [
  { rota: 'hoje', nome: 'Hoje' },
  { rota: 'trilha', nome: 'Trilha' },
  { rota: 'ranking', nome: 'Ranking' },
  { rota: 'estudo', nome: 'Estudo' },
  { rota: 'barril', nome: 'Barril' }
];

document.body.classList.toggle('reserva-selo', RESERVAR_ESPACO_SELO);

const areaTela = document.getElementById('tela');
const nav = document.getElementById('nav');
let limpezaAnterior = null;

// Desenha a barra de navegação uma vez só.
nav.innerHTML = ABAS.map((a) => `<a href="#/${a.rota}" data-rota="${a.rota}">${icones[a.rota](22)}<span>${a.nome}</span></a>`).join('');

function lerEndereco() {
  const partes = location.hash.replace(/^#\/?/, '').split('/');
  const nome = rotas[partes[0]] ? partes[0] : 'hoje';
  return { nome, param: partes.slice(1).join('/') };
}

function mostrarTela() {
  const { nome, param } = lerEndereco();
  const tela = rotas[nome];

  // Antes de trocar de tela, a anterior desliga o que estava usando (ex.: microfone).
  if (limpezaAnterior) { limpezaAnterior(); limpezaAnterior = null; }

  document.body.classList.toggle('tela-cheia', !!tela.telaCheia);
  areaTela.innerHTML = tela.html(param);
  limpezaAnterior = tela.ligar?.(areaTela, param) || null;

  // Marca a aba ativa (o Perfil e o Instalar não têm aba; a Missão esconde a barra).
  nav.querySelectorAll('a').forEach((a) => {
    if (a.dataset.rota === nome) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  window.scrollTo(0, 0);
  // Coloca o foco no topo da tela nova, para quem usa leitor de tela.
  areaTela.focus({ preventScroll: true });
}

window.addEventListener('hashchange', mostrarTela);
mostrarTela();
