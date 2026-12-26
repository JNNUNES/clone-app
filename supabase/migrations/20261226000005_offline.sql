-- Treino sem internet: o aparelho guarda o treino e envia o estado completo quando ha conexao.
-- Reenviar o mesmo estado nao duplica nem apaga. Substitui start/finish/swap/start_quick.
drop function public.start_session(uuid);
drop function public.finish_session(uuid);
drop function public.swap_exercise(uuid, uuid, jsonb);
drop function public.start_quick_session(jsonb);

alter table sessions add column rev int not null default 0; -- aumenta a cada envio aceito
alter table sessions add column device uuid;                -- ultimo aparelho que enviou

-- base: rev que o aparelho conhecia. Se outro aparelho enviou depois disso, nada e apagado:
-- so entram as series feitas que faltavam, e a resposta 0 manda o aparelho reler. Treino encerrado so aceita comentario.
create function public.sync_session(doc jsonb, base int, dev uuid) returns int
language plpgsql security invoker set search_path = public as $$
declare
  sid uuid := (doc->>'id')::uuid; plan_day uuid := (doc->>'dayId')::uuid; o uuid; its jsonb; n int; latest int;
  cur sessions%rowtype; mine boolean := true; began timestamptz := least((doc->>'startedAt')::timestamptz, now());
  ended timestamptz := (doc->>'finishedAt')::timestamptz; remark text := left(coalesce(doc->>'comment', ''), 500);
begin
  perform pg_advisory_xact_lock(hashtext(sid::text));
  select * into cur from sessions where id = sid and student_id = auth.uid() for update;
  if cur.finished_at is not null then
    if ended is not null then
      update sessions set comment = remark, day_id = case when app.own_day(org_id, day_id) then day_id end where id = sid;
    end if;
    return case when cur.rev = base or cur.device = dev then cur.rev else 0 end;
  end if;

  n := jsonb_array_length(doc->'items');
  if n is null or n not between 1 and 60 then raise exception 'Treino sem exercícios.'; end if;
  if (select count(distinct x.id) from exercises x, jsonb_array_elements(doc->'items') i where x.id = (i->>'exerciseId')::uuid) <> n then
    raise exception 'Exercício repetido ou não encontrado.'; end if;
  if exists (select 1 from jsonb_array_elements(doc->'items') i where coalesce((i->>'sets')::int, 0) not between 1 and 100
     or coalesce(trim(i->>'reps'), '') = '' or (i->>'loadKg')::numeric < 0 or coalesce((i->>'restSeconds')::int, 0) < 0) then
    raise exception 'Meta inválida.'; end if;
  if exists (select 1 from jsonb_array_elements(doc->'logs') l where not exists (
     select 1 from jsonb_array_elements(doc->'items') i where i->>'exerciseId' = l->>'exerciseId')) then
    raise exception 'Exercício fora deste treino.'; end if;
  select jsonb_agg(jsonb_strip_nulls(jsonb_build_object('swappedFrom', (i->>'swappedFrom')::uuid)) || jsonb_build_object(
      'exerciseId', i->>'exerciseId', 'sets', (i->>'sets')::int, 'reps', left(trim(i->>'reps'), 20),
      'loadKg', (i->>'loadKg')::numeric, 'restSeconds', coalesce((i->>'restSeconds')::int, 0)) order by k)
    into its from jsonb_array_elements(doc->'items') with ordinality t(i, k);

  if cur.id is null then
    -- o dia pode ter saido do plano enquanto o aparelho estava sem internet
    select p.org_id into o from plan_days d join plans p on p.id = d.plan_id
      where d.id = plan_day and p.student_id = auth.uid() and p.status = 'published';
    if o is null then
      plan_day := null;
      select org_id into o from memberships where user_id = auth.uid() and role = 'student' limit 1;
    end if;
    if o is null then raise exception 'Só o aluno registra treinos.'; end if;
    insert into sessions(id, org_id, student_id, day_id, day_name, items, started_at)
      values (sid, o, auth.uid(), plan_day, left(coalesce(doc->>'dayName', ''), 100), its, began);
  else
    mine := cur.rev = base or coalesce(cur.device = dev, false);
    if mine then
      update sessions set items = its, day_id = case when app.own_day(org_id, day_id) then day_id end where id = sid;
      delete from set_logs g where g.session_id = sid and not exists (select 1 from jsonb_array_elements(doc->'logs') l
        where (l->>'exerciseId')::uuid = g.exercise_id and (l->>'setNumber')::int = g.set_number);
    end if;
  end if;

  insert into set_logs(id, session_id, exercise_id, set_number, reps, load_grams, status)
    select gen_random_uuid(), sid, (l->>'exerciseId')::uuid, (l->>'setNumber')::int, (l->>'reps')::int, (l->>'loadGrams')::int, l->>'status'
    from jsonb_array_elements(doc->'logs') l where mine or l->>'status' = 'done'
    on conflict (session_id, exercise_id, set_number) do update
      set reps = excluded.reps, load_grams = excluded.load_grams, status = excluded.status, updated_at = now() where mine;
  if ended is not null then
    insert into set_logs(id, session_id, exercise_id, set_number, status)
      select gen_random_uuid(), sid, (i->>'exerciseId')::uuid, k, 'skipped'
      from sessions x, jsonb_array_elements(x.items) i, generate_series(1, (i->>'sets')::int) k where x.id = sid
      on conflict (session_id, exercise_id, set_number) do nothing;
  end if;
  update sessions x set rev = x.rev + 1, device = case when mine then dev end, comment = case when mine or remark <> '' then remark else x.comment end,
    day_id = case when app.own_day(x.org_id, x.day_id) then x.day_id end,
    finished_at = case when ended is not null then greatest(x.started_at, least(ended, now())) end
    where x.id = sid returning x.rev into latest;
  return case when mine then latest else 0 end;
end $$;
revoke execute on function public.sync_session from public, anon;
grant execute on function public.sync_session to authenticated;
