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

  // telas do aluno
  const tab = (name: string) => page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name });
  await expect(page.getByLabel('treinou')).toHaveCount(1);
  await tab('Exercícios').click();
  await expect(page.getByText('64 exercícios')).toBeVisible();
  await page.getByLabel('Buscar exercício').fill('triceps polia');
  await expect(page.getByRole('link', { name: /Tríceps na polia com corda/ })).toBeVisible();
  await page.getByRole('button', { name: 'Favoritar Tríceps na polia com corda' }).click();
  await page.getByRole('button', { name: 'Limpar' }).click();
  await page.getByRole('button', { name: 'Só favoritos' }).click();
  await expect(page.getByText('1 exercício', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Só favoritos' }).click();
  await page.getByLabel('Músculo').selectOption('Peito');
  await page.getByRole('link', { name: /^Supino reto Peito · Barra/ }).click();
  await expect(page.getByText('10 rep × 20 kg')).toBeVisible();
  await page.getByRole('button', { name: '1RM' }).click();
  await expect(page.locator('figcaption')).toContainText('26,7 kg');
  expect(await noOverflow()).toBe(true);
  await page.getByRole('link', { name: '← Voltar' }).click();
  await expect(page.getByLabel('Músculo')).toHaveValue('Peito'); // filtros mantidos

  // copiar um plano pronto, ajustar, treinar por tempo e criar do zero
  await tab('Explorar').click();
  await expect(page.getByText('12 planos')).toBeVisible();
  await page.getByLabel('Local').selectOption('Casa');
  await page.getByLabel('Nível').selectOption('Iniciante');
  await page.getByRole('link', { name: /Casa sem aparelhos/ }).click();
  await expect(page.getByText('cerca de').first()).toBeVisible();
  expect(await noOverflow()).toBe(true);
  await page.getByRole('button', { name: 'Copiar para minhas rotinas' }).click();
  await page.getByRole('link', { name: 'Editar Casa sem aparelhos' }).click();
  await page.getByLabel('Nome da rotina').fill('Minha casa');
  await page.getByRole('button', { name: 'Remover dia' }).last().click();
  await page.getByLabel('Dia da semana').first().selectOption({ index: new Date().getDay() + 1 });
  await page.getByRole('button', { name: 'Mover para cima' }).nth(2).click();
  expect(await noOverflow()).toBe(true);
  await page.getByRole('button', { name: 'Salvar rotina' }).click();
  await expect(page.getByRole('heading', { name: 'Minha casa' })).toBeVisible();
  await expect(page.getByText('Hoje', { exact: true })).toBeVisible();
  await page.locator('.day', { hasText: 'Hoje' }).getByRole('button', { name: 'Começar' }).click();
  await page.getByRole('button', { name: 'Prancha' }).click();
  await expect(page.getByText('Segundos')).toBeVisible();
  await page.getByRole('link', { name: '← Voltar' }).click();
  await page.getByRole('link', { name: 'Criar rotina' }).click();
  await page.getByRole('button', { name: 'Salvar rotina' }).click();
  await expect(page.getByRole('status')).toContainText('Dê um nome');
  await page.getByLabel('Nome da rotina').fill('Rápida');
  await page.getByLabel('Adicionar exercício').selectOption('esteira');
  await expect(page.getByLabel('Repetições ou tempo')).toHaveValue('15 min');
  await page.getByRole('button', { name: 'Salvar rotina' }).click();
  await page.getByRole('link', { name: 'Editar Rápida' }).click();
  await page.getByRole('button', { name: 'Apagar rotina' }).click();
  await expect(page.getByRole('heading', { name: 'Minha casa' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Rápida' })).toHaveCount(0);

  await tab('Atividades').click();
  await expect(page.locator('.stats')).toContainText('Volume (kg)200');
  await expect(page.locator('.bars li')).toHaveText(['Peito1']);
  await expect(page.getByRole('link', { name: /Treino A/ })).toBeVisible();
  expect(await noOverflow()).toBe(true);

  await tab('Corpo').click();
  await page.getByLabel('Peso (kg)', { exact: true }).fill('5');
  await page.getByRole('button', { name: 'Salvar registro' }).click();
  await expect(page.getByRole('status')).toContainText('de 20 a 400');
  await page.getByLabel('Peso (kg)', { exact: true }).fill('70,5');
  await page.getByText('Medidas em cm').click();
  await page.getByLabel('Cintura').fill('80');
  await page.getByRole('button', { name: 'Salvar registro' }).click();
  await expect(page.getByRole('status')).toContainText('salvo');
  await page.getByLabel('Altura (cm)').fill('170');
  await page.getByLabel('Meta de peso').fill('68');
  await page.getByRole('button', { name: 'Salvar altura e meta' }).click();
  await expect(page.locator('.stats')).toContainText('-2,5 kg');
  await expect(page.locator('.stats')).toContainText('24,4');
  expect(await noOverflow()).toBe(true);

  await page.getByRole('button', { name: 'Sair' }).click();
  await page.getByRole('button', { name: 'Entrar como personal' }).click();
  await page.getByRole('link', { name: /Ana Teste/ }).click();
  await expect(page.getByText('Peso 70,5 kg (meta 68 kg) · Cintura 80 cm')).toBeVisible();
  await expect(page.getByText('Rotina do aluno: Minha casa')).toBeVisible();
  await page.locator('summary', { hasText: 'kg de volume' }).click();
  await expect(page.getByText('“Aparelho ocupado”')).toBeVisible();
  expect(errors).toEqual([]);
});
