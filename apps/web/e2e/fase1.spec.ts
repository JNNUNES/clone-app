import { test, expect } from '@playwright/test';

test('convite, plano, treino e acompanhamento', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());

  await page.goto('/');
  await page.getByRole('button', { name: 'Entrar como personal' }).click();
  await page.getByRole('button', { name: 'Gerar convite' }).click();
  await expect(page.locator('.err')).toContainText('nome');
  await page.getByLabel('Nome').fill('Ana Teste');
  await page.getByLabel('E-mail').fill('ana@exemplo.test');
  await page.getByRole('button', { name: 'Gerar convite' }).click();
  await page.getByRole('link', { name: 'abrir link do convite' }).click();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Aceitar convite' }).click();
  await expect(page.getByText('ainda não publicou')).toBeVisible();

  await page.getByRole('button', { name: 'Sair' }).click();
  await page.getByRole('button', { name: 'Entrar como personal' }).click();
  await page.getByRole('link', { name: /Ana Teste/ }).click();
  await page.getByRole('link', { name: 'Montar plano' }).click();
  await page.getByLabel('Nome do plano').fill('Força');
  await page.getByLabel('Adicionar exercício').selectOption('supino');
  await page.getByLabel('Carga (kg)').fill('20');
  await page.getByLabel('Adicionar exercício').selectOption('remada');
  await page.getByRole('button', { name: 'Publicar para o aluno' }).click();
  await expect(page.getByRole('status')).toContainText('Publicado');
  const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
  expect(await noOverflow()).toBe(true);

  await page.getByRole('button', { name: 'Sair' }).click();
  await page.getByRole('button', { name: /Ana Teste/ }).click();
  await page.getByRole('button', { name: 'Começar' }).click();
  await page.getByRole('button', { name: 'Concluir série 1' }).click();
  await expect(page.getByRole('timer')).toContainText('Descanso');
  await page.getByRole('button', { name: 'Fechar' }).click();
  await page.getByRole('button', { name: 'Pular e fazer depois' }).click();
  await expect(page.getByRole('heading', { name: 'Remada curvada' })).toBeVisible();
  expect(await noOverflow()).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: 'Encerrar treino' }).click();
  await expect(page.getByText('1 série(s) feitas · 5 pulada(s) · 200 kg de volume')).toBeVisible();
  await page.getByLabel('Comentário para o personal').fill('Aparelho ocupado');
  await page.getByRole('link', { name: 'Concluir' }).click();

  await page.getByRole('button', { name: 'Sair' }).click();
  await page.getByRole('button', { name: 'Entrar como personal' }).click();
  await page.getByRole('link', { name: /Ana Teste/ }).click();
  await page.locator('summary').click();
  await expect(page.getByText('“Aparelho ocupado”')).toBeVisible();
  expect(errors).toEqual([]);
});
