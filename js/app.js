// O "maestro" do app: decide qual tela mostrar.
//
// Usamos rotas com # no endereço (ex.: .../#/ranking). Isso tem duas vantagens:
// 1. funciona em qualquer hospedagem sem configuração extra;
// 2. o botão "voltar" do celular funciona naturalmente entre as telas.
//
// Cada tela é um objeto com:
//   carregar(param)           → (opcional) busca o que a tela precisa (ex.: o JSON da missão)
//   html(param, dados)        → devolve o HTML da tela
//   ligar(raiz, param, dados) → (opcional) liga os botões; pode devolver uma função de "limpeza"
//   telaCheia                 → (opcional) true esconde a barra de navegação (usado na Missão)

import { icones } from './componentes/icones.js';
import { RESERVAR_ESPACO_SELO } from './config.js';
import { telaHoje } from './telas/hoje.js';
import { telaMissao } from './telas/missao.js';
import { telaTrilha } from './telas/trilha.js';
import { telaRanking } from './telas/ranking.js';
import { telaBarril, telaPerfil, telaInstalar } from './telas/outras.js';
import { telaEstudo } from './telas/estudo.js';
import { telaPrevia } from './telas/previa.js';
import { telaEntrar, telaExplorador } from './telas/entrar.js';
import { telaBoasVindas } from './telas/boasvindas.js';
import { modoDemo, usuarioAtual, meuPerfil } from './dados.js';
import { esc } from './componentes/util.js';

const rotas = {
  hoje: telaHoje,
  missao: telaMissao,
  trilha: telaTrilha,
  ranking: telaRanking,
  estudo: telaEstudo,
  barril: telaBarril,
  perfil: telaPerfil,
  instalar: telaInstalar,
  previa: telaPrevia, // página de pré-visualização do conteúdo (não aparece nas abas)
  entrar: telaEntrar,
  explorador: telaExplorador,
  boasvindas: telaBoasVindas
};

// Telas sem a barra de abas.
const SEM_NAV = ['entrar', 'explorador', 'boasvindas'];
// Telas que abrem sem login (a pré-visualização é do professor; o conteúdo já é público).
const SEM_LOGIN = ['entrar', 'previa', 'instalar'];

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

let trocaAtual = 0; // evita que uma tela lenta apareça por cima de outra aberta depois

async function mostrarTela() {
  const { nome, param } = lerEndereco();
  const tela = rotas[nome];
  const minhaTroca = ++trocaAtual;

  // Porteiro: sem login vai para "Entrar"; com login mas sem perfil, para "Crie seu explorador".
  if (!modoDemo() && !SEM_LOGIN.includes(nome)) {
    const usuario = await usuarioAtual();
    if (minhaTroca !== trocaAtual) return;
    if (!usuario) { location.replace('#/entrar'); return; }
    if (nome !== 'explorador' && !(await meuPerfil())) { location.replace('#/explorador'); return; }
  }

  // Antes de trocar de tela, a anterior desliga o que estava usando (ex.: microfone).
  if (limpezaAnterior) { limpezaAnterior(); limpezaAnterior = null; }

  document.body.classList.toggle('tela-cheia', !!tela.telaCheia);
  document.body.classList.toggle('sem-nav', SEM_NAV.includes(nome));
  nav.querySelectorAll('a').forEach((a) => {
    if (a.dataset.rota === nome) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });

  let dados = null;
  if (tela.carregar) {
    areaTela.innerHTML = '<p class="carregando" role="status">Carregando…</p>';
    try {
      dados = await tela.carregar(param);
    } catch (erro) {
      if (minhaTroca !== trocaAtual) return;
      areaTela.innerHTML = `<div class="cartao"><b>Não deu para carregar.</b><span class="texto-suave">Confira a internet e tente de novo.</span><span class="texto-suave" style="font-size:12px">${esc(erro.message)}</span><button class="botao" onclick="location.reload()">Tentar de novo</button></div>`;
      return;
    }
    if (minhaTroca !== trocaAtual) return; // o aluno já foi para outra tela
  }

  areaTela.innerHTML = tela.html(param, dados);
  limpezaAnterior = tela.ligar?.(areaTela, param, dados) || null;

  window.scrollTo(0, 0);
  // Coloca o foco no topo da tela nova, para quem usa leitor de tela.
  areaTela.focus({ preventScroll: true });
}

window.addEventListener('hashchange', mostrarTela);
mostrarTela();
