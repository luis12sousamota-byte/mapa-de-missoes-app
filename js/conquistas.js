// CONQUISTAS E GRÁFICOS — calculados a partir do histórico de XP do aluno.
// Não precisam de tabela própria: tudo sai da tabela "xp" (o que o aluno fez e quando).
//
// Conquistas desbloqueiam na semana 2; gráficos na semana 3 (ou no modo de teste).

import { calcularStreak, hojeBR } from './dados.js';

// Cada conquista: nome, descrição, emblema (mesmos desenhos dos avatares) e a regra.
export const CONQUISTAS = [
  { id: 'primeiro-passo', nome: 'Primeiro passo', desc: 'Concluir a primeira parte de uma missão', emblema: 'bussola', regra: (h) => h.partes >= 1 },
  { id: 'voz-ativa', nome: 'Voz ativa', desc: 'Enviar o primeiro áudio para a comunidade', emblema: 'estrela', regra: (h) => h.comunidade >= 1 },
  { id: 'fogo-aceso', nome: 'Fogo aceso', desc: '3 dias seguidos de missão', emblema: 'chama', regra: (h) => h.streak >= 3 },
  { id: 'chama-forte', nome: 'Chama forte', desc: '7 dias seguidos de missão', emblema: 'chama', regra: (h) => h.streak >= 7 },
  { id: 'mergulho', nome: 'Mergulho fundo', desc: 'Fazer uma missão completa de 15 minutos', emblema: 'ancora', regra: (h) => h.missoesCompletas >= 1 },
  { id: 'relampago', nome: 'Relâmpago', desc: 'Concluir 5 Lightning Challenges', emblema: 'coroa', regra: (h) => h.lightnings >= 5 },
  { id: 'explorador', nome: 'Explorador dedicado', desc: 'Fazer missões em 10 dias diferentes', emblema: 'montanha', regra: (h) => h.diasAtivos >= 10 },
  { id: 'comunidade', nome: 'Alma da turma', desc: 'Enviar áudios para a comunidade em 5 dias', emblema: 'escudo', regra: (h) => h.comunidade >= 5 },
  { id: 'xp-500', nome: 'Mochila cheia', desc: 'Juntar 500 XP', emblema: 'livro', regra: (h) => h.xpTotal >= 500 },
  { id: 'xp-1500', nome: 'Lenda da expedição', desc: 'Juntar 1.500 XP', emblema: 'coroa', regra: (h) => h.xpTotal >= 1500 }
];

// Resume o histórico em números que as regras usam.
export function resumirHistorico(eventos) {
  const missoes = eventos.filter((e) => e.tipo === 'missao');
  const partesPorMissao = {};
  missoes.forEach((e) => { (partesPorMissao[e.missao] ||= new Set()).add(e.parte); });
  return {
    xpTotal: eventos.reduce((s, e) => s + e.quantidade, 0),
    partes: missoes.length,
    missoesCompletas: Object.values(partesPorMissao).filter((p) => p.size >= 3).length,
    lightnings: eventos.filter((e) => e.tipo === 'lightning').length,
    comunidade: eventos.filter((e) => e.tipo === 'comunidade').length,
    diasAtivos: new Set(missoes.map((e) => e.dia)).size,
    streak: calcularStreak(eventos)
  };
}

export function conquistasDoAluno(eventos) {
  const h = resumirHistorico(eventos);
  return CONQUISTAS.map((c) => ({ ...c, ganha: c.regra(h) }));
}

// XP por dia nos últimos N dias (para o gráfico de barras).
export function xpPorDia(eventos, dias = 14) {
  const porDia = {};
  eventos.forEach((e) => { porDia[e.dia] = (porDia[e.dia] || 0) + e.quantidade; });
  return Array.from({ length: dias }, (_, i) => {
    const dia = hojeBR(-(dias - 1 - i));
    return { dia, xp: porDia[dia] || 0 };
  });
}
