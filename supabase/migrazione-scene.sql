-- ============================================================
-- ETEREA VTT — scene celate ai giocatori
--
-- La scena 1 è sempre visibile. Le altre restano nascoste finché
-- il narratore di quella partita non le scopre.
--
-- Da eseguire nel SQL Editor di Supabase. Rieseguirlo non fa danni.
-- ============================================================

alter table public.games
  add column if not exists scene_pubbliche jsonb not null default '{"1": true}'::jsonb;

-- Le partite già esistenti partono con la sola scena 1 visibile.
update public.games
   set scene_pubbliche = '{"1": true}'::jsonb
 where scene_pubbliche is null or scene_pubbliche = '{}'::jsonb;
