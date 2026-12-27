-- Revisao de seguranca: cada conta logada recebe so as permissoes que o app usa. Nao altera nem apaga dados.
-- Tabela nova precisa de "enable row level security", politicas e grant explicito.

-- 1. Permissoes por tabela (as politicas continuam valendo por cima)
revoke all on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon;
grant select on organizations, profiles, memberships, trainer_students, invites, consents, subscriptions to authenticated;
grant update (name) on organizations to authenticated;
grant update (name, timezone) on profiles to authenticated;      -- apagar o perfil levaria junto papeis e historico
grant update (revoked_at) on consents to authenticated;          -- data e versao do aceite nao mudam
grant select, insert, update on exercises to authenticated;      -- sem delete: arquiva, para nao sumir do historico
grant select, insert, update, delete on student_profiles, exercise_favorites, measurements, plans, plan_days, plan_items,
  sessions, set_logs, trainer_notes to authenticated;

-- 2. Exercicios da empresa: so a administracao cria e muda (o personal comum continua vendo e usando)
drop policy ex_write on exercises;
create policy ex_write on exercises for all
  using (org_id is not null and app.has_role(org_id,'admin'))
  with check (org_id is not null and app.has_role(org_id,'admin'));

-- 3. Limites de tamanho e formato. "not valid": vale para o que for gravado daqui em diante, sem barrar o que ja existe.
create function app.valid_items(j jsonb) returns boolean language sql immutable as $$
  select case when jsonb_typeof(j) <> 'array' or length(j::text) > 60000 then false else not exists (
    select 1 from jsonb_array_elements(j) i where case when jsonb_typeof(i) <> 'object' then true else
      coalesce(i->>'exerciseId', '') !~ '^[0-9a-fA-F-]{36}$' or jsonb_typeof(i->'sets') is distinct from 'number'
      or jsonb_typeof(i->'reps') is distinct from 'string' or jsonb_typeof(i->'restSeconds') is distinct from 'number'
      or coalesce(jsonb_typeof(i->'loadKg'), 'null') not in ('number','null')
      or coalesce(i->>'swappedFrom', '00000000-0000-0000-0000-000000000000') !~ '^[0-9a-fA-F-]{36}$' end) end
$$;
revoke execute on function app.valid_items(jsonb) from public;
grant execute on function app.valid_items(jsonb) to authenticated;
alter table sessions add constraint sessions_limits check (app.valid_items(items) and length(day_name) <= 200 and length(comment) <= 1000) not valid;
alter table set_logs add constraint set_logs_limits check (set_number <= 200 and reps <= 100000 and load_grams <= 10000000) not valid;
alter table organizations add constraint organizations_limits check (length(name) <= 120) not valid;
alter table profiles add constraint profiles_limits check (length(name) <= 120 and length(timezone) <= 64) not valid;
alter table invites add constraint invites_limits check (length(name) <= 120 and length(email) <= 254) not valid;
alter table plans add constraint plans_limits check (length(name) <= 120 and length(goal) <= 500) not valid;
alter table plan_days add constraint plan_days_limits check (length(name) <= 120) not valid;
alter table plan_items add constraint plan_items_limits check (length(reps) <= 40) not valid;
alter table trainer_notes add constraint trainer_notes_limits check (length(body) <= 4000) not valid;
alter table student_profiles add constraint student_profiles_limits check (length(goal) <= 500 and length(restrictions) <= 2000) not valid;

-- 4. Funcoes: tabela temporaria nunca passa na frente das tabelas do app; visitante so executa invite_info
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as id from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'app' or (n.nspname = 'public' and p.proname in ('create_org','create_invite','invite_info','accept_invite','save_plan',
      'sync_session','invite_trainer','cancel_invite','set_trainer','set_admin','remove_trainer','org_stats'))
  loop
    execute format('alter function %s set search_path = public, pg_temp', f.id);
  end loop;
end $$;
revoke execute on function app.has_role, app.trains, app.trains_any, app.can_edit_plan, app.can_read_plan, app.exercise_allowed,
  app.own_day, app.token_hash, app.touch from public;
