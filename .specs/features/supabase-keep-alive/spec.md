# Keep-alive do Supabase Specification

## Problem Statement

No plano free, o Supabase pausa o projeto após 7 dias sem atividade no banco. Com uso esporádico do app, produção fica fora do ar até alguém reativar manualmente no dashboard.

## Proposed Solution

Workflow agendado no GitHub Actions chama, a cada 5 dias, uma RPC mínima (`keep_alive`, `select 1`) com a chave publishable. A query chega ao Postgres e conta como atividade. Falha persistente deixa o job vermelho e o GitHub avisa por e-mail.

Decisões: [context.md](./context.md).

## Goals

- [x] Banco de produção nunca fica > 5 dias sem atividade enquanto o workflow estiver ativo
- [x] Falha da chamada é visível (job vermelho + e-mail do GitHub)

## Out of Scope

| Feature | Reason |
| --- | --- |
| Notificação em Slack/Discord/issue | Deferido (context.md) |
| Monitoramento/uptime da aplicação | Fora do escopo |
| Cadastro dos secrets no GitHub | Ação manual do usuário (sem `gh`) |

---

## User Stories

### P1: Manter o banco ativo ⭐ MVP

**User Story**: Como dono do projeto, quero que o banco de produção receba uma query periódica, para que o Supabase não pause o projeto por inatividade.

**Acceptance Criteria**:

1. WHEN a migration é aplicada THEN o banco SHALL ter `public.keep_alive()` que executa apenas `select 1`, sem acessar tabelas.
2. WHEN `anon` (chave publishable, sem sessão) chama `rpc("keep_alive")` THEN o banco SHALL retornar sucesso.
3. Execução de `keep_alive` SHALL ser concedida somente a `anon`; revogada de `public`, `authenticated` e `service_role`.
4. Workflow SHALL rodar pelo cron `0 12 */5 * *` e por `workflow_dispatch`.
5. WHEN o workflow roda THEN SHALL chamar `POST {SUPABASE_URL}/rest/v1/rpc/keep_alive` com headers `apikey` e `Authorization: Bearer` usando os secrets `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`.
6. WHEN a chamada falha THEN o workflow SHALL repetir até 3 vezes (intervalo 10s) e, persistindo, terminar com falha (`curl --fail`).
7. Workflow SHALL não expor a chave em log nem usar `SUPABASE_SECRET_KEY`.

**Independent Test**: Integration: client anon local → `rpc("keep_alive")` sem erro; client autenticado → erro de permissão. Workflow: `workflow_dispatch` após merge + secrets → job verde.

---

### P2: Documentar operação

**User Story**: Como dono do projeto, quero saber como configurar e reativar o keep-alive, para operar sem consultar o histórico.

**Acceptance Criteria**:

1. README (seção Deploy) SHALL listar os secrets `SUPABASE_URL` e `SUPABASE_PUBLISHABLE_KEY`, o agendamento, a necessidade de `db push` antes do primeiro disparo e que a cron só roda na `main`.
2. README SHALL mencionar reativação na aba Actions após 60 dias sem atividade no repositório.

**Independent Test**: Leitura do README.

---

## Edge Cases

- WHEN a migration não foi aplicada em produção THEN a chamada SHALL falhar (404 `PGRST202`) e o job SHALL ficar vermelho.
- WHEN os secrets não estão cadastrados THEN o job SHALL falhar (URL vazia), não passar em silêncio.
- WHEN o projeto já está pausado THEN o job SHALL falhar; reativação é manual no dashboard (fora do escopo).
- WHEN muda o mês THEN o cron recomeça no dia 1; intervalo máximo continua ≤ 5 dias.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| KEEPALIVE-01 | P1: migration `keep_alive` + grants (AC1–3) | Execute | Done |
| KEEPALIVE-02 | P1: integration test anon/authenticated | Execute | Done |
| KEEPALIVE-03 | P1: workflow GitHub Actions (AC4–7) | Execute | Done |
| KEEPALIVE-04 | P2: README | Execute | Done |

**Coverage:** 4 total, 4 Done (quick mode)

---

## Success Criteria

- [x] `npm run test:int` passa com o novo teste de `keep_alive`
- [x] Workflow válido (sintaxe) e sem uso de secret key
- [x] Após merge + secrets + `db push`: disparo manual termina verde
