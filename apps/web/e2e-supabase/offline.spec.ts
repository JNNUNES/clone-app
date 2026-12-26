import { test, expect, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

const client = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false } });
const password = 'senha-de-teste-123';

test('sem internet: treino fica no aparelho e e enviado uma vez so', async ({ browser }) => {
  test.setTimeout(90_000);
  // personal, plano e aluno criados direto na API
  const stamp = Date.now(), mail = `off${stamp}@exemplo.test`, api = client(), coach = client();
  expect((await coach.auth.signUp({ email: `offp${stamp}@exemplo.test`, password })).error).toBeNull();
  expect((await coach.rpc('create_org', { org_name: 'E', person_name: 'P' })).error).toBeNull();
  const { data: token } = await coach.rpc('create_invite', { student_name: 'Bia', student_email: mail });
  const studentId = (await api.auth.signUp({ email: mail, password })).data.user!.id;
  expect((await api.rpc('accept_invite', { token, health_consent: true })).error).toBeNull();
  const ids = (await api.from('exercises').select('id, name').in('name', ['Supino reto', 'Remada curvada'])).data!;
  const plan = (status: string) => ({ id: planId, studentId, name: 'Força', status, days: [{ id: dayId, name: 'Treino A', items: ids.map((e) => ({ exerciseId: e.id, sets: 2, reps: '10', loadKg: 20, restSeconds: 0 })) }] });
  const planId = crypto.randomUUID(), dayId = crypto.randomUUID();
  expect((await coach.rpc('save_plan', { plan: plan('published') })).error).toBeNull();
  const rows = async () => (await api.from('sessions').select('id, rev, day_id, finished_at, comment, items, set_logs(status)').order('started_at')).data!;

  const errors: string[] = [];
  const open = async () => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 } }), page: Page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('dialog', async (d) => { if (d.type() === 'alert') errors.push(d.message()); await d.accept(); });
    await page.goto('/');
    await page.getByLabel('E-mail').fill(mail);
    await page.getByLabel('Senha').fill(password);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Força' })).toBeVisible();
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    return { page, context };
  };
  const a = await open(), page = a.page;

  // tudo sem internet, com o token de acesso vencido
  await a.context.setOffline(true);
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.endsWith('-auth-token'))!, v = JSON.parse(localStorage.getItem(key)!);
    localStorage.setItem(key, JSON.stringify({ ...v, expires_at: 1 }));
  });
  await page.reload();
  await page.getByRole('button', { name: 'Começar' }).click();
  await page.getByRole('button', { name: 'Concluir série 1' }).click();
  await expect(page.getByText('será enviado quando a conexão voltar')).toBeVisible();
  await page.getByRole('button', { name: 'Trocar exercício' }).click();
  await page.getByRole('dialog').locator('.pick-row').first().click();
  await expect(page.getByText('No lugar de')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Treino', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Encerrar treino' }).click();
  await page.getByLabel('Comentário para o personal').fill('Sem sinal');
  await page.getByRole('link', { name: 'Concluir' }).click();
  await expect(page.getByRole('link', { name: /Último treino/ })).toBeVisible();
  expect(await rows()).toEqual([]);
  // enquanto isso o personal tira o plano do ar
  expect((await coach.rpc('save_plan', { plan: plan('draft') })).error).toBeNull();

  await a.context.setOffline(false);
  await expect.poll(async () => (await rows()).length, { timeout: 40_000 }).toBe(1);
  await expect(page.locator('.notice')).toHaveCount(0, { timeout: 25_000 });
  const [row] = await rows();
  expect(row).toMatchObject({ day_id: null, comment: 'Sem sinal' });
  expect(row.finished_at).toBeTruthy();
  expect(row.items).toHaveLength(3);
  expect(row.set_logs.map((l) => l.status).sort()).toEqual(['done', 'skipped', 'skipped', 'skipped']);
  await page.reload();
  await expect(page.getByRole('link', { name: /Último treino/ })).toBeVisible();
  expect(await rows()).toHaveLength(1);

  // dois aparelhos no mesmo treino: as series dos dois ficam
  expect((await coach.rpc('save_plan', { plan: plan('published') })).error).toBeNull();
  await page.reload();
  await page.getByRole('button', { name: 'Começar' }).click();
  await expect.poll(async () => (await rows()).length).toBe(2);
  const b = await open();
  await b.page.getByRole('button', { name: 'Continuar' }).click();
  await b.context.setOffline(true);
  await b.page.getByRole('button', { name: 'Concluir série 2' }).click();
  await page.getByRole('button', { name: 'Concluir série 1' }).click();
  await expect.poll(async () => (await rows())[1].set_logs.length).toBe(1);
  await b.context.setOffline(false);
  await expect.poll(async () => (await rows())[1].set_logs.length, { timeout: 40_000 }).toBe(2);
  await expect(b.page.getByRole('button', { name: 'Atualizar série 1' })).toBeVisible();

  // sair apaga os dados deste aparelho
  await b.page.getByRole('link', { name: '← Voltar' }).click();
  await b.page.getByRole('button', { name: 'Sair' }).click();
  await expect(b.page.getByLabel('Senha')).toBeVisible();
  expect(await b.page.evaluate(() => Object.keys(localStorage).filter((k) => k !== 'if-app:aparelho'))).toEqual([]);
  expect(errors).toEqual([]);
});
