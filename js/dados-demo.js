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
  resumo: 'Ouça o perrengue de aeroporto da Emma e conte um perrengue de viagem seu.',
  objetivo: 'contar um perrengue de viagem em inglês, com começo, meio e fim',
  personagem: 'emma',

  // Expressão do dia (aparece na tela Hoje)
  expressao: {
    texto: 'the funny thing is…',
    significado: 'o engraçado é que…',
    exemplo: 'The funny thing is, it was delayed anyway.',
    audio: null,
    linkExtra: 'https://www.mairovergara.com/category/o-que-significa-em-ingles/'
  },

  // Vídeo da missão (molde Escuta). Sem vídeo: a própria mensagem de voz da Emma é o input.
  video: null, // ex.: { id: 'abc123', inicio: 35, fim: 95, instrucao: 'Assista ao trecho e preste atenção em como ela conta a história.' }

  // Expressões da missão: cada uma com tradução, frase de exemplo e tradução do exemplo.
  expressoes: [
    { t: 'So, the other day…', pt: 'Então, outro dia…', ex: 'So, the other day I went to the airport.', exPt: 'Então, outro dia eu fui ao aeroporto.' },
    { t: 'Then… / After that…', pt: 'Depois… / Depois disso…', ex: 'Then the taxi was late. After that, I ran to the gate.', exPt: 'Depois o táxi atrasou. Depois disso, eu corri para o portão.' },
    { t: 'The funny thing is…', pt: 'O engraçado é que…', ex: 'The funny thing is, the flight was delayed anyway.', exPt: 'O engraçado é que o voo atrasou de qualquer jeito.' }
  ],

  camadas: [
    {
      minutos: 5, xpAudio: 30, xpTexto: 20,
      abertura: 'Hey! You won’t believe what happened to me at the airport. I sent you a voice message.',
      fala: 'So, the other day I went to the airport to fly to Lisbon. First, my taxi was late. Then, the security line was huge. After that, I ran to the gate… and suddenly I heard my name! The funny thing is, the flight was delayed anyway! Has anything like that ever happened to you? Tell me about a trip that went wrong.',
      audio: null, audioLento: null,
      tarefa: 'Responda à Emma: conte um perrengue de viagem seu usando <b>Then…</b> e <b>The funny thing is…</b>',
      dicas: [
        { t: 'miss a flight', pt: 'perder um voo', ex: 'I missed my flight to Recife.' },
        { t: 'get lost', pt: 'se perder', ex: 'We got lost in the city center.' },
        { t: 'lose my luggage', pt: 'perder minha mala', ex: 'The airline lost my luggage.' },
        { t: 'be stuck', pt: 'ficar preso, empacado', ex: 'I was stuck at the airport for six hours.' }
      ],
      respostaEmma: 'Oh no, what a story! I can totally picture it.',
      respostaModelo: 'Oh yes! So, the other day I went to Rio by bus. Then the bus broke down on the road. After that, we waited for three hours. The funny thing is, I made a new friend there!',
      checklist: ['Usei "Then…" ou "After that…"', 'Contei começo, meio e fim', 'Usei "The funny thing is…"']
    },
    {
      minutos: 5, xpAudio: 20, xpTexto: 15,
      abertura: 'Wait, I want to know more!',
      fala: 'So, how did it end? What happened after that? Please tell me there was a happy ending!',
      audio: null, audioLento: null,
      tarefa: 'Conte o final da história usando <b>After that…</b> e <b>suddenly</b>',
      dicas: [
        { t: 'in the end', pt: 'no fim', ex: 'In the end, everything was fine.' },
        { t: 'finally', pt: 'finalmente', ex: 'We finally got a new flight.' },
        { t: 'luckily', pt: 'por sorte', ex: 'Luckily, my friend picked me up.' }
      ],
      respostaEmma: 'Haha, what an ending! Thanks for telling me.',
      respostaModelo: 'After that, a new bus came. Suddenly, everyone started singing! In the end, we arrived at midnight, but it was fun.',
      checklist: ['Usei "After that…"', 'Usei "suddenly"', 'Contei como terminou']
    },
    {
      minutos: 5, xpAudio: 20, xpTexto: 15,
      abertura: 'Last challenge for today!',
      fala: 'Okay, last challenge! Can you tell me the whole story again, from the beginning, in about one minute? Start with: So, the other day…',
      audio: null, audioLento: null,
      tarefa: 'Reconte a história inteira em cerca de 1 minuto, começando com <b>So, the other day…</b>',
      dicas: [
        { t: 'at first', pt: 'no começo', ex: 'At first, I was really nervous.' },
        { t: 'it turned out that…', pt: 'acabou que…', ex: 'It turned out that the flight was cancelled.' }
      ],
      respostaEmma: 'That was amazing! Your story was super clear from beginning to end.',
      respostaModelo: 'So, the other day I went to Rio by bus. At first, everything was fine. Then the bus broke down… After that… The funny thing is…',
      checklist: ['Falei por cerca de 1 minuto', 'Usei as 3 expressões da missão']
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
