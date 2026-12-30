-- Put the browser test's accounts back to the start (C and D not approved, no documents; app_config as made).
update public.profiles set approved=false, blocked=false where id in ('b0000000-0000-4000-8000-00000000000c','b0000000-0000-4000-8000-00000000000d');
delete from public.documents where owner in ('b0000000-0000-4000-8000-00000000000c','b0000000-0000-4000-8000-00000000000d','b0000000-0000-4000-8000-000000000001');
update public.app_config set maintenance=false, message='', open_signup=false where id=1;
select id, approved, blocked from public.profiles where id::text like 'b0000000-%' order by id;
