import type { Page } from '@playwright/test';

/** Editor de plano: abre a janela do dia, busca pelo nome e escolhe. */
export async function addExercise(page: Page, name: string, day = 0) {
  await page.getByRole('button', { name: 'Adicionar exercício' }).nth(day).click();
  const dialog = page.getByRole('dialog', { name: 'Adicionar exercício' });
  await dialog.getByLabel('Buscar exercício').fill(name);
  await dialog.getByRole('button', { name: new RegExp(`^${name}`) }).first().click();
}
