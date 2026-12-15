-- VinylHub — mitme pildi tugi albumitele + "Kogumikud" kohandatud sektsioonid.
-- Jooksuta see tervikuna Supabase SQL Editoris.

-- 1) Albumile mitu pilti (järjestatud massiiv). "kaas" jääb esimeseks pildiks,
--    kõik olemasolevad kirjed täidetakse automaatselt selle põhjal.
alter table albumid add column if not exists pildid jsonb not null default '[]';

update albumid set pildid = to_jsonb(array[kaas])
where kaas is not null and pildid = '[]';

-- 2) Kogumikud: admin saab luua oma pealkirja ja sildiga albumikogumikke
--    (nt "Uued", "Populaarsed", sooduspakkumised jne), mis kuvatakse
--    Kollektsiooni lehel pärast Vinüüliarhiivi.
create table if not exists kogumikud (
  id bigint generated always as identity primary key,
  pealkiri text not null,
  silt text,
  jrk integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists kogumikud_albumid (
  kogumiku_id bigint not null references kogumikud(id) on delete cascade,
  album_id bigint not null references albumid(id) on delete cascade,
  jrk integer not null default 0,
  primary key (kogumiku_id, album_id)
);

alter table kogumikud enable row level security;
alter table kogumikud_albumid enable row level security;

drop policy if exists "avalik lugemine" on kogumikud;
create policy "avalik lugemine" on kogumikud
  for select using (true);
drop policy if exists "admin muudab kogumikke" on kogumikud;
create policy "admin muudab kogumikke" on kogumikud
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "avalik lugemine" on kogumikud_albumid;
create policy "avalik lugemine" on kogumikud_albumid
  for select using (true);
drop policy if exists "admin muudab kogumikke" on kogumikud_albumid;
create policy "admin muudab kogumikke" on kogumikud_albumid
  for all using (public.is_admin()) with check (public.is_admin());
