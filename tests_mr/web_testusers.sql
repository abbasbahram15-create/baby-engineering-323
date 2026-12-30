-- Test accounts for the web edition's rule and browser tests (run with execute_sql; removed by web_testusers_drop.sql).
-- Made confirmed directly, so no e-mail is sent. Domain example.com; password only for these throwaway accounts.
-- a, b: approved · n: not approved · k: approved but blocked · m: admin · c, d: for the browser test (not approved)
do $$
declare r record;
begin
  for r in select * from (values
      ('b0000000-0000-4000-8000-00000000000a'::uuid,'a','Test A',true,false,false),
      ('b0000000-0000-4000-8000-00000000000b'::uuid,'b','Test B',true,false,false),
      ('b0000000-0000-4000-8000-00000000000e'::uuid,'n','Test N',false,false,false),
      ('b0000000-0000-4000-8000-00000000000f'::uuid,'k','Test K',true,true,false),
      ('b0000000-0000-4000-8000-000000000001'::uuid,'m','Test Admin',true,false,true),
      ('b0000000-0000-4000-8000-00000000000c'::uuid,'c','Test C',false,false,false),
      ('b0000000-0000-4000-8000-00000000000d'::uuid,'d','Test D',false,false,false)
    ) as t(id,tag,nm,appr,blk,adm)
  loop
    insert into auth.users (instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,
                            created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change,email_change_token_current,reauthentication_token,phone_change,phone_change_token)
    values ('00000000-0000-0000-0000-000000000000',r.id,'authenticated','authenticated','boqt-'||r.tag||'@example.com',
            extensions.crypt('Boq-test-pass-2026', extensions.gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}', jsonb_build_object('name',r.nm), now(), now(),'','','','','','','','');
    insert into auth.identities (id,user_id,provider_id,identity_data,provider,last_sign_in_at,created_at,updated_at)
    values (gen_random_uuid(), r.id, r.id::text, jsonb_build_object('sub',r.id::text,'email','boqt-'||r.tag||'@example.com','email_verified',true),'email',now(),now(),now());
    update public.profiles set approved=r.appr, blocked=r.blk, is_admin=r.adm where id=r.id;
  end loop;
  -- a document K owned before being blocked, and one N wrote... (N never could; none)
  insert into public.documents(owner,path,data) values ('b0000000-0000-4000-8000-00000000000f','u/b0000000-0000-4000-8000-00000000000f','{"name":"K before block"}');
end $$;
select p.id, p.name, p.approved, p.blocked, p.is_admin from public.profiles p where p.id::text like 'b0000000-%' order by p.id;
