-- =====================================================================
-- MAPA DE MISSÕES — banco de dados no Supabase
-- Como usar: no painel do Supabase, abra "SQL Editor", cole TODO este arquivo e clique em "Run".
-- Pode rodar de novo sem problema: ele só cria o que ainda não existe.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. LISTA DE AUTORIZADOS (os e-mails de quem comprou na Kiwify)
--    Só e-mails desta lista conseguem criar conta.
--    Para adicionar alguém: Table Editor > autorizados > Insert row (e-mail em minúsculas).
--    Para tirar (reembolso): apague a linha.
-- ---------------------------------------------------------------------
create table if not exists public.autorizados (
  email text primary key check (email = lower(email)),
  nome text,
  criado_em timestamptz not null default now()
);
alter table public.autorizados enable row level security;
-- Nenhuma regra de leitura: ninguém do app lê esta tabela diretamente (só a função abaixo).

-- O app pergunta "este e-mail está autorizado?" antes de mandar o código,
-- para mostrar uma mensagem amigável. A resposta é só sim ou não.
create or replace function public.email_autorizado(p_email text)
returns boolean
language sql
security definer
set search_path = public
as $$
  select exists (select 1 from public.autorizados where email = lower(trim(p_email)));
$$;
grant execute on function public.email_autorizado(text) to anon, authenticated;

-- Trava de segurança: mesmo que alguém tente criar conta por fora do app,
-- o banco recusa e-mails que não estão na lista.
create or replace function public.barrar_nao_autorizados()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.autorizados where email = lower(new.email)) then
    raise exception 'E-mail não autorizado';
  end if;
  return new;
end;
$$;
drop trigger if exists barrar_nao_autorizados on auth.users;
create trigger barrar_nao_autorizados
  before insert on auth.users
  for each row execute function public.barrar_nao_autorizados();

-- ---------------------------------------------------------------------
-- 2. PERFIS (apelido e foto/ícone de cada aluno)
-- ---------------------------------------------------------------------
create table if not exists public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  apelido text not null check (char_length(apelido) between 2 and 20),
  avatar text,                          -- "icone:escudo" ou o caminho da foto no armazenamento
  criado_em timestamptz not null default now()
);
alter table public.perfis enable row level security;

drop policy if exists "perfis: todos da turma veem" on public.perfis;
create policy "perfis: todos da turma veem" on public.perfis
  for select to authenticated using (true);           -- o ranking mostra apelido e foto de todos

drop policy if exists "perfis: cada um cria o seu" on public.perfis;
create policy "perfis: cada um cria o seu" on public.perfis
  for insert to authenticated with check (id = auth.uid());

drop policy if exists "perfis: cada um edita o seu" on public.perfis;
create policy "perfis: cada um edita o seu" on public.perfis
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- ---------------------------------------------------------------------
-- 3. XP (cada ponto ganho vira uma linha)
--    "chave" impede ganhar duas vezes pela mesma coisa:
--      missao:s01-d1:p1   lightning:s01-d1   expressao:s01-d1   comunidade:2027-02-15
-- ---------------------------------------------------------------------
create table if not exists public.xp (
  id bigint generated always as identity primary key,
  usuario uuid not null default auth.uid() references auth.users (id) on delete cascade,
  chave text not null,
  tipo text not null check (tipo in ('missao', 'lightning', 'expressao', 'comunidade')),
  missao text,                          -- ex.: s01-d1
  parte int,                            -- 1, 2 ou 3 (só para tipo = missao)
  quantidade int not null check (quantidade between 1 and 100),
  criado_em timestamptz not null default now(),
  dia date not null default (now() at time zone 'America/Sao_Paulo')::date,
  unique (usuario, chave)
);
create index if not exists xp_usuario_dia on public.xp (usuario, dia);
alter table public.xp enable row level security;

drop policy if exists "xp: cada um vê o seu" on public.xp;
create policy "xp: cada um vê o seu" on public.xp
  for select to authenticated using (usuario = auth.uid());

drop policy if exists "xp: cada um registra o seu" on public.xp;
create policy "xp: cada um registra o seu" on public.xp
  for insert to authenticated with check (usuario = auth.uid());
-- Ninguém edita nem apaga XP pelo app.

-- ---------------------------------------------------------------------
-- 4. RANKING DA SEMANA
--    Soma o XP desde segunda-feira 00h (horário de Brasília). Na segunda seguinte, recomeça sozinho.
--    Devolve só apelido, foto e total: ninguém vê os detalhes do XP dos outros.
-- ---------------------------------------------------------------------
create or replace function public.ranking_semana()
returns table (apelido text, avatar text, xp bigint, eu boolean)
language sql
security definer
set search_path = public
stable
as $$
  select p.apelido, p.avatar, coalesce(sum(x.quantidade), 0) as xp, p.id = auth.uid() as eu
  from public.perfis p
  left join public.xp x
    on x.usuario = p.id
   and x.dia >= date_trunc('week', (now() at time zone 'America/Sao_Paulo'))::date
  group by p.id, p.apelido, p.avatar
  order by xp desc, p.apelido;
$$;
revoke all on function public.ranking_semana() from public, anon;
grant execute on function public.ranking_semana() to authenticated;

-- ---------------------------------------------------------------------
-- 5. FOTOS DE PERFIL (armazenamento)
--    Cada aluno só envia para a própria pasta: avatares/<id do aluno>/foto.jpg
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatares', 'avatares', true)
on conflict (id) do nothing;

drop policy if exists "avatares: cada um envia o seu" on storage.objects;
create policy "avatares: cada um envia o seu" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatares' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatares: cada um troca o seu" on storage.objects;
create policy "avatares: cada um troca o seu" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatares' and (storage.foldername(name))[1] = auth.uid()::text);

-- ---------------------------------------------------------------------
-- 6. CADERNO (anotações do aluno). Desbloqueia na semana 2.
--    tipo = 'expressao' → vira flashcard sozinha (frente = expressão, verso = significado/exemplo)
--    tipo = 'livre'     → só vira flashcard se o aluno pedir (preenchendo frente e verso)
-- ---------------------------------------------------------------------
create table if not exists public.anotacoes (
  id bigint generated always as identity primary key,
  usuario uuid not null default auth.uid() references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('expressao', 'livre')),
  texto text,                                   -- anotação livre
  frente text,                                  -- expressão (ou frente do flashcard)
  verso text,                                   -- significado / exemplo
  criado_em timestamptz not null default now()
);
alter table public.anotacoes enable row level security;
drop policy if exists "anotacoes: só o dono" on public.anotacoes;
create policy "anotacoes: só o dono" on public.anotacoes
  for all to authenticated using (usuario = auth.uid()) with check (usuario = auth.uid());

-- ---------------------------------------------------------------------
-- 7. REVISÃO DOS FLASHCARDS (sistema de caixas / Leitner)
--    caixa 1 = revisa amanhã … caixa 5 = revisa daqui a 30 dias. Errou: volta para a caixa 1.
-- ---------------------------------------------------------------------
create table if not exists public.revisoes (
  usuario uuid not null default auth.uid() references auth.users (id) on delete cascade,
  cartao text not null,                         -- "s01-d1:0" (deck pronto) ou "meu:15" (caderno)
  caixa int not null default 1 check (caixa between 1 and 5),
  revisar_em date not null,
  primary key (usuario, cartao)
);
alter table public.revisoes enable row level security;
drop policy if exists "revisoes: só o dono" on public.revisoes;
create policy "revisoes: só o dono" on public.revisoes
  for all to authenticated using (usuario = auth.uid()) with check (usuario = auth.uid());

-- ---------------------------------------------------------------------
-- 8. PERMISSÕES DE ACESSO
--    Projetos novos do Supabase não liberam tabelas novas para o app automaticamente.
--    Estas linhas liberam SÓ o necessário; as regras de cima (RLS) continuam valendo:
--    cada aluno só mexe nos próprios dados.
-- ---------------------------------------------------------------------
grant usage on schema public to anon, authenticated;
grant select, insert, update on public.perfis to authenticated;
grant select, insert on public.xp to authenticated;
grant select, insert, update, delete on public.anotacoes to authenticated;
grant select, insert, update, delete on public.revisoes to authenticated;

-- ---------------------------------------------------------------------
-- 9. LEMBRETES (notificação diária no celular). Desbloqueia na semana 2.
--    O app guarda aqui a "inscrição" de notificação do celular e a hora escolhida.
--    Uma função do Netlify roda de hora em hora e avisa quem ainda não fez a missão do dia.
-- ---------------------------------------------------------------------
create table if not exists public.lembretes (
  usuario uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  hora int not null check (hora between 0 and 23),      -- hora de Brasília
  inscricao jsonb not null,
  ativo boolean not null default true,
  atualizado_em timestamptz not null default now()
);
alter table public.lembretes enable row level security;
drop policy if exists "lembretes: só o dono" on public.lembretes;
create policy "lembretes: só o dono" on public.lembretes
  for all to authenticated using (usuario = auth.uid()) with check (usuario = auth.uid());
grant select, insert, update, delete on public.lembretes to authenticated;
