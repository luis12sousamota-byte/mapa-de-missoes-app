// CONTEÚDO — lê os arquivos da pasta /conteudo e descobre "qual é o dia de hoje" na trilha.
//
// Organização dos arquivos:
//   conteudo/curso.json              → data de início, as 8 semanas, os personagens
//   conteudo/semana-01/dia-1.json    → a missão de cada dia (dia 1 = segunda … dia 7 = domingo)
//   conteudo/barril.json             → a biblioteca curada
//   conteudo/estrategias.json        → as técnicas das quintas
//
// Para editar o conteúdo, não é preciso mexer neste arquivo: só nos JSON.

const cache = new Map();

// Busca um arquivo JSON. "no-cache" faz o celular sempre conferir se há versão nova,
// então uma correção sua no conteúdo aparece para os alunos sem precisar reinstalar nada.
async function lerJson(caminho) {
  if (cache.has(caminho)) return cache.get(caminho);
  const promessa = fetch(caminho, { cache: 'no-cache' }).then(async (r) => {
    if (r.status === 404) return null;            // arquivo ainda não existe
    if (!r.ok) throw new Error(`Erro ${r.status} ao abrir ${caminho}`);
    return r.json();
  });
  cache.set(caminho, promessa);
  promessa.catch(() => cache.delete(caminho));    // se falhou (ex.: sem internet), tenta de novo da próxima vez
  return promessa;
}

export const caminhoDaMissao = (semana, dia) => `/conteudo/semana-${String(semana).padStart(2, '0')}/dia-${dia}.json`;

export function lerCurso() { return lerJson('/conteudo/curso.json'); }
export function lerMissao(semana, dia) { return lerJson(caminhoDaMissao(semana, dia)); }
export async function lerBarril() { return (await lerJson('/conteudo/barril.json'))?.itens || []; }
export async function lerEstrategias() { return (await lerJson('/conteudo/estrategias.json'))?.tecnicas || []; }

// "s03-d1" → { semana: 3, dia: 1 }
export function lerId(id) {
  const achado = /^s(\d+)-d(\d)$/.exec(String(id || ''));
  return achado ? { semana: Number(achado[1]), dia: Number(achado[2]) } : null;
}
export const montarId = (semana, dia) => `s${String(semana).padStart(2, '0')}-d${dia}`;

// ---------- Qual é o dia de hoje? ----------
// 1. Se você escolheu um dia na página de pré-visualização ("usar como hoje neste aparelho"),
//    vale esse dia (só no seu celular; serve para testar).
// 2. Senão, conta os dias desde a dataInicio do curso.json (horário de Brasília).
// 3. Sem dataInicio, ou antes do início, fica no PRÓLOGO (semana 0, dia 1).
const CHAVE_TESTE = 'mapa.diaDeTeste';

export function diaDeTeste() {
  try { return lerId(localStorage.getItem(CHAVE_TESTE)); } catch { return null; }
}
export function definirDiaDeTeste(id) {
  try { id ? localStorage.setItem(CHAVE_TESTE, id) : localStorage.removeItem(CHAVE_TESTE); } catch { /* navegador sem armazenamento */ }
}

function hojeEmBrasilia() {
  // "2027-02-15" no fuso de São Paulo, qualquer que seja o fuso do celular.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}

export async function diaAtual() {
  const teste = diaDeTeste();
  if (teste) return { ...teste, teste: true };

  const curso = await lerCurso();
  if (!curso?.dataInicio) return { semana: 0, dia: 1, antesDoInicio: true };

  const dias = Math.floor((Date.parse(hojeEmBrasilia()) - Date.parse(curso.dataInicio)) / 86400000);
  if (dias < 0) return { semana: 0, dia: 1, antesDoInicio: true, faltam: -dias };
  const total = curso.semanas.length * 7;
  const d = Math.min(dias, total - 1);
  return { semana: Math.floor(d / 7) + 1, dia: (d % 7) + 1, terminou: dias >= total };
}

// Um dia está liberado se já chegou (ou é o de hoje). Dias futuros ficam trancados.
export function liberado(semana, dia, hoje) {
  return semana < hoje.semana || (semana === hoje.semana && dia <= hoje.dia);
}

// ---------- Nomes que aparecem nas telas ----------
export const NOMES_MOLDE = {
  escuta: 'Escuta', mensagem: 'Mensagem', leitura: 'Leitura', exploracao: 'Exploração',
  desafio: 'Desafio da Semana', revisao: 'Revisão', fogueira: 'Fogueira'
};
export const DIAS_SEMANA = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
export const ehOpcional = (dia) => dia >= 6; // sábado e domingo

// Dados da "semana" para mostrar nas telas: a semana 0 é o Prólogo.
export function infoSemana(curso, numero) {
  if (numero === 0) return { numero: 0, rotulo: 'Prólogo', regiao: curso.prologo?.regiao || 'Prólogo', tema: curso.prologo?.tema || '' };
  const s = curso.semanas.find((x) => x.numero === numero) || { numero, regiao: '', tema: '' };
  return { ...s, rotulo: `Semana ${numero}` };
}
