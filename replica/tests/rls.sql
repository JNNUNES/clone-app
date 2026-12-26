-- Teste local das regras de acesso. Rode em um banco VAZIO e descartavel:
--   psql -v ON_ERROR_STOP=1 -d teste -f replica/tests/rls.sql
create schema auth;
create table auth.users (id uuid primary key, email text, email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as
$$ select nullif(current_setting('test.uid', true), '')::uuid $$;
create role authenticated nologin;
create role anon nologin;
grant usage on schema auth to authenticated;
\ir ../../supabase/migrations/20261226000000_init.sql
\ir ../../supabase/migrations/20261226000001_app.sql
\ir ../../supabase/migrations/20261226000002_aluno.sql
\ir ../../supabase/migrations/20261226000003_rotinas.sql
\ir ../../supabase/migrations/20261226000004_troca_imediato.sql
grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;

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

-- treino imediato e troca
select set_config('test.a', (select id::text from exercises where name='Supino reto'), false),
       set_config('test.b', (select id::text from exercises where name='Peck deck'), false),
       set_config('test.c', (select id::text from exercises where name='Remada curvada'), false);
create function pg_temp.item(e text, n int) returns jsonb language sql as
$$ select jsonb_build_object('exerciseId', current_setting('test.'||e), 'sets', n, 'reps', '10', 'loadKg', 22.5, 'restSeconds', 60) $$;
create function pg_temp.items() returns text language sql as
$$ select string_agg(case x->>'exerciseId' when current_setting('test.a') then 'a' when current_setting('test.b') then 'b' else 'c' end
   || (x->>'sets') || case when x ? 'swappedFrom' then '*' else '' end, ' ' order by n)
   from sessions, jsonb_array_elements(items) with ordinality t(x,n) where id = current_setting('test.s')::uuid $$;
select fails($$select start_quick_session(jsonb_build_array(pg_temp.item('a',3), pg_temp.item('a',3)))$$, 'repetido', 'imediato recusa exercicio repetido');
select fails($$select start_quick_session(jsonb_build_array(pg_temp.item('a',99)))$$, 'Meta', 'imediato recusa meta invalida');
select fails($$select start_quick_session('[]')$$, '1 a 20', 'imediato recusa lista vazia');
select set_config('test.s', start_quick_session(jsonb_build_array(pg_temp.item('a',3), pg_temp.item('c',3)))::text, false);
select fails($$select start_quick_session(jsonb_build_array(pg_temp.item('a',3)))$$, 'aberto', 'um imediato aberto por vez');
select fails($$select swap_exercise(current_setting('test.s')::uuid, current_setting('test.a')::uuid, pg_temp.item('c',1))$$, 'já está', 'troca recusa repetido');
select swap_exercise(current_setting('test.s')::uuid, current_setting('test.a')::uuid, pg_temp.item('b',1));
select ok(pg_temp.items()='b3* c3', 'troca sem serie feita');
select swap_exercise(current_setting('test.s')::uuid, current_setting('test.b')::uuid, pg_temp.item('a',1));
select ok(pg_temp.items()='a3 c3', 'troca de volta');
insert into set_logs(id,session_id,exercise_id,set_number,reps) select gen_random_uuid(), current_setting('test.s')::uuid, current_setting('test.a')::uuid, 2, 10;
select swap_exercise(current_setting('test.s')::uuid, current_setting('test.a')::uuid, pg_temp.item('b',1));
select ok(pg_temp.items()='a1 b2* c3' and (select set_number from set_logs where session_id=current_setting('test.s')::uuid)=1, 'series feitas ficam');
select fails($$select swap_exercise(current_setting('test.s')::uuid, current_setting('test.a')::uuid, pg_temp.item('b',1))$$, 'já está', 'nao troca para o que ja entrou');
select swap_exercise(current_setting('test.s')::uuid, current_setting('test.b')::uuid, pg_temp.item('a',1));
select ok(pg_temp.items()='a3 c3', 'voltar junta as series');
set test.uid = '00000000-0000-0000-0000-000000000005';
select fails($$select swap_exercise(current_setting('test.s')::uuid, current_setting('test.a')::uuid, pg_temp.item('b',1))$$, 'encerrado', 'aluno B nao troca no treino de A');
set test.uid = '00000000-0000-0000-0000-000000000002';
select fails($$select swap_exercise(current_setting('test.s')::uuid, current_setting('test.a')::uuid, pg_temp.item('b',1))$$, 'encerrado', 'personal nao troca no treino do aluno');
select fails($$select start_quick_session(jsonb_build_array(pg_temp.item('a',3)))$$, 'Só o aluno', 'personal nao inicia treino');
set test.uid = '00000000-0000-0000-0000-000000000003';
select finish_session(current_setting('test.s')::uuid);
select fails($$select swap_exercise(current_setting('test.s')::uuid, current_setting('test.a')::uuid, pg_temp.item('b',1))$$, 'encerrado', 'nao troca em treino encerrado');
delete from sessions where id = current_setting('test.s')::uuid;
select ok(not has_function_privilege('anon','public.swap_exercise(uuid,uuid,jsonb)','execute') and not has_function_privilege('anon','public.start_quick_session(jsonb)','execute'), 'visitante nao executa');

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
select ok((select count(*) from exercises where org_id is null)=65, 'catalogo geral sem duplicar');

set test.uid = '00000000-0000-0000-0000-000000000001';
select ok((select count(*) from memberships)=5, 'admin ve os usuarios');
select ok((select count(*) from sessions)+(select count(*) from measurements)+(select count(*) from student_profiles)=0, 'admin nao ve dados de saude');
reset role;
