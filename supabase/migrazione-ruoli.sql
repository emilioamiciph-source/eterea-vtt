-- ============================================================
-- ETEREA VTT — tavolo del narratore e dei giocatori
--
-- · i segnalini ricordano quale scheda rappresentano, la miniatura
--   e la Vitalità corrente;
-- · ogni giocatore può scegliere un'immagine per il proprio profilo.
--
-- Da eseguire nel SQL Editor di Supabase. Rieseguirlo non fa danni.
-- ============================================================

-- immagine del profilo scelta dal giocatore
alter table public.profiles add column if not exists avatar_url text;

-- il segnalino sa chi rappresenta
alter table public.tokens add column if not exists nome         text;
alter table public.tokens add column if not exists ref          text;   -- id creatura, oppure "utente:<id>"
alter table public.tokens add column if not exists img          text;   -- miniatura
alter table public.tokens add column if not exists vitalita     integer;
alter table public.tokens add column if not exists vitalita_max integer;

-- il bucket delle immagini di profilo (pubblico in lettura)
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "avatar leggibile" on storage.objects;
create policy "avatar leggibile" on storage.objects
  for select using (bucket_id = 'avatars');

drop policy if exists "avatar caricabile dal proprietario" on storage.objects;
create policy "avatar caricabile dal proprietario" on storage.objects
  for insert with check (bucket_id = 'avatars' and auth.uid() is not null);

drop policy if exists "avatar aggiornabile dal proprietario" on storage.objects;
create policy "avatar aggiornabile dal proprietario" on storage.objects
  for update using (bucket_id = 'avatars' and auth.uid() is not null);
