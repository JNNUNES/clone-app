import { CATALOG } from '../lib/catalog';
import { test, expect } from '@playwright/test';

test('administracao: equipe, troca de personal, exercicio proprio e permissoes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = [], said: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('dialog', (d) => { said.push(d.message()); void d.accept(); });
  const tab = (name: string) => page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name }).click();
  const invite = async (name: string, email: string) => {
    await page.getByLabel('Nome', { exact: true }).fill(name);
    await page.getByLabel('E-mail').fill(email);
    await page.getByRole('button', { name: 'Gerar convite' }).click();
    return (await page.getByRole('link', { name: 'abrir link do convite' }).getAttribute('href'))!;
  };
  const enter = async (who: string | RegExp) => { await page.goto('/'); await page.getByRole('button', { name: who }).click(); };
  const noOverflow = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await enter('Entrar como personal');
  const student = await invite('Ana Teste', 'ana@exemplo.test');
  await page.getByRole('link', { name: 'Administração' }).click();
  await expect(page.getByText('1 convite de aluno sem resposta')).toBeVisible();
  await page.getByLabel('Nome do negócio').fill('Estúdio Novo');
  await page.getByRole('button', { name: 'Salvar nome' }).click();
  await expect(page.locator('header')).toContainText('Estúdio Novo');
  await noOverflow();

  await tab('Equipe');
  const cancelled = await invite('Engano', 'engano@exemplo.test');
  await page.getByRole('button', { name: 'Cancelar convite de Engano' }).click();
  await expect(page.getByText('Convite pendente')).toHaveCount(0);
  const coach = await invite('Bia Personal', 'bia@exemplo.test');
  await noOverflow();
  await page.goto(cancelled);
  await expect(page.getByRole('heading', { name: 'Convite indisponível' })).toBeVisible();
  await page.goto(coach);
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await page.getByRole('button', { name: 'Aceitar convite' }).click();
  await expect(page.getByText('Nenhum aluno ainda')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Administração' })).toHaveCount(0);
  await page.goto('/admin/equipe');
  await expect(page.getByRole('heading', { name: 'Sem permissão' })).toBeVisible();
  await page.goto(student);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Aceitar convite' }).click();
  await expect(page.getByText('Personal Demo')).toBeVisible();

  // passa a aluna para a Bia
  await enter('Entrar como personal');
  await page.getByRole('link', { name: 'Administração' }).click();
  await expect(page.getByText('1 aluno sem plano publicado')).toBeVisible();
  await expect(page.getByText('a partir de 5 alunos')).toBeVisible();
  await tab('Alunos');
  await expect(page.getByText('Sem plano', { exact: true })).toBeVisible();
  await page.getByLabel('Personal de Ana Teste').selectOption({ label: 'Bia Personal' });
  await expect(page.getByLabel('Personal de Ana Teste').locator('option:checked')).toHaveText('Bia Personal');
  expect(said.at(-1)).toContain('Personal Demo deixa de ver');
  await noOverflow();
  await tab('Equipe');
  await page.getByRole('region', { name: 'Bia Personal' }).getByRole('button', { name: 'Tirar acesso' }).click();
  expect(said.at(-1)).toContain('Passe o aluno');
  await page.getByRole('region', { name: 'Bia Personal' }).getByRole('button', { name: 'Tornar administrador' }).click();
  await expect(page.getByRole('region', { name: 'Bia Personal' }).getByText('Administração', { exact: true })).toBeVisible();

  // exercicio proprio aparece para o aluno e some quando arquivado
  await tab('Exercícios');
  await page.getByRole('link', { name: 'Novo exercício' }).click();
  await page.getByRole('button', { name: 'Salvar exercício' }).click();
  await expect(page.locator('.err')).toContainText('nome');
  await page.getByLabel('Nome do exercício').fill('Supino da casa');
  await page.getByLabel('Músculo principal').selectOption('Peito');
  await page.getByRole('button', { name: 'Tríceps' }).click();
  await page.getByLabel('Equipamento').selectOption('Barra');
  await noOverflow();
  await page.getByRole('button', { name: 'Salvar exercício' }).click();
  await expect(page.getByRole('link', { name: /Supino da casa/ })).toBeVisible();
  await enter(/Ana Teste/);
  await expect(page.getByText('Bia Personal')).toBeVisible();
  await tab('Exercícios');
  await expect(page.getByText(`${CATALOG.length + 1} exercícios`)).toBeVisible();

  await enter(/Bia Personal/);
  await expect(page.getByRole('link', { name: /Ana Teste/ })).toBeVisible();
  await page.getByRole('link', { name: 'Administração' }).click();
  await tab('Exercícios');
  await page.getByRole('link', { name: /Supino da casa/ }).click();
  await page.getByRole('button', { name: 'Arquivar' }).click();
  await expect(page.getByText('Arquivados (1)')).toBeVisible();
  await tab('Alunos');
  await page.getByLabel('Personal de Ana Teste').selectOption({ label: 'Sem personal' });
  await tab('Painel');
  await expect(page.getByText('1 aluno sem personal')).toBeVisible();
  await enter(/Ana Teste/);
  await expect(page.getByText('sem personal no momento')).toBeVisible();
  await tab('Exercícios');
  await expect(page.getByText(`${CATALOG.length} exercícios`)).toBeVisible();
  expect(errors).toEqual([]);
});
