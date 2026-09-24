/* ============================================================
   ETEREA · Dati di gioco (tabelle di riferimento dal Quickstarter)
   ============================================================ */
import type { Weapon, ArmorMaterial, ArmorPiece, Pacchetto, Manovra, Capacita } from './types';

export const WEAPONS: Weapon[] = [
  { nome: 'Arco corto', categoria: 'Archi', mani: 2, fg: 25, bd: 2, taglia: 'M', critico: 6, costoMa: 70 },
  { nome: 'Arco lungo', categoria: 'Archi', mani: 2, fg: 40, bd: 3, taglia: 'G', critico: 5, costoMa: 100 },
  { nome: 'Ascia bipenne', categoria: 'Asce', mani: 1, fg: 2, bd: 3, taglia: 'M', critico: 5, costoMa: 200 },
  { nome: 'Ascia da lancio', categoria: 'Asce', mani: 1, fg: 5, bd: 1, taglia: 'P', critico: 6, costoMa: 45 },
  { nome: 'Ascia grande', categoria: 'Asce', mani: 2, fg: 1, bd: 5, taglia: 'G', critico: 5, costoMa: 350 },
  { nome: 'Balestra', categoria: 'Balestre', mani: 2, fg: 35, bd: 3, taglia: 'M', critico: 6, costoMa: 250 },
  { nome: 'Lancia', categoria: 'Lance', mani: 1, fg: null, bd: 3, taglia: 'G', critico: 5, costoMa: 120 },
  { nome: 'Martello a due mani', categoria: 'Martelli', mani: 2, fg: null, bd: 4, taglia: 'G', critico: 5, costoMa: 350 },
  { nome: 'Martello da guerra', categoria: 'Martelli', mani: 1, fg: 1, bd: 2, taglia: 'M', critico: 5, costoMa: 250 },
  { nome: 'Martello da lancio', categoria: 'Martelli', mani: 1, fg: 5, bd: 1, taglia: 'P', critico: 6, costoMa: 65 },
  { nome: 'Mazza', categoria: 'Mazze', mani: 1, fg: null, bd: 3, taglia: 'M', critico: 5, costoMa: 180 },
  { nome: 'Mezza lancia', categoria: 'Lance', mani: 2, fg: 5, bd: 2, taglia: 'M', critico: 6, costoMa: 50 },
  { nome: 'Piccone', categoria: 'Picconi', mani: 2, fg: null, bd: 3, taglia: 'G', critico: 6, costoMa: 85 },
  { nome: 'Pugnale', categoria: 'Pugnali', mani: 2, fg: 5, bd: 1, taglia: 'G', critico: 6, costoMa: 150 },
  { nome: 'Scudo grande', categoria: 'Scudi', mani: 1, fg: null, bd: null, taglia: 'M', critico: 6, costoMa: 100 },
  { nome: 'Scudo piccolo', categoria: 'Scudi', mani: 1, fg: null, bd: null, taglia: 'P', critico: 7, costoMa: 70 },
  { nome: "Senz'armi", categoria: 'Lotta', mani: null, fg: null, bd: null, taglia: null, critico: 7, costoMa: null },
  { nome: 'Spada corta', categoria: 'Spade', mani: 2, fg: 3, bd: 2, taglia: 'P', critico: 6, costoMa: 150 },
  { nome: 'Spada lunga', categoria: 'Spade', mani: 2, fg: 2, bd: 3, taglia: 'M', critico: 6, costoMa: 300 },
  { nome: 'Spadone', categoria: 'Spade', mani: 2, fg: null, bd: 6, taglia: 'G', critico: 5, costoMa: 400 },
  { nome: 'Tirapugni', categoria: 'Lotta', mani: null, fg: null, bd: 1, taglia: 'P', critico: 7, costoMa: 15 },
];

export const ARMOR_MATERIALS: ArmorMaterial[] = [
  { materiale: 'Pelle', valore: 1 },
  { materiale: 'Pelle imbottita', valore: 2 },
  { materiale: 'Cuoio grezzo', valore: 3 },
  { materiale: 'Cuoio lavorato', valore: 4 },
  { materiale: 'Maglia', valore: 5 },
  { materiale: 'Piastra', valore: 6, note: '+1 cerchio ingombro' },
  { materiale: 'Metallo astrideo', valore: 7, note: 'raro' },
  { materiale: 'Bronzacciaio', valore: 7, note: 'leggero, lega perduta' },
];

export const ARMOR_PIECES: ArmorPiece[] = [
  { nome: 'Corpetto di cuoio grezzo', protezione: 3, costoMa: 220, parti: 'Corpo, spalle' },
  { nome: 'Corpetto di cuoio lavorato', protezione: 4, costoMa: 240, parti: 'Corpo, spalle' },
  { nome: 'Bracciali di cuoio grezzo', protezione: 3, costoMa: 80, parti: 'Avambracci' },
  { nome: 'Bracciali di cuoio lavorato', protezione: 4, costoMa: 110, parti: 'Avambracci' },
  { nome: 'Schinieri di cuoio grezzo', protezione: 3, costoMa: 100, parti: 'Gambe' },
  { nome: 'Schinieri di cuoio lavorato', protezione: 4, costoMa: 120, parti: 'Gambe' },
  { nome: 'Gonnella di cuoio lavorato', protezione: 4, costoMa: 120, parti: 'Bacino' },
  { nome: 'Cotta di maglia', protezione: 5, costoMa: 480, parti: 'Corpo, spalle' },
  { nome: 'Elmo di piastre aperto', protezione: 6, costoMa: 220, parti: 'Testa' },
  { nome: 'Giacca di pelle imbottita', protezione: 2, costoMa: 150, parti: 'Corpo, spalle, braccia, avambracci' },
];

export const PACCHETTI: Pacchetto[] = [
  { nome: 'Artigianato e Pelli', asterisco: true, descr: 'Lavorazione di pelli e cuoio: capi di vestiario e protezioni di origine animale. Può valutare manufatti e risalirne all’epoca.' },
  { nome: 'Artigianato e Pietra', asterisco: true, descr: 'Tecniche di lavorazione della pietra; distingue le proprietà e i luoghi delle diverse pietre, capisce l’età di strutture e manufatti.' },
  { nome: 'Combattimento - <Famiglia>', asterisco: false, descr: 'Conoscenza teorica e pratica di una famiglia di armi (es. Combattimento-Spade). Senza il pacchetto si usa solo la Caratteristica (Reattività in mischia, Percezione a distanza).' },
  { nome: 'Confondere e Mimetizzarsi', asterisco: false, descr: 'Passare inosservati e mimetizzarsi negli ambienti; veicolare l’attenzione altrove.' },
  { nome: 'Corsa e Agilità', asterisco: false, descr: 'Fisico atletico: schivare colpi, correre, gesti atletici veloci e precisi.' },
  { nome: 'Erbe ed Unguenti', asterisco: true, descr: 'Conoscenza di erbe, piante, minerali e radici di Agar e dei procedimenti base per ricavarne sostanze.' },
  { nome: 'Furto e Scasso', asterisco: false, descr: 'Aprire lucchetti e casseforti, scippare senza farsi notare; conosce il mondo del crimine e i ricettatori.' },
  { nome: 'Indagine e Ricerca', asterisco: false, descr: 'Analizzare rapidamente ambiente e persone; leggere tracce e trovare oggetti celati. Da usare quando si usano i sensi.' },
  { nome: 'Ingegneria Astridea', asterisco: true, descr: 'Conoscenze teorico-pratiche sulla tecnologia astridea; prove di conoscenza su oggetti astridei e costruzione di simulacri.' },
  { nome: 'Linguaggio - <Lingua>', asterisco: true, descr: 'Parlare (e con asterisco leggere/scrivere) una lingua: Agariano, Ashtariano, Indarico moderno, Nebuliano.' },
  { nome: 'Manipolazione Eterea', asterisco: true, descr: 'Accesso alle Capacità Speciali del Cavaliere Etereo (la “magia”). Senza le Capacità si riconoscono solo gli effetti; per prove teoriche si usa con Ingegno.' },
  { nome: 'Manipolazione Sinergica', asterisco: true, descr: 'Solo per il Cercatore: abilita gran parte delle sue Capacità Speciali. Senza Capacità, prove teoriche con Ingegno.' },
  { nome: 'Medicina', asterisco: true, descr: 'Arte curativa dai farmaci alla chirurgia, tra medievale e ottocentesca. Ampia conoscenza teorica.' },
  { nome: 'Sottosuolo e Caverne', asterisco: false, descr: 'Orientarsi in sotterranei e caverne, individuare accessi segreti e trappole; conosce animali, piante e minerali di questi ambienti.' },
];

export const MANOVRE: Manovra[] = [
  { nome: 'Azioni Multiple', descr: 'Solo alla prima Azione utile in combattimento: dà accesso a tutte le Azioni permesse dalla Velocità senza spendere PE per le extra e senza i relativi malus. Senza la manovra: −1 per Azione.' },
  { nome: 'Carica', formula: 'Danno + B.D. + Velocità', descr: 'Solo in linea retta, distanza max = Movimento Base ×2. Se va a segno somma la Velocità al danno.' },
  { nome: 'Colpo Mirato', formula: 'Danno + B.D. + Percezione', descr: 'Colpisce una parte specifica; −2 se punto vitale o piccolo. Se punto vitale, la soglia di critico dell’arma cala di 1.' },
  { nome: 'Colpo Potente', formula: 'Danno + B.D. + Vigore', descr: 'Arma impugnabile a due mani. Se va a segno somma il Vigore al danno.' },
  { nome: 'Stordire', descr: 'Include già un colpo mirato alla testa. Un unico tiro deve superare Difesa e Vigore del bersaglio; danno “virtuale” (non toglie Vitalità). Se ≥ Vitalità attuale → privo di sensi, altrimenti −1 a tutte le prove fino a fine Scena.' },
  { nome: 'Afferrare', descr: 'Costa 1 PE/Sfida. Tiro per colpire; se va a segno la vittima è afferrata. Effetti (Dilaniare, Ingoiare, Intrappolare, Scagliare, Strangolare, Stritolare) automatici, riattivabili spendendo un’Azione. La vittima si libera con Vigore + Sforzi/Corsa vs GdD = Vigore attaccante.' },
];

export const CAPACITA: Capacita[] = [
  // Stirpe
  { nome: 'Conciatore Etereo', tipo: 'stirpe', fonte: 'Nebuli', descr: 'Concia e incanta pelli/cuoio: gli indumenti danno dadi extra alle prove di furtività. PE interni = dadi extra × Eterea del creatore.' },
  { nome: 'Ira Indariana', tipo: 'stirpe', fonte: 'Indariani', descr: 'Si attiva subendo un Successo Straordinario o Critico: +1 dado a colpire/difesa e +3 ai danni fino a fine Scena. Una volta per Scena.' },
  { nome: 'Luci ed Ombre', tipo: 'stirpe', fonte: 'Nebuli', pe: '1', descr: 'Spostare e manipolare la luce (crea ombre). Prova su Eterea, difficoltà in base alla quantità di luce; raggio 3 m × Eterea; dura tutta la Scena.' },
  { nome: 'Energia Migliorata', tipo: 'stirpe', fonte: 'Indariani', descr: 'Energia di partenza più alta: +3 Punti Energia al totale.' },
  { nome: 'Oggetti Ash', tipo: 'stirpe', fonte: 'Ashtar', descr: 'Crea oggetti incantati di utilità/protezione (mai danno diretto). Dettagli nel manuale completo.' },
  { nome: 'Animale Madre / Ibrido', tipo: 'stirpe', fonte: 'Morph', descr: 'Trasformazione in forma ibrida o animale (Nyxtherion). Regole nel Manuale Base.' },
  // Speciali di classe
  { nome: 'Arma Sinergica', tipo: 'speciale', fonte: 'Cercatore', pe: '1', descr: 'Attira metalli e forgia in mano un’arma (base B.D. +1, Critico 8), potenziabile spendendo PE (B.D., Critico, F.G., proiettili). Serve metallo nell’area.' },
  { nome: 'Arma di Fortuna', tipo: 'speciale', fonte: 'Guerriero', pe: '1', descr: 'Usa un’arma improvvisata come col miglior Pacchetto di combattimento posseduto (B.D. resta quello dell’arma improvvisata). Dura fino a fine Scena.' },
  { nome: 'Difesa Impenetrabile', tipo: 'speciale', fonte: 'Guerriero', pe: '1', descr: '+1 Valore Armatura su tutte le parti, anche in risposta a un attacco. Dura tutta la Scena finché non si muove.' },
  { nome: 'Colpo a Tradimento', tipo: 'speciale', fonte: 'Ladro', pe: '1', descr: 'Quando para o schiva con successo, trasforma la difesa in attacco infliggendo il danno dell’arma impugnata.' },
  { nome: 'Lucchetti Facili', tipo: 'speciale', fonte: 'Ladro', pe: 'x', descr: 'Spende PE variabili per aprire serrature: +2 dadi per PE. Richiede attrezzi da scasso.' },
  { nome: 'Camaleonte', tipo: 'speciale', fonte: 'Esploratore', pe: '1', descr: 'Massimo risultato in Ingegno + Confondere e Mimetizzarsi. Se non scoperto: un intero round di sorpresa e +2 al danno per quel round.' },
  { nome: 'Guarigione Energetica', tipo: 'speciale', fonte: 'Cavaliere Etereo', pe: '1', descr: 'Con un tocco ripristina Vitalità o Energia (prova GdD 0: +1 per successo). Volte/giorno = Eterea.' },
  { nome: 'Onda Eterea', tipo: 'speciale', fonte: 'Cavaliere Etereo', pe: '1', descr: 'Onda d’urto larga 1 m, lunga 3 m × Eterea. Danni contundenti + B.D. = Eterea; spinge indietro 1 m per GdS (max 3). Critico 5.' },
];

/** Scala del Grado di Difficoltà */
export const GDD_SCALE = [
  { valore: '0–1', termine: 'Facile' },
  { valore: '2', termine: 'Medio' },
  { valore: '3', termine: 'Difficile' },
  { valore: '4', termine: 'Molto difficile' },
  { valore: '5', termine: 'Proibitivo' },
  { valore: '6+', termine: 'Impossibile' },
];
