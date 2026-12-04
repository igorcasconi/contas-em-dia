# Alterar valor do boleto no pagamento Specification

## Problem Statement

Boleto de valor fixo só pode ser pago pelo valor do cadastro: o modal não tem campo e `pay_bill` ignora qualquer valor enviado. Boleto pago em atraso, com juros (ex.: parcela do carro + R$ 50), fica registrado com valor menor que o real, distorcendo sobra e gráficos.

## Proposed Solution

No modal "Adicionar pagamento", ao escolher um boleto fixo aparece o checkbox "Alterar valor deste mês". Marcado, abre o campo "Valor pago neste mês" já com o valor do cadastro para ajustar. O pagamento grava o valor informado só neste mês; o cadastro do boleto não muda.

Decisões: [context.md](./context.md).

## Goals

- [x] Boleto fixo pode ser pago com valor diferente do cadastro, refletido em lista, sobra e gráficos do mês
- [x] Cadastro do boleto permanece inalterado após o pagamento com valor alterado

## Out of Scope

| Feature | Reason |
| --- | --- |
| Alterar valor/juros da fatura do cartão | Deferido (context.md) |
| Indicar "valor alterado" na Início / guardar valor original | Deferido (context.md) |
| Atualizar o cadastro do boleto com o novo valor | Deferido (context.md) |
| Checkbox em boleto variável | Já possui campo de valor |

---

## User Stories

### P1: Pagar boleto fixo com outro valor ⭐ MVP

**User Story**: Como usuário que pagou um boleto em atraso com juros, quero informar o valor total pago neste mês, para que sobra e gráficos reflitam o que realmente saiu do salário.

**Acceptance Criteria**:

1. WHEN o boleto selecionado é fixo THEN modal SHALL exibir o checkbox "Alterar valor deste mês", desmarcado, abaixo do select "Boleto".
2. WHEN o boleto selecionado é variável ou nenhum boleto está selecionado THEN modal SHALL não exibir o checkbox.
3. WHEN o checkbox é marcado THEN modal SHALL exibir, abaixo dele, o campo "Valor pago neste mês" pré-preenchido com o valor do cadastro.
4. WHEN o valor do campo muda THEN o total ao lado de "Confirmar" SHALL exibir o valor digitado.
5. WHEN o checkbox é desmarcado THEN modal SHALL ocultar o campo e o total SHALL voltar ao valor do cadastro.
6. WHEN o usuário troca o boleto selecionado THEN o checkbox SHALL voltar a desmarcado.
7. WHEN o usuário confirma com o checkbox marcado THEN sistema SHALL registrar o pagamento com o valor informado e atualizar lista, sobra e gráficos.
8. WHEN o usuário confirma com o checkbox desmarcado THEN sistema SHALL registrar o valor do cadastro (comportamento atual).
9. WHEN o checkbox está marcado e o campo está vazio ou com valor ≤ 0 THEN modal SHALL exibir erro no campo e não registrar.
10. WHEN o pagamento com valor alterado é registrado THEN o cadastro do boleto SHALL manter o valor original (próximo mês exibe o valor cadastrado).

**Independent Test**: Boleto fixo R$ 800 → marcar checkbox → campo mostra R$ 800,00 → alterar para R$ 850,00 → total R$ 850,00 → confirmar → linha paga R$ 850,00; sobra = salário − 850; Recorrências › Boletos continua R$ 800,00.

---

### P1: Regra no banco ⭐ MVP

**User Story**: Como sistema, quero validar o valor informado no banco, para que a regra valha independentemente da UI.

**Acceptance Criteria**:

1. WHEN `pay_bill` recebe `p_amount_cents` > 0 para boleto fixo THEN SHALL gravar esse valor em `payments.total_cents`.
2. WHEN `pay_bill` recebe `p_amount_cents` nulo para boleto fixo THEN SHALL gravar `bills.amount_cents`.
3. WHEN `pay_bill` recebe `p_amount_cents` ≤ 0 para boleto fixo THEN SHALL rejeitar com "Informe um valor maior que zero."
4. Boleto variável SHALL manter a regra atual (valor obrigatório > 0).
5. Assinatura `pay_bill(uuid, integer)` e grants SHALL permanecer iguais.

**Independent Test**: Integration: fixo + 85000 → `total_cents` 85000; fixo sem valor → valor do cadastro; fixo + 0 → erro.

---

## Edge Cases

- WHEN o valor alterado é igual ao do cadastro THEN sistema SHALL aceitar normalmente.
- WHEN o usuário desfaz um pagamento com valor alterado THEN sistema SHALL removê-lo como hoje; um novo pagamento parte do valor do cadastro.
- WHEN a Server Action falha (rede/servidor) THEN modal SHALL permanecer aberto com checkbox e valor preservados (comportamento atual de erro).
- Teste existente `pay-bill.int.test.ts` "fixed bill uses registered amount, ignoring input" SHALL ser atualizado: a nova regra usa o valor informado.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| --- | --- | --- | --- |
| BILLAMT-01 | P1 Regra no banco: migration `pay_bill` (AC1–5) | Execute | Done |
| BILLAMT-02 | P1 Regra no banco: integration tests | Execute | Done |
| BILLAMT-03 | P1 Pagar com outro valor: checkbox + campo + total (AC1–6, AC9) | Execute | Done |
| BILLAMT-04 | P1 Pagar com outro valor: e2e fluxo completo (AC7, AC8, AC10) | Execute | Done |

**Coverage:** 4 total

---

## Success Criteria

- [x] Integration: fixo com valor informado, sem valor e com valor ≤ 0
- [x] E2E: pagar boleto fixo com valor alterado → lista e sobra com novo valor; cadastro intacto
- [x] E2E existentes de pagamento passando
