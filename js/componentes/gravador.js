// Gravador de voz e compartilhamento — a versão validada no teste de áudio (Passo 1),
// agora em forma de "peça" que qualquer tela pode usar.
//
// Lições do teste no Android, já aplicadas aqui:
// 1. Pedimos MP4 com AAC (mp4a.40.2) primeiro: toca em qualquer celular, inclusive iPhone.
// 2. Na hora de compartilhar, o arquivo .m4a vai com o rótulo "audio/x-m4a",
//    o único que o Chrome aceita para esse tipo de arquivo.

const FORMATOS = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];

function escolherFormato() {
  if (!('MediaRecorder' in window) || !MediaRecorder.isTypeSupported) return '';
  return FORMATOS.find((f) => MediaRecorder.isTypeSupported(f)) || '';
}

function extensaoDe(tipo) {
  if (tipo.includes('mp4') || tipo.includes('m4a') || tipo.includes('aac')) return 'm4a';
  if (tipo.includes('ogg')) return 'ogg';
  return 'weba';
}

export function podeGravar() {
  return 'MediaRecorder' in window && !!navigator.mediaDevices?.getUserMedia;
}

// criarGravador devolve um objeto com iniciar() e parar().
// Quem usa passa duas funções: aoTerminar(gravacao) e aoErrar(mensagem).
export function criarGravador({ aoTerminar, aoErrar, limiteSegundos = 180 }) {
  let gravador = null;
  let microfone = null;
  let pedacos = [];
  let inicio = 0;
  let limite = null;
  let cancelado = false;
  let analisador = null;   // mede o volume da voz, para animar as barrinhas durante a gravação
  let contextoAudio = null;

  async function iniciar() {
    try {
      microfone = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch {
      aoErrar('Não deu para usar o microfone. Confira a permissão nas configurações do navegador.');
      return false;
    }
    const formato = escolherFormato();
    try {
      gravador = formato ? new MediaRecorder(microfone, { mimeType: formato }) : new MediaRecorder(microfone);
    } catch {
      microfone.getTracks().forEach((t) => t.stop());
      aoErrar('Este navegador não conseguiu iniciar a gravação.');
      return false;
    }
    // Medidor de volume (opcional: se o aparelho não deixar, a gravação funciona igual).
    try {
      contextoAudio = new (window.AudioContext || window.webkitAudioContext)();
      analisador = contextoAudio.createAnalyser();
      analisador.fftSize = 64;
      contextoAudio.createMediaStreamSource(microfone).connect(analisador);
    } catch { analisador = null; }

    cancelado = false;
    pedacos = [];
    gravador.ondataavailable = (e) => { if (e.data?.size) pedacos.push(e.data); };
    gravador.onstop = () => {
      microfone.getTracks().forEach((t) => t.stop()); // apaga o indicador de microfone do celular
      contextoAudio?.close();
      if (cancelado) return;
      const tipo = gravador.mimeType || 'audio/mp4';
      const blob = new Blob(pedacos, { type: tipo });
      const segundos = Math.max(1, Math.round((Date.now() - inicio) / 1000));
      if (!blob.size) { aoErrar('A gravação veio vazia. Tente de novo.'); return; }
      if (segundos < 2) { aoErrar('Áudio muito curto. Tente de novo.'); return; }
      aoTerminar({ blob, segundos, url: URL.createObjectURL(blob) });
    };
    gravador.start();
    inicio = Date.now();
    limite = setTimeout(parar, limiteSegundos * 1000);
    return true;
  }

  function parar() {
    clearTimeout(limite);
    if (gravador?.state === 'recording') gravador.stop();
  }

  // Para sem enviar (botão "Cancelar").
  function cancelar() {
    cancelado = true;
    parar();
  }

  // Volume atual da voz, de 0 a 1.
  function nivel() {
    if (!analisador) return 0.3;
    const dados = new Uint8Array(analisador.frequencyBinCount);
    analisador.getByteFrequencyData(dados);
    return Math.min(1, dados.reduce((a, b) => a + b, 0) / dados.length / 120);
  }

  const gravando = () => gravador?.state === 'recording';
  const segundosGravados = () => Math.floor((Date.now() - inicio) / 1000);
  return { iniciar, parar, cancelar, gravando, nivel, segundosGravados };
}

// Compartilha o áudio (ou só texto) pela folha de compartilhar do celular.
// Devolve 'ok', 'cancelado' ou 'falhou'.
export async function compartilhar({ blob, texto, nomeArquivo = 'missao' }) {
  try {
    if (blob) {
      const tipoLimpo = blob.type.split(';')[0].trim() || 'audio/mp4';
      const tipo = tipoLimpo === 'audio/mp4' ? 'audio/x-m4a' : tipoLimpo;
      const arquivo = new File([blob], `${nomeArquivo}.${extensaoDe(tipoLimpo)}`, { type: tipo });
      if (!navigator.canShare?.({ files: [arquivo] })) return 'falhou';
      await navigator.share({ files: [arquivo], text: texto });
    } else {
      if (!navigator.share) return 'falhou';
      await navigator.share({ text: texto });
    }
    return 'ok';
  } catch (erro) {
    return erro.name === 'AbortError' ? 'cancelado' : 'falhou';
  }
}

// Plano B: baixar o arquivo para mandar manualmente.
export function baixar(blob, nomeArquivo = 'missao') {
  const tipo = blob.type.split(';')[0];
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${nomeArquivo}.${extensaoDe(tipo)}`;
  link.click();
}
