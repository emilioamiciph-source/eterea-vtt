-- ============================================================
-- ETEREA VTT — Migrazione: fino a 3 PAGINE (scene) di mappa
-- Esegui nel SQL Editor di Supabase. È sicura da rieseguire.
-- ============================================================

-- Ogni token appartiene a una pagina (1, 2 o 3)
alter table public.tokens add column if not exists page int not null default 1;

-- Ogni partita ha fino a 3 mappe: {"1": "url", "2": "url", "3": "url"}
alter table public.games add column if not exists maps jsonb not null default '{}'::jsonb;

-- Porta l'eventuale mappa già caricata dentro la pagina 1
update public.games
set maps = jsonb_build_object('1', map_url)
where map_url is not null and (maps is null or maps = '{}'::jsonb);
