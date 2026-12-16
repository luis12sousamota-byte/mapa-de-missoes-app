# Como editar o conteúdo do Mapa de Missões

Todo o conteúdo do app fica nesta pasta. Para mudar uma missão, você edita o arquivo dela; o código não precisa ser tocado.

## Onde fica cada coisa

| Arquivo | O que é |
| --- | --- |
| `curso.json` | Data de início da turma e as 8 semanas (região, tema, habilidade) |
| `semana-01/dia-1.json` … `semana-08/dia-7.json` | A missão de cada dia. Dia 1 = segunda, dia 7 = domingo |
| `barril.json` | A biblioteca curada (Barril de Conteúdos) |
| `estrategias.json` | As técnicas das quintas (Grimório) |

Os arquivos `semana-01/dia-1.json` e `semana-03/dia-1.json` estão completos: use-os como modelo.

## Passo a passo para editar

1. No GitHub, abra o arquivo e toque no lápis (Edit).
2. Mude só o texto entre aspas. Mantenha as vírgulas e as chaves como estão.
3. Salve (Commit changes). Em cerca de 1 minuto, o Netlify publica.
4. Abra **seu-site/#/previa** e toque no dia: a página mostra se ficou tudo certo ou aponta o problema, com a linha.

## Regras que evitam erro

- Todo texto fica entre aspas duplas: `"assim"`.
- Entre um campo e outro vai vírgula. **Depois do último campo de um bloco, não vai vírgula.**
- Aspas dentro do texto precisam de uma barra antes: `"Usei \"I'm into…\""`.
- `null` (sem aspas) significa "ainda não tem", por exemplo um áudio que ainda não foi gerado.
- Na `tarefa`, `<b>…</b>` deixa uma palavra em negrito.

## Campos de uma missão

- `molde`: escuta, mensagem, leitura, exploracao, desafio, revisao ou fogueira.
- `personagem`: emma ou leo.
- `objetivo`: completa a frase "No fim desta missão, você vai conseguir…".
- `video`: `null` ou `{ "id": "código do YouTube", "inicio": 35, "fim": 95, "instrucao": "…" }` (início e fim em segundos).
- `expressaoDoDia`: a expressão do cartão da tela Hoje. `linkExtra` é a página do Mairo Vergara.
- `expressoes`: as expressões da missão (t = expressão, pt = tradução, ex = exemplo, exPt = tradução do exemplo).
- `camadas`: as partes de 5 min. A 1ª é a missão de 5 min; 1ª + 2ª = 10 min; as três = 15 min. Cada parte tem:
  - `abertura`: o texto que o personagem manda antes do áudio;
  - `fala`: o que ele diz no áudio. Termine com a pergunta que o aluno vai responder;
  - `audio` e `audioLento`: os arquivos do ElevenLabs (ou `null`, e o app usa a voz do celular);
  - `tarefa`, `dicas` (vocabulário extra), `respostaEmma` (a reação), `respostaModelo` e `checklist`.
- `lightning`: as questões (`certa` é a posição da resposta certa: 0 = primeira opção) com `explicacao`.

## Testar um dia antes de ele chegar

Em **#/previa**, toque no dia e use:
- **Abrir 5 / 10 / 15 min**: abre a missão como o aluno vai ver.
- **Usar como "hoje" neste aparelho**: a tela Hoje passa a mostrar esse dia, só no seu celular. Para voltar, use "Voltar ao dia real" na mesma página.
