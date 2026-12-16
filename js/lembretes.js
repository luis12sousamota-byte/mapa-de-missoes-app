// LEMBRETES — lado do celular: pede permissão, inscreve o aparelho e salva a hora escolhida.
// Quem manda a notificação é a função agendada do Netlify (netlify/functions/lembretes.mjs).
//
// Importante:
// - No iPhone, só funciona com o app INSTALADO na tela inicial (iOS 16.4 ou mais novo).
// - O lembrete só chega se o aluno ainda não fez a missão do dia.

import { cliente, modoDemo } from './dados.js';

const VAPID_PUBLICA = 'BOkjCFSH4Mph0eCdZae4sSq5aOewVHi8iBW2-WKS4btIifnMn5UuhDfo-t7dTj5Kw1xU5-al8xejn9l4rW2QUfQ';

export function suportaLembretes() {
  return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
}

// Converte a chave pública para o formato que o navegador pede.
function chaveEmBytes(base64url) {
  const base64 = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const texto = atob(base64 + '='.repeat((4 - (base64.length % 4)) % 4));
  return Uint8Array.from(texto, (c) => c.charCodeAt(0));
}

export async function estadoLembrete() {
  if (modoDemo() || !suportaLembretes()) return null;
  const { data } = await (await cliente()).from('lembretes').select('hora, ativo').maybeSingle();
  return data?.ativo ? data : null;
}

// Liga o lembrete na hora escolhida (0 a 23, horário de Brasília).
// Devolve 'ok', 'negado' (o aluno não permitiu) ou 'erro'.
export async function ativarLembrete(hora) {
  if (!suportaLembretes()) return 'erro';
  const permissao = await Notification.requestPermission();
  if (permissao !== 'granted') return 'negado';
  try {
    const registro = await navigator.serviceWorker.register('/sw.js');
    await navigator.serviceWorker.ready;
    const inscricao = (await registro.pushManager.getSubscription())
      || await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveEmBytes(VAPID_PUBLICA) });
    if (modoDemo()) return 'ok';
    const sb = await cliente();
    const { data: { user } } = await sb.auth.getUser();
    const { error } = await sb.from('lembretes').upsert({ usuario: user.id, hora, inscricao: inscricao.toJSON(), ativo: true, atualizado_em: new Date().toISOString() });
    return error ? 'erro' : 'ok';
  } catch (erro) {
    console.warn('Lembrete não ativado:', erro);
    return 'erro';
  }
}

export async function desativarLembrete() {
  if (modoDemo()) return true;
  const sb = await cliente();
  const { data: { user } } = await sb.auth.getUser();
  const { error } = await sb.from('lembretes').update({ ativo: false }).eq('usuario', user.id);
  return !error;
}
