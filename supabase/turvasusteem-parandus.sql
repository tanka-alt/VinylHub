-- Parandab "infinite recursion detected in policy for relation profiles" vea.
-- Jooksuta see tervikuna Supabase SQL Editoris.

-- Turvaline abifunktsioon: security definer, seega ei käivita profiles'i
-- enda RLS policy'sid uuesti (väldib rekursiooni).
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

-- profiles: asenda iseennast kontrollivad policy'd is_admin() kasutamisega.
drop policy if exists "admin näeb kõiki profiile" on profiles;
create policy "admin näeb kõiki profiile" on profiles
  for select using (public.is_admin());

drop policy if exists "admin saab profiile muuta" on profiles;
create policy "admin saab profiile muuta" on profiles
  for update using (public.is_admin()) with check (public.is_admin());

-- albumid: sama asendus.
drop policy if exists "admin lisab albumeid" on albumid;
create policy "admin lisab albumeid" on albumid
  for insert with check (public.is_admin());

drop policy if exists "admin muudab albumeid" on albumid;
create policy "admin muudab albumeid" on albumid
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin kustutab albumeid" on albumid;
create policy "admin kustutab albumeid" on albumid
  for delete using (public.is_admin());

-- storage.objects: sama asendus.
drop policy if exists "admin lisab pilte" on storage.objects;
create policy "admin lisab pilte" on storage.objects
  for insert with check (bucket_id = 'albumipildid' and public.is_admin());

drop policy if exists "admin kustutab pilte" on storage.objects;
create policy "admin kustutab pilte" on storage.objects
  for delete using (bucket_id = 'albumipildid' and public.is_admin());
