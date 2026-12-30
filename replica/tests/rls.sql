-- Teste local das regras de acesso. Rode em um banco VAZIO e descartavel:
--   psql -v ON_ERROR_STOP=1 -d teste -f replica/tests/rls.sql
create schema auth;
create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as
$$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as
$$ select coalesce(nullif(current_setting('test.jwt', true), ''), '{}')::jsonb $$;
create role authenticated nologin;
create role anon nologin;
grant usage on schema auth to authenticated;
\ir ../../supabase/migrations/20261226000000_init.sql
\ir ../../supabase/migrations/20261226000001_app.sql
\ir ../../supabase/migrations/20261226000002_aluno.sql
\ir ../../supabase/migrations/20261226000003_rotinas.sql
\ir ../../supabase/migrations/20261226000004_troca_imediato.sql
\ir ../../supabase/migrations/20261226000005_offline.sql
\ir ../../supabase/migrations/20261227000006_administracao.sql
\ir ../../supabase/migrations/20261227000007_catalogo.sql
\ir ../../supabase/migrations/20261228000008_seguranca.sql
\ir ../../supabase/migrations/20261230000009_conta.sql

-- ids: 1 admin, 2 personal A, 3 aluno A, 4 personal B, 5 aluno B
insert into auth.users select ('00000000-0000-0000-0000-00000000000'||n)::uuid from generate_series(1,5) n;
insert into profiles(id) select id from auth.users;
insert into organizations(id,name) values ('10000000-0000-0000-0000-000000000000','Org');
insert into memberships(org_id,user_id,role)
select '10000000-0000-0000-0000-000000000000', ('00000000-0000-0000-0000-00000000000'||n)::uuid, r
from (values (1,'admin'),(2,'trainer'),(3,'student'),(4,'trainer'),(5,'student')) v(n,r);
insert into trainer_students(org_id,trainer_id,student_id) values
 ('10000000-0000-0000-0000-000000000000','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003'),
 ('10000000-0000-0000-0000-000000000000','00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000005');
insert into exercises(id,name) values ('20000000-0000-0000-0000-000000000000','Agachamento');

create function public.ok(cond boolean, msg text) returns void language plpgsql as
$$ begin if cond is not true then raise exception 'FALHOU: %', msg; end if; raise notice 'ok: %', msg; end $$;
create function public.denied(q text, msg text) returns void language plpgsql as
$$ begin
  begin execute q; exception when insufficient_privilege then raise notice 'ok: %', msg; return; end;
  raise exception 'FALHOU: %', msg;
end $$;
create function public.fails(q text, expected text, msg text) returns void language plpgsql as
$$ begin
  begin execute q; exception when others then
    if sqlerrm not like '%'||expected||'%' then raise exception 'FALHOU: % (%)', msg, sqlerrm; end if;
    raise notice 'ok: %', msg; return; end;
  raise exception 'FALHOU: %', msg;
end $$;

set role authenticated;
-- personal A cria e publica
set test.uid = '00000000-0000-0000-0000-000000000002';
insert into plans(id,org_id,student_id,created_by,name) values
 ('30000000-0000-0000-0000-000000000000','10000000-0000-0000-0000-000000000000','00000000-0000-0000-0000-000000000003',auth.uid(),'A');
insert into plan_days(id,plan_id,position,name) values ('40000000-0000-0000-0000-000000000000','30000000-0000-0000-0000-000000000000',1,'Dia 1');
insert into plan_items(day_id,exercise_id,position,sets,reps) values ('40000000-0000-0000-0000-000000000000','20000000-0000-0000-0000-000000000000',1,3,'10');
select denied($$insert into plans(org_id,student_id,created_by,name) values ('10000000-0000-0000-0000-000000000000','00000000-0000-0000-0000-000000000005',auth.uid(),'x')$$, 'personal nao cria plano para aluno de outro');

set test.uid = '00000000-0000-0000-0000-000000000003';
select ok((select count(*) from plans)=0, 'aluno nao ve rascunho');
set test.uid = '00000000-0000-0000-0000-000000000002';
update plans set status='published';
set test.uid = '00000000-0000-0000-0000-000000000003';
select ok((select count(*) from plan_items)=1, 'aluno ve plano publicado');
update plans set name='hack';
select ok((select name from plans)='A', 'aluno nao altera plano');
insert into sessions(id,org_id,student_id,day_id,started_at) values
 ('50000000-0000-0000-0000-000000000000','10000000-0000-0000-0000-000000000000',auth.uid(),'40000000-0000-0000-0000-000000000000',now());
insert into set_logs(id,session_id,exercise_id,set_number,reps) values
 (gen_random_uuid(),'50000000-0000-0000-0000-000000000000','20000000-0000-0000-0000-000000000000',1,10);
insert into measurements(student_id,measured_on,weight_grams) values (auth.uid(),current_date,70000);
insert into student_profiles(user_id,height_mm,weight_goal_grams) values (auth.uid(),1700,65000);
insert into exercise_favorites(user_id,exercise_id) values (auth.uid(),'20000000-0000-0000-0000-000000000000');
select denied($$insert into exercise_favorites(user_id,exercise_id) values ('00000000-0000-0000-0000-000000000005','20000000-0000-0000-0000-000000000000')$$, 'aluno nao favorita por outro');
select denied($$insert into measurements(student_id,measured_on,weight_grams) values ('00000000-0000-0000-0000-000000000005',current_date,1000)$$, 'aluno nao grava medida de outro');
select denied($$insert into memberships values ('10000000-0000-0000-0000-000000000000',auth.uid(),'admin')$$, 'aluno nao vira admin');

-- rotina propria do aluno A
insert into plans(id,org_id,student_id,created_by,name,status) values
 ('60000000-0000-0000-0000-000000000000','10000000-0000-0000-0000-000000000000',auth.uid(),auth.uid(),'Minha','published');
insert into plan_days(id,plan_id,position,name,weekday) values ('70000000-0000-0000-0000-000000000000','60000000-0000-0000-0000-000000000000',1,'Dia',1);
select denied($$insert into plan_days(plan_id,position,name) values ('30000000-0000-0000-0000-000000000000',9,'x')$$, 'aluno nao mexe nos dias do plano do personal');
select denied($$insert into plans(org_id,student_id,created_by,name) values ('10000000-0000-0000-0000-000000000000','00000000-0000-0000-0000-000000000005',auth.uid(),'x')$$, 'aluno nao cria rotina para outro');
select denied($$insert into plans(org_id,student_id,created_by,name) values ('10000000-0000-0000-0000-000000000000',null,auth.uid(),'x')$$, 'aluno nao cria modelo');
delete from plans where name='A';
select ok((select count(*) from plans)=2, 'aluno tem a rotina e nao apaga o plano do personal');

-- treino enviado pelo aparelho
select set_config('test.a', (select id::text from exercises where name='Supino reto'), false),
       set_config('test.b', (select id::text from exercises where name='Remada curvada'), false);
create function pg_temp.doc(s text, logs text, patch jsonb default '{}') returns jsonb language sql as
$$ select jsonb_build_object('id', s, 'dayId', null, 'dayName', 'X', 'startedAt', now(), 'finishedAt', null, 'comment', '',
   'items', jsonb_build_array(jsonb_build_object('exerciseId', current_setting('test.a'), 'sets', 3, 'reps', '10', 'loadKg', 22.5, 'restSeconds', 60)),
   'logs', (select coalesce(jsonb_agg(jsonb_build_object('exerciseId', current_setting('test.a'), 'setNumber', n::int, 'reps', 10, 'loadGrams', 22500, 'status', 'done')), '[]')
            from unnest(string_to_array(logs, ',')) n)) || patch $$;
create function pg_temp.sets(s text) returns text language sql as
$$ select string_agg(set_number || left(status,1), ' ' order by set_number) from set_logs where session_id = s::uuid $$;
select set_config('test.s', '51000000-0000-0000-0000-000000000000', false), set_config('test.d1', gen_random_uuid()::text, false), set_config('test.d2', gen_random_uuid()::text, false);
create function pg_temp.send(logs text, base int, dev text, patch jsonb default '{}') returns int language sql as
$$ select sync_session(pg_temp.doc(current_setting('test.s'), logs, patch), base, current_setting('test.'||dev)::uuid) $$;

select fails($$select pg_temp.send('1',0,'d1','{"items":[]}')$$, 'sem exerc', 'treino vazio recusado');
select fails($$select pg_temp.send('1',0,'d1', jsonb_build_object('items', jsonb_build_array(jsonb_build_object('exerciseId', current_setting('test.b'), 'sets', 1, 'reps', '1'))))$$, 'fora deste treino', 'serie de exercicio fora do treino recusada');
select fails($$select pg_temp.send('',0,'d1', jsonb_build_object('items', jsonb_build_array(jsonb_build_object('exerciseId', gen_random_uuid(), 'sets', 1, 'reps', '1'))))$$, 'encontrado', 'exercicio inexistente recusado');
select ok(pg_temp.send('1,2',0,'d1')=1 and pg_temp.sets(current_setting('test.s'))='1d 2d', 'primeiro envio');
select ok(pg_temp.send('1,2',0,'d1')=2 and pg_temp.sets(current_setting('test.s'))='1d 2d', 'reenvio do mesmo aparelho nao duplica');
select ok(pg_temp.send('1',2,'d1')=3 and pg_temp.sets(current_setting('test.s'))='1d', 'envio atual substitui');
select ok(pg_temp.send('3',1,'d2')=0 and pg_temp.sets(current_setting('test.s'))='1d 3d', 'aparelho desatualizado so acrescenta');
select ok(pg_temp.send('1',3,'d1')=0 and pg_temp.sets(current_setting('test.s'))='1d 3d', 'o primeiro aparelho tambem precisa reler');
select ok(pg_temp.send('1,3',5,'d1', jsonb_build_object('dayId','40000000-0000-0000-0000-000000000000','startedAt',now()+interval '1 day'))=6, 'depois de reler, volta ao normal');
select ok((select started_at <= now() from sessions where id=current_setting('test.s')::uuid), 'inicio nao fica no futuro');
set test.uid = '00000000-0000-0000-0000-000000000005';
select fails($$select pg_temp.send('1',6,'d1')$$, 'duplicate key', 'aluno B nao grava no treino de A');
select ok(sync_session(pg_temp.doc('52000000-0000-0000-0000-000000000000','1','{"dayId":"40000000-0000-0000-0000-000000000000"}'),0,gen_random_uuid())=1, 'aluno B grava o proprio treino');
select ok((select day_id is null from sessions where id = '52000000-0000-0000-0000-000000000000'), 'dia de outro aluno vira treino sem dia');
delete from sessions;
set test.uid = '00000000-0000-0000-0000-000000000002';
select fails($$select pg_temp.send('1',6,'d1')$$, 'Só o aluno', 'personal nao grava treino do aluno');
set test.uid = '00000000-0000-0000-0000-000000000003';
select ok(pg_temp.send('1,3',6,'d1', jsonb_build_object('finishedAt', now()))=7 and pg_temp.sets(current_setting('test.s'))='1d 2s 3d', 'encerrar completa as puladas');
select ok(pg_temp.send('1',7,'d1', jsonb_build_object('finishedAt', now(), 'comment', 'oi'))=7 and pg_temp.sets(current_setting('test.s'))='1d 2s 3d', 'encerrado nao muda series');
select ok((select comment from sessions where id=current_setting('test.s')::uuid)='oi', 'encerrado aceita comentario');
select ok(pg_temp.send('1,2,3',1,'d2')=0 and pg_temp.sets(current_setting('test.s'))='1d 2s 3d', 'aparelho atrasado nao reabre treino encerrado');
delete from sessions where id = current_setting('test.s')::uuid;
select ok(not has_function_privilege('anon','public.sync_session(jsonb,int,uuid)','execute'), 'visitante nao executa');

set test.uid = '00000000-0000-0000-0000-000000000005';
select ok((select count(*) from plans)+(select count(*) from plan_items)+(select count(*) from sessions)+(select count(*) from set_logs)+(select count(*) from measurements)+(select count(*) from student_profiles)+(select count(*) from exercise_favorites)=0, 'aluno B nao ve nada do aluno A');
select denied($$insert into set_logs(id,session_id,exercise_id,set_number) values (gen_random_uuid(),'50000000-0000-0000-0000-000000000000','20000000-0000-0000-0000-000000000000',2)$$, 'aluno B nao grava na sessao de A');
select denied($$insert into sessions(id,org_id,student_id,day_id,started_at) values (gen_random_uuid(),'10000000-0000-0000-0000-000000000000',auth.uid(),'40000000-0000-0000-0000-000000000000',now())$$, 'aluno B nao usa o dia de A');

set test.uid = '00000000-0000-0000-0000-000000000004';
select ok((select count(*) from plans)+(select count(*) from sessions)+(select count(*) from measurements)+(select count(*) from student_profiles)=0, 'personal B nao ve aluno A');

set test.uid = '00000000-0000-0000-0000-000000000002';
select ok((select count(*) from set_logs)=1 and (select count(*) from measurements)=1, 'personal A ve a execucao e medidas');
update measurements set weight_grams = 1;
delete from measurements;
select ok((select weight_grams from measurements)=70000, 'personal nao altera nem apaga medidas');
select ok((select count(*) from plans)=2, 'personal A ve a rotina do aluno');
update plans set name='hack' where created_by=student_id;
delete from plans where created_by=student_id;
select ok((select count(*) from plans where name='Minha')=1, 'personal nao altera nem apaga a rotina do aluno');
select denied($$insert into plan_days(plan_id,position,name) values ('60000000-0000-0000-0000-000000000000',2,'x')$$, 'personal nao mexe nos dias da rotina');
select ok((select count(*) from exercises where org_id is null)=284, 'catalogo geral sem duplicar');

set test.uid = '00000000-0000-0000-0000-000000000001';
select ok((select count(*) from memberships)=5, 'admin ve os usuarios');
select ok((select count(*) from sessions)+(select count(*) from measurements)+(select count(*) from student_profiles)=0, 'admin nao ve dados de saude');

-- administracao (1 = admin; 2 e 4 = personais; 3 e 5 = alunos; 6 = de fora)
select denied($$insert into memberships values ('10000000-0000-0000-0000-000000000000','00000000-0000-0000-0000-000000000001','trainer')$$, 'admin nao grava papel direto');
select denied($$insert into trainer_students(org_id,trainer_id,student_id) values ('10000000-0000-0000-0000-000000000000','00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000003')$$, 'admin nao grava vinculo direto');
select denied($$delete from memberships$$, 'admin nao apaga papel direto');
insert into exercises(org_id,name,muscles,equipment) values ('10000000-0000-0000-0000-000000000000','Supino da casa',array['Peito'],'Barra');
select fails($$insert into exercises(org_id,name,muscles,equipment) values ('10000000-0000-0000-0000-000000000000','supino da casa ',array['Peito'],'Barra')$$, 'exercises_own_name', 'exercicio proprio nao repete nome');
select fails($$insert into exercises(org_id,name,muscles,equipment) values ('10000000-0000-0000-0000-000000000000','X',array['Asa'],'Barra')$$, 'exercises_own_check', 'musculo desconhecido recusado');
select fails($$insert into exercises(org_id,name,muscles) values ('10000000-0000-0000-0000-000000000000','X',array['Peito'])$$, 'exercises_own_check', 'exercicio sem equipamento recusado');
select denied($$insert into exercises(name,muscles,equipment) values ('X',array['Peito'],'Barra')$$, 'admin nao muda o catalogo geral');
select ok(org_stats() = '{"withoutPlan":["00000000-0000-0000-0000-000000000005"],"workouts30":null,"active7":null}', 'com poucos alunos, sem total de treinos');
select fails($$select set_trainer('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000004')$$, 'autorizou', 'sem consentimento nao troca de personal');
reset role;
insert into consents(user_id,kind,version) values ('00000000-0000-0000-0000-000000000003','health_data','1');
insert into auth.users values ('00000000-0000-0000-0000-000000000006','novo@x.test',now());
insert into profiles(id,name) values ('00000000-0000-0000-0000-000000000006','Fora');
update auth.users set email='aluno@x.test', email_confirmed_at=now() where id='00000000-0000-0000-0000-000000000003';
set role authenticated;
select fails($$select set_trainer('00000000-0000-0000-0000-000000000006','00000000-0000-0000-0000-000000000004')$$, 'Aluno não encontrado', 'admin nao puxa quem e de fora');
select fails($$select set_trainer('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000006')$$, 'Personal não encontrado', 'nem entrega aluno a quem e de fora');
select fails($$select remove_trainer('00000000-0000-0000-0000-000000000002')$$, 'Passe os alunos', 'personal com alunos nao sai');
select set_trainer('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000004');
set test.uid = '00000000-0000-0000-0000-000000000002';
select ok((select count(*) from plans)+(select count(*) from sessions)+(select count(*) from measurements)=0, 'personal antigo perde o acesso');
select fails($$select set_trainer('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000002')$$, 'Só a administração', 'personal nao troca responsavel');
select fails($$select org_stats()$$, 'Só a administração', 'personal nao ve numeros da operacao');
select fails($$select set_admin('00000000-0000-0000-0000-000000000002', true)$$, 'Só a administração', 'personal nao vira admin');
select ok((select count(*) from exercises where org_id is not null)=1, 'personal ve o exercicio da organizacao');
set test.uid = '00000000-0000-0000-0000-000000000004';
select ok((select count(*) from plans)=2 and (select count(*) from measurements)=1, 'personal novo ve o aluno');
select save_plan(jsonb_build_object('id','30000000-0000-0000-0000-000000000000','studentId','00000000-0000-0000-0000-000000000003','name','B','status','published',
  'days', jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'name','D','items', jsonb_build_array(jsonb_build_object('exerciseId','20000000-0000-0000-0000-000000000000','sets',1,'reps','1'))))));
select ok((select name from plans where id='30000000-0000-0000-0000-000000000000')='B', 'personal novo edita o plano que o outro montou');
set test.uid = '00000000-0000-0000-0000-000000000001';
select set_admin('00000000-0000-0000-0000-000000000002', true);
select ok((select count(*) from memberships where role='admin')=2, 'admin da acesso a outro');
select fails($$select set_admin('00000000-0000-0000-0000-000000000001', false)$$, 'outro administrador', 'admin nao tira o proprio acesso');
select fails($$select set_admin('00000000-0000-0000-0000-000000000003', true)$$, 'Personal não encontrado', 'aluno nao vira admin por engano');
select remove_trainer('00000000-0000-0000-0000-000000000002');
select ok(not exists (select 1 from memberships where user_id='00000000-0000-0000-0000-000000000002'), 'tirar acesso remove os papeis');
select set_trainer('00000000-0000-0000-0000-000000000003', null);
set test.uid = '00000000-0000-0000-0000-000000000004';
select ok((select count(*) from measurements)=0, 'aluno sem personal nao e visto');
set test.uid = '00000000-0000-0000-0000-000000000003';
select ok((select count(*) from plans)=2 and (select count(*) from sessions)=1 and (select count(*) from measurements)=1, 'aluno sem personal mantem os proprios dados');
-- convites
set test.uid = '00000000-0000-0000-0000-000000000001';
select set_config('test.t1', invite_trainer('Novo','Novo@x.test'), false), set_config('test.t2', invite_trainer('Aluno','aluno@x.test'), false);
select fails($$select invite_trainer('Novo','novo@x.test')$$, 'já foi convidado', 'personal convidado uma vez');
set test.uid = '00000000-0000-0000-0000-000000000004';
select fails($$select invite_trainer('X','x@x.test')$$, 'Só a administração', 'personal nao convida personal');
select fails(format('select cancel_invite(%L)', (select id from invites limit 1)), 'não encontrado', 'personal nao cancela convite da administracao');
set test.uid = '00000000-0000-0000-0000-000000000003';
select fails($$select accept_invite(current_setting('test.t1'), false)$$, 'outro e-mail', 'convite de personal preso ao e-mail');
select fails($$select accept_invite(current_setting('test.t2'), false)$$, 'já é usada', 'conta de aluno nao vira personal');
set test.uid = '00000000-0000-0000-0000-000000000006';
select ok((select role from invite_info(current_setting('test.t1')))='trainer', 'convite informa o papel');
select accept_invite(current_setting('test.t1'), false);
select ok((select string_agg(role, ',') from memberships)='trainer', 'convidado entra so como personal');
select ok((select count(*) from trainer_students)+(select count(*) from sessions)+(select count(*) from consents)=0, 'personal novo comeca sem alunos');
set test.uid = '00000000-0000-0000-0000-000000000001';
select cancel_invite((select id from invites where accepted_at is null));
select fails($$select accept_invite(current_setting('test.t2'), false)$$, 'confirme', 'sem e-mail confirmado nao aceita');
reset role;
-- organizacao com 5 alunos: aparecem os totais
insert into auth.users select ('00000000-0000-0000-0000-0000000000'||n)::uuid from generate_series(11,14) n;
insert into profiles(id) select ('00000000-0000-0000-0000-0000000000'||n)::uuid from generate_series(11,14) n;
insert into memberships select '10000000-0000-0000-0000-000000000000', ('00000000-0000-0000-0000-0000000000'||n)::uuid, 'student' from generate_series(11,14) n;
insert into trainer_students(org_id,trainer_id,student_id) select '10000000-0000-0000-0000-000000000000','00000000-0000-0000-0000-000000000004', ('00000000-0000-0000-0000-0000000000'||n)::uuid from generate_series(11,14) n;
insert into sessions(id,org_id,student_id,started_at,finished_at) select gen_random_uuid(),'10000000-0000-0000-0000-000000000000','00000000-0000-0000-0000-000000000011', now()-d, now()-d
  from unnest(array[interval '1 day', interval '10 days', interval '40 days']) d;
set role authenticated;
select ok(org_stats() - 'withoutPlan' = '{"workouts30":2,"active7":1}' and jsonb_array_length(org_stats()->'withoutPlan')=5, 'com 5 alunos, os totais aparecem');
select ok((select count(*) from sessions)=0, 'admin continua sem ver treinos');
reset role;
select ok(not has_function_privilege('anon','public.set_trainer(uuid,uuid)','execute') and not has_function_privilege('anon','public.org_stats()','execute')
  and not has_function_privilege('anon','public.invite_trainer(text,text)','execute') and not has_function_privilege('authenticated','app.admin_org()','execute'), 'funcoes fechadas para visitante');
reset role;

-- minha conta (1 = unico admin, 3 = aluno sem personal, 4 = personal com alunos, 6 = personal sem alunos, 11 = aluno de 4)
set role authenticated;
select set_config('test.fresh', jsonb_build_object('amr', jsonb_build_array(jsonb_build_object('method','password','timestamp', extract(epoch from now())::bigint)))::text, false);
set test.uid = '00000000-0000-0000-0000-000000000003';
select ok(jsonb_array_length(export_my_data()->'treinos')=1 and jsonb_array_length(export_my_data()->'medidas')=1 and jsonb_array_length(export_my_data()->'planos')=2, 'exporta os proprios dados');
select fails($$select delete_account()$$, 'Digite a sua senha', 'sem senha recente nao exclui');
select set_config('test.jwt', jsonb_build_object('amr', jsonb_build_array(jsonb_build_object('method','password','timestamp', extract(epoch from now())::bigint - 700)))::text, false);
select fails($$select delete_account()$$, 'Digite a sua senha', 'senha antiga nao vale');
select set_config('test.jwt', current_setting('test.fresh'), false);
select denied($$update consents set revoked_at = null$$, 'consentimento so muda pelas funcoes');
set test.uid = '00000000-0000-0000-0000-000000000004';
select fails($$select delete_account()$$, 'ainda tem alunos', 'personal com alunos nao exclui');
set test.uid = '00000000-0000-0000-0000-000000000001';
select fails($$select delete_account()$$, 'Só você administra', 'unico admin com equipe nao exclui');
set test.uid = '00000000-0000-0000-0000-000000000011';
select ok(jsonb_array_length(export_my_data()->'medidas')=0 and jsonb_array_length(export_my_data()->'treinos')=3, 'exportacao nao mistura pessoas');
select revoke_health_consent();
set test.uid = '00000000-0000-0000-0000-000000000004';
select ok((select count(*) from sessions)=0, 'personal deixa de ver quem retirou o consentimento');
set test.uid = '00000000-0000-0000-0000-000000000003';
select delete_account();
set test.uid = '00000000-0000-0000-0000-000000000006';
select delete_account();
reset role;
select ok(not exists (select 1 from auth.users where id in ('00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000006'))
  and not exists (select 1 from measurements) and not exists (select 1 from plans where student_id='00000000-0000-0000-0000-000000000003')
  and not exists (select 1 from invites where email in ('aluno@x.test','novo@x.test')), 'excluir leva tudo da pessoa, inclusive o convite');
select ok((select count(*) from sessions where student_id='00000000-0000-0000-0000-000000000011')=3 and (select count(*) from organizations)=1, 'dados dos outros continuam');
-- negocio com uma pessoa so vai junto
insert into auth.users values ('00000000-0000-0000-0000-000000000007','so@x.test',now());
set role authenticated;
set test.uid = '00000000-0000-0000-0000-000000000007';
select create_org('Sozinho','Ana');
insert into exercises(org_id,name,muscles,equipment) select org_id,'Meu',array['Peito'],'Barra' from memberships where role='admin';
select delete_account();
reset role;
select ok((select count(*) from organizations)=1 and not exists (select 1 from exercises where name='Meu'), 'negocio vazio e apagado');
select ok(not has_function_privilege('anon','public.delete_account()','execute') and not has_function_privilege('anon','public.export_my_data()','execute')
  and not has_function_privilege('anon','public.revoke_health_consent()','execute'), 'visitante nao executa as funcoes da conta');
