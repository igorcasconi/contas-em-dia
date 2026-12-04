import { z } from "zod";

import { moneyField } from "@/shared/utils/money";

/** Sem valor, RPC usa o cadastro (boleto fixo); variável ou fixo com valor alterado enviam o valor do mês. */
export const payBillSchema = z.object({
  billId: z.uuid("Selecione o boleto"),
  amount: moneyField.optional(),
});

export const payCardSchema = z.object({
  bankId: z.uuid("Selecione o banco"),
  // Vazio é válido (banco só com avulsos); "ao menos um item" é regra do pay_card
  items: z.array(z.object({ cardItemId: z.uuid(), included: z.boolean(), pause: z.boolean().default(false) })),
});

export type PayCardInput = z.input<typeof payCardSchema>;
