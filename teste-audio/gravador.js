/*
  Teste de áudio do Mapa de Missões
  ---------------------------------
  Este arquivo faz quatro coisas:
  1. Grava a voz do aluno com o MediaRecorder (o gravador que já vem no navegador).
  2. Deixa ouvir a gravação antes de enviar.
  3. Envia o áudio para o WhatsApp pelo botão de compartilhar do próprio celular (Web Share API).
  4. Anota tudo num diagnóstico, para sabermos exatamente o que funcionou em cada aparelho.

  Nada é enviado para servidor nenhum: o áudio fica só no celular até o aluno compartilhar.
*/

// ---------- Elementos da página ----------
const botaoGravar = document.getElementById('botaoGravar');
const cronometro = document.getElementById('cronometro');
const estado = document.getElementById('estado');
const player = document.getElementById('player');
const secaoOuvir = document.getElementById('secaoOuvir');
const secaoEnviar = document.getElementById('secaoEnviar');
const botaoCompartilhar = document.getElementById('botaoCompartilhar');
const linkBaixar = document.getElementById('linkBaixar');
const botaoTexto = document.getElementById('botaoTexto');
const botaoCopiar = document.getElementById('botaoCopiar');
const caixaDiagnostico = document.getElementById('diagnostico');

// ---------- Diagnóstico ----------
// Guardamos cada informação num objeto e mostramos na tela.
// Assim, quando você testar no iPhone e no Android, basta copiar e me mandar.
const diag = {};
function anotar(chave, valor) {
  diag[chave] = valor;
  caixaDiagnostico.textContent = Object.entries(diag).map(([k, v]) => `${k}: ${v}`).join('\n');
}

// Que aparelho e que modo estamos usando?
anotar('Aparelho', navigator.userAgent);
const instalado = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
anotar('Aberto como app instalado', instalado ? 'sim' : 'não (navegador)');
anotar('Tem gravador (MediaRecorder)', 'MediaRecorder' in window ? 'sim' : 'NÃO');
anotar('Tem acesso ao microfone (getUserMedia)', !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) ? 'sim' : 'NÃO');
anotar('Tem compartilhar (Web Share)', 'share' in navigator ? 'sim' : 'não');

// ---------- Escolher o formato do áudio ----------
// Cada navegador grava num formato diferente:
// - iPhone (Safari) grava em MP4/AAC, que vira um arquivo .m4a.
// - Android (Chrome) costuma gravar em WebM/Opus.
// Testamos do melhor para o pior e usamos o primeiro que o aparelho aceitar.
// O MP4 vem primeiro porque é o formato que o WhatsApp trata melhor como áudio.
// IMPORTANTE (descoberto no teste do Android): pedir só "audio/mp4" faz o Chrome gravar
// em MP4 com codec Opus, que alguns iPhones não tocam no WhatsApp. Por isso pedimos
// primeiro o MP4 com AAC (mp4a.40.2), que toca em qualquer celular.
const FORMATOS = [
  'audio/mp4;codecs=mp4a.40.2',
  'audio/mp4',
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus'
];

function escolherFormato() {
  if (!('MediaRecorder' in window) || !MediaRecorder.isTypeSupported) return '';
  const aceitos = FORMATOS.filter(f => MediaRecorder.isTypeSupported(f));
  anotar('Formatos aceitos', aceitos.length ? aceitos.join(', ') : 'nenhum da lista');
  return aceitos[0] || '';
}

// A extensão do arquivo precisa combinar com o formato, senão o WhatsApp pode não reconhecer.
function extensaoDe(tipo) {
  if (tipo.includes('mp4') || tipo.includes('m4a') || tipo.includes('aac')) return 'm4a';
  if (tipo.includes('ogg')) return 'ogg';
  return 'weba'; // extensão de áudio WebM que o Chrome aceita compartilhar
}

// ---------- Estado da gravação ----------
let gravador = null;      // o MediaRecorder em uso
let microfone = null;     // o "fluxo" do microfone (precisamos desligar no fim)
let pedacos = [];         // o áudio chega em pedaços; juntamos no final
let audioGravado = null;  // o arquivo final (Blob)
let inicio = 0;
let relogio = null;
const LIMITE_SEGUNDOS = 180; // 3 minutos de segurança

function mostrarEstado(texto, erro = false) {
  estado.textContent = texto;
  estado.classList.toggle('erro', erro);
}

function atualizarCronometro() {
  const s = Math.floor((Date.now() - inicio) / 1000);
  cronometro.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  if (s >= LIMITE_SEGUNDOS) pararGravacao();
}

// ---------- Começar a gravar ----------
async function comecarGravacao() {
  try {
    // Pede permissão do microfone. Na primeira vez, o celular mostra o aviso de permissão.
    microfone = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true }
    });
    anotar('Permissão do microfone', 'concedida');
  } catch (erro) {
    anotar('Permissão do microfone', `FALHOU (${erro.name}: ${erro.message})`);
    mostrarEstado('Não foi possível usar o microfone. Confira a permissão nas configurações do navegador.', true);
    return;
  }

  const formato = escolherFormato();
  try {
    gravador = formato ? new MediaRecorder(microfone, { mimeType: formato }) : new MediaRecorder(microfone);
  } catch (erro) {
    anotar('Criar gravador', `FALHOU (${erro.name}: ${erro.message})`);
    mostrarEstado('Este navegador não conseguiu iniciar a gravação.', true);
    return;
  }

  pedacos = [];
  gravador.ondataavailable = (e) => { if (e.data && e.data.size > 0) pedacos.push(e.data); };
  gravador.onstop = finalizarGravacao;
  gravador.start();

  inicio = Date.now();
  relogio = setInterval(atualizarCronometro, 250);
  botaoGravar.classList.add('gravando');
  botaoGravar.setAttribute('aria-label', 'Parar a gravação');
  mostrarEstado('Gravando… toque de novo para parar.');
}

// ---------- Parar ----------
function pararGravacao() {
  if (gravador && gravador.state === 'recording') gravador.stop();
  clearInterval(relogio);
  botaoGravar.classList.remove('gravando');
  botaoGravar.setAttribute('aria-label', 'Gravar de novo');
}

// Chamado pelo navegador quando o gravador termina de entregar o áudio.
function finalizarGravacao() {
  // Desliga o microfone (o indicador de microfone some da tela do celular).
  microfone.getTracks().forEach(t => t.stop());

  const tipo = gravador.mimeType || 'audio/mp4';
  audioGravado = new Blob(pedacos, { type: tipo });
  const segundos = Math.round((Date.now() - inicio) / 1000);

  anotar('Formato gravado', tipo);
  anotar('Duração', `${segundos} s`);
  anotar('Tamanho do arquivo', `${(audioGravado.size / 1024).toFixed(0)} KB`);

  if (audioGravado.size === 0) {
    mostrarEstado('A gravação veio vazia. Tente de novo.', true);
    return;
  }

  // Coloca o áudio no player para o aluno ouvir.
  const endereco = URL.createObjectURL(audioGravado);
  player.src = endereco;
  player.onloadedmetadata = () => anotar('Player conseguiu abrir', 'sim');
  player.onerror = () => anotar('Player conseguiu abrir', 'NÃO');

  // Prepara também um link de download, usado se o compartilhar não funcionar.
  linkBaixar.href = endereco;
  linkBaixar.download = `missao-teste.${extensaoDe(tipo)}`;

  secaoOuvir.hidden = false;
  secaoEnviar.hidden = false;
  mostrarEstado('Pronto! Ouça e depois envie para o WhatsApp.');
}

botaoGravar.addEventListener('click', () => {
  if (gravador && gravador.state === 'recording') pararGravacao();
  else comecarGravacao();
});

// ---------- Compartilhar o áudio ----------
// navigator.share abre a "folha de compartilhar" do celular, onde o aluno escolhe o WhatsApp.
// Antes, perguntamos com canShare se o aparelho aceita compartilhar ARQUIVOS (nem todos aceitam).
const LEGENDA = '#TESTE · Mapa de Missões\nQuero feedback em: pronúncia';

botaoCompartilhar.addEventListener('click', async () => {
  if (!audioGravado) return;
  // O Chrome só deixa compartilhar arquivos de uma lista fechada de tipos.
  // Nessa lista, o .m4a aparece como "audio/x-m4a" e NÃO como "audio/mp4"
  // (por isso deu "Permission denied" nos testes anteriores).
  // Então: tiramos os detalhes depois do ";" e trocamos audio/mp4 por audio/x-m4a.
  // O áudio em si não muda, só o "rótulo" do arquivo.
  const tipoLimpo = audioGravado.type.split(';')[0].trim() || 'audio/mp4';
  const tipo = tipoLimpo === 'audio/mp4' ? 'audio/x-m4a' : tipoLimpo;
  const arquivo = new File([audioGravado], `missao-teste.${extensaoDe(tipoLimpo)}`, { type: tipo });
  anotar('Tipo usado no compartilhamento', tipo);

  const aceitaArquivo = !!(navigator.canShare && navigator.canShare({ files: [arquivo] }));
  anotar('Aceita compartilhar arquivo de áudio', aceitaArquivo ? 'sim' : 'NÃO');

  if (!aceitaArquivo) {
    // Plano B: deixa o aluno baixar e enviar manualmente.
    linkBaixar.hidden = false;
    mostrarEstado('Este aparelho não envia o áudio direto. Use "Baixar o áudio" e mande pelo WhatsApp.', true);
    return;
  }

  try {
    await navigator.share({ files: [arquivo], text: LEGENDA });
    anotar('Compartilhar áudio', 'abriu e foi concluído');
    mostrarEstado('Enviado! Confira no WhatsApp se chegou como áudio e se a legenda apareceu.');
  } catch (erro) {
    // AbortError = a pessoa fechou a folha de compartilhar sem escolher nada (não é erro de verdade).
    if (erro.name === 'AbortError') {
      anotar('Compartilhar áudio', 'cancelado pela pessoa');
    } else {
      anotar('Compartilhar áudio', `FALHOU (${erro.name}: ${erro.message})`);
      // Plano B automático: se o envio direto falhar, oferecemos o download.
      linkBaixar.hidden = false;
      mostrarEstado('Não deu para enviar direto. Use "Baixar o áudio" e mande pelo WhatsApp.', true);
    }
  }
});

// ---------- Compartilhar só texto ----------
// Testa o caminho da resposta digitada (que o app também vai ter).
botaoTexto.addEventListener('click', async () => {
  if (!('share' in navigator)) {
    anotar('Compartilhar texto', 'NÃO suportado');
    return;
  }
  try {
    await navigator.share({ text: `${LEGENDA}\n\nYes! Last year my flight was cancelled…` });
    anotar('Compartilhar texto', 'abriu e foi concluído');
  } catch (erro) {
    anotar('Compartilhar texto', erro.name === 'AbortError' ? 'cancelado pela pessoa' : `FALHOU (${erro.name})`);
  }
});

// ---------- Copiar o diagnóstico ----------
botaoCopiar.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(caixaDiagnostico.textContent);
    botaoCopiar.textContent = 'Copiado!';
  } catch {
    botaoCopiar.textContent = 'Não deu para copiar: selecione o texto acima';
  }
  setTimeout(() => (botaoCopiar.textContent = 'Copiar diagnóstico'), 2500);
});
