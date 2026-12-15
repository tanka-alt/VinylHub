-- VinylHub — kasutajaprofiilid + admin-õigused.
-- Jooksuta see tervikuna Supabase SQL Editoris pärast seda, kui oled ise
-- #sisse lehe kaudu kontoga sisse loginud (SINU-ADMINI-EPOST@example.com).

-- 1) Profiilide tabel: iga auth.users kasutaja kohta üks rida, is_admin
--    määrab, kas kasutaja tohib admin-paneeli kasutada ja albumeid muuta.
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

alter table profiles enable row level security;

-- Turvaline abifunktsioon admin-kontrolliks: security definer, seega ei
-- käivita profiles'i enda RLS policy'sid uuesti (väldib lõputut rekursiooni,
-- mis tekiks, kui policy kontrolliks ennast otse profiles tabelist).
create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;

drop policy if exists "kasutaja näeb oma profiili" on profiles;
create policy "kasutaja näeb oma profiili" on profiles
  for select using (auth.uid() = id);

drop policy if exists "admin näeb kõiki profiile" on profiles;
create policy "admin näeb kõiki profiile" on profiles
  for select using (public.is_admin());

drop policy if exists "admin saab profiile muuta" on profiles;
create policy "admin saab profiile muuta" on profiles
  for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin kustutab profiile" on profiles;
create policy "admin kustutab profiile" on profiles
  for delete using (public.is_admin());

-- 2) Iga uue auth.users kirje jaoks luuakse automaatselt profiles rida.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email) values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 3) Taga järelkasvu jaoks: loo profiilirida ka juba olemasolevatele
--    kasutajatele (kellele trigger ei rakendunud, sest nad liitusid varem).
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;

-- 4) Määra sinu enda konto esimeseks adminiks.
update public.profiles set is_admin = true
where email = 'SINU-ADMINI-EPOST@example.com';

-- 5) Kitsenda albumite kirjutusõigused ainult adminitele (varem olid avatud
--    kõigile, kuna sisselogimist veel polnud).
drop policy if exists "avalik lisamine" on albumid;
drop policy if exists "avalik muutmine" on albumid;
drop policy if exists "avalik kustutamine" on albumid;

create policy "admin lisab albumeid" on albumid
  for insert with check (public.is_admin());
create policy "admin muudab albumeid" on albumid
  for update using (public.is_admin()) with check (public.is_admin());
create policy "admin kustutab albumeid" on albumid
  for delete using (public.is_admin());

-- 6) Sama piirang albumipiltide hoidlale (lugemine jääb kõigile avatuks,
--    et poe kaanepildid ikka avalikult näha oleks).
drop policy if exists "avalik piltide lisamine" on storage.objects;
drop policy if exists "avalik piltide kustutamine" on storage.objects;

create policy "admin lisab pilte" on storage.objects
  for insert with check (bucket_id = 'albumipildid' and public.is_admin());
create policy "admin kustutab pilte" on storage.objects
  for delete using (bucket_id = 'albumipildid' and public.is_admin());
