// ESTUDO — dados do Caderno e dos Flashcards.
//
// Com Supabase: salvo nas tabelas "anotacoes" e "revisoes".
// Em modo demonstração: salvo só neste aparelho (localStorage), para testar.
//
// Revisão por caixas (sistema de Leitner):
//   acertou → o cartão sobe uma caixa e volta mais tarde; errou → volta para a caixa 1 (amanhã).

import { modoDemo, cliente, hojeBR } from './dados.js';
import { diaAtual, lerMissao, liberado } from './conteudo.js';

export const DIAS_POR_CAIXA = { 1: 1, 2: 3, 3: 7, 4: 14, 5: 30 };

// ---------- armazenamento local (modo demonstração) ----------
const local = {
  ler(chave, padrao) { try { return JSON.parse(localStorage.getItem(chave)) ?? padrao; } catch { return padrao; } },
  gravar(chave, valor) { try { localStorage.setItem(chave, JSON.stringify(valor)); } catch { /* sem espaço */ } }
};

// =====================================================================
// CADERNO
// =====================================================================
export async function listarAnotacoes() {
  if (modoDemo()) return local.ler('mapa.anotacoes', []).sort((a, b) => b.id - a.id);
  const { data } = await (await cliente()).from('anotacoes').select('*').order('criado_em', { ascending: false });
  return data || [];
}

export async function salvarAnotacao({ tipo, texto = null, frente = null, verso = null }) {
  if (modoDemo()) {
    const lista = local.ler('mapa.anotacoes', []);
    lista.push({ id: Date.now(), tipo, texto, frente, verso, criado_em: new Date().toISOString() });
    local.gravar('mapa.anotacoes', lista);
    return true;
  }
  const { error } = await (await cliente()).from('anotacoes').insert({ tipo, texto, frente, verso });
  return !error;
}

// Usado para "transformar em flashcard" uma anotação livre.
export async function atualizarAnotacao(id, campos) {
  if (modoDemo()) {
    const lista = local.ler('mapa.anotacoes', []).map((a) => (a.id === id ? { ...a, ...campos } : a));
    local.gravar('mapa.anotacoes', lista);
    return true;
  }
  const { error } = await (await cliente()).from('anotacoes').update(campos).eq('id', id);
  return !error;
}

export async function apagarAnotacao(id) {
  if (modoDemo()) {
    local.gravar('mapa.anotacoes', local.ler('mapa.anotacoes', []).filter((a) => a.id !== id));
    return true;
  }
  const { error } = await (await cliente()).from('anotacoes').delete().eq('id', id);
  return !error;
}

// =====================================================================
// FLASHCARDS
// =====================================================================
// Monta todos os decks: um por semana (com os flashcards das missões já liberadas) + "Meu deck".
export async function montarDecks(curso) {
  const hoje = await diaAtual();
  const decks = [];
  for (const s of curso.semanas) {
    if (s.numero > hoje.semana) break;
    const missoes = await Promise.all([1, 2, 3, 4, 5, 6, 7]
      .filter((d) => liberado(s.numero, d, hoje))
      .map((d) => lerMissao(s.numero, d).catch(() => null)));
    const cartoes = missoes.filter(Boolean).flatMap((m) =>
      (m.flashcards || []).map((c, i) => ({ id: `${m.id}:${i}`, frente: c.frente, verso: c.verso })));
    if (cartoes.length) decks.push({ id: `semana-${s.numero}`, nome: `Semana ${s.numero} · ${s.regiao}`, cartoes });
  }
  const meus = (await listarAnotacoes())
    .filter((a) => a.frente && a.verso)
    .map((a) => ({ id: `meu:${a.id}`, frente: a.frente, verso: a.verso }));
  decks.push({ id: 'meu', nome: 'Meu deck', cartoes: meus });
  return decks;
}

async function lerRevisoes() {
  if (modoDemo()) return local.ler('mapa.revisoes', {});
  const { data } = await (await cliente()).from('revisoes').select('cartao, caixa, revisar_em');
  return Object.fromEntries((data || []).map((r) => [r.cartao, r]));
}

// Cartões para revisar hoje: os nunca vistos e os que já "venceram".
export async function cartoesParaHoje(cartoes) {
  const revisoes = await lerRevisoes();
  const hoje = hojeBR();
  return cartoes
    .map((c) => ({ ...c, caixa: revisoes[c.id]?.caixa || 0, revisarEm: revisoes[c.id]?.revisar_em }))
    .filter((c) => !c.revisarEm || c.revisarEm <= hoje);
}

export async function responderCartao(cartao, acertou) {
  const caixa = acertou ? Math.min(5, (cartao.caixa || 0) + 1) : 1;
  const revisar_em = hojeBR(DIAS_POR_CAIXA[caixa]);
  if (modoDemo()) {
    const revisoes = local.ler('mapa.revisoes', {});
    revisoes[cartao.id] = { caixa, revisar_em };
    local.gravar('mapa.revisoes', revisoes);
    return;
  }
  await (await cliente()).from('revisoes').upsert({ cartao: cartao.id, caixa, revisar_em });
}

// O Estudo abre a partir da semana 2 (ou no modo de teste da pré-visualização).
export async function estudoLiberado() {
  const hoje = await diaAtual();
  return hoje.semana >= 2 || !!hoje.teste;
}
