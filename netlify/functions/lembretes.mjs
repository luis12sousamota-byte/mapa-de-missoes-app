// LEMBRETES DIÁRIOS — função agendada do Netlify (roda de hora em hora).
//
// O que ela faz a cada hora:
// 1. Vê a hora atual em Brasília.
// 2. Busca no Supabase quem pediu lembrete para esta hora.
// 3. Tira da lista quem já fez a missão de hoje.
// 4. Manda uma notificação para o celular dos demais.
//
// Não usa bibliotecas: fala com o Supabase e com os serviços de notificação (Google, Apple,
// Mozilla) direto pela internet. A notificação vai "vazia" e o próprio app (sw.js) escreve o texto:
// assim não precisamos criptografar conteúdo, só assinar o pedido (padrão VAPID).
//
// Configuração no Netlify (Project configuration > Environment variables):
//   SUPABASE_SERVICE_ROLE  → chave "service_role" do Supabase (SECRETA: nunca no código nem no chat)
//   VAPID_PRIVADA          → chave privada dos lembretes (gerada junto com a pública abaixo)

export const config = { schedule: '@hourly' };

const SUPABASE_URL = 'https://wgqbgtkhcpvhdunxzceh.supabase.co';
const VAPID_PUBLICA = 'BOkjCFSH4Mph0eCdZae4sSq5aOewVHi8iBW2-WKS4btIifnMn5UuhDfo-t7dTj5Kw1xU5-al8xejn9l4rW2QUfQ';
const CONTATO = 'mailto:luis12sousamota@gmail.com';

const b64url = (bytes) => Buffer.from(bytes).toString('base64url');

// Assina o pedido de notificação (JWT ES256), como os serviços de notificação exigem.
async function assinaturaVapid(endpoint) {
  const publica = Buffer.from(VAPID_PUBLICA, 'base64url');
  const chave = await crypto.subtle.importKey('jwk', {
    kty: 'EC', crv: 'P-256',
    x: b64url(publica.subarray(1, 33)), y: b64url(publica.subarray(33, 65)),
    d: process.env.VAPID_PRIVADA
  }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);

  const cabecalho = b64url(JSON.stringify({ typ: 'JWT', alg: 'ES256' }));
  const corpo = b64url(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: CONTATO }));
  const assinatura = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, new TextEncoder().encode(`${cabecalho}.${corpo}`));
  return `vapid t=${cabecalho}.${corpo}.${b64url(new Uint8Array(assinatura))}, k=${VAPID_PUBLICA}`;
}

// Acesso ao Supabase com a chave de serviço (só aqui, no servidor).
async function supabase(caminho, opcoes = {}) {
  const chave = process.env.SUPABASE_SERVICE_ROLE;
  const resposta = await fetch(`${SUPABASE_URL}/rest/v1/${caminho}`, {
    ...opcoes,
    headers: { apikey: chave, Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json', ...(opcoes.headers || {}) }
  });
  if (!resposta.ok) throw new Error(`Supabase ${resposta.status}: ${await resposta.text()}`);
  return resposta.status === 204 ? null : resposta.json();
}

export default async () => {
  if (!process.env.SUPABASE_SERVICE_ROLE || !process.env.VAPID_PRIVADA) {
    console.log('Lembretes desligados: faltam as variáveis SUPABASE_SERVICE_ROLE e VAPID_PRIVADA no Netlify.');
    return;
  }

  const agora = new Date();
  const hora = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', hour: 'numeric', hourCycle: 'h23' }).format(agora));
  const hoje = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(agora);

  const inscritos = await supabase(`lembretes?select=usuario,inscricao&ativo=eq.true&hora=eq.${hora}`);
  if (!inscritos.length) { console.log(`${hora}h: ninguém para lembrar.`); return; }

  // Quem já fez missão hoje não recebe lembrete.
  const feitos = await supabase(`xp?select=usuario&tipo=eq.missao&dia=eq.${hoje}`);
  const jaFizeram = new Set(feitos.map((f) => f.usuario));

  let enviados = 0;
  for (const { usuario, inscricao } of inscritos) {
    if (jaFizeram.has(usuario)) continue;
    try {
      const r = await fetch(inscricao.endpoint, {
        method: 'POST',
        headers: { Authorization: await assinaturaVapid(inscricao.endpoint), TTL: '14400', Urgency: 'normal', 'Content-Length': '0' }
      });
      if (r.status === 404 || r.status === 410) {
        // A inscrição expirou (o aluno desinstalou o app ou tirou a permissão): desliga.
        await supabase(`lembretes?usuario=eq.${usuario}`, { method: 'PATCH', body: JSON.stringify({ ativo: false }) });
      } else if (r.ok) {
        enviados++;
      } else {
        console.log(`Falha ao enviar para ${usuario}: ${r.status} ${await r.text()}`);
      }
    } catch (erro) {
      console.log(`Erro ao enviar para ${usuario}: ${erro.message}`);
    }
  }
  console.log(`${hora}h: ${enviados} lembrete(s) enviado(s).`);
};
