# Review — bill-amount-override

**Data:** 2026-12-04
**Modo:** Local (mudanças não commitadas em `feat/mvp-contas-em-dia`)
**Subagentes:** 6 de 6 — Security, Requirements, Tests, Architecture, Regression, Performance
**Docs:** `bill-amount-override/spec.md`, `bill-amount-override/context.md`, `TESTING.md`, `CLAUDE.md`, `AGENTS.md`, `README.md`

**Resultado:** 0 SECURITY · 0 CRITICAL · 0 PERFORMANCE · 1 WARNING · 7 SUGGESTION. 15/15 ACs ✅, 4/4 edge cases ✅.

---

## WARNING (1)

- **`README.md:207`: a regra de negócio do boleto ficou desatualizada** (Architecture). O README ainda diz "Boleto fixo mostra o valor cadastrado" e não menciona "Alterar valor deste mês" nem que o cadastro não muda. Adicionar uma frase na seção Regras de negócio.

## SUGGESTION (7)

1. **`domains/payments/schemas/payment.ts:5` + `payment.test.ts:8`: comentário e nome de teste desatualizados** (Security, Regression, Requirements, Tests). "Boleto fixo não envia valor" deixou de ser verdade: o boleto fixo agora envia `amount` quando o checkbox está marcado.
2. **`BillPaymentForm.tsx:53,64`: o valor inicial do campo vem de duas fontes** (Architecture). O handler faz `setAmount(bill.amountCents)` e o campo recebe `defaultValue={isFixed ? bill.amountCents : null}`. Basta `defaultValue={amount}`. O `setAmount(null)` ao desmarcar não muda nada, porque o valor é ignorado quando o campo está oculto.
3. **`BillPaymentForm.tsx:66`: o erro antigo do campo continua visível** (Requirements, Tests). Depois de confirmar com o campo vazio, desmarcar e marcar de novo, o campo volta com R$ 800,00 e ainda mostra "Informe um valor maior que zero". O mesmo acontece com o boleto variável, mas lá o problema já existia.
4. **`e2e/pay-bill.spec.ts:72`: asserção por substring** (Tests). Trocar "Informe um valor" pela mensagem completa "Informe um valor maior que zero".
5. **`e2e/pay-bill.spec.ts:59`: falta testar o AC2 sem boleto selecionado** (Requirements, Tests). Adicionar `await expect(override).toBeHidden()` antes do primeiro `selectBill`.
6. **`e2e/pay-bill.spec.ts:74-77`: falta confirmar o pagamento depois de marcar e desmarcar** (Tests). Opcional: o risco é baixo, porque o campo sai do formulário quando fica oculto.
7. **`20261204182110_pay_bill_amount_override.sql:1-2`: o comentário foge do estilo das outras migrations** (Architecture). As outras descrevem a função ("Paga um boleto no mês corrente..."). Esta registra o que mudou ("Assinatura e grants inalterados").

---

## Requirements

- Os ACs 1–10 de "Pagar com outro valor" e 1–5 de "Regra no banco" passam.
- Os edge cases "valor igual ao cadastro", "desfazer" e "falha de rede" passam por leitura do código, sem teste dedicado.
- Nenhum escopo além do pedido e nenhum SPEC_DEVIATION.

## Arquivos sem findings

- `supabase/tests/pay-bill.int.test.ts`

## Highlights

- **Security:** o `create or replace` mantém a assinatura, o `security definer`, o `search_path` e as permissões. O filtro por `user_id` continua antes de qualquer uso do valor.
- **Requirements:** uma única condição SQL mais um `coalesce` cobrem as 4 regras (fixo ou variável, valor nulo ou ≤0), aproveitando o comportamento do NULL.
- **Tests:** a troca do teste antigo está justificada. O novo teste de integração também confere que `bills.amount_cents` fica intacto, e o e2e confere sobra e `/recorrencias`.
- **Architecture:** o checkbox reutiliza o padrão de `CardItemFormModal.tsx:66-74`, sem abstração especulativa.
- **Regression:** sem imports inexistentes. `pay_bill` só foi redefinido aqui, e as props de `Checkbox` e `MoneyField` foram conferidas no código.
- **Performance:** a RPC faz 1 SELECT por PK e 1 insert, atômicos. O estado do form é mínimo, e o resto é derivado no render.

---

## Resolução

- **WARNING README:** corrigido.
- **Sugestões 1–5 e 7:** aplicadas.
  - Erro antigo: o próprio `BillPaymentForm` esconde o erro até o próximo envio (`dismissedErrors`). O `useFormAction` não mudou.
- **Sugestão 6:** não aplicada (opcional, risco baixo).
- **Gate após correções:** lint, tsc e unit 124/124 ok. E2E `pay-bill` e `payment-errors`: 8/8.
