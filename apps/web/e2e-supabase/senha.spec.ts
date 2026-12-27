import { test, expect } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!, KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const MAIL = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324';
const client = () => createClient(URL_, KEY, { auth: { persistSession: false } });

/** Link do ultimo e-mail de recuperacao, esperando chegar o de numero `n`. */
async function recoveryLink(to: string, n: number): Promise<string> {
  let list: { ID: string; Subject: string }[] = [];
  await expect.poll(async () => {
    list = (await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`)).json()).messages;
    return list.length;
  }).toBe(n);
  expect(list[0].Subject).toBe('Criar uma nova senha no IF-APP');
  const { HTML } = await (await fetch(`${MAIL}/api/v1/message/${list[0].ID}`)).json();
  return HTML.match(/href="([^"]+)"/)[1].replaceAll('&amp;', '&');
}

test('recuperar senha: link unico, senha antiga e outros aparelhos saem', async ({ browser }) => {
  const email = `s${Date.now()}@exemplo.test`, old = 'senha-antiga-123', next = 'senha-nova-456';
  const phone = client(); // outro aparelho conectado com a senha antiga
  expect((await phone.auth.signUp({ email, password: old })).error).toBeNull();

  const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const ask = async (to: string) => {
    await page.getByLabel('E-mail').fill(to);
    await page.getByRole('button', { name: 'Enviar link' }).click();
    await expect(page.getByText('Se houver uma conta com este e-mail')).toBeVisible();
  };
  await page.goto('/');
  await page.getByLabel('E-mail').fill(email);
  await page.getByRole('button', { name: 'Esqueci minha senha' }).click();
  await expect(page.getByLabel('E-mail')).toHaveValue(email); // nao precisa digitar de novo
  await ask(`ninguem${email}`); // mesma resposta para quem nao tem conta
  await ask(email);
  const link = await recoveryLink(email, 1);
  expect(link).toContain('/senha#token_hash=');

  await page.goto(link); // so abrir nao gasta o link
  await page.reload();
  const fill = async (a: string, b = a) => {
    await page.getByLabel('Nova senha', { exact: true }).fill(a);
    await page.getByLabel('Repita a nova senha').fill(b);
    await page.getByRole('button', { name: 'Salvar nova senha' }).click();
  };
  await fill(next, 'outra-coisa-1');
  await expect(page.getByRole('main').getByRole('alert')).toHaveText('As duas senhas estão diferentes.');
  await fill(old);
  await expect(page.getByRole('main').getByRole('alert')).toContainText('já é a sua senha atual');
  await page.reload(); // link ja validado: continua de onde parou
  await page.evaluate(() => { localStorage.setItem('if-app:aluno', 'outra-pessoa'); localStorage.setItem('if-app:dados:outra-pessoa', '{"db":{},"at":1,"pending":{}}'); });
  await fill(next);
  await expect(page.getByRole('heading', { name: 'Senha alterada' })).toBeVisible();
  expect(await page.evaluate(() => [localStorage.getItem('if-app:aluno'), localStorage.getItem('if-app:dados:outra-pessoa'), location.hash])).toEqual([null, null, '']);
  await page.getByRole('link', { name: 'Continuar' }).click();
  await expect(page.getByRole('heading', { name: 'Primeiro acesso' })).toBeVisible(); // conectado

  expect((await phone.auth.refreshSession()).error).not.toBeNull();
  expect((await client().auth.signInWithPassword({ email, password: old })).error?.code).toBe('invalid_credentials');
  expect((await client().auth.signInWithPassword({ email, password: next })).error).toBeNull();

  // link usado
  const other = await (await browser.newContext()).newPage();
  await other.goto(link);
  await other.getByLabel('Nova senha', { exact: true }).fill('mais-uma-789');
  await other.getByLabel('Repita a nova senha').fill('mais-uma-789');
  await other.getByRole('button', { name: 'Salvar nova senha' }).click();
  await expect(other.getByText('Este link venceu ou já foi usado')).toBeVisible();
  await expect(other.getByRole('button', { name: 'Enviar link' })).toBeVisible();

  // formato padrao do Supabase (modelo de e-mail nao trocado no painel)
  await client().auth.resetPasswordForEmail(email, { redirectTo: 'http://localhost:3100/senha' });
  const hash = (await recoveryLink(email, 2)).split('token_hash=')[1];
  const verify = `${URL_}/auth/v1/verify?token=${hash}&type=recovery&redirect_to=${encodeURIComponent('http://localhost:3100/senha')}`;
  await other.goto(verify);
  await other.getByLabel('Nova senha', { exact: true }).fill('mais-uma-789');
  await other.getByLabel('Repita a nova senha').fill('mais-uma-789');
  await other.getByRole('button', { name: 'Salvar nova senha' }).click();
  await expect(other.getByRole('heading', { name: 'Senha alterada' })).toBeVisible();
  const third = await (await browser.newContext()).newPage();
  await third.goto(verify);
  await expect(third.getByText('Este link venceu ou já foi usado')).toBeVisible();

  // conectado normalmente, sem link: nao oferece trocar a senha
  await other.goto('/senha');
  await expect(other.getByRole('button', { name: 'Enviar link' })).toBeVisible();
  await expect(other.getByLabel('Nova senha', { exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});
