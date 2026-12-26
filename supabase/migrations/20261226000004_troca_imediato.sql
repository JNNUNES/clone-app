-- Trocar exercicio no treino aberto e treino imediato (sessao sem dia de plano).

-- Series ja feitas ficam no exercicio antigo; as que faltam passam para o novo.
-- Trocar de volta para o exercicio de origem junta as series de novo.
create function public.swap_exercise(session uuid, old_id uuid, new_item jsonb) returns void
language plpgsql security invoker set search_path = public as $$
declare its jsonb; o jsonb; nid uuid := (new_item->>'exerciseId')::uuid; did int := 0; missing int; back boolean; origin text; fresh jsonb; r record;
begin
  select s.items into its from sessions s where s.id = session and s.student_id = auth.uid() and s.finished_at is null for update;
  if not found then raise exception 'Este treino já foi encerrado.'; end if;
  select x into o from jsonb_array_elements(its) x where x->>'exerciseId' = old_id::text;
  if o is null then raise exception 'Exercício fora deste treino.'; end if;
  if not exists (select 1 from exercises where id = nid) then raise exception 'Exercício não encontrado.'; end if;
  back := exists (select 1 from jsonb_array_elements(its) x where x->>'exerciseId' = nid::text);
  if back and (nid = old_id or o->>'swappedFrom' is distinct from nid::text) then raise exception 'Este exercício já está no treino.'; end if;
  if coalesce(trim(new_item->>'reps'), '') = '' or (new_item->>'loadKg')::numeric < 0 or coalesce((new_item->>'restSeconds')::int, 0) < 0 then
    raise exception 'Meta inválida.'; end if;

  delete from set_logs where session_id = session and exercise_id = old_id and status <> 'done';
  for r in select id, set_number from set_logs where session_id = session and exercise_id = old_id order by set_number loop
    did := did + 1;
    if r.set_number <> did then update set_logs set set_number = did where id = r.id; end if;
  end loop;
  missing := (o->>'sets')::int - did;
  if missing < 1 then raise exception 'Todas as séries deste exercício já foram feitas.'; end if;

  origin := case when did > 0 then old_id::text else coalesce(o->>'swappedFrom', old_id::text) end;
  fresh := jsonb_build_object('exerciseId', nid, 'sets', missing, 'reps', left(trim(new_item->>'reps'), 20),
    'loadKg', (new_item->>'loadKg')::numeric, 'restSeconds', coalesce((new_item->>'restSeconds')::int, 0))
    || case when origin = nid::text then '{}'::jsonb else jsonb_build_object('swappedFrom', origin) end;
  update sessions set items = (
    select jsonb_agg(y.item order by x.n, y.k)
    from jsonb_array_elements(its) with ordinality x(i, n)
    cross join lateral (
      select x.i || jsonb_build_object('sets', did) as item, 1 as k where x.i->>'exerciseId' = old_id::text and did > 0
      union all select fresh, 2 where x.i->>'exerciseId' = old_id::text and not back
      union all select x.i || jsonb_build_object('sets', (x.i->>'sets')::int + missing), 1 where back and x.i->>'exerciseId' = nid::text
      union all select x.i, 1 where x.i->>'exerciseId' <> old_id::text and not (back and x.i->>'exerciseId' = nid::text)
    ) y) where id = session;
end $$;

create function public.start_quick_session(list jsonb) returns uuid
language plpgsql security invoker set search_path = public as $$
declare o uuid; id_ uuid := gen_random_uuid(); n int := jsonb_array_length(list); j jsonb;
begin
  select org_id into o from memberships where user_id = auth.uid() and role = 'student' limit 1;
  if o is null then raise exception 'Só o aluno treina.'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text || 'imediato'));
  if exists (select 1 from sessions where student_id = auth.uid() and day_id is null and finished_at is null) then
    raise exception 'Você já tem um treino aberto. Encerre ou descarte antes de começar outro.'; end if;
  if n not between 1 and 20 then raise exception 'O treino precisa de 1 a 20 exercícios.'; end if;
  if (select count(distinct x.id) from exercises x, jsonb_array_elements(list) i where x.id = (i->>'exerciseId')::uuid) <> n then
    raise exception 'Exercício repetido ou não encontrado.'; end if;
  if exists (select 1 from jsonb_array_elements(list) i where coalesce((i->>'sets')::int, 0) not between 1 and 20
     or coalesce(trim(i->>'reps'), '') = '' or (i->>'loadKg')::numeric < 0 or coalesce((i->>'restSeconds')::int, 0) < 0) then
    raise exception 'Meta inválida.'; end if;
  select jsonb_agg(jsonb_build_object('exerciseId', i->>'exerciseId', 'sets', (i->>'sets')::int, 'reps', left(trim(i->>'reps'), 20),
      'loadKg', (i->>'loadKg')::numeric, 'restSeconds', coalesce((i->>'restSeconds')::int, 0)) order by k)
    into j from jsonb_array_elements(list) with ordinality t(i, k);
  insert into sessions(id, org_id, student_id, day_id, day_name, items, started_at) values (id_, o, auth.uid(), null, 'Treino imediato', j, now());
  return id_;
end $$;

revoke execute on function public.swap_exercise, public.start_quick_session from public, anon;
grant execute on function public.swap_exercise, public.start_quick_session to authenticated;
