-- VinylHub — VHK (Vinüüliklubi) liikmestaatus.
-- Jooksuta see tervikuna Supabase SQL Editoris.

-- Kas kasutaja on Vinüüliklubi liige — ainult liikmetele rakendub ostukorvis
-- klubihind (varem oli klubihind ainult infopilt, mida rakendus ei kasutanud).
alter table profiles add column if not exists is_klubi_liige boolean not null default false;

-- Olemasolev "admin saab profiile muuta" policy (turvasusteem.sql) lubab
-- adminil juba kõiki profiili välju muuta, seega uut RLS policy't pole
-- selle jaoks vaja.

-- Sinu enda konto on juba turvasusteem.sql-is adminiks määratud — märgi
-- sama konto ka automaatselt Vinüüliklubi liikmeks.
update public.profiles set is_klubi_liige = true
where email = 'SINU-ADMINI-EPOST@example.com';
