-- ============================================================
-- ETEREA VTT — ordine di turno condiviso
--
-- Il valore di iniziativa vive sul segnalino, così l'ordine del
-- turno lo vedono anche i giocatori, aggiornato in tempo reale.
--
-- Da eseguire nel SQL Editor di Supabase. Rieseguirlo non fa danni.
-- ============================================================

alter table public.tokens add column if not exists iniziativa integer;
