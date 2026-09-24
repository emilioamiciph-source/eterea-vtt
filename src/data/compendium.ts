/* ============================================================
   ETEREA · Contenuto del Compendio (regole navigabili)
   Sintesi meccanica fedele al Quickstarter, pensata per il tavolo.
   ============================================================ */

export type Block =
  | { t: 'p'; text: string }
  | { t: 'ul'; items: string[] }
  | { t: 'formula'; text: string }
  | { t: 'callout'; title: string; text: string };

export interface RuleSection {
  id: string;
  titolo: string;
  blocchi: Block[];
}

export const RULES: RuleSection[] = [
  {
    id: 'dadi',
    titolo: 'I dadi',
    blocchi: [
      { t: 'p', text: 'In Eterea si usano due tipi di dado a sei facce.' },
      { t: 'ul', items: [
        'Dado-logo (d): tre facce col logo di Eterea e tre vuote. Con un d6 normale, 4-5-6 = logo, 1-2-3 = vuota. “3d” = 3 dadi-logo; si contano i loghi.',
        'd6 numerato: tradizionale, i risultati si sommano (es. “3d6”). Usato per i danni.',
      ] },
    ],
  },
  {
    id: 'prove',
    titolo: 'Livello Totale e le prove',
    blocchi: [
      { t: 'formula', text: 'Livello Totale = Caratteristica + Pacchetto di Studio pertinente' },
      { t: 'p', text: 'Il giocatore lancia un numero di dadi-logo pari al Livello Totale. Se i loghi sono superiori al Grado di Difficoltà (GdD), la prova riesce; se sono uguali o inferiori, fallisce.' },
      { t: 'p', text: 'Nelle prove a confronto (sempre in combattimento) entrambi i contendenti tirano il proprio Livello Totale: vince chi ottiene più loghi (pareggio = fallimento per chi tenta).' },
      { t: 'callout', title: 'Modificatori', text: 'Vantaggio/Svantaggio da −3 a +3 (±1 dado). 1 Punto Energia = +1 dado (dichiarato prima del tiro). Ogni alleato che aiuta = +1 dado. Ogni Pacchetto Secondario applicabile = +1 dado (solo PG).' },
    ],
  },
  {
    id: 'gdd',
    titolo: 'Grado di Difficoltà',
    blocchi: [
      { t: 'ul', items: [
        'Facile: 0–1', 'Medio: 2', 'Difficile: 3', 'Molto difficile: 4', 'Proibitivo: 5', 'Impossibile: 6+',
      ] },
    ],
  },
  {
    id: 'gds',
    titolo: 'Grado di Successo e Fallimento',
    blocchi: [
      { t: 'formula', text: 'GdS = loghi − GdD (loghi oltre quelli necessari) · GdF = loghi mancanti' },
      { t: 'ul', items: [
        'Successo Straordinario: +3 o più, l’azione riesce, spesso con un vantaggio.',
        'Successo Pieno: +2, riesce senza complicazioni.',
        'Successo Lieve: +1, riesce ma con un imprevisto o parzialmente.',
        'Fallimento Lieve: −1 o 0, non riesce ma la situazione non è compromessa; ritentabile.',
        'Fallimento Pieno: −2, non riesce e non è ritentabile nelle stesse condizioni.',
        'Fallimento Straordinario: −3 o meno, fallimento drammatico, spesso con uno svantaggio.',
      ] },
    ],
  },
  {
    id: 'energia',
    titolo: 'Punti Energia',
    blocchi: [
      { t: 'p', text: 'Si spendono per dadi extra, attivare Capacità e Manovre. La spesa va dichiarata prima del tiro. 1 PE = +1 dado (nessun limite nelle prove brevi; nelle prolungate max PE = punteggio della Caratteristica usata).' },
      { t: 'p', text: 'Recupero: +1 PE per ora di riposo completo; extra a discrezione del Narratore (cibo, riposo, ambienti piacevoli). A 0 PE non si attivano manovre/capacità né si ottengono dadi extra.' },
      { t: 'callout', title: 'Stanchezza', text: 'A 0 PE, alla prima prova fisica: se fallisce diventa Stanco (−2 a tutte le prove finché non recupera ≥1 PE); con Fallimento Straordinario perde i sensi.' },
    ],
  },
  {
    id: 'vitalita',
    titolo: 'Vitalità, cure e sanguinamento',
    blocchi: [
      { t: 'p', text: 'La Vitalità rappresenta il danno sopportabile. A 0 il personaggio (PG o PnG) muore. Valore massimo assoluto: 15.' },
      { t: 'p', text: 'Cura: Manualità + Pronto Soccorso/Medicina a GdD 3 → +1 Vitalità per GdS (max 3). Una cura al giorno per metodo. Recupero naturale: +1 Vitalità/giorno con riposo ≥6h.' },
      { t: 'p', text: 'Sanguinamento: −1 Vitalità/round finché non si stabilizza con una prova di cura dedicata. Un soggetto sanguinante non recupera Vitalità finché non è stabilizzato (salvo magia).' },
    ],
  },
  {
    id: 'tempo',
    titolo: 'Il tempo: Scene, Round, Azioni',
    blocchi: [
      { t: 'ul', items: [
        'Scena: unità di narrazione (combattimento, dialogo, esplorazione, definizione strategica, reperimento informazioni).',
        'Round: ~10 secondi, usato in combattimento e nelle scene critiche.',
        'Azioni: 2 per round; spendendo PE/Sfida se ne ottengono altre, mai oltre il valore di Velocità.',
        'Movimento Base: metri/round, gratuito, non consuma azioni, suddivisibile; superarlo richiede una prova.',
      ] },
    ],
  },
  {
    id: 'combattimento',
    titolo: 'Combattimento',
    blocchi: [
      { t: 'p', text: 'La Scena inizia con un attacco a sorpresa o col tiro di iniziativa e termina quando una fazione soccombe, si arrende o fugge.' },
      { t: 'formula', text: 'Iniziativa = 1d6 + (Reattività + Velocità), ordine decrescente' },
      { t: 'p', text: 'Pareggio: agisce prima chi ha Velocità più alta, poi Reattività, poi si ritira 1d6. Si può spendere PE/Sfida: +1 al tiro per punto.' },
      { t: 'ul', items: [
        'Attacco in mischia: Reattività + Pacchetto Militare dell’arma.',
        'Attacco a distanza: Percezione + Pacchetto Militare dell’arma.',
        'Parata: Reattività + Pacchetto dell’arma. Schivata: Reattività + Corsa e Agilità.',
        'Parata/Schivata sono obbligatorie se hai azioni disponibili.',
      ] },
      { t: 'formula', text: 'Danno = (1d6 × GdS, max 3d6) + B.D. arma − Valore Armatura della parte colpita' },
      { t: 'p', text: 'La parte colpita di default è il busto (salvo Colpo Mirato). Sottrai il risultato dalla Vitalità.' },
      { t: 'callout', title: 'Critico', text: 'Successo Straordinario in attacco con loghi ≥ valore Critico dell’arma: il danno non è più limitato a 3d6 e sblocca effetti gravi (Sanguinamento, elusione armatura, perdita conoscenza, ecc.).' },
      { t: 'callout', title: 'Azioni extra', text: 'Oltre le 2 gratuite, fino al valore di Velocità: costo PE cumulativo (1, 2, 3…) e −1 al tiro per ogni PE speso per quell’azione. Combattere con due armi dà +1 azione extra (malus −1) fuori dal limite di Velocità.' },
    ],
  },
  {
    id: 'sfida',
    titolo: 'Punti Sfida (Narratore)',
    blocchi: [
      { t: 'p', text: 'I PnG non hanno Punti Energia: il Narratore usa i Punti Sfida, legati alla singola Scena.' },
      { t: 'ul', items: [
        'Scena PnG-vs-PG: 2 Punti Sfida per ogni giocatore presente.',
        'Funzionano come PE: dadi extra, azioni extra, Capacità, Manovre, distribuibili tra i PnG.',
        'Quando il Narratore spende 1 Punto Sfida su un PnG, ogni PG che interagisce con quel PnG guadagna +1 Punto Esperienza.',
        'I Punti Sfida non spesi a fine Scena vengono persi.',
      ] },
    ],
  },
];
