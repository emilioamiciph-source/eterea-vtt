/* ============================================================
   ETEREA · Appendice III: i profili dei PnG e delle creature.

   Trascrizione fedele delle pagine 78-86 del manuale. Ogni profilo
   segue l'ordine stampato: Vitalità, Iniziativa, Movimento Base,
   Valore Armatura, Habitat, Tesori, Esemplari, Caratteristiche,
   Livelli di Competenza, Attacchi, Capacità, Manovre, Parole Chiave.

   Le formule del manuale (Vitalità = Eterea + Vigore + taglia,
   Iniziativa = Reattività + Velocità) tornano su quasi tutti i
   profili. Dove il numero stampato non coincide vale comunque quello
   stampato: qui si trascrive il manuale, non lo si corregge. I casi
   sono segnalati nella nota del profilo.

   I golem non sono PnG: il manuale li stampa come simulacri astridei,
   con sigillo, struttura e nucleo al posto delle Caratteristiche.
   ============================================================ */
import type { Creatura } from './types';

export const SEED_CREATURES: Creatura[] = [
  /* ---------------------------------------------------- p. 78 */
  {
    id: 'seed-estren',
    nome: 'Estren',
    tipo: 'png',
    taglia: 'media',
    caratteristiche: {
      carisma: 3, coraggio: 2, eterea: 2, ingegno: 2, manualita: 2,
      percezione: 3, reattivita: 3, velocita: 3, vigore: 2, volonta: 2,
    },
    competenza: { alto: 4, medio: 1, basso: 0 },
    vitalita: 14, vitalitaMax: 14,
    iniziativaBonus: 6,
    movimentoBase: 9,
    valoreArmatura: 4,
    esemplari: '1',
    attacchi: [{ nome: 'Spada lunga', bd: 3, critico: 6 }],
    capacitaStirpe: ['Animale Madre', 'Ibrido'],
    capacitaSpeciali: ['Camaleonte'],
    manovre: ['Colpo Mirato'],
    paroleChiave: ['Agile', 'Astuta', 'Furtiva', 'Seduttrice'],
    note:
      'Protesi astridea: questo braccio protesico garantisce a Estren un bonus di +2 su tutte '
      + 'le prove di Manualità e di Vigore, quando utilizza la protesi stessa. Se usata come arma '
      + 'ha critico 6 e fornisce un Bonus al Danno pari a +2. Se la protesi impugna un\'arma, '
      + 'abbassa il critico di quell\'arma di un punto e aggiunge il proprio Bonus al Danno a '
      + 'quello dell\'arma utilizzata.',
    seed: true,
  },
  {
    id: 'seed-ibrido',
    nome: 'Ibrido',
    tipo: 'creatura',
    descrizione: 'La forma ibrida di Estren.',
    taglia: 'grande',
    caratteristiche: {
      carisma: 3, coraggio: 3, eterea: 2, ingegno: 2, manualita: 1,
      percezione: 4, reattivita: 4, velocita: 4, vigore: 3, volonta: 2,
    },
    competenza: { alto: 5, medio: 2, basso: 0 },
    vitalita: 20, vitalitaMax: 20,
    iniziativaBonus: 8,
    movimentoBase: 12,
    infravisione: 15,
    valoreArmatura: 1,
    bestialita: 4,
    esemplari: '1',
    attacchi: [
      { nome: 'Artigli', bd: 4, critico: 6 },
      { nome: 'Morso', bd: 4, critico: 5 },
    ],
    manovre: ['Afferrare', 'Azioni Multiple'],
    paroleChiave: ['Agile', 'Combattente', 'Forte', 'Furtivo', 'Guardingo', 'Predatore', 'Resistente', 'Veloce'],
    note:
      'Valore Armatura naturale. Rigenerazione: la forma ibrida rigenera 3 punti Vitalità al round. '
      + 'Presenza Terrificante: provoca terrore in tutte le creature che possono vederla o sentire '
      + 'il suo urlo (prova di Coraggio con GdD pari alla Bestialità).',
    seed: true,
  },

  /* ---------------------------------------------------- p. 79 */
  {
    id: 'seed-trub',
    nome: 'Trub',
    tipo: 'png',
    taglia: 'media',
    caratteristiche: {
      carisma: 3, coraggio: 1, eterea: 2, ingegno: 4, manualita: 3,
      percezione: 3, reattivita: 2, velocita: 3, vigore: 2, volonta: 4,
    },
    competenza: { alto: 4, medio: 2, basso: 0 },
    vitalita: 14, vitalitaMax: 14,
    iniziativaBonus: 5,
    movimentoBase: 6,
    valoreArmatura: 4,
    esemplari: '1',
    attacchi: [{ nome: 'Pugnale', bd: 1, critico: 6 }],
    capacitaStirpe: ['Oggetti Ash'],
    capacitaSpeciali: ['Colpo a Tradimento'],
    manovre: ['Colpo Mirato'],
    paroleChiave: ['Agile', 'Astuto', 'Carismatico', 'Furtivo', 'Intelligente', 'Resiliente'],
    note:
      'Stivali astridei del salto: mini propulsori che consentono di saltare più in alto, più '
      + 'lontano e più in basso del normale. Il portatore ottiene 3d extra base durante le prove '
      + 'di salto e il GdD diminuisce di 1. Funzionano soltanto se indossati entrambi.',
    seed: true,
  },
  {
    id: 'seed-mercenari-trub',
    nome: 'Mercenari di Trub',
    tipo: 'png',
    taglia: 'media',
    caratteristiche: {
      carisma: 1, coraggio: 2, eterea: 1, ingegno: 1, manualita: 3,
      percezione: 2, reattivita: 3, velocita: 2, vigore: 3, volonta: 3,
    },
    competenza: { alto: 4, medio: 2, basso: 0 },
    vitalita: 15, vitalitaMax: 15,
    iniziativaBonus: 6,
    movimentoBase: 9,
    valoreArmatura: 2,
    attacchi: [
      { nome: 'Spada corta', bd: 2, critico: 6 },
      { nome: 'Arco corto', bd: 2, critico: 6 },
    ],
    capacitaStirpe: [], capacitaSpeciali: [],
    manovre: ['Colpo Potente'],
    paroleChiave: ['Combattente', 'Cecchino', 'Rumoroso'],
    note:
      'Sul manuale Vitalità 15 e Iniziativa +6: le formule darebbero 14 e +5. Valgono i valori stampati.',
    seed: true,
  },
  {
    id: 'seed-guardie-adamas',
    nome: 'Guardie di Adamas',
    tipo: 'png',
    taglia: 'media',
    caratteristiche: {
      carisma: 2, coraggio: 4, eterea: 2, ingegno: 2, manualita: 2,
      percezione: 3, reattivita: 3, velocita: 3, vigore: 3, volonta: 3,
    },
    competenza: { alto: 4, medio: 2, basso: 0 },
    vitalita: 15, vitalitaMax: 15,
    iniziativaBonus: 6,
    movimentoBase: 9,
    valoreArmatura: 4,
    attacchi: [
      { nome: 'Spada lunga', bd: 3, critico: 6 },
      { nome: 'Arco corto', bd: 2, critico: 6 },
    ],
    capacitaStirpe: [],
    capacitaSpeciali: ['Camaleonte'],
    manovre: ['Colpo Mirato'],
    paroleChiave: ['Agile', 'Combattente', 'Forte'],
    seed: true,
  },

  /* ---------------------------------------------------- p. 80 */
  {
    id: 'seed-adamas',
    nome: 'Adamas',
    tipo: 'png',
    taglia: 'media',
    caratteristiche: {
      carisma: 2, coraggio: 2, eterea: 3, ingegno: 4, manualita: 4,
      percezione: 4, reattivita: 3, velocita: 3, vigore: 3, volonta: 3,
    },
    competenza: { alto: 4, medio: 2, basso: 0 },
    vitalita: 16, vitalitaMax: 16,
    iniziativaBonus: 6,
    movimentoBase: 9,
    valoreArmatura: 4,
    esemplari: '1',
    attacchi: [
      { nome: 'Pugnale', bd: 1, critico: 6 },
      { nome: 'Arco corto', bd: 2, critico: 6 },
    ],
    capacitaStirpe: [],
    capacitaSpeciali: ['Camaleonte', 'Riposo Vigile'],
    manovre: ['Colpo Mirato'],
    paroleChiave: [
      'Agile', 'Astuto', 'Carismatico', 'Cecchino', 'Combattente',
      'Furtivo', 'Intelligente', 'Negoziatore', 'Resiliente', 'Resistente',
    ],
    seed: true,
  },
  {
    id: 'seed-imgard',
    nome: 'Imgard',
    tipo: 'png',
    taglia: 'media',
    caratteristiche: {
      carisma: 3, coraggio: 3, eterea: 2, ingegno: 2, manualita: 2,
      percezione: 3, reattivita: 3, velocita: 2, vigore: 3, volonta: 3,
    },
    competenza: { alto: 5, medio: 3, basso: 0 },
    vitalita: 15, vitalitaMax: 15,
    iniziativaBonus: 5,
    movimentoBase: 9,
    valoreArmatura: 1,
    esemplari: '1',
    attacchi: [
      { nome: 'Pugnale', bd: 1, critico: 6 },
      { nome: 'Lotta', bd: 0, critico: 7 },
    ],
    capacitaStirpe: [], capacitaSpeciali: [],
    manovre: ['Colpo Potente'],
    paroleChiave: ['Combattente', 'Coraggioso', 'Forte', 'Guardingo'],
    seed: true,
  },
  {
    id: 'seed-fratelli-hower',
    nome: 'Fratelli Hower',
    tipo: 'png',
    taglia: 'media',
    caratteristiche: {
      carisma: 1, coraggio: 2, eterea: 1, ingegno: 1, manualita: 3,
      percezione: 2, reattivita: 2, velocita: 2, vigore: 4, volonta: 1,
    },
    competenza: { alto: 3, medio: 1, basso: 0 },
    vitalita: 15, vitalitaMax: 15,
    iniziativaBonus: 6,
    movimentoBase: 9,
    valoreArmatura: 0,
    attacchi: [{ nome: 'Lotta', bd: 0, critico: 7 }],
    capacitaStirpe: [], capacitaSpeciali: [], manovre: [],
    paroleChiave: ['Agile', 'Forte'],
    note: 'Sul manuale Iniziativa +6: la formula darebbe +4. Vale il valore stampato.',
    seed: true,
  },

  /* ---------------------------------------------------- p. 81 */
  {
    id: 'seed-handart',
    nome: 'Handart',
    tipo: 'png',
    taglia: 'media',
    caratteristiche: {
      carisma: 1, coraggio: 2, eterea: 2, ingegno: 3, manualita: 4,
      percezione: 3, reattivita: 3, velocita: 2, vigore: 4, volonta: 4,
    },
    competenza: { alto: 6, medio: 2, basso: 0 },
    vitalita: 16, vitalitaMax: 16,
    iniziativaBonus: 5,
    movimentoBase: 9,
    valoreArmatura: 3,
    esemplari: '1',
    attacchi: [{ nome: 'Pugnale', bd: 1, critico: 6 }],
    capacitaStirpe: [],
    capacitaSpeciali: ['Arma di Fortuna', 'Difesa Impenetrabile'],
    manovre: ['Colpo Potente', 'Stordire'],
    paroleChiave: ['Astuto', 'Combattente', 'Coraggioso', 'Guardingo', 'Negoziatore', 'Resistente'],
    note: 'Protesi: Handart ha una protesi astridea al piede sinistro che gli annulla tutti gli svantaggi della menomazione.',
    seed: true,
  },
  {
    /* Un solo profilo di brigante: i gruppi dell'avventura si distinguono
       soltanto per armamento, e tenerli separati per stanza svelerebbe
       come è fatta l'avventura a chiunque apra il profilo. Le varianti
       restano nella nota, per il narratore. */
    id: 'seed-brigante',
    nome: 'Brigante',
    tipo: 'png',
    taglia: 'media',
    caratteristiche: {
      carisma: 2, coraggio: 2, eterea: 2, ingegno: 1, manualita: 1,
      percezione: 2, reattivita: 3, velocita: 3, vigore: 3, volonta: 2,
    },
    competenza: { alto: 3, medio: 1, basso: 0 },
    vitalita: 15, vitalitaMax: 15,
    iniziativaBonus: 6,
    movimentoBase: 9,
    valoreArmatura: 2,
    esemplari: '2-4',
    attacchi: [
      { nome: 'Spada corta', bd: 2, critico: 6 },
      { nome: 'Scudo', bd: 0, critico: 7 },
    ],
    capacitaStirpe: [], capacitaSpeciali: [],
    manovre: ['Colpo Potente'],
    paroleChiave: ['Agile', 'Combattente'],
    note:
      'I briganti si incontrano in gruppi da 2 a 4. Il profilo qui sopra è quello armato di '
      + 'spada corta e scudo; il manuale ne riporta altre quattro varianti, uguali nella sostanza '
      + 'ma diverse per armamento e protezione:\n'
      + '• Balestrieri · Vitalità 13, Iniziativa +4, Valore Armatura 0, competenza 3/2/0; pugnale '
      + '(B.D. +1/Critico 6) e balestra (B.D. +3/Critico 6); Colpo Mirato; Cecchino, Guardingo.\n'
      + '• Tirapugni · Vitalità 15, Iniziativa +5, Valore Armatura 1, competenza 4/2/0; tirapugni '
      + '(B.D. +1/Critico 7); Colpo Potente; Agile, Forte.\n'
      + '• Asce · Vitalità 14, Iniziativa +5, Valore Armatura 5, competenza 4/2/0; ascia grande '
      + '(B.D. +5/Critico 5); Colpo Potente; Combattente.\n'
      + '• Spade lunghe · Vitalità 14, Iniziativa +5, Valore Armatura 4, competenza 5/2/0; spada '
      + 'lunga (B.D. +3/Critico 6); Carica; Agile, Combattente, Resistente.',
    seed: true,
  },
  /* ---------------------------------------------------- p. 83 */
  {
    id: 'seed-mangiaombra',
    nome: 'Mangiaombra',
    tipo: 'creatura',
    descrizione:
      'Bestie dall\'aspetto scarno e raggrinzito, dall\'aria viscosa, feroce e aggressiva. '
      + 'Alte quasi due metri e dall\'andatura quadrupede, un tempo erano uomini: abitanti delle '
      + 'fertili terre che oggi non sono altro che deserto. Con la Grande Catastrofe rimasero '
      + 'intrappolati tra le rovine di palazzi e città, dove lentamente si trasformarono in orribili '
      + 'creature dell\'ombra. L\'oscurità perpetua delle rovine ha portato a una regressione delle '
      + 'capacità visive, sostituite da un olfatto estremamente sviluppato e da un tatto '
      + 'ipersensibile, grazie ai quali riescono a percepire con precisione la presenza delle prede. '
      + 'Ossessionate dall\'odore della carne fresca, attaccano senza esitazione chiunque abbia la '
      + 'sventura di incrociarle.',
    taglia: 'media',
    caratteristiche: {
      carisma: 2, coraggio: 1, eterea: 1, ingegno: 2, manualita: 2,
      percezione: 3, reattivita: 3, velocita: 4, vigore: 1, volonta: 1,
    },
    competenza: { alto: 4, medio: 2, basso: 0 },
    vitalita: 12, vitalitaMax: 12,
    iniziativaBonus: 7,
    movimentoBase: 9,
    valoreArmatura: 0,
    habitat: 'Sottosuolo, luoghi bui',
    tesori: 'nessuno',
    esemplari: '2-3',
    attacchi: [{ nome: 'Artigli', bd: 2, critico: 7 }],
    capacitaStirpe: [], capacitaSpeciali: [],
    manovre: ['Azioni Multiple'],
    paroleChiave: ['Agile', 'Astuto', 'Furtivo', 'Guardingo', 'Scalatore', 'Veloce'],
    seed: true,
  },

  /* ---------------------------------------------------- p. 84 */
  {
    id: 'seed-vidrah',
    nome: 'Vidrah (Tranello del Male)',
    tipo: 'creatura',
    descrizione:
      'Creatura vegetale carnivora dalle origini misteriose, spesso associata a mondi estranei '
      + 'all\'Altopiano. Vive radicata in ambienti riparati, celandosi tra la fitta vegetazione. '
      + 'Il corpo centrale è un ammasso di protrusioni violacee dalla forma conica, all\'interno '
      + 'delle quali fagocita le prede catturate. Da questo nucleo si dipartono rami e radici che '
      + 'ricordano grosse liane: si insinuano nel terreno, si arrampicano sulle pareti e penetrano '
      + 'persino nelle rocce. Le liane fungono da armi e trappole: emergono all\'improvviso, '
      + 'afferrano, colpiscono e immobilizzano le vittime.',
    taglia: 'grande',
    caratteristiche: {
      carisma: null, coraggio: null, eterea: 2, ingegno: 2, manualita: 3,
      percezione: 3, reattivita: 4, velocita: 4, vigore: 2, volonta: 1,
    },
    competenza: { alto: 4, medio: 2, basso: 0 },
    vitalita: 19, vitalitaMax: 19,
    iniziativaBonus: 7,
    movimentoBase: null,          // il corpo centrale è immobile
    valoreArmatura: 2,
    habitat: 'Boschi, sottosuolo e paludi',
    tesori: '6d6 Ma',
    esemplari: '1',
    attacchi: [{ nome: 'Liane', bd: 2, critico: 7 }],
    capacitaStirpe: [], capacitaSpeciali: [],
    manovre: ['Afferrare (Ingoiare, Intrappolare, Strangolare, Stritolare)', 'Azioni Multiple'],
    paroleChiave: ['Astuta', 'Furtiva', 'Guardinga', 'Predatore', 'Veloce'],
    note:
      'Chi entra nel raggio d\'azione delle liane deve superare una prova di Percezione con GdD 2 '
      + 'per non essere preso di sorpresa. Replicante: dal corpo centrale si diramano appendici, il '
      + 'cui numero lo stabilisce il Narratore; ciascuna è un\'arma offensiva e difensiva con una '
      + 'Vitalità propria pari a 3. La Vidrah è sconfitta solo quando la vitalità del corpo centrale '
      + 'scende a 0; se non eliminata del tutto ricrea le appendici distrutte al ritmo di 1d6 al giorno. '
      + 'Sul manuale Iniziativa +7: la formula darebbe +8. Vale il valore stampato.',
    seed: true,
  },

  /* ---------------------------------------------------- p. 85 */
  {
    id: 'seed-lupo',
    nome: 'Lupo',
    tipo: 'creatura',
    descrizione:
      'Simili ai lupi terrestri, ma tendono a essere più grandi. Cacciano in branco e sono '
      + 'predatori eccezionali, dotati di un olfatto e di un udito straordinariamente sviluppati.',
    taglia: 'media',
    caratteristiche: {
      carisma: 1, coraggio: 2, eterea: 1, ingegno: 2, manualita: null,
      percezione: 7, reattivita: 4, velocita: 4, vigore: 2, volonta: 1,
    },
    competenza: { alto: 3, medio: 1, basso: 0 },
    vitalita: 13, vitalitaMax: 13,
    iniziativaBonus: 8,
    movimentoBase: 12,
    valoreArmatura: 0,
    habitat: 'Boschi e montagne',
    tesori: 'Pelliccia (valore 10 Ma)',
    esemplari: '1-6',
    attacchi: [
      { nome: 'Artigli', bd: 1, critico: 6 },
      { nome: 'Morso', bd: 3, critico: 5 },
    ],
    capacitaStirpe: [], capacitaSpeciali: [],
    manovre: ['Afferrare (Dilaniare)'],
    paroleChiave: ['Agile', 'Furtivo', 'Guardingo', 'Predatore', 'Resistente', 'Veloce'],
    note:
      'Capobranco (valori fra parentesi sul manuale): Vitalità 14, Iniziativa +9, Coraggio 3, '
      + 'Reattività 5, Vigore 3, competenza Alto 4 e Medio 2. Se il capobranco è presente tutti i '
      + 'lupi ottengono +1 alle prove di combattimento. '
      + 'Per scuoiare la pelliccia serve una prova di Manualità + Artigianato (Pelli) con GdD 1. '
      + 'I lupi temono il fuoco: contro chi lo impugna subiscono uno svantaggio di -2 a tutte le '
      + 'prove, ridotto a -1 se il capobranco è presente; un lupo colpito dal fuoco si ritira subito.',
    seed: true,
  },
  {
    id: 'seed-boa-albino',
    nome: 'Boa albino',
    tipo: 'creatura',
    descrizione:
      'Un enorme serpente che può raggiungere i 10 metri di lunghezza e un notevole spessore. '
      + 'Vive nelle caverne più oscure, dove il bianco della pelle gli permette di confondersi con '
      + 'la roccia e tendere agguati. Attacca avvolgendo la vittima nelle proprie spire per '
      + 'stritolarla o soffocarla, quindi la ingoia intera. È dotato di un olfatto eccezionale, '
      + 'percepisce le vibrazioni del terreno e individua le prede grazie ai suoi organi '
      + 'termosensibili, che gli permettono di rilevare il calore corporeo anche nell\'oscurità totale.',
    taglia: 'grande',
    caratteristiche: {
      carisma: null, coraggio: 2, eterea: 2, ingegno: 2, manualita: null,
      percezione: 6, reattivita: 4, velocita: 3, vigore: 5, volonta: 2,
    },
    competenza: { alto: 4, medio: 2, basso: 0 },
    vitalita: 22, vitalitaMax: 22,
    iniziativaBonus: 7,
    movimentoBase: 9,
    valoreArmatura: 1,
    habitat: 'Caverne e sotterranei',
    tesori: '3d6 Ma',
    esemplari: '1',
    attacchi: [{ nome: 'Spire o morso', bd: 3, critico: 6 }],
    capacitaStirpe: [], capacitaSpeciali: [],
    manovre: ['Afferrare (Ingoiare, Soffocare, Stritolare)'],
    paroleChiave: ['Furtivo', 'Predatore', 'Resistente', 'Veloce'],
    note:
      'Una volta afferrata la preda può passare dallo Stritolare o Soffocare all\'Ingoiare senza '
      + 'effettuare un nuovo tiro: basta riattivare l\'azione Afferrare scegliendo la diversa modalità.',
    seed: true,
  },
  {
    id: 'seed-rospo-lucciola',
    nome: 'Rospo Lucciola',
    tipo: 'creatura',
    descrizione:
      'Vivono in luoghi bui e umidi, generalmente sulle rive di laghi sotterranei, e si nutrono '
      + 'di piccoli animali e insetti. La pelle è liscia, biancastra, attraversata da sottili venature '
      + 'verdi che nell\'oscurità emanano una tenue luminescenza. Sotto gli occhi, simili a quelli di '
      + 'un serpente, hanno ghiandole in grado di espellere un potente getto di acido. Nonostante la '
      + 'corporatura massiccia compiono balzi sorprendenti, fino a 3 metri in altezza e in lunghezza.',
    taglia: 'piccola',
    caratteristiche: {
      carisma: null, coraggio: 1, eterea: 1, ingegno: 1, manualita: null,
      percezione: 5, reattivita: 3, velocita: 2, vigore: 1, volonta: 1,
    },
    competenza: { alto: 3, medio: 1, basso: 0 },
    vitalita: 7, vitalitaMax: 7,
    iniziativaBonus: 5,
    movimentoBase: 6,
    valoreArmatura: 0,
    habitat: 'Laghi sotterranei',
    tesori: 'nessuno',
    esemplari: '1-6',
    attacchi: [{ nome: 'Acido', bd: 1, critico: 6, fg: 3 }],
    capacitaStirpe: [], capacitaSpeciali: [],
    manovre: ['Colpo Mirato'],
    paroleChiave: ['Agile', 'Cecchino'],
    note:
      'La pelle è ricoperta di una sostanza acida: chi la tocca a mani nude subisce automaticamente '
      + '1d6 danni, senza alcun tiro. Se il rospo effettua un attacco mirato alla testa e ottiene un '
      + 'Successo Straordinario il bersaglio è accecato fino al termine della scena e subisce uno '
      + 'svantaggio di -2 a tutte le prove che richiedono la vista; con un Critico l\'accecamento è '
      + 'permanente.',
    seed: true,
  },

  /* ---------------------------------------------------- p. 86 — simulacri astridei */
  {
    /* Anche qui un profilo solo: il manuale ne stampa due, ma il secondo si
       distingue per dove sta e quando si sveglia, cose dell'avventura, non
       del simulacro. I suoi valori restano nella nota. */
    id: 'seed-golem-guardiano',
    nome: 'Golem guardiano',
    tipo: 'creatura',
    formato: 'simulacro',
    descrizione:
      'Simulacro astrideo di forma umanoide. Il corpo non è interamente originale: alcune parti '
      + 'sono state sostituite con componenti in legno, bronzo, acciaio e ferro. Si attiva alla '
      + 'presenza di estranei e attacca chiunque si trovi davanti, finché non viene sconfitto.',
    taglia: 'grande',
    sigillo: 'militare',
    livelloTotale: 7,
    livelloPercezione: 6,
    puntiStruttura: 50,
    nucleo: '180 (grande)',
    azioni: 3,
    movimentoBase: 12,
    valoreArmatura: 5,
    caratteristiche: {},
    competenza: { alto: 7, medio: 7, basso: 7 },
    vitalita: 50, vitalitaMax: 50,
    attacchi: [{
      nome: 'Lancia astridea media', bd: 4, critico: 7,
      note: 'a distanza B.D. +8/Critico 6, F.G. 35 metri',
    }],
    paroleChiave: [],
    note:
      'Variante minore, con appendici prensili al posto della lancia: sigillo militare, taglia '
      + 'grande, livello totale 5, livello percezione 4, movimento base 6, punti struttura 35, '
      + 'valore armatura 3, nucleo 120 (grande), 2 azioni; appendici prensili (B.D. +3/Critico 7), '
      + 'manovra Afferrare (Stritolare). Predilige afferrare le vittime per trattenerle o stritolarle.',
    seed: true,
  },
];
