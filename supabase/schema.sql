-- ============================================================
-- ETEREA VTT ONLINE — Schema database (Supabase / Postgres)
-- Esegui questo file nel SQL Editor del tuo progetto Supabase.
-- Comprende: tabelle, permessi (Row Level Security) e real-time.
-- ============================================================

-- ---------- PROFILI (specchio di auth.users) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  email text,
  display_name text,
  created_at timestamptz default now()
);

-- Crea automaticamente un profilo alla registrazione
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- ---------- PARTITE ----------
create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  gm_id uuid not null references auth.users on delete cascade,
  map_url text,
  grid_size int not null default 48,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---------- MEMBRI DELLA PARTITA (ruoli) ----------
create table if not exists public.game_members (
  game_id uuid references public.games on delete cascade,
  user_id uuid references auth.users on delete cascade,
  role text not null default 'player',   -- 'gm' | 'player'
  joined_at timestamptz default now(),
  primary key (game_id, user_id)
);

-- ---------- TOKEN (segnalini sulla mappa) ----------
create table if not exists public.tokens (
  id uuid primary key default gen_random_uuid(),
  game_id uuid references public.games on delete cascade,
  kind text not null default 'pg',        -- 'pg' | 'png'
  label text,
  x double precision not null default 100,
  y double precision not null default 100,
  owner_id uuid references auth.users,     -- token associato a un giocatore (opzionale)
  created_at timestamptz default now()
);

-- ---------- Funzioni di supporto per i permessi ----------
create or replace function public.is_member(g uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists(select 1 from public.game_members m where m.game_id = g and m.user_id = auth.uid());
$$;

create or replace function public.is_gm(g uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists(select 1 from public.games gm where gm.id = g and gm.gm_id = auth.uid());
$$;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================
alter table public.profiles      enable row level security;
alter table public.games         enable row level security;
alter table public.game_members  enable row level security;
alter table public.tokens        enable row level security;

-- PROFILI: ognuno legge i profili, aggiorna solo il proprio
drop policy if exists profiles_read on public.profiles;
create policy profiles_read on public.profiles for select using (true);
drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles for update using (id = auth.uid());

-- PARTITE: le vedono i membri; le crea l'utente come GM; le modifica/elimina il GM
drop policy if exists games_select on public.games;
create policy games_select on public.games for select using (public.is_member(id) or gm_id = auth.uid());
drop policy if exists games_insert on public.games;
create policy games_insert on public.games for insert with check (gm_id = auth.uid());
drop policy if exists games_update on public.games;
create policy games_update on public.games for update using (gm_id = auth.uid());
drop policy if exists games_delete on public.games;
create policy games_delete on public.games for delete using (gm_id = auth.uid());

-- MEMBRI: li vede chi è nella partita; ci si iscrive da soli (join tramite link/ID);
-- il GM può aggiungere/rimuovere; ognuno può togliersi
drop policy if exists members_select on public.game_members;
create policy members_select on public.game_members for select using (public.is_member(game_id) or public.is_gm(game_id));
drop policy if exists members_join on public.game_members;
create policy members_join on public.game_members for insert with check (user_id = auth.uid() or public.is_gm(game_id));
drop policy if exists members_delete on public.game_members;
create policy members_delete on public.game_members for delete using (user_id = auth.uid() or public.is_gm(game_id));

-- TOKEN: li vede chi è nella partita; il GM fa tutto; il giocatore muove i propri
drop policy if exists tokens_select on public.tokens;
create policy tokens_select on public.tokens for select using (public.is_member(game_id));
drop policy if exists tokens_insert on public.tokens;
create policy tokens_insert on public.tokens for insert with check (public.is_gm(game_id));
drop policy if exists tokens_delete on public.tokens;
create policy tokens_delete on public.tokens for delete using (public.is_gm(game_id));
-- Spostamento collaborativo: ogni membro può muovere i token (creazione/eliminazione solo GM)
drop policy if exists tokens_update on public.tokens;
create policy tokens_update on public.tokens for update using (public.is_member(game_id));

-- Quando si crea una partita, iscrivi automaticamente il GM come membro 'gm'
create or replace function public.handle_new_game()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.game_members (game_id, user_id, role) values (new.id, new.gm_id, 'gm')
  on conflict do nothing;
  return new;
end; $$;
drop trigger if exists on_game_created on public.games;
create trigger on_game_created after insert on public.games for each row execute function public.handle_new_game();

-- ============================================================
-- STORAGE — bucket pubblico per le mappe caricate
-- ============================================================
insert into storage.buckets (id, name, public) values ('maps', 'maps', true) on conflict (id) do nothing;

drop policy if exists "maps public read" on storage.objects;
create policy "maps public read" on storage.objects for select using (bucket_id = 'maps');
drop policy if exists "maps auth upload" on storage.objects;
create policy "maps auth upload" on storage.objects for insert to authenticated with check (bucket_id = 'maps');
drop policy if exists "maps auth update" on storage.objects;
create policy "maps auth update" on storage.objects for update to authenticated using (bucket_id = 'maps');

-- ============================================================
-- REAL-TIME — abilita la sincronizzazione live (idempotente)
-- ============================================================
do $$
begin
  begin alter publication supabase_realtime add table public.tokens;        exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.games;         exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.game_members;  exception when duplicate_object then null; end;
end $$;
