-- Check of the server rule "an address belongs to its person" (migration 4). Run by tests_mr/web_rules_local.sh on a PostgreSQL of its own
-- on this computer; never on the live project (it makes its own auth schema and two people).
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = warning;
\pset tuples_only on
\pset format unaligned
create role anon; create role authenticated; create role service_role; create schema auth; grant usage on schema auth to anon, authenticated;
-- as on the project: a new function may be called by everyone until the migration takes that away
alter default privileges in schema public grant execute on functions to anon, authenticated, service_role;
create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb, last_sign_in_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
\i :migrations/20261216000001_boq_web_schema.sql
\i :migrations/20261216000003_boq_web_admin_private.sql
\if :with4
\i :migrations/20261222000004_boq_web_own_address.sql
\endif
insert into auth.users(id) values ('aaaaaaaa-0000-4000-8000-000000000000'), ('bbbbbbbb-0000-4000-8000-000000000000');
update public.profiles set approved = true;

-- runs one statement and compares: 'ok' or the words the refusal must hold
create schema t; grant usage on schema t to anon, authenticated; create sequence t.bad; grant usage on sequence t.bad to anon, authenticated;
create function t.is(name text, q text, want text) returns text language plpgsql as $$ declare got text := 'ok'; begin
  begin execute q; exception when others then got := sqlerrm || ' [' || sqlstate || ']'; end;
  if (want = 'ok' and got = 'ok') or (want <> 'ok' and got ~ want) then return 'PASS ' || name; end if;
  perform nextval('t.bad'); return 'FAIL ' || name || ': ' || got || ' (expected ' || want || ')'; end $$;
grant execute on all functions in schema t to anon, authenticated;
\set A '''u/aaaaaaaa-0000-4000-8000-000000000000'
\set B '''u/bbbbbbbb-0000-4000-8000-000000000000'

-- Azad has one project; then Berivan is signed in
set role authenticated; set request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000000';
select t.is('own address by doc_merge (Azad)', $q$select public.doc_merge('u/aaaaaaaa-0000-4000-8000-000000000000/p/P1','{"name":"Villa"}')$q$, 'ok');
set request.jwt.claim.sub = 'bbbbbbbb-0000-4000-8000-000000000000';
select t.is('the page of 3.2.1: two values, no owner', $q$select public.doc_merge(p_path=>'u/bbbbbbbb-0000-4000-8000-000000000000/p/P1', p_data=>'{"a":1}')$q$, 'ok');
select t.is('the page of 3.2.2: own address with own owner', $q$select public.doc_merge(p_path=>'u/bbbbbbbb-0000-4000-8000-000000000000/p/P1', p_data=>'{"b":2}', p_owner=>'bbbbbbbb-0000-4000-8000-000000000000')$q$, 'ok');
select t.is('both values are in one record', $q$do $d$ begin if (select data from public.documents where path='u/bbbbbbbb-0000-4000-8000-000000000000/p/P1') <> '{"a":1,"b":2}' then raise 'not merged'; end if; end $d$$q$, 'ok');
select t.is('own profile address by insert', $q$insert into public.documents(owner,path,data) values('bbbbbbbb-0000-4000-8000-000000000000','u/bbbbbbbb-0000-4000-8000-000000000000','{}')$q$, 'ok');
select t.is('own address, saved again as the page does it (upsert)', $q$insert into public.documents(owner,path,data) values('bbbbbbbb-0000-4000-8000-000000000000','u/bbbbbbbb-0000-4000-8000-000000000000','{"n":1}') on conflict (owner,path) do update set data=excluded.data$q$, 'ok');
select t.is('addresses that name nobody (names, sh, users)', $q$insert into public.documents(owner,path,data) values('bbbbbbbb-0000-4000-8000-000000000000','names/berivan','{}'),('bbbbbbbb-0000-4000-8000-000000000000','sh/abcdefghijkl/x/meta','{}'),('bbbbbbbb-0000-4000-8000-000000000000','users/x','{}')$q$, 'ok');
select t.is('another person''s address by doc_merge', $q$select public.doc_merge('u/aaaaaaaa-0000-4000-8000-000000000000/p/P1','{"a":1}')$q$, 'documents_path_owner.*23514');
select t.is('another person''s address by insert', $q$insert into public.documents(owner,path,data) values('bbbbbbbb-0000-4000-8000-000000000000','u/aaaaaaaa-0000-4000-8000-000000000000/p/P2','{}')$q$, 'documents_path_owner.*23514');
select t.is('another person''s profile address by insert', $q$insert into public.documents(owner,path,data) values('bbbbbbbb-0000-4000-8000-000000000000','u/aaaaaaaa-0000-4000-8000-000000000000','{}')$q$, 'documents_path_owner.*23514');
select t.is('another person''s address by update', $q$update public.documents set path='u/aaaaaaaa-0000-4000-8000-000000000000/p/P1' where path='u/bbbbbbbb-0000-4000-8000-000000000000/p/P1'$q$, 'documents_path_owner.*23514');
select t.is('an address that only begins like the own one', $q$insert into public.documents(owner,path,data) values('bbbbbbbb-0000-4000-8000-000000000000','u/bbbbbbbb-0000-4000-8000-0000000000001/p/P1','{}')$q$, 'documents_path_owner.*23514');
select t.is('p_owner of another person, address without a name', $q$select public.doc_merge('sh/abcdefghijkl/x/meta','{"z":1}','aaaaaaaa-0000-4000-8000-000000000000')$q$, 'owner_mismatch.*42501');
select t.is('p_owner of another person, his address', $q$select public.doc_merge('u/aaaaaaaa-0000-4000-8000-000000000000/p/P1','{"z":1}','aaaaaaaa-0000-4000-8000-000000000000')$q$, 'owner_mismatch.*42501');
select t.is('a row for another owner', $q$insert into public.documents(owner,path,data) values('aaaaaaaa-0000-4000-8000-000000000000','u/aaaaaaaa-0000-4000-8000-000000000000/p/P2','{}')$q$, 'row-level security.*42501');

-- not signed in, and signed in but blocked
reset role; set role anon; set request.jwt.claim.sub = '';
select t.is('not signed in: doc_merge', $q$select public.doc_merge('names/x','{}')$q$, 'permission denied.*42501');
select t.is('not signed in: doc_merge with an owner', $q$select public.doc_merge('names/x','{}','aaaaaaaa-0000-4000-8000-000000000000')$q$, 'permission denied.*42501');
select t.is('not signed in: insert', $q$insert into public.documents(owner,path,data) values('aaaaaaaa-0000-4000-8000-000000000000','names/x','{}')$q$, 'permission denied.*42501');
reset role; update public.profiles set blocked = true where id = 'aaaaaaaa-0000-4000-8000-000000000000';
set role authenticated; set request.jwt.claim.sub = 'aaaaaaaa-0000-4000-8000-000000000000';
select t.is('blocked account: refused, but not as another person', $q$select public.doc_merge('u/aaaaaaaa-0000-4000-8000-000000000000/p/P1','{"a":1}','aaaaaaaa-0000-4000-8000-000000000000')$q$, 'row-level security.*42501');
reset role; update public.profiles set blocked = false;

-- what the rows say after all that: Azad's record is his and unchanged, nothing of Berivan stands at his address
select t.is('Azad''s record is unchanged and nobody else has a row at his address', $q$do $d$ begin
  if (select count(*) from public.documents where starts_with(path,'u/aaaaaaaa')) <> 1 or (select data from public.documents where path='u/aaaaaaaa-0000-4000-8000-000000000000/p/P1' and owner='aaaaaaaa-0000-4000-8000-000000000000') <> '{"name":"Villa"}' then raise 'wrong rows'; end if; end $d$$q$, 'ok');

\if :with4
-- a second run: no error, the same rule once, one function, the same rows
create table t.before as select owner, path, data, updated_at from public.documents;
\i :migrations/20261222000004_boq_web_own_address.sql
select t.is('second run: rows, rule and function are the same', $q$do $d$ begin
  if exists(select owner,path,data,updated_at from public.documents except select * from t.before) or (select count(*) from public.documents) <> (select count(*) from t.before) then raise 'rows changed'; end if;
  if (select count(*) from pg_constraint where conname='documents_path_owner') <> 1 then raise 'rule'; end if;
  if (select count(*) from pg_proc where proname='doc_merge') <> 1 then raise 'function'; end if; end $d$$q$, 'ok');
set role authenticated; set request.jwt.claim.sub = 'bbbbbbbb-0000-4000-8000-000000000000';
select t.is('second run: another person''s address is still refused', $q$select public.doc_merge('u/aaaaaaaa-0000-4000-8000-000000000000/p/P1','{"a":1}')$q$, 'documents_path_owner');
select t.is('second run: own address still works', $q$select public.doc_merge('u/bbbbbbbb-0000-4000-8000-000000000000/p/P1','{"c":3}','bbbbbbbb-0000-4000-8000-000000000000')$q$, 'ok');
reset role; set role anon; select t.is('second run: not signed in is still refused', $q$select public.doc_merge('names/x','{}')$q$, 'permission denied'); reset role;
-- a wrong row that stands there already: the migration stops, says so and changes nothing
alter table public.documents drop constraint documents_path_owner;
insert into public.documents(owner,path,data) values('bbbbbbbb-0000-4000-8000-000000000000','u/aaaaaaaa-0000-4000-8000-000000000000/p/OLD','{}');
\set ON_ERROR_STOP 0
\set VERBOSITY terse
\echo (now one error is expected: documents holds 1 rows)
begin;
\i :migrations/20261222000004_boq_web_own_address.sql
rollback;
\set ON_ERROR_STOP 1
select t.is('a wrong row stops the migration', $q$do $d$ begin if exists(select 1 from pg_constraint where conname='documents_path_owner') then raise 'the rule was made'; end if; end $d$$q$, 'ok');
\endif
select case when is_called then 'FAIL web_rules_local' else 'ALL PASS web_rules_local' end from t.bad;
