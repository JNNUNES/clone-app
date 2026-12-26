import { test, expect } from '@playwright/test';

test('sem internet: abre, treina, recarrega e navega', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => d.accept());
  await page.goto('/');
  await page.getByRole('button', { name: 'Entrar como personal' }).click();
  await page.getByLabel('Nome').fill('Ana Teste');
  await page.getByLabel('E-mail').fill('ana@exemplo.test');
  await page.getByRole('button', { name: 'Gerar convite' }).click();
  await page.getByRole('link', { name: 'abrir link do convite' }).click();
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Aceitar convite' }).click();
  await expect(page.getByText('ainda não publicou')).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => {}));
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);

  await context.setOffline(true);
  await expect(page.getByText('Sem internet. Você pode treinar normalmente.')).toBeVisible();
  await page.reload();
  await page.getByRole('link', { name: /receba um treino pronto/ }).click();
  await page.getByRole('button', { name: 'Começar treino' }).click();
  await page.getByRole('button', { name: 'Concluir série 1' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Atualizar série 1' })).toBeVisible();
  expect(await page.evaluate(() => [[...document.fonts].some((f) => f.status === 'loaded'), getComputedStyle(document.body).backgroundColor])).toEqual([true, 'rgb(10, 10, 10)']);
  await page.getByRole('button', { name: 'Encerrar treino' }).click();
  await expect(page.getByText('1 série(s) feitas')).toBeVisible();
  await page.getByRole('link', { name: 'Concluir' }).click();
  for (const [tab, link] of [['Atividades', /Treino imediato/], ['Explorar', /Começar do zero/], ['Exercícios', /^Supino reto Peito · Barra/], ['Corpo', null]] as const) {
    await page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name: tab }).click();
    await expect(page.getByRole('heading', { level: 1, name: tab })).toBeVisible();
    if (link) {
      await page.getByRole('link', { name: link }).first().click();
      await expect(page.getByRole('link', { name: '← Voltar' })).toBeVisible();
      await page.getByRole('link', { name: '← Voltar' }).click();
    }
  }
  // tela que nao e do aluno
  await page.goto('/personal/alunos/x');
  await expect(page.getByRole('heading', { name: 'Sem internet' })).toBeVisible();
  await page.getByRole('link', { name: 'Ir para meus treinos' }).click();
  await expect(page.getByRole('heading', { name: 'Meus treinos' })).toBeVisible();
  await context.setOffline(false);
  await expect(page.locator('.notice')).toHaveCount(0);
  expect(errors).toEqual([]);
});
