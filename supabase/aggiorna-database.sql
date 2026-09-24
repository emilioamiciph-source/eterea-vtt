-- ============================================================
--  ETEREA VTT — AGGIORNAMENTO COMPLETO DEL DATABASE
--
--  Contiene, in ordine, tutte le migrazioni.
--  È SICURO eseguirlo più volte: le parti già presenti vengono
--  saltate senza errori.
--
--  COME SI USA
--   1. Apri  https://supabase.com/dashboard/project/jhwwibewdtczsxqikgbo/sql/new
--   2. Incolla QUESTO testo (tutto, dalla prima all'ultima riga)
--   3. Premi RUN
--
--  Al termine compare l'elenco di verifica: 13 righe.
-- ============================================================

-- ------------------------------------------------------------
--  SCENE DELLA MAPPA (fino a 3 pagine)
-- ------------------------------------------------------------

alter table public.tokens add column if not exists page int not null default 1;

-- Ogni partita ha fino a 3 mappe: {"1": "url", "2": "url", "3": "url"}
alter table public.games add column if not exists maps jsonb not null default '{}'::jsonb;

-- Porta l'eventuale mappa già caricata dentro la pagina 1
update public.games
set maps = jsonb_build_object('1', map_url)
where map_url is not null and (maps is null or maps = '{}'::jsonb);

-- ------------------------------------------------------------
--  SCHEDE DEI PERSONAGGI
-- ------------------------------------------------------------

create table if not exists public.schede (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  game_id    uuid references public.games(id) on delete cascade,
  nome       text,
  valori     jsonb not null default '{}'::jsonb,
  aggiornata timestamptz not null default now(),
  creata     timestamptz not null default now()
);

-- Qui c'erano due indici unici — «una sola scheda per giocatore e partita»
-- e «una sola personale» — nati con la prima versione delle schede. Da
-- quando una partita può raccoglierne più di una (con una sola in uso)
-- non valgono più, e più sotto venivano comunque cancellati. Ricrearli su
-- un database che ha già più schede per partita fa fallire tutto, quindi
-- non si ricreano affatto.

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

-- ------------------------------------------------------------
--  TAVOLO: SEGNALINI E IMMAGINI DI PROFILO
-- ------------------------------------------------------------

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

-- ------------------------------------------------------------
--  REGISTRO DEI TIRI DI DADO
-- ------------------------------------------------------------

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

-- ------------------------------------------------------------
--  PIÙ SCHEDE PER PARTITA, UNA SOLA IN USO
-- ------------------------------------------------------------

alter table public.schede add column if not exists attiva   boolean not null default true;
alter table public.schede add column if not exists immagine text;

-- I vincoli «una sola scheda per partita» non valgono più.
drop index if exists public.schede_una_per_partita;
drop index if exists public.schede_una_personale;

-- Ricerca rapida della scheda in uso.
create index if not exists schede_attive on public.schede (game_id, attiva);

-- Nota: quale scheda sia attiva lo decide l'app, che spegne le altre
-- prima di accenderne una. Non si usa un indice unico per non far
-- fallire il salvataggio durante il passaggio da una scheda all'altra.

-- ------------------------------------------------------------
--  SCENE CELATE AI GIOCATORI
-- ------------------------------------------------------------

alter table public.games
  add column if not exists scene_pubbliche jsonb not null default '{"1": true}'::jsonb;

-- Le partite già esistenti partono con la sola scena 1 visibile.
update public.games
   set scene_pubbliche = '{"1": true}'::jsonb
 where scene_pubbliche is null or scene_pubbliche = '{}'::jsonb;

-- ------------------------------------------------------------
--  ORDINE DI TURNO CONDIVISO
-- ------------------------------------------------------------

alter table public.tokens add column if not exists iniziativa integer;

-- ------------------------------------------------------------
--  DADI DA 6, NOME DELLA PROVA, GRIGLIA, MATITA E APPUNTI
--  (aggiunta di settembre: tutto quello che serve alle funzioni nuove)
-- ------------------------------------------------------------

-- il registro dei tiri distingue i dadi-logo dai normali dadi da 6
alter table public.tiri  add column if not exists tipo   text default 'logo';
alter table public.tiri  add column if not exists valori integer[];

-- la griglia che il narratore regola, i segni tracciati a matita
-- e i soli appunti che ha deciso di mostrare ai giocatori
alter table public.games add column if not exists griglia integer default 50;
alter table public.games add column if not exists disegni jsonb  default '[]'::jsonb;
alter table public.games add column if not exists appunti jsonb  default '[]'::jsonb;

-- quanto vale una casella e in che unità: una mappa di scontro si misura
-- in metri, una mappa di regione in chilometri. Il righello legge questo,
-- e lo legge uguale per il narratore e per i giocatori.
alter table public.games add column if not exists scala jsonb default '{"per": 1.5, "unita": "m"}'::jsonb;

-- ------------------------------------------------------------
--  MESSAGGI PRIVATI DEL NARRATORE
--  Vanno a una persona sola. Non è una cortesia dell'app: è il
--  database che consegna a ciascuno soltanto i propri.
-- ------------------------------------------------------------

create table if not exists public.messaggi (
  id           uuid primary key default gen_random_uuid(),
  game_id      uuid not null references public.games(id) on delete cascade,
  destinatario uuid not null references auth.users(id) on delete cascade,
  mittente     uuid not null references auth.users(id) on delete cascade,
  testo        text not null,
  letto        boolean not null default false,
  creato       timestamptz not null default now()
);

create index if not exists messaggi_per_destinatario
  on public.messaggi (game_id, destinatario, creato desc);

alter table public.messaggi enable row level security;

-- Lo legge il destinatario, e il narratore che l'ha scritto. Nessun altro.
drop policy if exists messaggi_select on public.messaggi;
create policy messaggi_select on public.messaggi
  for select using (destinatario = auth.uid() or mittente = auth.uid());

-- Scrive solo il narratore della partita, e solo a nome proprio.
drop policy if exists messaggi_insert on public.messaggi;
create policy messaggi_insert on public.messaggi
  for insert with check (public.is_gm(game_id) and mittente = auth.uid());

-- Il destinatario segna di averlo letto.
drop policy if exists messaggi_update on public.messaggi;
create policy messaggi_update on public.messaggi
  for update using (destinatario = auth.uid()) with check (destinatario = auth.uid());

-- Il narratore può ritirare i propri.
drop policy if exists messaggi_delete on public.messaggi;
create policy messaggi_delete on public.messaggi
  for delete using (mittente = auth.uid());

-- In tempo reale, così il messaggio arriva mentre si gioca.
do $$
begin
  alter publication supabase_realtime add table public.messaggi;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

-- ------------------------------------------------------------
--  VERIFICA FINALE
-- ------------------------------------------------------------
select 'tokens.' || column_name as presente
  from information_schema.columns
 where table_schema = 'public' and table_name = 'tokens'
   and column_name in ('page','nome','ref','vitalita','vitalita_max','iniziativa')
union all
select 'schede.' || column_name from information_schema.columns
 where table_schema = 'public' and table_name = 'schede' and column_name in ('attiva','immagine')
union all
select 'games.' || column_name from information_schema.columns
 where table_schema = 'public' and table_name = 'games'
   and column_name in ('maps','scene_pubbliche','griglia','disegni','appunti','scala')
union all
select 'tiri.' || column_name from information_schema.columns
 where table_schema = 'public' and table_name = 'tiri' and column_name in ('tipo','valori')
union all
select 'profiles.avatar_url' from information_schema.columns
 where table_schema = 'public' and table_name = 'profiles' and column_name = 'avatar_url'
union all
select 'tabella schede' from information_schema.tables
 where table_schema = 'public' and table_name = 'schede'
union all
select 'tabella tiri' from information_schema.tables
 where table_schema = 'public' and table_name = 'tiri'
union all
select 'tabella messaggi' from information_schema.tables
 where table_schema = 'public' and table_name = 'messaggi'
order by 1;
