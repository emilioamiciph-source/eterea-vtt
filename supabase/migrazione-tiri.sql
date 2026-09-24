-- ============================================================
-- ETEREA VTT — registro dei tiri di dado condiviso
--
-- Ogni lancio, del narratore o di un giocatore, finisce qui e
-- compare a tutti i partecipanti in tempo reale.
--
-- Da eseguire nel SQL Editor di Supabase. Rieseguirlo non fa danni.
-- ============================================================

create table if not exists public.tiri (
  id      uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.games(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  nome    text,                        -- chi ha tirato, come lo si vede al tavolo
  ruolo   text,                        -- 'gm' | 'player'
  dadi    integer not null,
  facce   jsonb not null default '[]'::jsonb,   -- [true,false,...] true = logo
  loghi   integer not null,
  nota    text,                        -- a che cosa serviva il tiro
  creato  timestamptz not null default now()
);

create index if not exists tiri_per_partita on public.tiri (game_id, creato desc);

alter table public.tiri enable row level security;

-- Li vede chi partecipa alla partita.
drop policy if exists tiri_select on public.tiri;
create policy tiri_select on public.tiri
  for select using (public.is_member(game_id));

-- Ognuno registra i propri.
drop policy if exists tiri_insert on public.tiri;
create policy tiri_insert on public.tiri
  for insert with check (public.is_member(game_id) and user_id = auth.uid());

-- Il narratore può ripulire il registro della sua partita.
drop policy if exists tiri_delete on public.tiri;
create policy tiri_delete on public.tiri
  for delete using (public.is_gm(game_id));

-- In tempo reale, così il tiro compare subito a tutti.
do $$
begin
  alter publication supabase_realtime add table public.tiri;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
