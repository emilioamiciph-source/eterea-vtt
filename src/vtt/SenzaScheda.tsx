/* ============================================================
   Il giocatore è al tavolo ma non ha una scheda in uso per questa
   partita: qui la crea, o ci porta una che ha già.

   Senza questo passaggio si finiva in un vicolo cieco: la scheda
   creata dalla sezione «Gestisci le tue schede» nasce fra le
   personali, e la partita non la trovava.
   ============================================================ */
import { useState } from 'react';
import { PREGEN } from '@/data/pregen';
import { ritrattoPg } from '@/data/art';
import { schedaDaPregenerato } from '@/data/scheda-scrittura';
import { useScheda, PERSONALE } from '@/store/scheda';

export function SenzaScheda({ partita }: { partita: string }) {
  const { crea, sposta, attiva, apri } = useScheda();
  const schede = useScheda((s) => s.schede);
  const [daManuale, setDaManuale] = useState(false);

  const altrove = Object.values(schede).filter((s) => s.partita !== partita);

  function usaQui(id: string) {
    sposta(id, partita);
    attiva(partita, id);
  }

  return (
    <div className="senza">
      <p className="senza__testo">
        Non hai ancora una scheda in uso in questa partita.
      </p>

      <div className="senza__azioni">
        <button
          className="btn btn--primary btn--sm"
          onClick={() => { const s = crea(partita, { nome: 'Il mio personaggio' }); attiva(partita, s.id); apri(s.id); }}
        >+ Crea la scheda per questa partita</button>
        <button className="btn btn--action btn--sm" onClick={() => setDaManuale((v) => !v)}>
          Parti da un personaggio del manuale
        </button>
      </div>

      {daManuale && (
        <div className="senza__pregen">
          {PREGEN.map((p) => (
            <button key={p.nome} className="senza__voce" onClick={() => {
              const { valori, immagine } = schedaDaPregenerato(p);
              const s = crea(partita, { nome: p.nome, valori, immagine, origine: p.nome });
              attiva(partita, s.id);
              apri(s.id);
            }}>
              {ritrattoPg(p.nome) ? <img src={ritrattoPg(p.nome)} alt="" /> : <span className="senza__vuoto" />}
              <span>{p.nome}<small>{p.classe}</small></span>
            </button>
          ))}
        </div>
      )}

      {altrove.length > 0 && (
        <div className="senza__altre">
          <span className="senza__lbl">Oppure porta qui una scheda che hai già</span>
          {altrove.map((s) => (
            <button key={s.id} className="senza__altra" onClick={() => usaQui(s.id)}>
              {s.immagine ? <img src={s.immagine} alt="" /> : <span className="senza__vuoto" />}
              <span>{s.nome}<small>{s.partita === PERSONALE ? 'personale' : 'da un\'altra partita'}</small></span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
