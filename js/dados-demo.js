// DADOS DE DEMONSTRAÇÃO
// ---------------------
// Este arquivo existe só no Passo 2, para as telas terem algo para mostrar.
// No Passo 3 o conteúdo passa a vir dos arquivos JSON (semana-01/dia-1.json etc.)
// e, no Passo 4, o aluno, o XP e o ranking passam a vir do Supabase.

export const aluno = {
  apelido: 'Rafa',
  streak: 6,
  xpSemana: 340,
  xpHoje: 45,
  posicao: 3
};

export const semanaAtual = { numero: 3, regiao: 'A Taverna', habilidade: 'Contar histórias' };

export const missaoDoDia = {
  id: 's03-d1',
  semana: 3,
  dia: 1,
  molde: 'Escuta',
  titulo: 'O voo que nunca saiu',
  resumo: 'Conte para a Emma um perrengue de viagem seu.',
  personagem: 'emma',
  expressao: {
    texto: 'the funny thing is…',
    significado: 'o engraçado é que…',
    exemplo: 'The funny thing is, it was delayed anyway.',
    audio: null,
    linkExtra: 'https://www.mairovergara.com/category/o-que-significa-em-ingles/'
  },
  camadas: [
    {
      minutos: 5, xpAudio: 30, xpTexto: 20,
      input: { tipo: 'youtube', videoId: null, planoB: 'A traveler tells how she missed a flight in Lisbon. First, the taxi was late. Then, the security line was huge. Suddenly, she heard her name… The funny thing is, the flight was delayed anyway.' },
      mensagens: [
        { de: 'emma', texto: 'Haha, that airport story was crazy! Has anything like that ever happened to you?' }
      ],
      respostaModelo: 'Oh yes! Last year my flight was cancelled. Then I slept at the airport… The funny thing is, I made a new friend there!',
      checklist: ['Usei "then" ou "after that"', 'Contei começo, meio e fim', 'Usei "the funny thing is…"']
    },
    {
      minutos: 5, xpAudio: 20, xpTexto: 15,
      input: null,
      mensagens: [
        { de: 'emma', texto: 'No way! And how did it end? Tell me what happened after that.' }
      ],
      respostaModelo: 'After that, I finally got a new flight. Suddenly, everything was fine!',
      checklist: ['Usei "after that"', 'Usei "suddenly"']
    },
    {
      minutos: 5, xpAudio: 20, xpTexto: 15,
      input: null,
      mensagens: [
        { de: 'emma', texto: 'Love it! Last challenge: tell the whole story again in one minute, from the beginning.' }
      ],
      respostaModelo: 'So, last year I was going to Recife. First, … Then, … The funny thing is, …',
      checklist: ['Falei por cerca de 1 minuto', 'Usei 3 expressões da semana']
    }
  ]
};

export const lightning = {
  tema: 'Passado simples',
  xp: 15,
  questoes: [
    { texto: 'Last week we ___ our flight by five minutes.', opcoes: ['miss', 'missed', 'missing'], certa: 1 },
    { texto: 'She ___ at the airport all night.', opcoes: ['slept', 'sleeped', 'sleeps'], certa: 0 },
    { texto: '___ you find your luggage?', opcoes: ['Do', 'Were', 'Did'], certa: 2 },
    { texto: 'We ___ to Rio in 2024.', opcoes: ['go', 'went', 'gone'], certa: 1 },
    { texto: 'They didn’t ___ the email.', opcoes: ['saw', 'seen', 'see'], certa: 2 },
    { texto: 'Then the pilot ___ something funny.', opcoes: ['said', 'sayed', 'says'], certa: 0 }
  ]
};

export const trilha = [
  { numero: 1, regiao: 'O Acampamento', concluida: true },
  { numero: 2, regiao: 'A Trilha', concluida: true, marco: 'Semana 2: Caderno, Flashcards e Conquistas (em construção)' },
  {
    numero: 3, regiao: 'A Taverna', habilidade: 'Contar histórias', atual: true,
    dias: [
      { rotulo: 'Seg · Escuta', detalhe: 'Hoje · O voo que nunca saiu', estado: 'hoje', id: 's03-d1' },
      { rotulo: 'Ter · Mensagem', detalhe: 'Abre amanhã', estado: 'fechado' },
      { rotulo: 'Qua · Leitura', estado: 'fechado' },
      { rotulo: 'Qui · Exploração', detalhe: 'Técnica: Recontar', estado: 'fechado' },
      { rotulo: 'Sex · Desafio da Semana', detalhe: 'Compartilhado no grupo', estado: 'fechado' },
      { rotulo: 'Sáb · Revisão', detalhe: 'bônus', estado: 'opcional' },
      { rotulo: 'Dom · Fogueira', detalhe: 'bônus', estado: 'opcional' }
    ]
  },
  { numero: 4, regiao: 'O Mercado' }, { numero: 5, regiao: 'A Biblioteca' }, { numero: 6, regiao: 'O Observatório' },
  { numero: 7, regiao: 'A Ponte' }, { numero: 8, regiao: 'O Castelo' }
];

export const ranking = {
  semana: [
    { apelido: 'Marcos.dev', xp: 460 },
    { apelido: 'Bia_viaja', xp: 395 },
    { apelido: 'Rafa', xp: 340, eu: true },
    { apelido: 'Juh.english', xp: 285 },
    { apelido: 'Pedro_SP', xp: 210 },
    { apelido: 'Lu', xp: 150 }
  ],
  comparacao: [
    { rotulo: 'XP', agora: 340, antes: 280 },
    { rotulo: 'Dias', agora: 4, antes: 4 },
    { rotulo: 'Minutos', agora: 45, antes: 30 }
  ]
};

export const barril = [
  { codigo: 'B001', titulo: 'Exemplo de canal', tipo: 'Canal', nivel: 'A2', interesses: ['Dia a dia'], link: '#', porque: 'Item de exemplo: a curadoria real entra no Passo 3.' },
  { codigo: 'B002', titulo: 'Exemplo de série', tipo: 'Série', nivel: 'B1', interesses: ['Comédia'], link: '#', porque: 'Item de exemplo: a curadoria real entra no Passo 3.' },
  { codigo: 'B003', titulo: 'Exemplo de podcast', tipo: 'Podcast', nivel: 'A2', interesses: ['Viagem'], link: '#', porque: 'Item de exemplo: a curadoria real entra no Passo 3.' }
];
