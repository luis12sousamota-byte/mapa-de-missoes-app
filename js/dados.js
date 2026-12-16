// DADOS DO ALUNO — login, perfil, XP, streak e ranking.
//
// Com o Supabase configurado (js/config.js), tudo é salvo de verdade.
// Sem configuração, o app roda em MODO DEMONSTRAÇÃO: sem login, com os dados de exemplo
// de dados-demo.js. Assim dá para continuar testando o app antes de o banco existir.

import { SUPABASE_URL, SUPABASE_CHAVE_PUBLICA } from './config.js';
import { aluno as alunoDemo, ranking as rankingDemo } from './dados-demo.js';

export const modoDemo = () => !SUPABASE_URL || !SUPABASE_CHAVE_PUBLICA;

// A biblioteca do Supabase só é baixada quando o app está configurado.
let clientePromessa = null;
export function cliente() {
  if (!clientePromessa) {
    clientePromessa = import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm')
      .then(({ createClient }) => createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA, {
        auth: { persistSession: true, autoRefreshToken: true } // o login fica salvo no celular
      }));
  }
  return clientePromessa;
}

// ---------- datas no horário de Brasília ----------
export function hojeBR(deslocamentoDias = 0) {
  const d = new Date(Date.now() + deslocamentoDias * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(d); // "2027-02-15"
}
function segundaDaSemanaBR(semanasAtras = 0) {
  const hoje = new Date(`${hojeBR()}T12:00:00Z`);
  const diaSemana = (hoje.getUTCDay() + 6) % 7; // 0 = segunda
  hoje.setUTCDate(hoje.getUTCDate() - diaSemana - semanasAtras * 7);
  return hoje.toISOString().slice(0, 10);
}
const ehFimDeSemana = (iso) => [0, 6].includes(new Date(`${iso}T12:00:00Z`).getUTCDay());

// =====================================================================
// LOGIN
// =====================================================================
export async function usuarioAtual() {
  if (modoDemo()) return { id: 'demo' };
  const { data } = await (await cliente()).auth.getSession();
  return data.session?.user || null;
}

// 1º passo do login: confere a lista de autorizados e manda o código de 6 dígitos por e-mail.
// Devolve 'ok', 'nao-autorizado' ou uma mensagem de erro.
export async function enviarCodigo(email) {
  const sb = await cliente();
  const limpo = email.trim().toLowerCase();
  const { data: autorizado, error: erroLista } = await sb.rpc('email_autorizado', { p_email: limpo });
  if (erroLista) return 'Não deu para conferir o e-mail agora. Tente de novo.';
  if (!autorizado) return 'nao-autorizado';
  const { error } = await sb.auth.signInWithOtp({ email: limpo, options: { shouldCreateUser: true } });
  if (error) {
    console.warn('Erro ao enviar código:', error);
    if (error.status === 429) return 'Muitas tentativas. Espere um minuto e tente de novo.';
    // O detalhe técnico entre parênteses ajuda a descobrir o problema (ex.: configuração do e-mail).
    return `Não deu para enviar o código. Tente de novo. (${error.message || error.status || 'erro desconhecido'})`;
  }
  return 'ok';
}

// 2º passo: confere o código digitado.
export async function verificarCodigo(email, codigo) {
  const sb = await cliente();
  const { error } = await sb.auth.verifyOtp({ email: email.trim().toLowerCase(), token: codigo.trim(), type: 'email' });
  return !error;
}

export async function sair() {
  if (modoDemo()) return;
  await (await cliente()).auth.signOut();
  perfilCache = null;
}

// =====================================================================
// PERFIL (apelido + foto ou ícone)
// =====================================================================
let perfilCache = null;

export async function meuPerfil() {
  if (modoDemo()) return { apelido: alunoDemo.apelido, avatar: 'icone:escudo' };
  if (perfilCache) return perfilCache;
  const usuario = await usuarioAtual();
  if (!usuario) return null;
  const { data } = await (await cliente()).from('perfis').select('apelido, avatar').eq('id', usuario.id).maybeSingle();
  perfilCache = data;
  return data;
}

export async function salvarPerfil({ apelido, avatar }) {
  if (modoDemo()) { alunoDemo.apelido = apelido; return true; }
  const sb = await cliente();
  const usuario = await usuarioAtual();
  const { error } = await sb.from('perfis').upsert({ id: usuario.id, apelido: apelido.trim(), avatar });
  if (error) { console.warn('Perfil não salvo:', error); salvarPerfil.ultimoErro = error.message; return false; }
  perfilCache = { apelido: apelido.trim(), avatar };
  return true;
}

// Reduz a foto para 256 px (fica pequena e rápida) e envia para o armazenamento.
// Devolve o endereço público da foto, ou null se falhar.
export async function enviarFoto(arquivo) {
  if (modoDemo()) return URL.createObjectURL(arquivo);
  const imagem = await createImageBitmap(arquivo);
  const lado = Math.min(imagem.width, imagem.height);
  const tela = document.createElement('canvas');
  tela.width = tela.height = 256;
  tela.getContext('2d').drawImage(imagem, (imagem.width - lado) / 2, (imagem.height - lado) / 2, lado, lado, 0, 0, 256, 256);
  const blob = await new Promise((ok) => tela.toBlob(ok, 'image/jpeg', 0.85));

  const sb = await cliente();
  const usuario = await usuarioAtual();
  const caminho = `${usuario.id}/foto.jpg`;
  const { error } = await sb.storage.from('avatares').upload(caminho, blob, { upsert: true, contentType: 'image/jpeg' });
  if (error) return null;
  const { data } = sb.storage.from('avatares').getPublicUrl(caminho);
  return `${data.publicUrl}?v=${Date.now()}`; // o "?v=" faz o celular baixar a foto nova
}

// =====================================================================
// XP
// =====================================================================
// Registra um XP. Devolve true se é novo e false se o aluno já tinha ganhado por isso
// (ex.: refez a mesma parte da missão). Assim ninguém ganha duas vezes pela mesma coisa.
export async function registrarXp({ chave, tipo, quantidade, missao = null, parte = null }) {
  if (modoDemo()) {
    const feitos = registrarXp.demo || (registrarXp.demo = new Set());
    if (feitos.has(chave)) return false;
    feitos.add(chave);
    return true;
  }
  const sb = await cliente();
  const { error } = await sb.from('xp').insert({ chave, tipo, quantidade, missao, parte });
  if (!error) return true;
  if (error.code === '23505') return false; // já existia
  console.warn('XP não registrado:', error.message);
  return false;
}

// Quais partes desta missão o aluno já fez (para continuar de onde parou).
export async function partesFeitas(missao) {
  if (modoDemo()) {
    return [...(registrarXp.demo || [])].filter((c) => c.startsWith(`missao:${missao}:p`)).map((c) => Number(c.split(':p')[1]));
  }
  const { data } = await (await cliente()).from('xp').select('parte').eq('tipo', 'missao').eq('missao', missao);
  return (data || []).map((x) => x.parte);
}

// Lê o meu XP das últimas 3 semanas (base para streak, XP da semana e comparação).
async function meuXpRecente() {
  const sb = await cliente();
  const { data } = await sb.from('xp').select('tipo, quantidade, dia, parte').gte('dia', segundaDaSemanaBR(2));
  return data || [];
}

// Streak: dias seguidos com missão feita. Sábado e domingo nunca quebram a sequência
// (contam se o aluno fizer as missões bônus). Hoje ainda sem missão também não quebra.
function calcularStreak(eventos) {
  const diasComMissao = new Set(eventos.filter((e) => e.tipo === 'missao').map((e) => e.dia));
  let streak = 0;
  for (let i = 0; i < 90; i++) {
    const dia = hojeBR(-i);
    if (diasComMissao.has(dia)) streak++;
    else if (i === 0 || ehFimDeSemana(dia)) continue;
    else break;
  }
  return streak;
}

function resumoSemana(eventos, segunda, proximaSegunda) {
  const daSemana = eventos.filter((e) => e.dia >= segunda && (!proximaSegunda || e.dia < proximaSegunda));
  return {
    xp: daSemana.reduce((s, e) => s + e.quantidade, 0),
    dias: new Set(daSemana.filter((e) => e.tipo === 'missao').map((e) => e.dia)).size,
    minutos: daSemana.filter((e) => e.tipo === 'missao').length * 5
  };
}

// Tudo o que a faixa de status da tela Hoje precisa.
export async function resumoDoAluno() {
  if (modoDemo()) return { ...alunoDemo };
  const [perfil, eventos, lista] = await Promise.all([meuPerfil(), meuXpRecente(), ranking()]);
  const semana = resumoSemana(eventos, segundaDaSemanaBR(0));
  const posicao = lista.findIndex((p) => p.eu) + 1;
  return {
    apelido: perfil?.apelido || 'explorador',
    avatar: perfil?.avatar,
    streak: calcularStreak(eventos),
    xpSemana: semana.xp,
    xpHoje: eventos.filter((e) => e.dia === hojeBR()).reduce((s, e) => s + e.quantidade, 0),
    posicao: posicao || '-'
  };
}

// =====================================================================
// RANKING
// =====================================================================
export async function ranking() {
  if (modoDemo()) return rankingDemo.semana.map((p) => ({ ...p, avatar: 'icone:escudo', eu: !!p.eu }));
  const { data, error } = await (await cliente()).rpc('ranking_semana');
  if (error) throw new Error('Não deu para carregar o ranking.');
  return data;
}

// "Você vs. semana passada": XP, dias e minutos desta semana e da anterior.
export async function comparacao() {
  if (modoDemo()) return rankingDemo.comparacao;
  const eventos = await meuXpRecente();
  const agora = resumoSemana(eventos, segundaDaSemanaBR(0));
  const antes = resumoSemana(eventos, segundaDaSemanaBR(1), segundaDaSemanaBR(0));
  return [
    { rotulo: 'XP', agora: agora.xp, antes: antes.xp },
    { rotulo: 'Dias com missão', agora: agora.dias, antes: antes.dias },
    { rotulo: 'Minutos', agora: agora.minutos, antes: antes.minutos }
  ];
}

// =====================================================================
// HISTÓRICO COMPLETO (para Conquistas e Gráficos)
// =====================================================================
export async function meuHistorico() {
  if (modoDemo()) {
    // Exemplo para o modo demonstração: alguns dias de atividade.
    return [0, 1, 2, 4, 5, 6, 8].flatMap((d, i) => [
      { tipo: 'missao', quantidade: 30, dia: hojeBR(-d), missao: `s01-d${(i % 7) + 1}`, parte: 1 },
      { tipo: 'lightning', quantidade: 15, dia: hojeBR(-d), missao: `s01-d${(i % 7) + 1}`, parte: null }
    ]).concat([{ tipo: 'comunidade', quantidade: 5, dia: hojeBR(-1), missao: 's01-d1', parte: null }]);
  }
  const { data } = await (await cliente()).from('xp').select('tipo, quantidade, dia, missao, parte').order('dia');
  return data || [];
}

export { calcularStreak };
