-- Esquema inicial (Supabase / Postgres 15+). Depende de auth.users e auth.uid().
create extension if not exists pgcrypto;
create schema if not exists app;

create table organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  timezone text not null default 'America/Sao_Paulo',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table memberships (
  org_id uuid not null references organizations(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  role text not null check (role in ('admin','trainer','student')),
  created_at timestamptz not null default now(),
  primary key (org_id, user_id, role)
);
create index on memberships (user_id);

create table trainer_students (
  org_id uuid not null,
  trainer_id uuid not null,
  student_id uuid not null,
  trainer_role text not null default 'trainer' check (trainer_role = 'trainer'),
  student_role text not null default 'student' check (student_role = 'student'),
  status text not null default 'active' check (status in ('active','ended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (org_id, trainer_id, student_id),
  foreign key (org_id, trainer_id, trainer_role) references memberships(org_id, user_id, role) on delete cascade,
  foreign key (org_id, student_id, student_role) references memberships(org_id, user_id, role) on delete cascade
);
create index on trainer_students (student_id);

create table invites (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  trainer_id uuid references profiles(id) on delete cascade,
  name text not null,
  email text not null,
  role text not null check (role in ('trainer','student')),
  token_hash text not null unique,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  check (role <> 'student' or trainer_id is not null)
);
create index on invites (org_id);

create table consents (
  user_id uuid not null references profiles(id) on delete cascade,
  kind text not null check (kind in ('terms','health_data')),
  version text not null,
  accepted_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (user_id, kind, version)
);

create table student_profiles (
  user_id uuid primary key references profiles(id) on delete cascade,
  goal text,
  level text check (level in ('beginner','intermediate','advanced')),
  days_per_week int check (days_per_week between 1 and 7),
  location text check (location in ('gym','home','both')),
  restrictions text,
  updated_at timestamptz not null default now()
);

create table exercises (
  id uuid primary key default gen_random_uuid(),
  org_id uuid references organizations(id) on delete cascade, -- null = catalogo geral
  name text not null,
  muscles text[] not null default '{}',
  equipment text,
  instructions text not null default '',
  media_path text,
  media_license text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (media_path is null or media_license is not null)
);
create index on exercises (org_id, name);

create table plans (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  student_id uuid references profiles(id) on delete cascade, -- null = modelo
  created_by uuid references profiles(id) on delete set null,
  name text not null,
  goal text,
  status text not null default 'draft' check (status in ('draft','published','archived')),
  starts_on date,
  ends_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
create index on plans (org_id, student_id);
create index on plans (student_id, status);
create index on plans (created_by);

create table plan_days (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references plans(id) on delete cascade,
  position int not null,
  name text not null,
  unique (plan_id, position)
);

create table plan_items (
  id uuid primary key default gen_random_uuid(),
  day_id uuid not null references plan_days(id) on delete cascade,
  exercise_id uuid not null references exercises(id) on delete restrict,
  position int not null,
  sets int not null check (sets between 1 and 20),
  reps text not null,
  load_grams int check (load_grams >= 0),
  rest_seconds int check (rest_seconds >= 0),
  unique (day_id, position)
);
create index on plan_items (exercise_id);

-- id gerado no aparelho: reenvio da sincronizacao nao duplica
create table sessions (
  id uuid primary key,
  org_id uuid not null references organizations(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  day_id uuid references plan_days(id) on delete set null,
  day_name text not null default '', -- mantem o historico se o dia for removido
  items jsonb not null default '[]', -- copia dos itens do dia no inicio do treino
  started_at timestamptz not null,
  finished_at timestamptz,
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (finished_at is null or finished_at >= started_at)
);
create index on sessions (student_id, started_at);
create index on sessions (org_id);
create index on sessions (day_id);

create table set_logs (
  id uuid primary key,
  session_id uuid not null references sessions(id) on delete cascade,
  exercise_id uuid not null references exercises(id) on delete restrict,
  set_number int not null check (set_number > 0),
  reps int check (reps >= 0),
  load_grams int check (load_grams >= 0),
  status text not null default 'done' check (status in ('done','skipped')),
  updated_at timestamptz not null default now(),
  unique (session_id, exercise_id, set_number)
);
create index on set_logs (exercise_id);

create table measurements (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references profiles(id) on delete cascade,
  measured_on date not null,
  weight_grams int check (weight_grams > 0),
  body_fat_pct numeric(4,1) check (body_fat_pct between 0 and 80),
  girths_mm jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on measurements (student_id, measured_on);

create table trainer_notes (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references organizations(id) on delete cascade,
  trainer_id uuid not null references profiles(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on trainer_notes (trainer_id, student_id);

create table subscriptions (
  org_id uuid primary key references organizations(id) on delete cascade,
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  status text not null default 'trialing' check (status in ('trialing','active','past_due','cancelled')),
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

create table stripe_events (
  id text primary key,
  received_at timestamptz not null default now()
);

-- updated_at
create function app.touch() returns trigger language plpgsql as
$$ begin new.updated_at = now(); return new; end $$;
do $$
declare t text;
begin
  foreach t in array array['organizations','profiles','trainer_students','student_profiles','exercises',
    'plans','sessions','set_logs','measurements','trainer_notes','subscriptions']
  loop
    execute format('create trigger touch before update on %I for each row execute function app.touch()', t);
  end loop;
end $$;

-- Funcoes de acesso (security definer para nao recursar nas politicas)
create function app.has_role(o uuid, r text) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from memberships where org_id = o and user_id = auth.uid() and role = r) $$;

create function app.trains(o uuid, s uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from trainer_students
   where org_id = o and trainer_id = auth.uid() and student_id = s and status = 'active') $$;

create function app.trains_any(s uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from trainer_students
   where trainer_id = auth.uid() and student_id = s and status = 'active') $$;

create function app.can_edit_plan(p uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from plans where id = p and (
     (student_id is null and app.has_role(org_id,'trainer') and created_by = auth.uid())
     or app.trains(org_id, student_id))) $$;

create function app.can_read_plan(p uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select app.can_edit_plan(p) or exists (select 1 from plans
   where id = p and student_id = auth.uid() and status = 'published') $$;

create function app.exercise_allowed(e uuid, d uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from exercises x, plan_days pd join plans p on p.id = pd.plan_id
   where x.id = e and pd.id = d and (x.org_id is null or x.org_id = p.org_id)) $$;

create function app.own_day(o uuid, d uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from plan_days pd join plans p on p.id = pd.plan_id
   where pd.id = d and p.org_id = o and p.student_id = auth.uid() and p.status = 'published') $$;

-- Row level security em todas as tabelas; sem politica = sem acesso
do $$
declare t text;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

create policy org_read on organizations for select using (
  app.has_role(id,'admin') or app.has_role(id,'trainer') or app.has_role(id,'student'));
create policy org_update on organizations for update using (app.has_role(id,'admin')) with check (app.has_role(id,'admin'));

create policy profile_self on profiles for all using (id = auth.uid()) with check (id = auth.uid());
create policy profile_read on profiles for select using (
  app.trains_any(id)
  or exists (select 1 from memberships m where m.user_id = profiles.id and app.has_role(m.org_id,'admin'))
  or exists (select 1 from trainer_students ts where ts.trainer_id = profiles.id and ts.student_id = auth.uid() and ts.status = 'active'));

create policy member_read on memberships for select using (user_id = auth.uid() or app.has_role(org_id,'admin'));
create policy member_admin on memberships for all using (app.has_role(org_id,'admin')) with check (app.has_role(org_id,'admin'));

create policy link_read on trainer_students for select using (
  trainer_id = auth.uid() or student_id = auth.uid() or app.has_role(org_id,'admin'));
create policy link_admin on trainer_students for all using (app.has_role(org_id,'admin')) with check (app.has_role(org_id,'admin'));

-- convites sao criados e aceitos so pelo servidor
create policy invite_read on invites for select using (trainer_id = auth.uid() or app.has_role(org_id,'admin'));

create policy consent_self_read on consents for select using (user_id = auth.uid());
create policy consent_self_add on consents for insert with check (user_id = auth.uid());
create policy consent_self_revoke on consents for update using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy sp_self on student_profiles for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy sp_trainer on student_profiles for select using (app.trains_any(user_id));

create policy ex_read on exercises for select using (
  auth.uid() is not null and (org_id is null
  or app.has_role(org_id,'admin') or app.has_role(org_id,'trainer') or app.has_role(org_id,'student')));
create policy ex_write on exercises for all
  using (org_id is not null and (app.has_role(org_id,'admin') or app.has_role(org_id,'trainer')))
  with check (org_id is not null and (app.has_role(org_id,'admin') or app.has_role(org_id,'trainer')));

create policy plan_read on plans for select using (
  (student_id = auth.uid() and status = 'published')
  or app.trains(org_id, student_id)
  or (student_id is null and app.has_role(org_id,'trainer')));
create policy plan_insert on plans for insert with check (
  created_by = auth.uid() and app.has_role(org_id,'trainer')
  and (student_id is null or app.trains(org_id, student_id)));
create policy plan_update on plans for update
  using (app.trains(org_id, student_id) or (student_id is null and created_by = auth.uid() and app.has_role(org_id,'trainer')))
  with check (app.has_role(org_id,'trainer') and (app.trains(org_id, student_id) or (student_id is null and created_by = auth.uid())));
create policy plan_delete on plans for delete
  using (app.trains(org_id, student_id) or (student_id is null and created_by = auth.uid() and app.has_role(org_id,'trainer')));

create policy day_read on plan_days for select using (app.can_read_plan(plan_id));
create policy day_write on plan_days for all using (app.can_edit_plan(plan_id)) with check (app.can_edit_plan(plan_id));

create policy item_read on plan_items for select using (
  exists (select 1 from plan_days d where d.id = day_id));
create policy item_write on plan_items for all
  using (exists (select 1 from plan_days d where d.id = day_id and app.can_edit_plan(d.plan_id)))
  with check (exists (select 1 from plan_days d where d.id = day_id and app.can_edit_plan(d.plan_id))
    and app.exercise_allowed(exercise_id, day_id));

create policy session_self on sessions for all using (student_id = auth.uid())
  with check (student_id = auth.uid() and app.has_role(org_id,'student')
    and (day_id is null or app.own_day(org_id, day_id)));
create policy session_trainer on sessions for select using (app.trains(org_id, student_id));

create policy log_self on set_logs for all
  using (exists (select 1 from sessions s where s.id = session_id and s.student_id = auth.uid()))
  with check (exists (select 1 from sessions s where s.id = session_id and s.student_id = auth.uid() and s.finished_at is null));
create policy log_trainer on set_logs for select using (
  exists (select 1 from sessions s where s.id = session_id));

create policy measure_self on measurements for all using (student_id = auth.uid()) with check (student_id = auth.uid());
create policy measure_trainer on measurements for select using (app.trains_any(student_id));

create policy note_own on trainer_notes for all
  using (trainer_id = auth.uid() and app.trains(org_id, student_id))
  with check (trainer_id = auth.uid() and app.trains(org_id, student_id));

create policy sub_admin on subscriptions for select using (app.has_role(org_id,'admin'));

grant usage on schema app to authenticated;
grant execute on all functions in schema app to authenticated;
