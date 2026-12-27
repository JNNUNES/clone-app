import { CATALOG } from '../lib/catalog';
import { test, expect, type Page } from '@playwright/test';
import { createClient } from '@supabase/supabase-js';

const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!, KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const password = 'senha-de-teste-123';
const client = () => createClient(URL_, KEY, { auth: { persistSession: false } });
const stamp = Date.now();

async function signUpUi(page: Page, email?: string) {
  if (email) await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha').fill(password);
  await page.getByRole('button', { name: 'Criar conta', exact: true }).click();
}

test('fluxo real com banco e acessos negados', async ({ browser }) => {
  test.setTimeout(90_000);
  const errors: string[] = [];
  const open = async () => {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('response', (r) => { if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`); });
    page.on('dialog', async (d) => { if (d.type() === 'alert') errors.push(d.message()); await d.accept(); });
    return page;
  };
  const coachMail = `p${stamp}@exemplo.test`, studentMail = `a${stamp}@exemplo.test`;

  const coach = await open();
  await coach.goto('/');
  await coach.getByRole('button', { name: 'Criar uma conta' }).click();
  await signUpUi(coach, coachMail);
  await coach.getByLabel('Seu nome').fill('Personal Real');
  await coach.getByLabel('Nome do seu negócio').fill('Estúdio');
  await coach.getByRole('button', { name: 'Começar' }).click();
  await coach.getByLabel('Nome', { exact: true }).fill('Ana Real');
  await coach.getByLabel('E-mail').fill(studentMail);
  await coach.getByRole('button', { name: 'Gerar convite' }).click();
  const link = (await coach.getByRole('link', { name: 'abrir link do convite' }).getAttribute('href'))!;
  const token = link.split('/').pop()!;

  // quem tem o link, mas outro e-mail, nao aceita
  const intruder = client();
  expect((await intruder.auth.signUp({ email: `x${stamp}@exemplo.test`, password })).error).toBeNull();
  expect((await intruder.rpc('accept_invite', { token, health_consent: true })).error?.message).toContain('outro e-mail');

  const student = await open();
  await student.goto(link);
  await signUpUi(student);
  await student.getByRole('checkbox').check();
  await student.getByRole('button', { name: 'Aceitar convite' }).click();
  await expect(student.getByText('ainda não publicou')).toBeVisible();

  await coach.reload();
  await coach.getByRole('link', { name: /Ana Real/ }).click();
  await coach.getByRole('link', { name: 'Montar plano' }).click();
  await coach.getByLabel('Nome do plano').fill('Força');
  await coach.getByLabel('Adicionar exercício').selectOption({ label: 'Supino reto' });
  await coach.getByLabel('Carga (kg)').fill('22.5');
  await coach.getByLabel('Adicionar exercício').selectOption({ label: 'Remada curvada' });
  await coach.getByRole('button', { name: 'Publicar para o aluno' }).click();
  await expect(coach.getByRole('status')).toContainText('Publicado');
  // publicar de novo com um segundo dia (atualiza sem duplicar)
  await coach.getByRole('button', { name: 'Adicionar dia' }).click();
  await coach.getByLabel('Adicionar exercício').nth(1).selectOption({ label: 'Prancha' });
  await coach.getByRole('button', { name: 'Publicar alterações' }).click();
  await expect(coach.getByRole('status')).toContainText('Publicado');

  await student.reload();
  await expect(student.getByRole('button', { name: 'Começar' })).toHaveCount(2);
  await student.getByRole('button', { name: 'Começar' }).first().click();
  await expect(student.getByLabel('Carga da série 1')).toHaveValue('22,5');
  await student.getByRole('button', { name: 'Concluir série 1' }).click();
  await expect(student.getByRole('button', { name: 'Atualizar série 1' })).toBeVisible();
  await student.getByRole('button', { name: 'Atualizar série 1' }).click();
  await student.reload();
  await expect(student.getByRole('button', { name: 'Atualizar série 1' })).toBeVisible();
  await student.getByRole('button', { name: 'Encerrar treino' }).click();
  await expect(student.getByText('1 série(s) feitas · 5 pulada(s) · 225 kg de volume')).toBeVisible();
  await student.getByLabel('Comentário para o personal').fill('Tudo certo');
  const saved = student.waitForResponse((r) => r.url().includes('sync_session') && !!r.request().postData()?.includes('Tudo certo'));
  await student.getByRole('link', { name: 'Concluir' }).click();
  await saved;

  // rotina propria: copia plano pronto, edita e treina
  const tab = (name: string) => student.getByRole('navigation', { name: 'Principal' }).getByRole('link', { name }).click();
  await tab('Explorar');
  await student.getByRole('link', { name: /Começar do zero/ }).click();
  await student.getByRole('button', { name: 'Copiar para minhas rotinas' }).click();
  await student.getByRole('link', { name: 'Editar Começar do zero' }).click();
  await student.getByLabel('Nome da rotina').fill('Rotina da Ana');
  await student.getByRole('button', { name: 'Salvar rotina' }).click();
  await expect(student.getByRole('heading', { name: 'Rotina da Ana' })).toBeVisible();
  await student.reload();
  await expect(student.getByRole('heading', { name: 'Força' })).toBeVisible(); // o plano do personal continua
  await student.locator('.card', { hasText: 'Rotina da Ana' }).getByRole('button', { name: 'Começar' }).first().click();
  await expect(student.getByText('Minutos')).toBeVisible();
  await student.getByRole('link', { name: '← Voltar' }).click();
  await expect(student.getByRole('button', { name: 'Continuar' })).toBeVisible();

  // treino imediato com troca, gravados no banco; depois descarta
  await student.getByRole('link', { name: /Treino imediato/ }).click();
  await student.getByRole('button', { name: 'Começar treino' }).click();
  await student.getByRole('button', { name: 'Concluir série 1' }).click();
  await expect(student.getByRole('button', { name: 'Atualizar série 1' })).toBeVisible();
  const before_ = (await student.getByRole('heading', { level: 2 }).textContent())!;
  await student.getByRole('button', { name: 'Trocar exercício' }).click();
  const option = student.getByRole('dialog').locator('.pick-row').first();
  const next = (await option.locator('b').textContent())!;
  await option.click();
  await expect(student.getByRole('heading', { name: next, exact: true })).toBeVisible();
  await student.reload();
  await student.getByRole('button', { name: next, exact: true }).click();
  await expect(student.getByText(`No lugar de ${before_}`)).toBeVisible();
  await expect(student.getByText('Meta: 2 ×')).toBeVisible();
  await student.getByRole('button', { name: 'Descartar treino' }).click();
  await expect(student.getByRole('link', { name: /receba um treino pronto/ })).toBeVisible();
  await student.reload();
  await expect(student.getByRole('link', { name: /receba um treino pronto/ })).toBeVisible();

  // favorito e medidas gravam e voltam do banco
  await tab('Exercícios');
  await expect(student.getByText(`${CATALOG.length} exercícios`)).toBeVisible();
  const star = student.getByRole('button', { name: 'Favoritar Supino reto', exact: true });
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await student.reload();
  await expect(star).toHaveAttribute('aria-pressed', 'true');
  await star.click();
  await expect(star).toHaveAttribute('aria-pressed', 'false');
  await tab('Corpo');
  for (const weight of ['71', '70,5']) { // o segundo substitui o do mesmo dia
    await student.getByLabel('Peso (kg)', { exact: true }).fill(weight);
    await student.getByRole('button', { name: 'Salvar registro' }).click();
    await expect(student.locator('.stats')).toContainText(`${weight} kg`);
  }
  await student.getByText('Medidas em cm').click();
  await student.getByLabel('Cintura').fill('80,5');
  await student.getByRole('button', { name: 'Salvar registro' }).click();
  await expect(student.getByRole('cell', { name: '80,5 cm' })).toBeVisible();
  await student.getByLabel('Altura (cm)').fill('170');
  await student.getByLabel('Meta de peso').fill('68');
  await student.getByRole('button', { name: 'Salvar altura e meta' }).click();
  await expect(student.locator('.stats')).toContainText('24,4');
  await student.reload();
  await expect(student.locator('.stats')).toContainText('-2,5 kg');

  await coach.getByRole('link', { name: '← Voltar' }).click();
  await expect(coach.getByRole('heading', { name: 'Ficha do aluno' })).toBeVisible();
  await coach.reload();
  await expect(coach.getByText('Peso 70,5 kg (meta 68 kg) · Cintura 80,5 cm')).toBeVisible();
  await expect(coach.getByText('Rotina do aluno: Rotina da Ana')).toBeVisible();
  await coach.locator('summary', { hasText: 'kg de volume' }).click();
  await expect(coach.getByText('“Tudo certo”')).toBeVisible();
  await coach.getByLabel('Nova anotação').fill('Subir carga');
  await coach.getByRole('button', { name: 'Salvar anotação' }).click();
  await expect(coach.getByText('Subir carga')).toBeVisible();
  expect(errors).toEqual([]);

  // visitante sem login nao le nada
  for (const table of ['profiles', 'sessions', 'plans', 'invites', 'exercises', 'measurements', 'student_profiles', 'exercise_favorites'])
    expect((await client().from(table).select('*')).data ?? [], table).toEqual([]);
  expect((await client().rpc('create_invite', { student_name: 'x', student_email: 'x@x.test' })).error).toBeTruthy();
  // outro personal nao ve os dados deste
  expect((await intruder.rpc('create_org', { org_name: 'Outra', person_name: 'Intruso' })).error).toBeNull();
  for (const table of ['sessions', 'plans', 'set_logs', 'trainer_notes', 'invites', 'measurements', 'student_profiles', 'exercise_favorites'])
    expect((await intruder.from(table).select('*')).data, table).toEqual([]);
  expect((await intruder.from('profiles').select('name')).data).toEqual([{ name: 'Intruso' }]);
  // aluno nao le anotacoes privadas nem altera treino encerrado
  const ana = client();
  expect((await ana.auth.signInWithPassword({ email: studentMail, password })).error).toBeNull();
  expect((await ana.from('trainer_notes').select('*')).data).toEqual([]);
  const log = (await ana.from('set_logs').select('*').eq('status', 'done').single()).data!;
  // nem o personal edita a rotina do aluno, nem o aluno o plano do personal
  const mine = (await ana.from('plans').select('id, name, student_id, created_by')).data!;
  const own = mine.find((p) => p.created_by === p.student_id)!, given = mine.find((p) => p.created_by !== p.student_id)!;
  const trainer = client();
  expect((await trainer.auth.signInWithPassword({ email: coachMail, password })).error).toBeNull();
  const days = [{ id: crypto.randomUUID(), name: 'x', items: [{ exerciseId: log.exercise_id, sets: 1, reps: '1', loadKg: null, restSeconds: 0 }] }];
  for (const [who, p] of [[trainer, own], [ana, given]] as const) {
    expect((await who.rpc('save_plan', { plan: { id: p.id, studentId: p.student_id, name: 'invadido', status: 'published', days } })).error?.message).toContain('não encontrado');
    await who.from('plans').delete().eq('id', p.id);
  }
  expect((await ana.from('plans').select('name')).data!.map((p) => p.name).sort()).toEqual(['Força', 'Rotina da Ana']);
  // apagar a rotina nao apaga o historico
  const before = (await ana.from('sessions').select('id')).data!.length;
  await tab('Treinos');
  await student.getByRole('link', { name: 'Editar Rotina da Ana' }).click();
  await student.getByRole('button', { name: 'Apagar rotina' }).click();
  await expect(student.getByRole('heading', { name: 'Força' })).toBeVisible();
  await expect(student.getByRole('heading', { name: 'Rotina da Ana' })).toHaveCount(0);
  expect((await ana.from('sessions').select('id')).data!.length).toBe(before);
  expect((await intruder.from('plans').select('id')).data).toEqual([]);
  await ana.from('set_logs').update({ reps: 99 }).eq('id', log.id);
  expect((await ana.from('set_logs').select('reps').eq('id', log.id).single()).data!.reps).toBe(10);
  expect((await ana.rpc('accept_invite', { token, health_consent: true })).error).toBeTruthy();
});
