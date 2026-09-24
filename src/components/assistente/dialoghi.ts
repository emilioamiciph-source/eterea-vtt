/* ============================================================
   Che cosa sa dire l'assistente.

   Non è un modello che inventa risposte: è un percorso guidato,
   scritto, che conosce la sezione in cui ti trovi. Risponde sempre,
   anche senza rete, e non dirà mai una cosa falsa sul gioco perché
   ogni frase qui dentro l'abbiamo scritta noi.

   Ogni voce può rimandare ad altre voci: si scende nell'argomento
   come si scende in un indice.
   ============================================================ */

export interface Voce {
  id: string;
  /** la domanda, come la premerebbe una persona */
  domanda: string;
  /** la risposta, in paragrafi */
  risposta: string[];
  /** dove portare chi vuole vedere di persona */
  vaiA?: { etichetta: string; percorso: string };
  /** cosa si può chiedere dopo */
  poi?: string[];
}

/** Le sezioni in cui l'assistente sa di trovarsi. */
export type Sezione = 'dashboard' | 'scheda' | 'compendio' | 'apprendimento' | 'agar' | 'altro';

export const sezioneDa = (percorso: string): Sezione => {
  if (percorso.startsWith('/dashboard')) return 'dashboard';
  if (percorso.startsWith('/scheda')) return 'scheda';
  if (percorso.startsWith('/compendio')) return 'compendio';
  if (percorso.startsWith('/apprendimento')) return 'apprendimento';
  if (percorso.startsWith('/agar')) return 'agar';
  return 'altro';
};

/** Il saluto cambia con la stanza in cui si entra. */
export const APERTURA: Record<Sezione, { testo: string; voci: string[] }> = {
  dashboard: {
    testo: 'Qui stanno le tue partite. Da cosa vuoi cominciare?',
    voci: ['partita-nuova', 'invita', 'ruoli', 'cos-e'],
  },
  scheda: {
    testo: 'Questa è la stanza delle schede. Ti serve una mano?',
    voci: ['scheda-nuova', 'scheda-attiva', 'scheda-dove', 'scheda-tavolo'],
  },
  compendio: {
    testo: 'Il compendio è il manuale a portata di mano. Cosa cerchi?',
    voci: ['compendio-cosa', 'dadi-sistema', 'compendio-segreti'],
  },
  apprendimento: {
    testo: 'Qui si impara senza conseguenze. Da dove partiamo?',
    voci: ['appr-cosa', 'appr-combattimento', 'appr-tavolo', 'dadi-sistema'],
  },
  agar: {
    testo: 'La mappa del mondo, da annotare. Ti mostro come?',
    voci: ['agar-punta', 'agar-cartelle', 'agar-salva'],
  },
  altro: {
    testo: 'Sono qui se ti serve una mano.',
    voci: ['cos-e', 'dadi-sistema'],
  },
};

export const VOCI: Record<string, Voce> = {
  /* ---------------------------------------------------------- generali */
  'cos-e': {
    id: 'cos-e',
    domanda: 'Che cos\'è Eterea Connection?',
    risposta: [
      'È il tavolo da gioco di Eterea, online. Il narratore apre una partita, i giocatori entrano con un codice, e da quel momento mappa, segnalini, schede e tiri di dado restano allineati per tutti in tempo reale.',
      'Ognuno vede quello che deve: il narratore ha la regia con creature, appunti e scene celate; i giocatori hanno la loro scheda e i dadi.',
    ],
    poi: ['partita-nuova', 'dadi-sistema'],
  },
  'dadi-sistema': {
    id: 'dadi-sistema',
    domanda: 'Come funzionano i dadi?',
    risposta: [
      'Eterea usa due tipi di dado a sei facce. Il dado-logo ha tre facce col simbolo e tre vuote: si tira una manciata e si contano i loghi. Se i loghi raggiungono il Grado di Difficoltà, la prova riesce.',
      'Il d6 numerato è quello tradizionale, e serve per i danni: i risultati si sommano.',
      'Quanti dadi tiri lo dà il Livello Totale, cioè Caratteristica più Pacchetto di Studio, con i vantaggi e i Punti Energia che decidi di spendere.',
    ],
    vaiA: { etichetta: 'Provo a tirare', percorso: '/apprendimento/dadi' },
    poi: ['appr-combattimento'],
  },

  /* ---------------------------------------------------------- partite */
  'partita-nuova': {
    id: 'partita-nuova',
    domanda: 'Come apro una partita?',
    risposta: [
      'Dal pulsante per creare una partita: le dai un nome e sei tu il narratore. Da quel momento hai la mappa, la regia e il codice da passare agli altri.',
      'Una partita resta tua finché non la elimini: puoi chiuderla e riaprirla quante volte vuoi, e ritrovi mappa, segnalini e appunti dove li avevi lasciati.',
    ],
    poi: ['invita', 'ruoli'],
  },
  invita: {
    id: 'invita',
    domanda: 'Come faccio entrare i giocatori?',
    risposta: [
      'Dentro la partita, il pulsante «Invita» copia il codice. Chi lo riceve lo incolla nella sua schermata delle partite ed entra come giocatore.',
      'Ti accorgi che sono arrivati dal pallino verde sul loro ritratto, in alto: si accende solo quando sono collegati davvero, in quel momento.',
    ],
    poi: ['ruoli', 'scheda-tavolo'],
  },
  ruoli: {
    id: 'ruoli',
    domanda: 'Che differenza c\'è fra narratore e giocatore?',
    risposta: [
      'Il narratore vede la regia: creature e PnG col loro profilo, la coda delle schede da mettere in campo, gli appunti, le scene che può tenere celate e i tiri che può nascondere.',
      'Il giocatore vede la mappa, i suoi dadi e la sua scheda, più gli appunti che il narratore decide di mostrare e i messaggi privati che gli scrive.',
      'Chi apre la partita è il narratore; chi entra col codice è giocatore.',
    ],
    poi: ['invita', 'appr-tavolo'],
  },

  /* ---------------------------------------------------------- schede */
  'scheda-nuova': {
    id: 'scheda-nuova',
    domanda: 'Come mi faccio una scheda?',
    risposta: [
      'Puoi partire da zero, oppure da uno dei personaggi del manuale: in quel caso trovi già compilati caratteristiche, armi ed equipaggiamento, e da lì cambi quello che vuoi.',
      'La scheda è quella vera, le stesse pagine del manuale, con le caselle scrivibili sopra. Quello che scrivi si salva da sé.',
    ],
    poi: ['scheda-attiva', 'scheda-dove'],
  },
  'scheda-attiva': {
    id: 'scheda-attiva',
    domanda: 'Cosa vuol dire «scheda in uso»?',
    risposta: [
      'Puoi avere più schede, ma a ogni partita ne porti una sola: quella in uso. È la scheda che il narratore vede quando clicca sul tuo ritratto, ed è da lì che il tuo segnalino prende vitalità ed energia.',
      'Cambiare la scheda in uso non cancella le altre: restano dove sono.',
    ],
    poi: ['scheda-tavolo'],
  },
  'scheda-dove': {
    id: 'scheda-dove',
    domanda: 'Dove finiscono le mie schede?',
    risposta: [
      'Restano sul tuo dispositivo e, quando sei collegato, si allineano anche sul server: così le ritrovi da telefono e da computer.',
      'Se sei senza rete continui a scrivere lo stesso; appena torna la linea, le modifiche si allineano da sole.',
    ],
    poi: ['scheda-attiva'],
  },
  'scheda-tavolo': {
    id: 'scheda-tavolo',
    domanda: 'Il narratore vede quello che scrivo?',
    risposta: [
      'Vede la scheda che hai messo in uso per quella partita, in sola lettura, e la vede aggiornarsi mentre scrivi. Serve a lui per sapere come stai senza chiedertelo ogni volta.',
      'Le altre tue schede non le vede nessuno.',
    ],
    poi: ['scheda-attiva'],
  },

  /* ---------------------------------------------------------- compendio */
  'compendio-cosa': {
    id: 'compendio-cosa',
    domanda: 'Cosa trovo nel compendio?',
    risposta: [
      'Le regole spiegate una per una, i personaggi pregenerati pronti da usare, le tabelle di armi e armature, i pacchetti di studio, le manovre e le capacità.',
      'È pensato per la consultazione al volo durante la partita: cerchi la voce, la leggi, torni a giocare.',
    ],
    poi: ['dadi-sistema', 'compendio-segreti'],
  },
  'compendio-segreti': {
    id: 'compendio-segreti',
    domanda: 'Perché non vedo i profili delle creature?',
    risposta: [
      'Perché quelli sono materiale del narratore: se li vedessero i giocatori, saprebbero in anticipo vitalità, armatura e attacchi di ciò che stanno per incontrare.',
      'Se il narratore sei tu, c\'è un interruttore che li scopre.',
    ],
    poi: ['ruoli'],
  },

  /* ---------------------------------------------------------- apprendimento */
  'appr-cosa': {
    id: 'appr-cosa',
    domanda: 'Cos\'è l\'Apprendimento?',
    risposta: [
      'È la palestra: tutto quello che c\'è in partita, ma senza partita. Niente di ciò che fai qui arriva ai tuoi giocatori.',
      'Dentro trovi il combattimento passo per passo, il tiratore di dadi e un tavolo da gioco di prova con la sua visita guidata.',
    ],
    poi: ['appr-combattimento', 'appr-tavolo'],
  },
  'appr-combattimento': {
    id: 'appr-combattimento',
    domanda: 'Come funziona il combattimento?',
    risposta: [
      'In quattro fasi. Prima metti al tavolo chi combatte; poi vedi se qualcuno coglie l\'altro di sorpresa; poi si tira l\'iniziativa, che ordina i turni; e infine si combatte.',
      'Un attacco è un confronto: chi attacca tira i suoi dadi, chi difende tira i suoi, e vince chi fa più loghi. Lo scarto diventa danno, l\'armatura ne toglie una parte.',
      'Ogni fase ha una casella che ti spiega cosa sta succedendo.',
    ],
    vaiA: { etichetta: 'Portami lì', percorso: '/apprendimento/combattimento' },
    poi: ['dadi-sistema'],
  },
  'appr-tavolo': {
    id: 'appr-tavolo',
    domanda: 'Posso provare il tavolo prima di giocare?',
    risposta: [
      'Sì, ed è la cosa che consiglio di più. Il tavolo di prova è quello vero, con tutti i comandi, ma non lo vede nessuno: puoi provarlo sia da narratore sia da giocatore, scambiando ruolo quando vuoi.',
      'Ha una visita guidata che accende una parte per volta e la spiega, senza bloccarti: mentre leggi puoi già provare.',
    ],
    vaiA: { etichetta: 'Aprilo', percorso: '/apprendimento/tavolo' },
    poi: ['ruoli'],
  },

  /* ---------------------------------------------------------- agar */
  'agar-punta': {
    id: 'agar-punta',
    domanda: 'Come segno un luogo sulla mappa?',
    risposta: [
      'Premi «Punta un luogo» e poi clicca dove vuoi: nasce uno spillo e si apre la sua pergamena, pronta per essere scritta.',
      'Lo spillo si trascina, se hai sbagliato mira.',
    ],
    poi: ['agar-cartelle', 'agar-salva'],
  },
  'agar-cartelle': {
    id: 'agar-cartelle',
    domanda: 'Posso organizzare gli appunti?',
    risposta: [
      'Ogni luogo può contenere cartelle, e ogni cartella altre cartelle: ci metti dentro quello che vuoi, con i nomi che vuoi.',
      'Serve a tenere separate le cose che a un luogo appartengono per motivi diversi: chi ci abita, cosa è successo, cosa deve ancora succedere.',
    ],
    poi: ['agar-salva'],
  },
  'agar-salva': {
    id: 'agar-salva',
    domanda: 'Devo salvare quello che scrivo?',
    risposta: [
      'No, si salva da sé mentre scrivi. Accanto alla mappa c\'è uno specchietto che elenca in ordine tutte le modifiche fatte, così vedi cosa è cambiato e quando.',
    ],
    poi: ['agar-punta'],
  },
};
