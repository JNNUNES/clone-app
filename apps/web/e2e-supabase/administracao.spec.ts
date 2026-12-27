import { test, expect, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

const client = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
const password = 'senha-de-teste-123';

test('administracao com banco real', async ({ browser }) => {
  test.setTimeout(90_000);
  const stamp = Date.now(), mail = (who: string) => `adm-${who}${stamp}@exemplo.test`;
  const account = async (who: string) => {
    const api = client(), { data, error } = await api.auth.signUp({ email: mail(who), password });
    expect(error).toBeNull();
    return { api, id: data.user!.id };
  };
  const owner = await account('dono'), ana = await account('ana'), stranger = await account('fora');
  expect((await owner.api.rpc('create_org', { org_name: 'Estúdio', person_name: 'Dono' })).error).toBeNull();
  expect((await stranger.api.rpc('create_org', { org_name: 'Outro', person_name: 'Fora' })).error).toBeNull();
  const { data: token } = await owner.api.rpc('create_invite', { student_name: 'Ana', student_email: mail('ana') });
  expect((await ana.api.rpc('accept_invite', { token, health_consent: true })).error).toBeNull();
  expect((await ana.api.from('measurements').insert({ student_id: ana.id, measured_on: '2026-01-01', weight_grams: 70000 })).error).toBeNull();

  const errors: string[] = [];
  const open = async (path = '/') => {
    const page: Page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    page.on('dialog', async (d) => { if (d.type() === 'alert') errors.push(d.message()); await d.accept(); });
    await page.goto(path);
    return page;
  };
  const tab = (page: Page, name: string) => page.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name }).click();

  const page = await open();
  await page.getByLabel('E-mail').fill(mail('dono'));
  await page.getByLabel('Senha').fill(password);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await page.getByRole('link', { name: 'Administração' }).click();
  await page.getByLabel('Nome do negócio').fill('Estúdio Real');
  await page.getByRole('button', { name: 'Salvar nome' }).click();
  await expect(page.locator('header')).toContainText('Estúdio Real');
  await expect(page.getByText('1 aluno sem plano publicado')).toBeVisible();

  await tab(page, 'Equipe');
  await page.getByLabel('Nome', { exact: true }).fill('Bia');
  await page.getByLabel('E-mail').fill(mail('bia'));
  await page.getByRole('button', { name: 'Gerar convite' }).click();
  const link = (await page.getByRole('link', { name: 'abrir link do convite' }).getAttribute('href'))!;
  const coach = await open(link);
  await coach.getByLabel('Senha').fill(password);
  await coach.getByRole('button', { name: 'Criar conta', exact: true }).click();
  await expect(coach.getByText('entrar na equipe como personal')).toBeVisible();
  await coach.getByRole('button', { name: 'Aceitar convite' }).click();
  await expect(coach.getByText('Nenhum aluno ainda')).toBeVisible();
  await expect(coach.getByRole('link', { name: 'Administração' })).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole('region', { name: 'Bia' })).toBeVisible();
  await tab(page, 'Alunos');
  await page.getByLabel('Personal de Ana').selectOption({ label: 'Bia' });
  await expect(page.getByLabel('Personal de Ana').locator('option:checked')).toHaveText('Bia');
  await coach.reload();
  await coach.getByRole('link', { name: /Ana/ }).click();
  await expect(coach.getByText('Peso 70 kg')).toBeVisible();
  // o dono deixou de ser o personal dela: nao ve mais nada
  expect((await owner.api.from('measurements').select('id')).data).toEqual([]);

  await tab(page, 'Exercícios');
  const name = 'Supino da casa';
  await page.getByRole('link', { name: 'Novo exercício' }).click();
  await page.getByLabel('Nome do exercício').fill(name);
  await page.getByLabel('Músculo principal').selectOption('Peito');
  await page.getByLabel('Equipamento').selectOption('Barra');
  await page.getByRole('button', { name: 'Salvar exercício' }).click();
  await expect(page.getByRole('link', { name })).toBeVisible();
  expect((await ana.api.from('exercises').select('name').eq('name', name)).data).toHaveLength(1);
  expect((await stranger.api.from('exercises').select('name').eq('name', name)).data).toEqual([]);
  await page.getByRole('link', { name }).click();
  await page.getByLabel('Como fazer').fill('Devagar.');
  await page.getByRole('button', { name: 'Salvar exercício' }).click();
  await page.getByRole('link', { name }).click();
  await expect(page.getByLabel('Como fazer')).toHaveValue('Devagar.');
  await page.getByRole('button', { name: 'Arquivar' }).click();
  await expect(page.getByText('Arquivados (1)')).toBeVisible();

  await tab(page, 'Alunos');
  await page.getByLabel('Personal de Ana').selectOption({ label: 'Sem personal' });
  await expect(page.getByLabel('Personal de Ana').locator('option:checked')).toHaveText('Sem personal');
  await tab(page, 'Equipe');
  await page.getByRole('region', { name: 'Bia' }).getByRole('button', { name: 'Tirar acesso' }).click();
  await expect(page.getByRole('region', { name: 'Bia' })).toHaveCount(0);
  expect(errors).toEqual([]);

  // atalhos direto na API, sem passar pelas telas
  const org = (await owner.api.from('organizations').select('id').single()).data!.id;
  const other = (await stranger.api.from('organizations').select('id').single()).data!.id;
  expect((await stranger.api.from('memberships').insert({ org_id: other, user_id: ana.id, role: 'student' })).error).toBeTruthy();
  expect((await stranger.api.rpc('set_trainer', { student: ana.id, trainer: stranger.id })).error?.message).toContain('Aluno não encontrado');
  expect((await ana.api.from('memberships').insert({ org_id: org, user_id: ana.id, role: 'admin' })).error).toBeTruthy();
  await stranger.api.from('organizations').update({ name: 'invadido' }).eq('id', org);
  expect((await owner.api.from('organizations').select('name').single()).data!.name).toBe('Estúdio Real');
  for (const [fn, args] of [['org_stats', {}], ['set_admin', { person: ana.id, allow: true }], ['remove_trainer', { person: owner.id }], ['invite_trainer', { person_name: 'x', person_email: 'x@x.test' }]] as const) {
    expect((await ana.api.rpc(fn, args)).error?.message, fn).toContain('Só a administração');
    expect((await client().rpc(fn, args)).error, fn).toBeTruthy();
  }
});
