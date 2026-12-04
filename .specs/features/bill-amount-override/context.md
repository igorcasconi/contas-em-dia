# Alterar valor do boleto no pagamento — Interview Decisions

**Date:** 2026-12-04
**Scope:** No modal "Adicionar pagamento", permitir informar um valor diferente só para o pagamento deste mês (ex.: boleto em atraso com juros), sem alterar o cadastro da recorrência.
**Source:** informal discussion

---

## Decisions

### 1. Onde aparece

- **Só boleto de valor fixo.** Variável já tem campo de valor; cartão fora do escopo.
- **Rationale:** boleto fixo é o único caso sem como informar o valor real pago; juros de fatura de cartão não pertencem a um item (deferido).

### 2. UI

- Checkbox **"Alterar valor deste mês"** abaixo do select "Boleto"; visível só quando o boleto selecionado é fixo; desmarcado por padrão.
- Marcado → campo **"Valor pago neste mês"** (`MoneyField`) abaixo do checkbox, **pré-preenchido com o valor do cadastro**; obrigatório, > 0.
- Total ao lado do "Confirmar" acompanha o valor digitado.
- Desmarcar → campo some; pagamento volta ao valor do cadastro.
- Trocar de boleto → checkbox desmarca.
- **Rationale:** usuário ajusta a partir do valor conhecido (ex.: +R$ 50 de juros) em vez de lembrar o original.

### 3. Persistência e efeitos

- `pay_bill` passa a aceitar `p_amount_cents` também para boleto fixo: informado → deve ser > 0 e é o valor gravado; omitido → valor do cadastro (comportamento atual). Variável inalterado (obrigatório > 0).
- Pagamento grava o valor efetivamente pago (já é assim); lista da Início, sobra e gráficos refletem automaticamente.
- Cadastro do boleto **não** muda; mês seguinte volta ao valor cadastrado.
- Sem marcação visual de "valor alterado" e sem guardar o valor original.
- Desfazer funciona como hoje.
- **Rationale:** reaproveita o modelo atual (`payments.total_cents`), sem mudança de schema de tabela.

---

## Agent's Discretion

- Se o checkbox é enviado no form ou se o form só envia `amount` quando marcado (schema `payBillSchema` já tem `amount` opcional).
- Nome/estrutura da migration que redefine `pay_bill` (mesma assinatura `(uuid, integer)`, grants mantidos).
- Comportamento quando o valor digitado é igual ao do cadastro (aceitar normalmente).

---

## Deferred Ideas

- Alterar valor/juros da fatura do cartão — área 1.
- Indicar na Início que o valor foi alterado (badge / valor original riscado) — área 3.
- Oferecer atualizar o cadastro do boleto com o novo valor — área 3.

---

## Open Questions

- Nenhuma.
