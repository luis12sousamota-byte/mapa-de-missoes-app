// SERVICE WORKER do Mapa de Missões — só para os LEMBRETES.
//
// Ele fica "acordado" em segundo plano e mostra a notificação quando o servidor avisa.
// De propósito, NÃO guarda páginas em cache: assim toda correção publicada aparece na hora,
// sem o risco de o aluno ficar preso numa versão antiga do app.

const MENSAGENS = [
  'Sua missão de hoje está esperando. 5 minutos já valem!',
  'A Emma mandou uma mensagem. Vamos responder?',
  'Não deixe a chama apagar: faça a missão de hoje.',
  'Mais um passo na trilha? Sua missão do dia já abriu.'
];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (evento) => evento.waitUntil(self.clients.claim()));

// Chegou um lembrete: mostra a notificação (o texto varia para não ficar repetitivo).
self.addEventListener('push', (evento) => {
  const texto = MENSAGENS[new Date().getDate() % MENSAGENS.length];
  evento.waitUntil(self.registration.showNotification('Mapa de Missões', {
    body: texto,
    icon: '/icones/icon-192.png',
    badge: '/icones/icon-192.png',
    tag: 'lembrete-diario' // se chegarem dois, aparece só um
  }));
});

// Tocou na notificação: abre o app na tela Hoje (ou traz para a frente se já estiver aberto).
self.addEventListener('notificationclick', (evento) => {
  evento.notification.close();
  evento.waitUntil((async () => {
    const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (janelas.length) { await janelas[0].focus(); janelas[0].navigate('/#/hoje'); return; }
    await self.clients.openWindow('/#/hoje');
  })());
});
