-- Administracao: equipe, responsavel de cada aluno, exercicios proprios e numeros gerais.
-- O admin nao ve treinos nem medidas; so contagens da organizacao.

-- Antes o admin gravava papeis e vinculos direto, com qualquer id de usuario. Agora so pelas funcoes abaixo.
drop policy member_admin on memberships;
drop policy link_admin on trainer_students;

-- Exercicios da organizacao. Arquivado some das buscas, mas continua nos planos e no historico.
alter table exercises add column archived_at timestamptz;
alter table exercises add constraint exercises_own_check check (org_id is null or (
  char_length(trim(name)) between 1 and 80 and char_length(instructions) <= 1000
  and cardinality(muscles) between 1 and 5 and muscles <@ array['Peito','Costas','Trapézio','Ombros','Bíceps','Tríceps','Antebraço','Abdômen','Lombar',
    'Glúteos','Quadríceps','Posterior de coxa','Adutores','Panturrilha','Cardio']
  and equipment is not null and equipment = any(array['Barra','Halteres','Máquina','Polia','Kettlebell','Elástico','Barra fixa','Peso do corpo','Aparelho de cardio'])));
create unique index exercises_own_name on exercises (org_id, lower(trim(name))) where org_id is not null;

-- Organizacao que o usuario administra. Trava a linha: duas mudancas de equipe nao correm juntas.
create function app.admin_org() returns uuid
language plpgsql security definer set search_path = public as $$
declare o uuid;
begin
  select org_id into o from memberships where user_id = auth.uid() and role = 'admin' limit 1;
  if o is null then raise exception 'Só a administração pode fazer isso.'; end if;
  perform 1 from organizations where id = o for update;
  -- pode ter perdido o acesso enquanto esperava
  if not exists (select 1 from memberships where org_id = o and user_id = auth.uid() and role = 'admin') then
    raise exception 'Só a administração pode fazer isso.'; end if;
  return o;
end $$;

create function public.invite_trainer(person_name text, person_email text) returns text
language plpgsql security definer set search_path = public as $$
declare o uuid := app.admin_org(); mail text := lower(trim(person_email));
  token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if trim(person_name) = '' then raise exception 'Informe o nome do personal.'; end if;
  if mail !~ '^\S+@\S+\.\S+$' then raise exception 'Informe um e-mail válido.'; end if;
  delete from invites where org_id = o and role = 'trainer' and email = mail and accepted_at is null and expires_at < now();
  if exists (select 1 from invites where org_id = o and role = 'trainer' and email = mail and accepted_at is null)
    then raise exception 'Este e-mail já foi convidado.'; end if;
  insert into invites(org_id, name, email, role, token_hash, expires_at)
    values (o, trim(person_name), mail, 'trainer', app.token_hash(token), now() + interval '7 days');
  return token;
end $$;

-- O personal cancela os proprios convites; o admin, qualquer um da organizacao.
create function public.cancel_invite(invite uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from invites where id = invite and accepted_at is null and (trainer_id = auth.uid() or app.has_role(org_id, 'admin'));
  if not found then raise exception 'Convite não encontrado.'; end if;
end $$;

drop function public.invite_info(text);
create function public.invite_info(token text) returns table (name text, email text, role text)
language sql stable security definer set search_path = public as $$
  select name, email, role from invites where token_hash = app.token_hash(token) and accepted_at is null and expires_at > now()
$$;

create or replace function public.accept_invite(token text, health_consent boolean) returns void
language plpgsql security definer set search_path = public as $$
declare i invites; mail text;
begin
  select lower(email) into mail from auth.users where id = auth.uid() and email_confirmed_at is not null;
  if mail is null then raise exception 'Entre na sua conta e confirme o e-mail.'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  select * into i from invites where token_hash = app.token_hash(token) and accepted_at is null and expires_at > now() for update;
  if i.id is null then raise exception 'Convite inválido, vencido ou já usado.'; end if;
  if i.email <> mail then raise exception 'Este convite é para outro e-mail.'; end if;
  if i.role = 'trainer' then
    if exists (select 1 from memberships where user_id = auth.uid()) then
      raise exception 'Esta conta já é usada no IF-APP. Peça um convite para outro e-mail.'; end if;
  else
    if health_consent is not true then raise exception 'Para continuar, aceite o uso dos dados de treino.'; end if;
    if exists (select 1 from memberships where user_id = auth.uid() and role in ('admin','trainer')) then
      raise exception 'Esta conta é de personal. Peça um convite para outro e-mail.'; end if;
  end if;
  insert into profiles(id, name) values (auth.uid(), i.name) on conflict (id) do nothing;
  insert into memberships(org_id, user_id, role) values (i.org_id, auth.uid(), i.role) on conflict do nothing;
  if i.role = 'student' then
    insert into trainer_students(org_id, trainer_id, student_id) values (i.org_id, i.trainer_id, auth.uid())
      on conflict (org_id, trainer_id, student_id) do update set status = 'active';
    insert into consents(user_id, kind, version) values (auth.uid(), 'health_data', '2') on conflict do nothing;
  end if;
  update invites set accepted_at = now() where id = i.id;
end $$;

-- Passa o aluno para outro personal. Sem personal (null), ele continua com o app e o historico dele.
create function public.set_trainer(student uuid, trainer uuid) returns void
language plpgsql security definer set search_path = public as $$
declare o uuid := app.admin_org();
begin
  if not exists (select 1 from memberships where org_id = o and user_id = student and role = 'student') then
    raise exception 'Aluno não encontrado.'; end if;
  if trainer is not null then
    if trainer = student or not exists (select 1 from memberships where org_id = o and user_id = trainer and role = 'trainer') then
      raise exception 'Personal não encontrado.'; end if;
    if not exists (select 1 from consents where user_id = student and kind = 'health_data' and revoked_at is null) then
      raise exception 'O aluno não autorizou o uso dos dados de treino.'; end if;
  end if;
  update trainer_students set status = 'ended'
    where org_id = o and student_id = student and status = 'active' and trainer_id is distinct from trainer;
  if trainer is not null then
    insert into trainer_students(org_id, trainer_id, student_id) values (o, trainer, student)
      on conflict (org_id, trainer_id, student_id) do update set status = 'active';
  end if;
end $$;

create function public.set_admin(person uuid, allow boolean) returns void
language plpgsql security definer set search_path = public as $$
declare o uuid := app.admin_org();
begin
  if person = auth.uid() then raise exception 'Peça a outro administrador para mudar o seu acesso.'; end if;
  if not exists (select 1 from memberships where org_id = o and user_id = person and role = 'trainer') then
    raise exception 'Personal não encontrado.'; end if;
  if allow then insert into memberships(org_id, user_id, role) values (o, person, 'admin') on conflict do nothing;
  else delete from memberships where org_id = o and user_id = person and role = 'admin'; end if;
end $$;

create function public.remove_trainer(person uuid) returns void
language plpgsql security definer set search_path = public as $$
declare o uuid := app.admin_org();
begin
  if person = auth.uid() then raise exception 'Peça a outro administrador para mudar o seu acesso.'; end if;
  if not exists (select 1 from memberships where org_id = o and user_id = person and role = 'trainer') then
    raise exception 'Personal não encontrado.'; end if;
  if exists (select 1 from trainer_students where org_id = o and trainer_id = person and status = 'active') then
    raise exception 'Passe os alunos deste personal para outro antes de tirar o acesso.'; end if;
  delete from invites where org_id = o and trainer_id = person and accepted_at is null;
  delete from memberships where org_id = o and user_id = person and role in ('trainer','admin');
end $$;

-- Numeros da organizacao. Com menos de 5 alunos, o total de treinos mostraria o treino de alguem: volta null.
create function public.org_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare o uuid; ids uuid[]; done int; people int;
begin
  select org_id into o from memberships where user_id = auth.uid() and role = 'admin' limit 1;
  if o is null then raise exception 'Só a administração pode fazer isso.'; end if;
  select coalesce(array_agg(distinct student_id), '{}') into ids from trainer_students where org_id = o and status = 'active';
  if cardinality(ids) >= 5 then
    select count(*) into done from sessions where org_id = o and student_id = any(ids) and finished_at >= now() - interval '30 days';
    select count(distinct student_id) into people from sessions where org_id = o and student_id = any(ids) and finished_at >= now() - interval '7 days';
  end if;
  return jsonb_build_object('withoutPlan', (select coalesce(jsonb_agg(s order by s), '[]') from unnest(ids) s where not exists (
      select 1 from plans p where p.org_id = o and p.student_id = s and p.status = 'published' and p.created_by is distinct from p.student_id)),
    'workouts30', done, 'active7', people);
end $$;

revoke execute on function app.admin_org, public.invite_trainer, public.cancel_invite, public.invite_info,
  public.set_trainer, public.set_admin, public.remove_trainer, public.org_stats from public, anon;
grant execute on function public.invite_trainer, public.cancel_invite, public.set_trainer, public.set_admin,
  public.remove_trainer, public.org_stats to authenticated;
grant execute on function public.invite_info to anon, authenticated;
