import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

const client = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
const password = 'senha-de-teste-123';

test('minha conta: baixar dados, retirar consentimento, voltar e excluir', async ({ browser }) => {
  test.setTimeout(60_000);
  const stamp = Date.now(), mail = (who: string) => `conta-${who}${stamp}@exemplo.test`;
  const account = async (who: string) => { const api = client(), { data, error } = await api.auth.signUp({ email: mail(who), password }); expect(error).toBeNull(); return { api, id: data.user!.id }; };
  const dono = await account('dono'), ana = await account('ana');
  await dono.api.rpc('create_org', { org_name: 'Estúdio', person_name: 'Dono' });
  const invite = async () => { const { data, error } = await dono.api.rpc('create_invite', { student_name: 'Ana', student_email: mail('ana') }); expect(error).toBeNull(); return data as string; };
  expect((await ana.api.rpc('accept_invite', { token: await invite(), health_consent: true })).error).toBeNull();
  await ana.api.from('measurements').insert({ student_id: ana.id, measured_on: '2026-01-01', weight_grams: 70000 });
  await dono.api.from('measurements').insert({ student_id: dono.id, measured_on: '2026-01-01', weight_grams: 99000 });
  const seen = async () => (await dono.api.from('measurements').select('id').eq('student_id', ana.id)).data!.length;
  expect(await seen()).toBe(1);

  const errors: string[] = [];
  const enter = async (who: string) => {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', (d) => void d.accept());
    await page.goto('/');
    await page.getByLabel('E-mail').fill(mail(who)); await page.getByLabel('Senha').fill(password);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await page.getByRole('link', { name: 'Minha conta' }).click();
    await expect(page.getByRole('heading', { name: 'Excluir conta' })).toBeVisible();
    return page;
  };
  const page = await enter('ana');
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Baixar meus dados' }).click()]);
  const data = JSON.parse(readFileSync(await file.path(), 'utf8'));
  expect(data).toMatchObject({ email: mail('ana'), perfil: { nome: 'Ana' }, medidas: [{ weight_grams: 70000 }], personais: [{ nome: 'Dono' }] });

  await page.getByRole('button', { name: 'Retirar autorização' }).click();
  await expect(page.getByText('Nenhum personal vê os seus treinos')).toBeVisible();
  expect(await seen()).toBe(0);
  expect((await dono.api.rpc('set_trainer', { student: ana.id, trainer: dono.id })).error?.message).toContain('não autorizou');
  await page.goto(`/convite/${await invite()}`); // volta com um convite novo
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Aceitar convite' }).click();
  await page.waitForURL('**/aluno');
  expect(await seen()).toBe(1);

  const boss = await enter('dono');
  await boss.getByLabel('Sua senha').fill(password);
  await boss.getByRole('button', { name: 'Excluir minha conta' }).click();
  await expect(boss.getByRole('main').getByRole('alert')).toContainText('ainda tem alunos');

  await page.getByRole('link', { name: 'Minha conta' }).click();
  await page.getByLabel('Sua senha').fill('errada-123');
  await page.getByRole('button', { name: 'Excluir minha conta' }).click();
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('Senha incorreta.');
  await page.getByLabel('Sua senha').fill(password);
  await page.getByRole('button', { name: 'Excluir minha conta' }).click();
  await expect(page.getByRole('heading', { name: 'Conta excluída' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => Object.keys(localStorage).filter((k) => /auth-token|dados|if-app:aluno/.test(k)))).toEqual([]);
  expect((await client().auth.signInWithPassword({ email: mail('ana'), password })).error?.code).toBe('invalid_credentials');
  expect((await dono.api.from('profiles').select('id').eq('id', ana.id)).data).toEqual([]);

  // sem alunos, o dono sai e o negocio vazio vai junto
  await boss.getByRole('button', { name: 'Excluir minha conta' }).click();
  await expect(boss.getByRole('heading', { name: 'Conta excluída' })).toBeVisible();
  const again = client(); // o e-mail pode ser usado de novo, em uma conta vazia
  expect((await again.auth.signUp({ email: mail('ana'), password })).error).toBeNull();
  expect((await again.from('measurements').select('id')).data).toEqual([]);
  expect(errors).toEqual([]);
});
