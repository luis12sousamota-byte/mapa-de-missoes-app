// Configurações gerais do app, num lugar só.

// O Netlify gratuito mostra o selo "Powered by Netlify" no canto inferior direito da tela.
// true  = o app deixa uma faixa livre embaixo, para o selo não cobrir botões.
// false = use quando o selo estiver desligado em Project configuration > General > Powered by Netlify badge.
export const RESERVAR_ESPACO_SELO = false;

// SUPABASE (login, XP, ranking). Pegue os dois valores em:
// Supabase > Project Settings > API (ou "Data API"): "Project URL" e a chave pública ("publishable" ou "anon public").
// A chave "anon public" PODE ficar aqui: ela é pública por natureza, e a segurança
// vem das regras do banco (supabase/schema.sql). NUNCA coloque aqui a chave "service_role".
// Enquanto os dois estiverem vazios, o app funciona em MODO DEMONSTRAÇÃO (sem login, dados de exemplo).
export const SUPABASE_URL = 'https://wgqbgtkhcpvhdunxzceh.supabase.co';
export const SUPABASE_CHAVE_PUBLICA = 'sb_publishable_Gr3ciAgquxk1D4ASfb8_DQ_MN2xtwrH';

// Link de convite do grupo de WhatsApp da turma (WhatsApp > grupo > Convidar via link).
// Aparece nas boas-vindas e na tela Hoje antes do início. Vazio = o botão não aparece.
export const LINK_GRUPO_WHATSAPP = 'https://chat.whatsapp.com/LXPpuA1BFIO3XoJwD8H6IJ';
