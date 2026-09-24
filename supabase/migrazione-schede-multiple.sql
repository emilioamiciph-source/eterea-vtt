-- ============================================================
-- ETEREA VTT — più schede per partita, una sola in uso
--
-- Prima ogni giocatore aveva una sola scheda per partita. Ora può
-- tenerne quante vuole e sceglierne una da portare al tavolo.
--
-- Da eseguire nel SQL Editor di Supabase. Rieseguirlo non fa danni.
-- ============================================================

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
