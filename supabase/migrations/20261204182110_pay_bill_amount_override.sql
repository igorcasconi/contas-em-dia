-- Paga um boleto no mês corrente. Valor informado (> 0) vale só para o pagamento (ex.: juros por atraso);
-- sem valor, fixo usa o cadastro. Variável exige valor > 0.
create or replace function public.pay_bill(p_bill_id uuid, p_amount_cents integer default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_bill public.bills;
begin
  select * into v_bill
  from public.bills
  where id = p_bill_id and user_id = v_user_id and ended_at is null;

  if not found then
    raise exception 'Boleto não encontrado.';
  end if;

  if p_amount_cents <= 0 or (v_bill.value_mode = 'variable' and p_amount_cents is null) then
    raise exception 'Informe um valor maior que zero.';
  end if;

  return public.insert_payment(
    v_user_id,
    'bill',
    v_bill.id,
    null,
    coalesce(p_amount_cents, v_bill.amount_cents)
  );
end;
$$;
