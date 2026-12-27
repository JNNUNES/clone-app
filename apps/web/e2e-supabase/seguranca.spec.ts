import { test, expect } from '@playwright/test';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

// Tenta ver e mudar dados dos outros direto na API, sem passar pelas telas.
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL!, KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const MAIL = process.env.MAILPIT_URL ?? 'http://127.0.0.1:54324';
const client = () => createClient(URL_, KEY, { auth: { persistSession: false } });
const password = 'senha-de-teste-123', far = '2099-01-01T00:00:00Z';
type Who = { api: SupabaseClient; id: string; mail: string };
/* eslint-disable @typescript-eslint/no-explicit-any */
type Row = Record<string, any>;

/** Tabelas com dado de pessoa: coluna do dono, uma mudanca e uma linha nova em nome dele. */
const TABLES: { table: string; owner: string; change: Row; add: (v: Who, org: string, ex: string) => Row }[] = [
  { table: 'profiles', owner: 'id', change: { name: 'hack' }, add: (v) => ({ id: v.id, name: 'x' }) },
  { table: 'memberships', owner: 'user_id', change: { role: 'admin' }, add: (v, o) => ({ org_id: o, user_id: v.id, role: 'admin' }) },
  { table: 'trainer_students', owner: 'student_id', change: { status: 'ended' }, add: (v, o) => ({ org_id: o, trainer_id: v.id, student_id: v.id }) },
  { table: 'consents', owner: 'user_id', change: { revoked_at: far }, add: (v) => ({ user_id: v.id, kind: 'terms', version: 'x' }) },
  { table: 'student_profiles', owner: 'user_id', change: { height_mm: 1111 }, add: (v) => ({ user_id: v.id, height_mm: 1111 }) },
  { table: 'measurements', owner: 'student_id', change: { weight_grams: 1 }, add: (v) => ({ student_id: v.id, measured_on: '2020-01-01', weight_grams: 1 }) },
  { table: 'plans', owner: 'student_id', change: { name: 'hack' }, add: (v, o) => ({ org_id: o, student_id: v.id, created_by: v.id, name: 'x', status: 'published' }) },
  { table: 'sessions', owner: 'student_id', change: { comment: 'hack' }, add: (v, o) => ({ id: crypto.randomUUID(), org_id: o, student_id: v.id, started_at: '2026-01-01' }) },
  { table: 'trainer_notes', owner: 'student_id', change: { body: 'hack' }, add: (v, o) => ({ org_id: o, trainer_id: v.id, student_id: v.id, body: 'x' }) },
  { table: 'exercise_favorites', owner: 'user_id', change: { created_at: far }, add: (v, _o, ex) => ({ user_id: v.id, exercise_id: ex }) },
];

test('ninguem ve nem muda dados de outra pessoa', async ({ browser, request }) => {
  test.setTimeout(90_000);
  const stamp = Date.now();
  const account = async (who: string): Promise<Who> => {
    const api = client(), mail = `seg-${who}${stamp}@exemplo.test`, { data, error } = await api.auth.signUp({ email: mail, password });
    expect(error).toBeNull();
    return { api, id: data.user!.id, mail };
  };
  const good = async (p: PromiseLike<{ data: any; error: any }>) => { const { data, error } = await p; expect(error).toBeNull(); return data; };
  // empresa 1: dono (admin e personal da Ana) e Bia (personal do Leo). Empresa 2: Rui e o aluno Caio. Zé: conta sem empresa.
  const [dono, bia, ana, leo, rui, caio, ze] = await Promise.all(['dono', 'bia', 'ana', 'leo', 'rui', 'caio', 'ze'].map(account));
  const org1 = await good(dono.api.rpc('create_org', { org_name: 'Um', person_name: 'Dono' }));
  const org2 = await good(rui.api.rpc('create_org', { org_name: 'Dois', person_name: 'Rui' }));
  await good(bia.api.rpc('accept_invite', { token: await good(dono.api.rpc('invite_trainer', { person_name: 'Bia', person_email: bia.mail })), health_consent: false }));
  const join = async (t: Who, s: Who, name: string) =>
    good(s.api.rpc('accept_invite', { token: await good(t.api.rpc('create_invite', { student_name: name, student_email: s.mail })), health_consent: true }));
  await Promise.all([join(dono, ana, 'Ana'), join(bia, leo, 'Leo'), join(rui, caio, 'Caio')]);
  const ex: string = (await good(ana.api.from('exercises').select('id').is('org_id', null).limit(1)))[0].id;
  const own: string = (await good(dono.api.from('exercises').insert({ org_id: org1, name: 'Da casa', muscles: ['Peito'], equipment: 'Barra' }).select('id').single())).id;
  const item = { exerciseId: ex, sets: 1, reps: '10', loadKg: 10, restSeconds: 60 };
  const day: Record<string, string> = {};
  for (const [t, s] of [[dono, ana], [bia, leo], [rui, caio]]) {
    day[s.id] = crypto.randomUUID();
    await good(t.api.rpc('save_plan', { plan: { id: crypto.randomUUID(), studentId: s.id, name: 'Plano', status: 'published', days: [{ id: day[s.id], name: 'A', items: [item] }] } }));
    await good(t.api.from('trainer_notes').insert({ org_id: t === rui ? org2 : org1, trainer_id: t.id, student_id: s.id, body: 'nota privada' }));
    await good(s.api.from('measurements').insert({ student_id: s.id, measured_on: '2026-01-01', weight_grams: 70000 }));
    await good(s.api.from('student_profiles').insert({ user_id: s.id, height_mm: 1700, restrictions: 'joelho' }));
    await good(s.api.from('exercise_favorites').insert({ user_id: s.id, exercise_id: ex }));
    await good(s.api.rpc('sync_session', { base: 0, dev: crypto.randomUUID(), doc: { id: crypto.randomUUID(), dayId: day[s.id], dayName: 'A', startedAt: new Date().toISOString(), finishedAt: null, comment: 'meu', items: [item], logs: [{ exerciseId: ex, setNumber: 1, reps: 10, loadGrams: 10000, status: 'done' }] } }));
  }

  /** Tudo o que o aluno e o personal dele veem do aluno. */
  const everything = async (s: Who, t: Who) => JSON.stringify(await Promise.all([
    ...TABLES.map(({ table, owner }) => good((table === 'trainer_notes' ? t : s).api.from(table).select('*').eq(owner, s.id).order(owner))),
    good(s.api.from('plan_days').select('*').eq('id', day[s.id])), good(s.api.from('plan_items').select('*').eq('day_id', day[s.id])), good(s.api.from('set_logs').select('*')),
  ]));
  const victims: [Who, Who, string][] = [[ana, dono, org1], [leo, bia, org1], [caio, rui, org2]];
  const before = await Promise.all(victims.map(([s, t]) => everything(s, t)));
  const anon: Who = { api: client(), id: '', mail: '' };
  const names = new Map([[dono, 'dono'], [bia, 'bia'], [ana, 'ana'], [leo, 'leo'], [rui, 'rui'], [caio, 'caio'], [ze, 'ze'], [anon, 'visitante']]);
  // O admin ve nome, papel e responsavel de quem e da empresa; nada de treino ou corpo.
  const allowed = (a: Who, v: Who, table: string) => a === dono && (v === ana || v === leo) && ['profiles', 'memberships', 'trainer_students'].includes(table);

  await Promise.all([dono, bia, ana, leo, rui, caio, ze, anon].flatMap((a) => victims.filter(([s, t]) => a !== s && a !== t).map(async ([v, , org]) => {
    for (const { table, owner, change, add } of TABLES) {
      const label = `${names.get(a)} em ${table} de ${names.get(v)}`;
      const seen = await a.api.from(table).select('*').eq(owner, v.id);
      if (!allowed(a, v, table)) expect.soft(seen.data ?? [], `ler: ${label}`).toEqual([]);
      await a.api.from(table).update(change).eq(owner, v.id);
      await a.api.from(table).delete().eq(owner, v.id);
      expect.soft((await a.api.from(table).insert(add(v, org, ex))).error, `gravar: ${label}`).not.toBeNull();
    }
    for (const [table, col] of [['plan_days', 'id'], ['plan_items', 'day_id']]) {
      expect.soft((await a.api.from(table).select('*').eq(col, day[v.id])).data ?? [], `${names.get(a)} em ${table}`).toEqual([]);
      await a.api.from(table).update({ position: 9 }).eq(col, day[v.id]);
      await a.api.from(table).delete().eq(col, day[v.id]);
    }
    expect.soft((await a.api.from('plan_items').insert({ day_id: day[v.id], exercise_id: ex, position: 5, sets: 1, reps: '1' })).error).not.toBeNull();
    const plan = { id: crypto.randomUUID(), studentId: v.id, name: 'x', status: 'published', days: [{ id: crypto.randomUUID(), name: 'x', items: [item] }] };
    expect.soft((await a.api.rpc('save_plan', { plan })).error, `${names.get(a)} save_plan`).not.toBeNull();
    if (a !== dono) for (const [fn, args] of [['set_trainer', { student: v.id, trainer: a.id || null }], ['set_admin', { person: v.id, allow: true }], ['remove_trainer', { person: bia.id }], ['org_stats', {}]] as const)
      if (a !== rui || fn !== 'org_stats') expect.soft((await a.api.rpc(fn, args)).error, `${names.get(a)} ${fn}`).not.toBeNull();
  })));
  // o personal ve os dados do proprio aluno, mas nao altera os registros dele
  await dono.api.from('measurements').update({ weight_grams: 1 }).eq('student_id', ana.id);
  await dono.api.from('measurements').delete().eq('student_id', ana.id);
  await dono.api.from('sessions').delete().eq('student_id', ana.id);
  await dono.api.from('sessions').update({ comment: 'hack' }).eq('student_id', ana.id);
  await dono.api.from('student_profiles').update({ height_mm: 1111 }).eq('user_id', ana.id);
  await dono.api.from('set_logs').delete().neq('set_number', 0);
  expect((await dono.api.from('measurements').select('*').eq('student_id', ana.id)).data).toHaveLength(1);
  expect(await Promise.all(victims.map(([s, t]) => everything(s, t)))).toEqual(before);

  // notas do personal, convites e cobranca nao aparecem para o aluno; visitante nao le tabela nenhuma
  for (const table of ['trainer_notes', 'invites', 'subscriptions', 'stripe_events']) expect.soft((await ana.api.from(table).select('*')).data ?? [], `aluno le ${table}`).toEqual([]);
  for (const table of [...TABLES.map((t) => t.table), 'organizations', 'invites', 'exercises', 'plan_days', 'plan_items', 'set_logs', 'subscriptions', 'stripe_events'])
    expect.soft((await anon.api.from(table).select('*').limit(1)).error, `visitante le ${table}`).not.toBeNull();
  expect((await anon.api.rpc('invite_info', { token: 'x' })).data).toEqual([]);

  // exercicios da empresa: so a administracao muda (como na tela)
  for (const a of [bia, ana, rui]) {
    await a.api.from('exercises').update({ name: 'hack' }).eq('id', own);
    await a.api.from('exercises').update({ name: 'hack' }).eq('id', ex);
    await a.api.from('exercises').delete().eq('id', own);
    expect.soft((await a.api.from('exercises').insert({ org_id: org1, name: `x${a.id}`, muscles: ['Peito'], equipment: 'Barra' })).error, `${names.get(a)} cria exercicio`).not.toBeNull();
  }
  expect.soft((await dono.api.from('exercises').select('name').eq('id', own)).data, 'personal comum muda exercicio da empresa').toEqual([{ name: 'Da casa' }]);
  expect.soft((await rui.api.from('organizations').update({ name: 'hack' }).eq('id', org1).select()).data ?? []).toEqual([]);

  // registros que a propria pessoa nao pode adulterar
  await ana.api.from('consents').update({ accepted_at: far, version: '9' }).eq('user_id', ana.id);
  expect.soft((await ana.api.from('consents').select('version')).data, 'aluno altera o registro do consentimento').toEqual([{ version: '2' }]);
  await dono.api.from('profiles').delete().eq('id', dono.id);
  expect((await dono.api.from('profiles').select('id').eq('id', dono.id)).data, 'apagar o perfil deixaria a empresa sem administrador').toHaveLength(1);
  const huge = 'x'.repeat(200_000);
  for (const [a, table, row] of [
    [ana, 'sessions', { id: crypto.randomUUID(), org_id: org1, student_id: ana.id, started_at: '2026-01-01', comment: huge }],
    [ana, 'sessions', { id: crypto.randomUUID(), org_id: org1, student_id: ana.id, started_at: '2026-01-01', items: { a: 1 } }],
    [ana, 'sessions', { id: crypto.randomUUID(), org_id: org1, student_id: ana.id, started_at: '2026-01-01', items: [null] }],
    [ana, 'sessions', { id: crypto.randomUUID(), org_id: org1, student_id: ana.id, started_at: '2026-01-01', items: [{ exerciseId: 5, reps: {} }] }],
    [ana, 'plans', { org_id: org1, student_id: ana.id, created_by: ana.id, name: huge }],
    [dono, 'trainer_notes', { org_id: org1, trainer_id: dono.id, student_id: ana.id, body: huge }],
  ] as [Who, string, Row][]) expect.soft((await a.api.from(table).insert(row)).error, `${table} aceita ${JSON.stringify(row).slice(-40)}`).not.toBeNull();
  expect.soft((await ana.api.from('profiles').update({ name: huge }).eq('id', ana.id)).error, 'nome gigante').not.toBeNull();

  // o link de recuperar senha so volta para o nosso site
  await request.post(`${URL_}/auth/v1/recover?redirect_to=${encodeURIComponent('https://invasor.example/senha')}`, { headers: { apikey: KEY }, data: { email: ze.mail } });
  let html = '';
  await expect.poll(async () => {
    const { messages } = await (await fetch(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:${ze.mail}`)}`)).json();
    if (messages[0]) html = (await (await fetch(`${MAIL}/api/v1/message/${messages[0].ID}`)).json()).HTML;
    return !!html;
  }).toBe(true);
  expect(html).not.toContain('invasor');

  // paginas protegidas contra uso dentro de outro site e envio de dados para fora
  const headers = (await request.get('/')).headers();
  expect.soft(headers['content-security-policy'] ?? '').toContain("frame-ancestors 'none'");
  expect.soft(headers['x-content-type-options']).toBe('nosniff');
  expect.soft(headers['referrer-policy']).toBe('no-referrer');

  // mesmo aparelho, outra pessoa: a copia do aluno anterior nao aparece
  const page = await (await browser.newContext()).newPage();
  const enter = async (mail: string) => { await page.getByLabel('E-mail').fill(mail); await page.getByLabel('Senha').fill(password); await page.getByRole('button', { name: 'Entrar', exact: true }).click(); };
  await page.goto('/'); await enter(ana.mail);
  await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible();
  const session = (await good(bia.api.auth.getSession())).session;
  await page.evaluate((s) => { const k = Object.keys(localStorage).find((x) => x.endsWith('-auth-token'))!; localStorage.setItem(k, JSON.stringify(s)); }, session); // sessao trocada sem "Sair"
  await page.goto('/personal/alunos');
  await expect(page.getByText('Leo')).toBeVisible();
  expect.soft(await page.evaluate((id) => [localStorage.getItem('if-app:aluno'), localStorage.getItem(`if-app:dados:${id}`)], ana.id), 'copia de outra pessoa continua no aparelho').toEqual([null, null]);
});
