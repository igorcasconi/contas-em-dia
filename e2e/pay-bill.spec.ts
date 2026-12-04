import type { Page } from "@playwright/test";

import { must } from "@/supabase/tests/helpers";

import { expect, test } from "./fixtures";
import { openPayment } from "./helpers";

const openBillPayment = (page: Page) => openPayment(page, "Boleto");

const selectBill = async (page: Page, name: string) => {
  await page.getByRole("dialog").getByLabel("Boleto").click();
  await page.getByRole("option", { name }).click();
};

test("paga boleto fixo e variável; pagos saem do select", async ({ page, onboardedUser: user }) => {
  const category = must(await user.client.from("categories").insert({ name: "Casa" }).select("id").single());
  must(await user.client.from("bills").insert([
    { name: "Vivo", category_id: category.id, value_mode: "fixed", amount_cents: 12000 },
    { name: "Enel", category_id: category.id, value_mode: "variable" },
  ]).select());
  await page.reload();

  let dialog = await openBillPayment(page);
  await selectBill(page, "Vivo");
  await expect(dialog.getByLabel("Valor pago neste mês")).toBeHidden();
  await expect(dialog.getByText("Total: R$ 120,00")).toBeVisible();
  await dialog.getByRole("button", { name: "Confirmar" }).click();
  await expect(dialog).toBeHidden();

  dialog = await openBillPayment(page);
  await dialog.getByLabel("Boleto").click();
  await expect(page.getByRole("option", { name: "Vivo" })).toHaveCount(0);
  await page.getByRole("option", { name: "Enel" }).click();
  await expect(dialog.getByText("Total: R$ 0,00")).toBeVisible();
  await dialog.getByLabel("Valor pago neste mês").fill("18745");
  await expect(dialog.getByText("Total: R$ 187,45")).toBeVisible();
  await dialog.getByRole("button", { name: "Confirmar" }).click();
  await expect(dialog).toBeHidden();

  await openBillPayment(page);
  await expect(page.getByText("Nenhum boleto pendente neste mês.")).toBeVisible();

  const payments = must(await user.client.from("payments").select("total_cents").order("total_cents"));
  expect(payments).toEqual([{ total_cents: 12000 }, { total_cents: 18745 }]);
});

test("paga boleto fixo com valor alterado só neste mês", async ({ page, onboardedUser: user }) => {
  const category = must(await user.client.from("categories").insert({ name: "Veículo" }).select("id").single());
  must(await user.client.from("bills").insert([
    { name: "Carro", category_id: category.id, value_mode: "fixed", amount_cents: 80000 },
    { name: "Enel", category_id: category.id, value_mode: "variable" },
  ]).select());
  await page.reload();

  const dialog = await openBillPayment(page);
  const override = dialog.getByLabel("Alterar valor deste mês");
  const amount = dialog.getByLabel("Valor pago neste mês");
  const amountError = dialog.getByText("Informe um valor maior que zero");

  await expect(override).toBeHidden();

  // Variável não tem checkbox
  await selectBill(page, "Enel");
  await expect(override).toBeHidden();

  await selectBill(page, "Carro");
  await expect(override).not.toBeChecked();
  await expect(amount).toBeHidden();
  await expect(dialog.getByText("Total: R$ 800,00")).toBeVisible();

  await override.check();
  await expect(amount).toHaveValue(/R\$\s800,00/);
  await amount.fill("");
  await dialog.getByRole("button", { name: "Confirmar" }).click();
  await expect(amountError).toBeVisible();

  // Desmarcar volta ao valor do cadastro; trocar de boleto desmarca
  await override.uncheck();
  await expect(amount).toBeHidden();
  await expect(dialog.getByText("Total: R$ 800,00")).toBeVisible();
  await override.check();
  await expect(amount).toHaveValue(/R\$\s800,00/);
  await expect(amountError).toBeHidden();
  await selectBill(page, "Enel");
  await selectBill(page, "Carro");
  await expect(override).not.toBeChecked();

  await override.check();
  await amount.fill("85000");
  await expect(dialog.getByText("Total: R$ 850,00")).toBeVisible();
  await dialog.getByRole("button", { name: "Confirmar" }).click();
  await expect(dialog).toBeHidden();

  await expect(page.getByRole("region", { name: "Sobra" })).toContainText("R$ 4.150,00");
  await expect(page.getByRole("listitem").filter({ hasText: "Carro" })).toContainText("R$ 850,00");

  await page.goto("/recorrencias");
  await expect(page.getByRole("listitem").filter({ hasText: "Carro" })).toContainText("R$ 800,00");
});
