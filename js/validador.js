// VALIDADOR — confere se um arquivo de missão está completo antes de chegar aos alunos.
// Usado pela página de pré-visualização (#/previa). Devolve uma lista de problemas
// em português simples; lista vazia = tudo certo.

const MOLDES = ['escuta', 'mensagem', 'leitura', 'exploracao', 'desafio', 'revisao', 'fogueira'];
const PERSONAGENS = ['emma', 'leo'];

export function validarMissao(m, { semana, dia } = {}) {
  const p = [];
  const texto = (v) => typeof v === 'string' && v.trim().length > 0;
  const exigir = (cond, msg) => { if (!cond) p.push(msg); };

  exigir(m && typeof m === 'object', 'O arquivo não tem uma missão (precisa começar com { e terminar com }).');
  if (!m || typeof m !== 'object') return p;

  // identificação
  exigir(texto(m.id), 'Falta "id" (ex.: "s01-d1").');
  if (semana && dia) {
    const esperado = `s${String(semana).padStart(2, '0')}-d${dia}`;
    exigir(m.id === esperado, `O "id" deveria ser "${esperado}" (está "${m.id}").`);
    exigir(m.semana === semana, `"semana" deveria ser ${semana}.`);
    exigir(m.dia === dia, `"dia" deveria ser ${dia}.`);
  }
  exigir(MOLDES.includes(m.molde), `"molde" precisa ser um destes: ${MOLDES.join(', ')}.`);
  exigir(texto(m.titulo), 'Falta "titulo".');
  exigir(texto(m.resumo), 'Falta "resumo" (a frase que aparece no cartão da tela Hoje).');
  exigir(texto(m.objetivo), 'Falta "objetivo" (completa a frase "você vai conseguir…").');
  exigir(PERSONAGENS.includes(m.personagem), `"personagem" precisa ser ${PERSONAGENS.join(' ou ')}.`);

  if (m.leitura) {
    exigir(texto(m.leitura.titulo) && texto(m.leitura.texto), '"leitura" precisa de "titulo" e "texto".');
  }
  if (m.video) {
    exigir(texto(m.video.id), '"video" precisa de "id" (o código do YouTube, depois de v=).');
  }

  // expressão do dia
  const e = m.expressaoDoDia;
  exigir(e && texto(e.texto) && texto(e.significado) && texto(e.exemplo), '"expressaoDoDia" precisa de texto, significado e exemplo.');

  // expressões da missão
  exigir(Array.isArray(m.expressoes) && m.expressoes.length > 0, 'Falta a lista "expressoes".');
  (m.expressoes || []).forEach((x, i) => {
    exigir(texto(x.t) && texto(x.pt) && texto(x.ex) && texto(x.exPt), `Expressão ${i + 1}: precisa de t, pt, ex e exPt (expressão, tradução, exemplo e tradução do exemplo).`);
  });

  // camadas
  exigir(Array.isArray(m.camadas) && m.camadas.length >= 1 && m.camadas.length <= 3, '"camadas" precisa ter de 1 a 3 partes (5, 10 e 15 min).');
  (m.camadas || []).forEach((c, i) => {
    const n = `Parte ${i + 1}`;
    exigir(Number.isFinite(c.minutos), `${n}: falta "minutos".`);
    exigir(Number.isFinite(c.xpAudio) && Number.isFinite(c.xpTexto), `${n}: faltam "xpAudio" e "xpTexto".`);
    exigir(texto(c.abertura), `${n}: falta "abertura" (o texto antes do áudio).`);
    exigir(texto(c.fala), `${n}: falta "fala" (o que o personagem diz no áudio).`);
    exigir(/\?/.test(c.fala || ''), `${n}: a "fala" deveria terminar com uma pergunta para o aluno responder.`);
    exigir(texto(c.tarefa), `${n}: falta "tarefa".`);
    exigir(Array.isArray(c.dicas), `${n}: falta a lista "dicas" (pode ser vazia: []).`);
    exigir(texto(c.respostaEmma), `${n}: falta "respostaEmma" (a reação depois que o aluno responde).`);
    exigir(texto(c.respostaModelo), `${n}: falta "respostaModelo".`);
    exigir(Array.isArray(c.checklist) && c.checklist.length > 0, `${n}: falta "checklist".`);
  });

  // lightning
  const l = m.lightning;
  exigir(l && Array.isArray(l.questoes) && l.questoes.length > 0, 'Falta "lightning" com "questoes".');
  (l?.questoes || []).forEach((q, i) => {
    const n = `Lightning ${i + 1}`;
    exigir(texto(q.texto), `${n}: falta "texto".`);
    exigir(Array.isArray(q.opcoes) && q.opcoes.length >= 2, `${n}: precisa de pelo menos 2 "opcoes".`);
    exigir(Number.isInteger(q.certa) && q.certa >= 0 && q.certa < (q.opcoes || []).length, `${n}: "certa" precisa ser a posição da resposta certa (0 = primeira opção).`);
    exigir(texto(q.explicacao), `${n}: falta "explicacao".`);
  });

  return p;
}

// Quando o JSON nem abre (vírgula faltando, aspas erradas), descobre a linha do erro.
export function explicarErroDeJson(textoArquivo, erro) {
  const pos = Number((/position (\d+)/.exec(erro.message) || [])[1]);
  if (!Number.isFinite(pos)) return `O arquivo tem um erro de formato: ${erro.message}`;
  const antes = textoArquivo.slice(0, pos);
  const linha = antes.split('\n').length;
  const trecho = textoArquivo.split('\n')[linha - 1] || '';
  return `Erro de formato na linha ${linha} (ou no fim da linha anterior): confira vírgulas e aspas perto de: ${trecho.trim().slice(0, 80)}`;
}

// Lista todos os arquivos de áudio citados na missão, para conferir se existem.
export function audiosDaMissao(m) {
  const lista = [];
  if (m?.expressaoDoDia?.audio) lista.push(m.expressaoDoDia.audio);
  (m?.expressoes || []).forEach((x) => x.audio && lista.push(x.audio));
  (m?.camadas || []).forEach((c) => { if (c.audio) lista.push(c.audio); if (c.audioLento) lista.push(c.audioLento); });
  return lista;
}
