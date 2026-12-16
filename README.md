# Mapa de Missões — app

App de inglês com missões diárias da turma fundadora. Publicado pelo Netlify a partir deste repositório.

## Estado atual

- `index.html` + `js/app.js` — o app (Passo 2: base, navegação, telas com dados de demonstração).
- `js/telas/` — uma tela por arquivo (Hoje, Missão, Trilha, Ranking, e as menores em `outras.js`).
- `js/componentes/` — peças reutilizáveis: ícones, gravador de voz, instalação, utilidades.
- `conteudo/` — todo o conteúdo em JSON (missões, Barril, técnicas). Veja `conteudo/COMO-EDITAR.md`.
- `js/conteudo.js` — lê os arquivos de conteúdo e calcula o dia atual da trilha.
- `js/validador.js` + `js/telas/previa.js` — página de pré-visualização para o professor (`#/previa`).
- `js/dados-demo.js` — dados de exemplo do aluno e do ranking; saem no Passo 4 (Supabase).
- `css/estilo.css` — toda a identidade visual.
- `teste-audio/` — Passo 1: página que grava, toca e compartilha um áudio no WhatsApp, com diagnóstico do aparelho.
- `manifest.webmanifest` e `icones/` — permitem instalar na tela inicial.
- `netlify.toml` — configuração da publicação.

## Passo 4 (Supabase)

- `supabase/schema.sql` — tabelas, regras de segurança, lista de autorizados e ranking semanal.
- `supabase/COMO-CONFIGURAR.md` — passo a passo para criar o projeto e ligar o login.
- `js/dados.js` — login por código, perfil, XP, streak e ranking. Sem configuração, roda em modo demonstração.
- `js/telas/entrar.js` — telas "Entrar" e "Crie seu explorador".
