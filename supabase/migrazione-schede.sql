-- ============================================================
-- ETEREA VTT — le schede dei personaggi sul server
--
-- Ogni giocatore ha una scheda per partita (più una "personale").
-- La scheda lo segue su qualunque dispositivo; il narratore può
-- leggere quelle della propria partita per usarle in combattimento.
--
-- Da eseguire una sola volta nel SQL Editor di Supabase.
-- Rieseguirlo non fa danni.
-- ============================================================

create table if not exists public.schede (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  game_id    uuid references public.games(id) on delete cascade,
  nome       text,
  valori     jsonb not null default '{}'::jsonb,
  aggiornata timestamptz not null default now(),
  creata     timestamptz not null default now()
);

-- una sola scheda per giocatore e partita (e una sola personale)
create unique index if not exists schede_una_per_partita
  on public.schede (user_id, game_id) where game_id is not null;
create unique index if not exists schede_una_personale
  on public.schede (user_id) where game_id is null;

create index if not exists schede_per_partita on public.schede (game_id);

alter table public.schede enable row level security;

-- Lettura: la propria scheda sempre; il narratore vede quelle della sua partita.
drop policy if exists "schede leggibili" on public.schede;
create policy "schede leggibili" on public.schede
  for select using (
    user_id = auth.uid()
    or (game_id is not null and public.is_gm(game_id))
  );

-- Scrittura: solo il proprietario della scheda.
drop policy if exists "schede scrivibili dal proprietario" on public.schede;
create policy "schede scrivibili dal proprietario" on public.schede
  for insert with check (user_id = auth.uid());

drop policy if exists "schede modificabili dal proprietario" on public.schede;
create policy "schede modificabili dal proprietario" on public.schede
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "schede cancellabili dal proprietario" on public.schede;
create policy "schede cancellabili dal proprietario" on public.schede
  for delete using (user_id = auth.uid());

-- Aggiornamenti in tempo reale (il narratore vede cambiare le schede).
do $$
begin
  alter publication supabase_realtime add table public.schede;
exception
  when duplicate_object then null;   -- già aggiunta: va bene così
  when undefined_object then null;   -- pubblicazione assente: si ignora
end $$;
