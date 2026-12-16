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

// Toca uma fala avisando o progresso (0 a 1), para acender a "onda" do balão de voz.
// - Com arquivo (ElevenLabs): usa o tempo real do áudio.
// - Sem arquivo: usa a voz do celular e estima a duração pelo número de palavras.
// "velocidade" 0.75 = versão mais devagar. Devolve uma função que para o som.
export function tocarComProgresso({ audio, texto, velocidade = 1, aoAvancar, aoTerminar }) {
  if (audioAtual) { audioAtual.pause(); audioAtual = null; }
  speechSynthesis?.cancel();
  let relogio = null;
  const fim = () => { clearInterval(relogio); aoAvancar?.(1); aoTerminar?.(); };

  if (audio) {
    const a = new Audio(audio);
    a.playbackRate = velocidade;
    audioAtual = a;
    a.ontimeupdate = () => a.duration && aoAvancar?.(a.currentTime / a.duration);
    a.onended = fim;
    a.play().catch(() => { audioAtual = null; tocarComProgresso({ texto, velocidade, aoAvancar, aoTerminar }); });
    return () => { a.pause(); clearInterval(relogio); aoTerminar?.(); };
  }

  if (!texto || !('speechSynthesis' in window)) { aoTerminar?.(); return () => {}; }
  const fala = new SpeechSynthesisUtterance(texto);
  fala.lang = 'en-US';
  fala.rate = 0.95 * velocidade;
  const duracaoEstimada = (texto.split(/\s+/).length / 2.6) / velocidade; // segundos
  const inicio = Date.now();
  relogio = setInterval(() => aoAvancar?.(Math.min(0.98, (Date.now() - inicio) / 1000 / duracaoEstimada)), 150);
  fala.onend = fim;
  speechSynthesis.speak(fala);
  return () => { speechSynthesis.cancel(); clearInterval(relogio); aoTerminar?.(); };
}

// Duração estimada (em segundos) de uma fala, para mostrar "0:14" no balão.
export function duracaoFala(texto, velocidade = 1) {
  return Math.max(2, Math.round((String(texto).split(/\s+/).length / 2.6) / velocidade));
}

export function formatarTempo(segundos) {
  return `${Math.floor(segundos / 60)}:${String(Math.round(segundos) % 60).padStart(2, '0')}`;
}
