-- Minha conta: baixar os dados, retirar o consentimento e excluir a conta.

-- Tudo o que a pessoa registrou. Roda com as permissoes de quem chama.
create function public.export_my_data() returns jsonb
language sql stable security invoker set search_path = public, pg_temp as $$
  select jsonb_build_object(
    'geradoEm', now(), 'email', auth.jwt()->>'email',
    'perfil', (select jsonb_build_object('nome', name, 'fusoHorario', timezone, 'criadoEm', created_at) from profiles where id = auth.uid()),
    'negocios', (select coalesce(jsonb_agg(jsonb_build_object('nome', o.name, 'papel', m.role, 'desde', m.created_at)), '[]')
      from memberships m join organizations o on o.id = m.org_id where m.user_id = auth.uid()),
    'personais', (select coalesce(jsonb_agg(jsonb_build_object('nome', p.name, 'situacao', t.status, 'desde', t.created_at)), '[]')
      from trainer_students t left join profiles p on p.id = t.trainer_id where t.student_id = auth.uid()),
    'consentimentos', (select coalesce(jsonb_agg(jsonb_build_object('tipo', kind, 'versao', version, 'aceitoEm', accepted_at, 'retiradoEm', revoked_at)), '[]')
      from consents where user_id = auth.uid()),
    'corpo', (select to_jsonb(s) - 'user_id' from student_profiles s where user_id = auth.uid()),
    'medidas', (select coalesce(jsonb_agg(to_jsonb(m) - 'student_id' - 'id' order by measured_on), '[]') from measurements m where student_id = auth.uid()),
    'favoritos', (select coalesce(jsonb_agg(e.name order by e.name), '[]') from exercise_favorites f join exercises e on e.id = f.exercise_id where f.user_id = auth.uid()),
    'planos', (select coalesce(jsonb_agg(jsonb_build_object('nome', p.name, 'proprio', p.created_by is not distinct from p.student_id, 'criadoEm', p.created_at,
        'dias', (select coalesce(jsonb_agg(jsonb_build_object('nome', d.name, 'exercicios', (select coalesce(jsonb_agg(jsonb_build_object(
            'exercicio', e.name, 'series', i.sets, 'repeticoes', i.reps, 'cargaGramas', i.load_grams, 'descansoSegundos', i.rest_seconds) order by i.position), '[]')
            from plan_items i join exercises e on e.id = i.exercise_id where i.day_id = d.id)) order by d.position), '[]') from plan_days d where d.plan_id = p.id))
        order by p.created_at), '[]') from plans p where p.student_id = auth.uid()),
    'treinos', (select coalesce(jsonb_agg(jsonb_build_object('nome', s.day_name, 'inicio', s.started_at, 'fim', s.finished_at, 'comentario', s.comment,
        'series', (select coalesce(jsonb_agg(jsonb_build_object('exercicio', e.name, 'serie', l.set_number, 'repeticoes', l.reps, 'cargaGramas', l.load_grams,
            'situacao', l.status) order by e.name, l.set_number), '[]') from set_logs l left join exercises e on e.id = l.exercise_id where l.session_id = s.id))
        order by s.started_at), '[]') from sessions s where s.student_id = auth.uid()))
$$;

-- Retirar o consentimento encerra os vinculos: nenhum personal ve mais nada. Para voltar, aceitar um convite novo.
revoke update on consents from authenticated;
revoke update (revoked_at) on consents from authenticated;
create function public.revoke_health_consent() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if auth.uid() is null then raise exception 'Entre na sua conta.'; end if;
  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  update consents set revoked_at = now() where user_id = auth.uid() and kind = 'health_data' and revoked_at is null;
  update trainer_students set status = 'ended' where student_id = auth.uid() and status = 'active';
end $$;

-- Igual a anterior, mas aceitar um convite novo renova um consentimento retirado.
create or replace function public.accept_invite(token text, health_consent boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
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
    insert into consents(user_id, kind, version) values (auth.uid(), 'health_data', '2')
      on conflict (user_id, kind, version) do update set accepted_at = now(), revoked_at = null where consents.revoked_at is not null;
  end if;
  update invites set accepted_at = now() where id = i.id;
end $$;

-- Apaga a conta de quem chama e tudo o que e dela. Exige ter digitado a senha nos ultimos 10 minutos.
create function public.delete_account() returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare me uuid := auth.uid(); mail text; orgs uuid[]; o uuid;
begin
  if me is null then raise exception 'Entre na sua conta.'; end if;
  if not exists (select 1 from jsonb_array_elements(coalesce(auth.jwt()->'amr', '[]')) a
     where a->>'method' = 'password' and (a->>'timestamp')::bigint > extract(epoch from now()) - 600) then
    raise exception 'Digite a sua senha de novo para excluir a conta.'; end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  select coalesce(array_agg(distinct org_id order by org_id), '{}') into orgs from memberships where user_id = me;
  perform 1 from organizations where id = any(orgs) order by id for update; -- duas saidas da mesma empresa nao correm juntas
  if exists (select 1 from trainer_students where trainer_id = me and status = 'active') then
    raise exception 'Você ainda tem alunos. Em Administração, Alunos, passe cada um para outro personal ou deixe sem personal. Se você não é da administração, peça a ela.'; end if;
  if exists (select 1 from memberships a where a.user_id = me and a.role = 'admin'
     and not exists (select 1 from memberships b where b.org_id = a.org_id and b.role = 'admin' and b.user_id <> me)
     and exists (select 1 from memberships c where c.org_id = a.org_id and c.role = 'trainer' and c.user_id <> me)) then
    raise exception 'Só você administra este negócio. Em Administração, Equipe, dê acesso de administração a outra pessoa antes de excluir a conta.'; end if;

  select lower(email) into mail from auth.users where id = me;
  delete from invites where email = mail;
  delete from auth.users where id = me; -- leva junto perfil, papeis, treinos, medidas, planos, anotacoes e sessoes de login
  if not found then raise exception 'Conta não encontrada.'; end if;
  foreach o in array orgs loop -- negocio que ficou sem ninguem
    if not exists (select 1 from memberships where org_id = o) then
      delete from plans where org_id = o;
      delete from organizations where id = o;
    end if;
  end loop;
end $$;

revoke execute on function public.export_my_data, public.revoke_health_consent, public.delete_account from public, anon;
grant execute on function public.export_my_data, public.revoke_health_consent, public.delete_account to authenticated;
