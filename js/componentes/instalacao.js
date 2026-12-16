// Tudo sobre "instalar o app na tela inicial".
//
// - No Android (Chrome), o navegador avisa quando o app pode ser instalado (evento
//   "beforeinstallprompt"). Guardamos esse aviso para mostrar um botão "Instalar" nosso.
// - No iPhone não existe esse aviso: o aluno precisa usar o botão Compartilhar do Safari
//   e escolher "Adicionar à Tela de Início". Por isso a tela de instalação mostra o passo a passo.

let pedidoGuardado = null;

window.addEventListener('beforeinstallprompt', (evento) => {
  evento.preventDefault();      // não deixa o Chrome mostrar a faixa dele; usamos a nossa
  pedidoGuardado = evento;
});

export function estaInstalado() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

export function ehIphone() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

export function podeInstalarComUmToque() {
  return !!pedidoGuardado;
}

export async function instalarAgora() {
  if (!pedidoGuardado) return false;
  pedidoGuardado.prompt();
  const { outcome } = await pedidoGuardado.userChoice;
  pedidoGuardado = null;
  return outcome === 'accepted';
}
