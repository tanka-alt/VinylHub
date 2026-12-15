-- Ingliskeelne versioon: valikulised tõlkeväljad andmebaasi tekstidele.
-- Kui väli on tühi, näitab ingliskeelne leht eestikeelset teksti.
-- Jooksutada Supabase'i SQL Editoris üks kord; korduv käivitamine on ohutu.
-- Õigused (RLS) kehtivad tabeli tasemel, nii et uued veerud on samamoodi
-- kõigile loetavad ja ainult adminile muudetavad.

alter table albumid
  add column if not exists kirjeldus_en  text,
  add column if not exists esile_info_en text;

alter table kogumikud
  add column if not exists pealkiri_en text,
  add column if not exists silt_en     text;
