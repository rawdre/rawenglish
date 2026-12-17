# Raw English — lead pipeline (substitui o Formspree)

Fluxo: site/Rawzinho/teste → `assets/leads.js` → edge function `english-lead` → tabela `leads`
→ Telegram do André (+ e-mail opcional via Resend) → painel `/pipeline/` (trancado por senha) (funil arrastável).
Formspree fica só como reserva automática se o pipeline falhar.

## Ativar (uma vez, ~15 min)
1. Criar projeto Supabase `raw-english` (região São Paulo). O Tutor IA vai morar no mesmo projeto.
2. SQL Editor → rodar `migrations/001_leads.sql`, depois:
   `insert into lead_admins(email) values ('pipeline@rawenglish.com.br');`
3. Auth → Users → Add user: `pipeline@rawenglish.com.br`, senha escolhida pelo André, "Auto confirm" ligado.
   Auth → Providers → Email: desligar "Allow new users to sign up" (ninguém mais cria conta).
   A senha NUNCA vai para o código nem para o GitHub.
4. Telegram: criar bot no @BotFather (ex.: RawEnglishLeadsBot), mandar /start pra ele, pegar o chat_id.
5. Secrets + deploy:
   ```
   supabase login
   supabase link --project-ref <REF>
   supabase secrets set ENGLISH_TELEGRAM_BOT_TOKEN=... ENGLISH_TELEGRAM_CHAT_ID=... ENGLISH_CRON_SECRET=<aleatório>
   # opcional e-mail: ENGLISH_RESEND_API_KEY=... ENGLISH_LEAD_EMAIL_TO=...
   supabase functions deploy english-lead --no-verify-jwt
   supabase functions deploy english-lead-digest --no-verify-jwt
   ```
6. Rodar `migrations/002_digest_cron.sql` trocando <PROJECT_REF> e <CRON_SECRET> (resumo diário 08:30).
7. Preencher `assets/leads.js` → `PIPELINE_URL = 'https://<REF>.supabase.co/functions/v1/english-lead'`
   e `pipeline/config.js` (URL + anon key, pública por design — RLS trava tudo). Subir versão `?v=` + `sw.js`.
8. Testar um lead real → chega no Telegram e aparece no `/pipeline/`. Depois de 2 semanas estável, remover o Formspree.
