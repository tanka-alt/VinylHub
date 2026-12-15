-- VinylHub — albumite tabel + avalikud pöördumisõigused + pildihoidla.
-- Jooksuta see tervikuna Supabase dashboardis: SQL Editor -> New query -> Run.

create table if not exists albumid (
  id bigint generated always as identity primary key,
  artist text not null,
  album text not null,
  aasta integer,
  firma text,
  hind numeric(10,2) not null,
  klubihind numeric(10,2),
  soodushind numeric(10,2),
  laoseis integer,
  eri text[] not null default '{uus}',
  kirjeldus text,
  zanrid jsonb not null default '[]',
  lood jsonb not null default '[]',
  kaas text,
  vinuul_pilt text,
  nadala_kuupaev timestamptz,
  soovituse_kuupaev timestamptz,
  esile_info text,
  ostukorvi_arv integer not null default 0,
  created_at timestamptz not null default now()
);

alter table albumid add column if not exists nadala_kuupaev timestamptz;
alter table albumid add column if not exists soovituse_kuupaev timestamptz;
alter table albumid add column if not exists esile_info text;
alter table albumid add column if not exists ostukorvi_arv integer not null default 0;

alter table albumid enable row level security;

-- Kõik saavad tooteid näha (avalik pood).
create policy "avalik lugemine" on albumid
  for select using (true);

-- Kirjutusõigused on hetkel avatud kõigile, kuna admini sisselogimist veel
-- ei ole. Kitsenda need policy'd (nt "authenticated" rolli ja admin-lipuga
-- kasutajate peale), kui kasutajakontode/autentimise sektsioon valmib.
create policy "avalik lisamine" on albumid
  for insert with check (true);
create policy "avalik muutmine" on albumid
  for update using (true) with check (true);
create policy "avalik kustutamine" on albumid
  for delete using (true);

-- Pildihoidla albumite kaanepiltide jaoks.
insert into storage.buckets (id, name, public)
values ('albumipildid', 'albumipildid', true)
on conflict (id) do nothing;

create policy "avalik piltide lugemine" on storage.objects
  for select using (bucket_id = 'albumipildid');
create policy "avalik piltide lisamine" on storage.objects
  for insert with check (bucket_id = 'albumipildid');
create policy "avalik piltide kustutamine" on storage.objects
  for delete using (bucket_id = 'albumipildid');

-- Atomaarne loendur ostukorvi lisamiste jaoks (väldib kiirete järjestikuste
-- klõpsude korral "kadunud" uuendusi, mis tekiksid loe-muuda-kirjuta puhul).
create or replace function increment_ostukorvi_arv(rida_id bigint)
returns albumid
language sql
as $$
  update albumid set ostukorvi_arv = ostukorvi_arv + 1 where id = rida_id returning *;
$$;
