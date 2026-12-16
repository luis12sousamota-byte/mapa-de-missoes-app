// DADOS DE DEMONSTRAÇÃO
// ---------------------
// O conteúdo (missões, Lightning, Barril) já vem dos arquivos da pasta /conteudo.
// Aqui sobraram só os dados do ALUNO e do RANKING, que passam a vir do Supabase no Passo 4.

export const aluno = {
  apelido: 'Rafa',
  streak: 6,
  xpSemana: 340,
  xpHoje: 45,
  posicao: 3
};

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
