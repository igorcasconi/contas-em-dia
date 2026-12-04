"use client";

import { useState } from "react";

import { MoneyField } from "@/shared/components/MoneyInput";
import { SelectField } from "@/shared/components/SelectField";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { Label } from "@/shared/components/ui/label";
import { useFormAction } from "@/shared/hooks/use-form-action";
import { submitWithoutReset } from "@/shared/utils/form";
import { toSelectOptions } from "@/shared/utils/select-options";

import { payBillAction } from "../actions/payments";
import type { PayableRow } from "../services/build-payable-rows";
import { PaymentTotalFooter } from "./PaymentTotalFooter";

type PendingBill = Extract<PayableRow, { kind: "bill" }>;

export const BillPaymentForm = ({ bills, onDone }: { bills: PendingBill[]; onDone: () => void }) => {
  const [billId, setBillId] = useState<string>();
  const [overrideAmount, setOverrideAmount] = useState(false);
  const [amount, setAmount] = useState<number | null>(null);
  const { formAction, pending, fieldErrors, error } = useFormAction(payBillAction, onDone);
  // Erros do último envio somem ao trocar boleto ou checkbox; novo envio traz novo objeto e volta a exibir
  const [dismissedErrors, setDismissedErrors] = useState<typeof fieldErrors>();

  if (!bills.length) return <p className="text-sm text-muted-foreground">Nenhum boleto pendente neste mês.</p>;

  const bill = bills.find(({ id }) => id === billId);
  const isFixed = bill?.valueMode === "fixed";
  const showAmount = bill?.valueMode === "variable" || overrideAmount;
  const totalCents = (showAmount ? amount : bill?.amountCents) ?? 0;
  const visibleErrors = fieldErrors === dismissedErrors ? undefined : fieldErrors;

  const resetAmount = (override: boolean, cents: number | null) => {
    setOverrideAmount(override);
    setAmount(cents);
    setDismissedErrors(fieldErrors);
  };

  return (
    <form onSubmit={submitWithoutReset(formAction)} className="flex flex-col gap-4">
      <SelectField
        label="Boleto"
        name="billId"
        value={billId}
        onValueChange={(value) => {
          setBillId(value);
          resetAmount(false, null);
        }}
        options={toSelectOptions(bills)}
        errors={visibleErrors?.billId}
      />
      {isFixed && (
        <div className="flex items-center gap-2">
          <Checkbox
            id="overrideAmount"
            checked={overrideAmount}
            onCheckedChange={(checked) => resetAmount(checked === true, bill.amountCents)}
          />
          <Label htmlFor="overrideAmount">Alterar valor deste mês</Label>
        </div>
      )}
      {showAmount && (
        <MoneyField
          key={billId}
          label="Valor pago neste mês"
          name="amount"
          defaultValue={amount}
          onValueChange={setAmount}
          errors={visibleErrors?.amount}
        />
      )}
      <PaymentTotalFooter totalCents={totalCents} pending={pending} disabled={!bill} error={error} />
    </form>
  );
};
