# Como configurar o Supabase (Passo 4)

Leva uns 20 minutos, uma vez só. O código já está pronto: enquanto o Supabase não estiver configurado, o app funciona em **modo demonstração** (sem login, com dados de exemplo).

## 1. Criar o projeto

1. Entre em [supabase.com](https://supabase.com) com a sua conta do GitHub.
2. **New project**. Nome: `mapa-de-missoes`. Região: **South America (São Paulo)**. Plano: **Free**.
3. Crie uma senha do banco e guarde (o app não usa, mas o Supabase pede).

## 2. Criar as tabelas

1. No menu da esquerda, abra **SQL Editor** › **New query**.
2. Cole todo o conteúdo do arquivo `supabase/schema.sql` deste repositório e clique em **Run**.
3. Deve aparecer "Success". Em **Table Editor** você vai ver as tabelas `autorizados`, `perfis` e `xp`.

## 3. Login por código (e-mail)

1. **Authentication › Sign In / Providers › Email**: deixe **Enable Email provider** ligado. Em **Email OTP Length**, use **6**.
2. **Authentication › Emails › Templates**: em **Magic Link** e também em **Confirm signup**, troque o texto pelo modelo abaixo e salve:

   - Assunto: `Seu código do Mapa de Missões`
   - Corpo:
     ```html
     <h2>Mapa de Missões</h2>
     <p>Seu código para entrar é:</p>
     <p style="font-size:32px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
     <p>Digite esse código no app. Ele vale por alguns minutos.</p>
     ```

3. **Authentication › URL Configuration** › **Site URL**: `https://mapa-de-missoes-app.netlify.app`

## 4. Enviar os e-mails pelo Brevo

O e-mail que vem no Supabase só manda 2 mensagens por hora, então o login precisa do Brevo.

1. No Brevo: **Settings › SMTP & API** (ou "Transactional › Settings"). Anote o **SMTP server**, a **porta** e o **login**, e gere uma **SMTP key**.
2. No Brevo, confirme o e-mail remetente que vai aparecer para os alunos (em **Senders**).
3. No Supabase: **Authentication › Emails › SMTP Settings** › **Enable custom SMTP**:
   - Sender email: o remetente confirmado no Brevo
   - Sender name: `Mapa de Missões`
   - Host: `smtp-relay.brevo.com` (ou o que o Brevo mostrar) · Port: `587`
   - Username: o login SMTP do Brevo · Password: a SMTP key
4. **Authentication › Rate Limits**: aumente "emails sent per hour" para **30** ou mais.

## 5. Autorizar os alunos

1. **Table Editor › autorizados › Insert row**: cole o e-mail (em minúsculas) e, se quiser, o nome.
2. Coloque o seu e-mail também, para testar.
3. Reembolso: apague a linha do e-mail. A pessoa não consegue mais criar conta.

## 6. Ligar o app ao Supabase

1. **Project Settings › API** (ou "Data API"): copie a **Project URL** e a chave **anon public**.
2. Mande os dois para o Claude, ou cole em `js/config.js` nos campos `SUPABASE_URL` e `SUPABASE_CHAVE_PUBLICA`.
3. **Nunca** use a chave `service_role` no app: ela dá acesso total ao banco.

Pronto: o app passa a pedir login e a salvar XP, streak e ranking de verdade.
