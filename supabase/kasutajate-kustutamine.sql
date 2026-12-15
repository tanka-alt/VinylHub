-- Lisab admin-paneeli "Kustuta" nupule vajaliku õiguse: adminid tohivad
-- profiles tabelist ridu kustutada (varem oli ainult select/update lubatud,
-- nii et kustutamine oleks RLS tõttu vaikimisi keelatud).
-- Jooksuta see tervikuna Supabase SQL Editoris.

drop policy if exists "admin kustutab profiile" on profiles;
create policy "admin kustutab profiile" on profiles
  for delete using (public.is_admin());
