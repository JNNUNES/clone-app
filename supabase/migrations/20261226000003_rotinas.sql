-- Rotinas proprias do aluno: plano com created_by = student_id.
-- O aluno edita as dele; o personal ve, mas nao altera. Plano do personal continua so dele.
alter table plan_days add column weekday smallint check (weekday between 0 and 6); -- 0 = domingo

create or replace function app.can_edit_plan(p uuid) returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from plans where id = p and (
     (student_id is null and app.has_role(org_id,'trainer') and created_by = auth.uid())
     or (created_by is distinct from student_id and app.trains(org_id, student_id))
     or (student_id = auth.uid() and created_by = auth.uid()))) $$;

drop policy plan_insert on plans;
drop policy plan_update on plans;
drop policy plan_delete on plans;
create policy plan_insert on plans for insert with check (
  created_by = auth.uid() and (
    (app.has_role(org_id,'trainer') and (student_id is null or (student_id <> auth.uid() and app.trains(org_id, student_id))))
    or (student_id = auth.uid() and app.has_role(org_id,'student'))));
create policy plan_update on plans for update using (app.can_edit_plan(id))
  with check (
    (app.has_role(org_id,'trainer') and ((student_id is null and created_by = auth.uid())
      or (created_by is distinct from student_id and app.trains(org_id, student_id))))
    or (student_id = auth.uid() and created_by = auth.uid() and app.has_role(org_id,'student')));
create policy plan_delete on plans for delete using (app.can_edit_plan(id));

create or replace function public.save_plan(plan jsonb) returns void
language plpgsql security invoker set search_path = public as $$
declare p uuid := (plan->>'id')::uuid; s uuid := (plan->>'studentId')::uuid; o uuid; st text := plan->>'status'; d record; keep uuid[];
begin
  if s = auth.uid() then
    select org_id into o from memberships where user_id = s and role = 'student' limit 1;
    if o is null then raise exception 'Só o aluno cria rotinas.'; end if;
    st := 'published';
  else
    select org_id into o from trainer_students where trainer_id = auth.uid() and student_id = s and status = 'active' limit 1;
    if o is null then raise exception 'Este aluno não é seu.'; end if;
  end if;
  if st = 'published' and (jsonb_array_length(plan->'days') = 0
     or exists (select 1 from jsonb_array_elements(plan->'days') x where jsonb_array_length(x->'items') = 0))
    then raise exception 'Cada dia precisa de pelo menos um exercício.'; end if;
  if exists (select 1 from plans where id = p) then
    update plans set name = trim(plan->>'name'), status = st where id = p and student_id = s;
    if not found then raise exception 'Plano não encontrado.'; end if;
  else
    insert into plans(id, org_id, student_id, created_by, name, status) values (p, o, s, auth.uid(), trim(plan->>'name'), st);
  end if;
  select coalesce(array_agg((x->>'id')::uuid), '{}') into keep from jsonb_array_elements(plan->'days') x;
  delete from plan_days where plan_id = p and id <> all(keep);
  update plan_days set position = -position where plan_id = p and position > 0;
  for d in select x, n from jsonb_array_elements(plan->'days') with ordinality t(x, n) loop
    update plan_days set name = d.x->>'name', position = d.n, weekday = (d.x->>'weekday')::smallint
      where id = (d.x->>'id')::uuid and plan_id = p;
    if not found then
      insert into plan_days(id, plan_id, position, name, weekday)
        values ((d.x->>'id')::uuid, p, d.n, d.x->>'name', (d.x->>'weekday')::smallint);
    end if;
    delete from plan_items where day_id = (d.x->>'id')::uuid;
    insert into plan_items(day_id, exercise_id, position, sets, reps, load_grams, rest_seconds)
      select (d.x->>'id')::uuid, (i->>'exerciseId')::uuid, n, (i->>'sets')::int, i->>'reps',
             round((i->>'loadKg')::numeric * 1000)::int, (i->>'restSeconds')::int
      from jsonb_array_elements(d.x->'items') with ordinality t(i, n);
  end loop;
end $$;
