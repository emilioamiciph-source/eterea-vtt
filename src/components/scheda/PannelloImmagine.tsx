/* ============================================================
   L'immagine del personaggio, accanto alla scheda.
   Per i personaggi del manuale arriva già la loro illustrazione;
   chiunque può caricarne una propria al posto di quella.
   ============================================================ */
import { useRef, useState } from 'react';
import { useScheda, type Scheda } from '@/store/scheda';

/** Riduce l'immagine prima di conservarla: una scheda non deve pesare 8 MB. */
async function riduci(file: File, lato = 640): Promise<string> {
  const sorgente = await createImageBitmap(file);
  const scala = Math.min(1, lato / Math.max(sorgente.width, sorgente.height));
  const w = Math.round(sorgente.width * scala);
  const h = Math.round(sorgente.height * scala);
  const tela = document.createElement('canvas');
  tela.width = w; tela.height = h;
  tela.getContext('2d')!.drawImage(sorgente, 0, 0, w, h);
  sorgente.close?.();
  return tela.toDataURL('image/webp', 0.82);
}

export function PannelloImmagine({ scheda }: { scheda: Scheda }) {
  const cambiaImmagine = useScheda((s) => s.cambiaImmagine);
  const scelta = useRef<HTMLInputElement>(null);
  const [errore, setErrore] = useState<string | null>(null);

  async function carica(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setErrore(null);
    try {
      cambiaImmagine(scheda.id, await riduci(f));
    } catch {
      setErrore('Non riesco a leggere questa immagine.');
    }
  }

  return (
    <aside className="sc-img">
      <h3 className="sc-img__tit">Immagine del personaggio</h3>

      <div className="sc-img__cornice">
        {scheda.immagine
          ? <img src={scheda.immagine} alt={scheda.nome} />
          : <span className="sc-img__vuota">Nessuna immagine</span>}
      </div>

      {scheda.origine && (
        <p className="sc-img__nota">Illustrazione di <b>{scheda.origine}</b>, dal manuale.</p>
      )}

      <div className="sc-img__azioni">
        <button className="btn btn--action btn--sm" onClick={() => scelta.current?.click()}>
          {scheda.immagine ? 'Cambia' : 'Carica'}
        </button>
        {scheda.immagine && (
          <button className="btn btn--ghost btn--sm" onClick={() => cambiaImmagine(scheda.id, null)}>Togli</button>
        )}
        <input ref={scelta} type="file" accept="image/*" hidden onChange={carica} />
      </div>

      {errore && <p className="sc-img__errore">{errore}</p>}

      <p className="sc-img__nota">
        È l'immagine che compare sul segnalino quando entri in campo e accanto al tuo nome nel combattimento.
      </p>
    </aside>
  );
}
