# Keep-alive do Supabase — Interview Decisions

**Date:** 2026-11-30
**Scope:** Workflow agendado no GitHub Actions que, a cada 5 dias, faz uma requisição ao Supabase de produção para o projeto não ser pausado por inatividade (plano free pausa após 7 dias sem atividade).
**Source:** informal discussion

---

## Decisions

### 1. Requisição

- Nova migration com função `public.keep_alive()` que executa apenas `select 1` (sem ler dados de usuário).
- `grant execute` **somente** para `anon`; revogar de `public`/`authenticated` conforme padrão das migrations.
- Action chama `POST {SUPABASE_URL}/rest/v1/rpc/keep_alive` com a chave publishable (`apikey` + `Authorization: Bearer`).
- **Rationale:** hoje `anon` não tem grant em nenhuma tabela/RPC; a query precisa chegar de fato ao Postgres para contar como atividade. Evita guardar `SUPABASE_SECRET_KEY` (bypassa RLS) no GitHub. Health check do Auth não garante atividade no banco.

### 2. Agendamento

- Cron `0 12 */5 * *` (12:00 UTC = 09:00 Brasília) → dias 1, 6, 11, 16, 21, 26, 31; maior intervalo = 5 dias.
- `workflow_dispatch` habilitado para disparo manual/teste.
- **Rationale:** margem dentro do limite de 7 dias; disparo manual permite validar após o deploy.

### 3. Falha

- `curl --fail --retry 3 --retry-delay 10`; erro persistente → job vermelho.
- Alerta = e-mail padrão do GitHub para falha de workflow agendado. Sem notificação extra.
- **Rationale:** zero dependências e secrets adicionais.

### 4. Credenciais

- Repository secrets `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY` (mesmos valores da Vercel).
- Cadastro manual pelo usuário em Settings › Secrets and variables › Actions.
- **Rationale:** mascarados nos logs; nada commitado.

---

## Constraints conhecidas

- Schedule só roda na **branch padrão** (`main`): só passa a valer após o merge.
- Em repositório público sem atividade por 60 dias, o GitHub desativa workflows agendados → reativar na aba Actions.
- Migration precisa ser aplicada em produção (`supabase db push`) **antes** do primeiro disparo, senão a RPC retorna 404/`PGRST202`.

---

## Agent's Discretion

- Nome do arquivo do workflow (ex.: `.github/workflows/supabase-keep-alive.yml`) e do job/step.
- Teste de integração da migration (anon executa `keep_alive` e recebe 1; padrão de `supabase/tests`).
- Retorno da função (`integer` ou `void`) e `security invoker`/`definer` — sem acesso a tabelas, `invoker` basta.
- Documentar os secrets e a cron no README (seção Deploy).

---

## Deferred Ideas

- Notificação de falha em Slack/Discord/issue — área 3.
- Monitoramento/uptime da aplicação (Vercel) — fora do escopo.

---

## Open Questions

- Nenhuma.
