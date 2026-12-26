-- Permissoes explicitas: visitante nao le tabela nenhuma; logado passa pelas politicas.
grant usage on schema public to anon, authenticated;
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;

insert into exercises (name, muscles, instructions) values
 ('Agachamento livre', array['Pernas e glúteos'], 'Pés afastados na largura dos ombros, desça com o tronco firme e suba empurrando o chão.'),
 ('Supino reto', array['Peito e tríceps'], 'Ombros apoiados no banco, desça a barra até o peito com controle e empurre.'),
 ('Remada curvada', array['Costas'], 'Tronco inclinado e coluna neutra, puxe o peso em direção ao abdômen.'),
 ('Desenvolvimento de ombros', array['Ombros'], 'Empurre os halteres acima da cabeça sem arquear a lombar.'),
 ('Levantamento terra romeno', array['Posterior de coxa'], 'Joelhos levemente dobrados, leve o quadril para trás mantendo a barra junto ao corpo.'),
 ('Puxada na frente', array['Costas e bíceps'], 'Puxe a barra até a altura do queixo levando os cotovelos para baixo.'),
 ('Rosca direta', array['Bíceps'], 'Cotovelos junto ao corpo, suba o peso sem balançar o tronco.'),
 ('Prancha', array['Abdômen'], 'Apoie antebraços e pés e mantenha o corpo alinhado.');

-- Primeiro acesso do personal: cria a organizacao dele (uma vez)
create function public.create_org(org_name text, person_name text) returns uuid
language plpgsql security definer set search_path = public as $$
declare o uuid;
begin
  if auth.uid() is null then raise exception 'Entre na sua conta.'; end if;
  if trim(org_name) = '' or trim(person_name) = '' then raise exception 'Informe o seu nome e o do seu negócio.'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  if exists (select 1 from memberships where user_id = auth.uid()) then raise exception 'Sua conta já está em uma organização.'; end if;
  insert into profiles(id, name) values (auth.uid(), trim(person_name))
    on conflict (id) do update set name = excluded.name;
  insert into organizations(name) values (trim(org_name)) returning id into o;
  insert into memberships(org_id, user_id, role) values (o, auth.uid(), 'admin'), (o, auth.uid(), 'trainer');
  return o;
end $$;

create function app.token_hash(t text) returns text language sql immutable as
$$ select encode(sha256(convert_to(t, 'UTF8')), 'hex') $$;

create function public.create_invite(student_name text, student_email text) returns text
language plpgsql security definer set search_path = public as $$
declare o uuid; mail text := lower(trim(student_email)); token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  select org_id into o from memberships where user_id = auth.uid() and role = 'trainer' limit 1;
  if o is null then raise exception 'Só o personal pode convidar.'; end if;
  if trim(student_name) = '' then raise exception 'Informe o nome do aluno.'; end if;
  if mail !~ '^\S+@\S+\.\S+$' then raise exception 'Informe um e-mail válido.'; end if;
  delete from invites where org_id = o and trainer_id = auth.uid() and email = mail and accepted_at is null and expires_at < now();
  if exists (select 1 from invites where org_id = o and trainer_id = auth.uid() and email = mail and accepted_at is null)
    then raise exception 'Este e-mail já foi convidado.'; end if;
  insert into invites(org_id, trainer_id, name, email, role, token_hash, expires_at)
    values (o, auth.uid(), trim(student_name), mail, 'student', app.token_hash(token), now() + interval '7 days');
  return token;
end $$;

-- Quem tem o link ve o nome e o e-mail convidados
create function public.invite_info(token text) returns table (name text, email text)
language sql stable security definer set search_path = public as $$
  select name, email from invites where token_hash = app.token_hash(token) and accepted_at is null and expires_at > now()
$$;

create function public.accept_invite(token text, health_consent boolean) returns void
language plpgsql security definer set search_path = public as $$
declare i invites; mail text;
begin
  select lower(email) into mail from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if mail is null then raise exception 'Entre na sua conta e confirme o e-mail.'; end if;
  if health_consent is not true then raise exception 'Para continuar, aceite o uso dos dados de treino.'; end if;
  select * into i from invites where token_hash = app.token_hash(token) and accepted_at is null and expires_at > now() for update;
  if i.id is null then raise exception 'Convite inválido, vencido ou já usado.'; end if;
  if i.email <> mail then raise exception 'Este convite é para outro e-mail.'; end if;
  insert into profiles(id, name) values (auth.uid(), i.name) on conflict (id) do nothing;
  insert into memberships(org_id, user_id, role) values (i.org_id, auth.uid(), i.role) on conflict do nothing;
  insert into trainer_students(org_id, trainer_id, student_id) values (i.org_id, i.trainer_id, auth.uid())
    on conflict (org_id, trainer_id, student_id) do update set status = 'active';
  insert into consents(user_id, kind, version) values (auth.uid(), 'health_data', '1') on conflict do nothing;
  update invites set accepted_at = now() where id = i.id;
end $$;

-- As tres abaixo rodam com as permissoes de quem chama (row level security vale).
create function public.save_plan(plan jsonb) returns void
language plpgsql security invoker set search_path = public as $$
declare p uuid := (plan->>'id')::uuid; s uuid := (plan->>'studentId')::uuid; o uuid; d record; keep uuid[];
begin
  select org_id into o from trainer_students where trainer_id = auth.uid() and student_id = s and status = 'active' limit 1;
  if o is null then raise exception 'Este aluno não é seu.'; end if;
  if plan->>'status' = 'published' and (jsonb_array_length(plan->'days') = 0
     or exists (select 1 from jsonb_array_elements(plan->'days') x where jsonb_array_length(x->'items') = 0))
    then raise exception 'Cada dia precisa de pelo menos um exercício.'; end if;
  if exists (select 1 from plans where id = p) then
    update plans set name = trim(plan->>'name'), status = plan->>'status' where id = p and student_id = s;
    if not found then raise exception 'Plano não encontrado.'; end if;
  else
    insert into plans(id, org_id, student_id, created_by, name, status)
      values (p, o, s, auth.uid(), trim(plan->>'name'), plan->>'status');
  end if;
  select coalesce(array_agg((x->>'id')::uuid), '{}') into keep from jsonb_array_elements(plan->'days') x;
  delete from plan_days where plan_id = p and id <> all(keep);
  update plan_days set position = -position where plan_id = p and position > 0;
  for d in select x, n from jsonb_array_elements(plan->'days') with ordinality t(x, n) loop
    update plan_days set name = d.x->>'name', position = d.n where id = (d.x->>'id')::uuid and plan_id = p;
    if not found then
      insert into plan_days(id, plan_id, position, name) values ((d.x->>'id')::uuid, p, d.n, d.x->>'name');
    end if;
    delete from plan_items where day_id = (d.x->>'id')::uuid;
    insert into plan_items(day_id, exercise_id, position, sets, reps, load_grams, rest_seconds)
      select (d.x->>'id')::uuid, (i->>'exerciseId')::uuid, n, (i->>'sets')::int, i->>'reps',
             round((i->>'loadKg')::numeric * 1000)::int, (i->>'restSeconds')::int
      from jsonb_array_elements(d.x->'items') with ordinality t(i, n);
  end loop;
end $$;

create function public.start_session(day uuid) returns uuid
language plpgsql security invoker set search_path = public as $$
declare o uuid; n text; j jsonb; id_ uuid;
begin
  select p.org_id, d.name into o, n from plan_days d join plans p on p.id = d.plan_id
    where d.id = day and p.student_id = auth.uid() and p.status = 'published';
  if o is null then raise exception 'Treino indisponível.'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text || day::text));
  select id into id_ from sessions where student_id = auth.uid() and day_id = day and finished_at is null;
  if id_ is not null then return id_; end if;
  select coalesce(jsonb_agg(jsonb_build_object('exerciseId', exercise_id, 'sets', sets, 'reps', reps,
           'loadKg', load_grams / 1000.0, 'restSeconds', coalesce(rest_seconds, 0)) order by position), '[]')
    into j from plan_items where day_id = day;
  id_ := gen_random_uuid();
  insert into sessions(id, org_id, student_id, day_id, day_name, items, started_at) values (id_, o, auth.uid(), day, n, j, now());
  return id_;
end $$;

create function public.finish_session(session uuid) returns void
language plpgsql security invoker set search_path = public as $$
begin
  perform 1 from sessions where id = session and student_id = auth.uid() and finished_at is null for update;
  if not found then raise exception 'Este treino já foi encerrado.'; end if;
  insert into set_logs(id, session_id, exercise_id, set_number, status)
    select gen_random_uuid(), session, (i->>'exerciseId')::uuid, n, 'skipped'
    from sessions s, jsonb_array_elements(s.items) i, generate_series(1, (i->>'sets')::int) n
    where s.id = session
    on conflict (session_id, exercise_id, set_number) do nothing;
  update sessions set finished_at = now() where id = session;
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.create_org, public.create_invite, public.accept_invite,
  public.save_plan, public.start_session, public.finish_session to authenticated;
grant execute on function public.invite_info to anon, authenticated;
grant execute on all functions in schema app to authenticated;
