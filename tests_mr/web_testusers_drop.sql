-- Remove the web edition's test accounts and everything they own (profiles and documents go by cascade).
-- Their uploaded files are removed by the tests through the Storage API; this lists any left over.
delete from auth.users where id::text like 'b0000000-0000-4000-8000-%' or (email like 'boqt-%' and email like '%example.com');
select (select count(*) from auth.users where (email like 'boqt-%' and email like '%example.com')) as users_left,
       (select count(*) from public.profiles where id::text like 'b0000000-%') as profiles_left,
       (select count(*) from public.documents where owner::text like 'b0000000-%') as documents_left,
       (select count(*) from storage.objects where bucket_id='uploads' and name like 'b0000000-%') as files_left;
