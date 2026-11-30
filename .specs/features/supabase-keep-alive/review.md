# Review — supabase-keep-alive

| | |
|---|---|
| **Mode** | Local (mudanças não commitadas) |
| **Scope** | 5 arquivos + 2 docs, 0 commits |
| **Subagents** | 6 of 6 — Security, Requirements, Tests, Architecture, Regression, Performance |
| **Docs loaded** | `supabase-keep-alive/context.md`, `supabase-keep-alive/spec.md`, `CLAUDE.md`, `AGENTS.md`, `TESTING.md` |
| **Findings** | 5 em 3 arquivos (0 SECURITY, 0 CRITICAL, 0 PERFORMANCE, 2 WARNING, 3 SUGGESTION) |

**Requirements:** P1 AC1–7 ✅, P2 AC1–2 ✅, 4/4 edge cases ✅. Pendente só o critério manual (disparo verde após merge + secrets + `db push`).

---

## WARNING (2)

- ✅ **Corrigido** — **`supabase/migrations/20261130130837_keep_alive.sql:13` — `service_role` mantém EXECUTE.** `proacl` real = `{postgres, anon, service_role}` (default privileges do Supabase). Comentário da migration e AC3 dizem "só anon"; nenhum teste cobre. Impacto nulo (service_role já bypassa tudo), mas documentação diverge do estado real. *(Security, Tests, Requirements)*
  Fix: incluir `service_role` no `revoke` + teste `admin.rpc("keep_alive")` → `42501`; ou ajustar comentário/AC3.
- ✅ **Corrigido** — **`supabase/tests/keep-alive.int.test.ts:16-20` — client anon recriado à mão.** Repete `url`, `publishableKey` e `clientOptions` de `supabase/tests/helpers.ts:6-10`. *(Architecture, Tests, Regression)*
  Fix: exportar `anon` (ou `createAnonClient`) em `helpers.ts` e usar no teste; remove imports de `createClient`/`Database`.

## SUGGESTION (3)

- ✅ **Corrigido** — **`supabase/tests/keep-alive.int.test.ts:15,28`** — títulos em pt-BR; demais `*.int.test.ts` usam inglês. *(Architecture, Tests)*
- ✅ **Documentado** (cron mantido em `*/5`; README orienta disparo manual) — **`.github/workflows/supabase-keep-alive.yml:6`** — GitHub pode atrasar/descartar eventos `schedule`; 1 execução perdida → até 10 dias sem atividade. Goal "nunca > 5 dias" é mais forte que a garantia. Registrar como limitação ou apertar para `*/3`. *(Requirements)*
- ✅ **Corrigido** — **`README.md` (Keep-alive)** — "falhar 3 vezes": `--retry 3` = 1 + 3 tentativas. Ajustar para "falhar mesmo após 3 novas tentativas". *(Requirements)*

---

## Files With No Findings

- `shared/types/database.ts`

---

## Highlights

- **Security:** `permissions: {}`, secrets só via `env` (sem `${{ }}` em `run:`), sem actions de terceiros, sem secret key.
- **Requirements:** todos os ACs e edge cases atendidos; `--retry-all-errors` necessário para o AC6 literal.
- **Tests:** par positivo/negativo com asserções exatas (`toBe(1)`, `42501`); cleanup em `afterAll`.
- **Architecture:** migration segue o padrão do repo (`security invoker`, `search_path = ''`, revoke/grant explícitos).
- **Regression:** diff de `database.ts` e README mínimos; flags do curl conferem com ubuntu-latest (curl 8.5).
- **Performance:** função trivial e workflow de 1 step, sem checkout nem dependências.
