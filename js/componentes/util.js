// Pequenas ferramentas usadas por várias telas.

// esc() protege o app: tudo que vem de fora (apelido do aluno, textos do conteúdo)
// passa por aqui antes de entrar no HTML. Assim, um apelido como "<b>oi</b>"
// aparece como texto, e não vira código dentro da página.
export function esc(texto) {
  return String(texto ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

// Mostra o selo dourado "+30 XP" subindo e brilhando no meio da tela.
export function mostrarXp(quantidade) {
  const toast = document.createElement('div');
  toast.className = 'toast-xp';
  toast.setAttribute('role', 'status');
  toast.innerHTML = `<span class="fundo-brilhante">+${quantidade} XP</span>`;
  document.body.appendChild(toast);
  // Vibração curtinha nos celulares que permitem (Android). No iPhone simplesmente não acontece.
  if (navigator.vibrate) navigator.vibrate(30);
  setTimeout(() => toast.remove(), 1900);
}

// Toca um áudio. Se o conteúdo ainda não tem o arquivo do ElevenLabs,
// usa a voz do próprio celular como substituta provisória.
let audioAtual = null;
export function tocar({ audio, texto }) {
  if (audioAtual) { audioAtual.pause(); audioAtual = null; }
  speechSynthesis?.cancel();
  if (audio) {
    audioAtual = new Audio(audio);
    audioAtual.play().catch(() => falar(texto));
    return;
  }
  falar(texto);
}

function falar(texto) {
  if (!texto || !('speechSynthesis' in window)) return;
  const fala = new SpeechSynthesisUtterance(texto);
  fala.lang = 'en-US';
  fala.rate = 0.95;
  speechSynthesis.speak(fala);
}

// Barras da "onda sonora" dos balões de áudio (só desenho, não é o som de verdade).
export function onda(quantidade = 28, semente = 1.7) {
  let barras = '';
  for (let i = 0; i < quantidade; i++) {
    const altura = 6 + Math.round(Math.abs(Math.sin(i * semente)) * 14);
    barras += `<span style="height:${altura}px"></span>`;
  }
  return barras;
}

// Hora atual no formato 09:41, para os balões da conversa.
export function horaAgora() {
  return new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}
