"""
Dà un NOME al posto di un numero a ogni casella delle due schede.

Le caselle nei PDF non hanno etichette: si chiamano Campo_p1_001 e simili.
Qui ognuna viene associata alla voce di gioco che rappresenta (car.reattivita,
arma.1.bd, pv.t ...) leggendo le scritte stampate sulla scheda.

Ne conseguono due cose:
  · le due schede (mobile e desktop) condividono gli stessi dati, perché
    parlano la stessa lingua;
  · il motore di combattimento può leggere i valori del personaggio.

Risultato -> src/data/schede-semantica.json
"""
import json
import os
import unicodedata

import pdfplumber

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
CAMPI = os.path.join(BASE, 'src', 'data', 'schede-campi.json')
USCITA = os.path.join(BASE, 'src', 'data', 'schede-semantica.json')
PDF = os.path.join(BASE, 'src', 'assets', 'schede', 'scheda-{}.pdf')

CARATTERISTICHE = ['Carisma', 'Percezione', 'Coraggio', 'Reattività', 'Eterea',
                   'Velocità', 'Ingegno', 'Vigore', 'Manualità', 'Volontà']
avvisi = []


def piano(s):
    s = unicodedata.normalize('NFD', s)
    return ''.join(c for c in s if unicodedata.category(c) != 'Mn').lower()


def avviso(t):
    avvisi.append(t)
    print('    ⚠︎ ' + t)


class Foglio:
    """Una pagina: le caselle ancora senza nome e le scritte stampate."""

    def __init__(self, pagina, parole, larghezza, altezza):
        self.campi = {c['id']: c for c in pagina['campi']}
        self.liberi = set(self.campi)
        self.nomi = {}
        self.parole = [{
            'txt': p['text'],
            'x0': p['x0'] / larghezza, 'x1': p['x1'] / larghezza,
            'y0': p['top'] / altezza, 'y1': p['bottom'] / altezza,
        } for p in parole]

    # --- scritte ----------------------------------------------------
    def scritta(self, testo, n=0):
        cerca = piano(testo)
        t = sorted([p for p in self.parole if piano(p['txt']) == cerca],
                   key=lambda p: (round(p['y0'] * 300), p['x0']))
        if len(t) <= n:
            raise LookupError(f'scritta «{testo}» #{n} assente')
        return t[n]

    # --- caselle ----------------------------------------------------
    def _liberi(self):
        return [self.campi[i] for i in self.liberi]

    def destra(self, testo, n=0):
        p = self.scritta(testo, n)
        my = (p['y0'] + p['y1']) / 2
        v = [c for c in self._liberi() if c['x'] >= p['x1'] - 0.012 and c['y'] <= my <= c['y'] + c['h']]
        if not v:
            raise LookupError(f'nessuna casella a destra di «{testo}» #{n}')
        return min(v, key=lambda c: c['x'])

    def sinistra(self, testo, n=0):
        p = self.scritta(testo, n)
        my = (p['y0'] + p['y1']) / 2
        v = [c for c in self._liberi() if c['x'] + c['w'] <= p['x0'] + 0.012 and c['y'] <= my <= c['y'] + c['h']]
        if not v:
            raise LookupError(f'nessuna casella a sinistra di «{testo}» #{n}')
        return max(v, key=lambda c: c['x'] + c['w'])

    def accanto(self, testo, n=0):
        """La casella affiancata all'etichetta, da qualunque lato si trovi."""
        p = self.scritta(testo, n)
        scelte = []
        for verso in (self.destra, self.sinistra):
            try:
                c = verso(testo, n)
                scelte.append((min(abs(c['x'] - p['x1']), abs(p['x0'] - c['x'] - c['w'])), c))
            except LookupError:
                pass
        if not scelte:
            raise LookupError(f'nessuna casella accanto a «{testo}» #{n}')
        return min(scelte, key=lambda t: t[0])[1]

    def sotto(self, testo, n=0, tipo=None, tol=0.025):
        return self.sotto_parola(self.scritta(testo, n), tipo, tol)

    def sotto_parola(self, p, tipo=None, tol=0.025):
        mx = (p['x0'] + p['x1']) / 2
        v = [c for c in self._liberi()
             if c['y'] >= p['y1'] - 0.004 and c['x'] - tol <= mx <= c['x'] + c['w'] + tol
             and (tipo is None or c['t'] == tipo)]
        if not v:
            raise LookupError(f'nessuna casella sotto «{p["txt"]}»')
        return min(v, key=lambda c: c['y'])

    def sopra(self, testo, n=0, tipo=None, tol=0.03):
        p = self.scritta(testo, n)
        mx = (p['x0'] + p['x1']) / 2
        v = [c for c in self._liberi()
             if c['y'] + c['h'] / 2 <= p['y0'] and c['x'] - tol <= mx <= c['x'] + c['w'] + tol
             and (tipo is None or c['t'] == tipo)]
        if not v:
            raise LookupError(f'nessuna casella sopra «{testo}» #{n}')
        return max(v, key=lambda c: c['y'])

    def zona(self, x0, y0, x1, y1, tipo=None):
        v = []
        for c in self._liberi():
            cx, cy = c['x'] + c['w'] / 2, c['y'] + c['h'] / 2
            if x0 <= cx <= x1 and y0 <= cy <= y1 and (tipo is None or c['t'] == tipo):
                v.append(c)
        return sorted(v, key=lambda c: (round(c['y'] * 400), c['x']))

    # --- assegnazione -----------------------------------------------
    def dai(self, campo, chiave):
        if isinstance(campo, str):
            campo = self.campi[campo]
        if chiave in self.nomi.values():
            avviso(f'chiave doppia: {chiave}')
        self.nomi[campo['id']] = chiave
        self.liberi.discard(campo['id'])
        return campo

    def righe(self, campi, per_riga, tolleranza=0.009):
        gruppi, corrente = [], []
        for c in sorted(campi, key=lambda c: (c['y'], c['x'])):
            if corrente and abs(c['y'] - corrente[0]['y']) > tolleranza:
                gruppi.append(sorted(corrente, key=lambda k: k['x']))
                corrente = []
            corrente.append(c)
        if corrente:
            gruppi.append(sorted(corrente, key=lambda k: k['x']))
        if per_riga is None:
            return gruppi
        buone = []
        for g in gruppi:
            if len(g) == per_riga:
                buone.append(g)
            else:
                avviso(f'riga da {len(g)} caselle invece di {per_riga} (y={g[0]["y"]:.3f})')
        return buone


# ------------------------------------------------------------------ sezioni

def identita(f):
    for s, k in [('Nome', 'nome'), ('Giocatore', 'giocatore'), ('Stirpe', 'stirpe'),
                 ('Classe', 'classe'), ('Genere', 'genere'), ('Età', 'eta')]:
        f.dai(f.accanto(s), f'id.{k}')


def caratteristiche(f):
    for c in CARATTERISTICHE:
        f.dai(f.accanto(c), f'car.{piano(c)}')


def risorse(f):
    for s in ['Fortuna', 'Fama', 'Trauma', 'Mo', 'Ma', 'Cibo', 'Acqua']:
        f.dai(f.sotto(s), f'ris.{piano(s)}')


def aspetto(f):
    for s, k in [('Occhi', 'occhi'), ('Capelli', 'capelli'), ('Peso', 'peso'), ('Altezza', 'altezza')]:
        f.dai(f.accanto(s), f'asp.{k}')
    for s, k in [('Luogo', 'luogo'), ('Data', 'data')]:
        f.dai(f.accanto(s), f'orig.{k}')


def condizioni(f):
    for s in ['Stanco', 'Sanguinante', 'Stordito', 'Rallentato']:
        f.dai(f.sopra(s, tipo='s'), f'cond.{piano(s)}')


def punti_vita(f):
    e, v = f.scritta('Energia'), f.scritta('Vitalità')
    mezzo = (e['x1'] + v['x0']) / 2
    # solo la fascia dell'ingranaggio, non tutta la larghezza della pagina
    for destra, chiave in [(False, 'pe'), (True, 'pv')]:
        col = [c for c in f.zona(e['x0'] - 0.05, e['y0'] - 0.06, v['x1'] + 0.05, e['y1'] + 0.06)
               if c['t'] != 's' and ((c['x'] + c['w'] / 2) > mezzo) == destra]
        col.sort(key=lambda c: c['y'])
        if len(col) != 2:
            avviso(f'{chiave}: {len(col)} caselle invece di 2')
        for c, suff in zip(col, ['t', 'm']):
            f.dai(c, f'{chiave}.{suff}')


def valori_combattimento(f):
    f.dai(f.sotto('Iniziativa'), 'comb.iniziativa')
    f.dai(f.sotto('Movimento'), 'comb.movimento')
    f.dai(f.sotto('Schivata'), 'comb.schivata')
    f.dai(f.sopra('Munizioni'), 'comb.munizioni')
    f.dai(f.sotto('Malus'), 'comb.malus')


def armi(f):
    """Il «Lv» dell'arma è quello scritto accanto al suo titolo: sulla scheda
    desktop esiste un altro «Lv» in cima ai Pacchetti di studio."""
    for i in (1, 2, 3):
        titolo = f.scritta('Arma', i - 1)
        lv = min((p for p in f.parole if piano(p['txt']) == 'lv'
                  and abs(p['y0'] - titolo['y0']) < 0.02 and p['x0'] > titolo['x0']),
                 key=lambda p: p['x0'] - titolo['x0'])
        f.dai(f.sotto_parola(titolo), f'arma.{i}.nome')
        f.dai(f.sotto_parola(lv), f'arma.{i}.lv')
        for et, k in [('B.D.', 'bd'), ('Crit.', 'crit'), ('Por.', 'por'), ('F.G.', 'fg')]:
            f.dai(f.sotto(et, i - 1), f'arma.{i}.{k}')


def pacchetti(f, zona):
    for n, riga in enumerate(f.righe(f.zona(*zona), 3), start=1):
        for c, k in zip(riga, ['nome', 'lv', 'bl']):
            f.dai(c, f'pac.{n}.{k}')


def elenco(f, zona, prefisso):
    for n, c in enumerate(f.zona(*zona), start=1):
        f.dai(c, f'{prefisso}.{n}')


def capacita(f, colonna):
    """Le quattro liste di capacità: ognuna prende le caselle fra il proprio
    titolo e quello successivo."""
    xa, xb = colonna

    def titolo(testo):
        v = [p for p in f.parole if piano(p['txt']) == piano(testo) and p['x0'] >= xa - 0.02]
        if not v:
            raise LookupError(f'titolo «{testo}» non trovato nella colonna')
        return min(v, key=lambda p: p['y0'])

    tagli = [('cap.innate', titolo('Innate')['y1']),
             ('cap.stirpe', titolo('Stirpe')['y1']),
             ('cap.speciali', titolo('Speciali')['y1']),
             ('manovre', titolo('Manovre')['y1'])]
    for i, (prefisso, ya) in enumerate(tagli):
        yb = tagli[i + 1][1] - 0.012 if i + 1 < len(tagli) else 1
        elenco(f, (xa, ya, xb, yb), prefisso)


def pacchetti_colonna(f, colonna, ya, yb):
    """Righe «nome · Lv · Bl»: le colonne si riconoscono dalla posizione,
    così una riga resta al suo posto anche se una casella è spostata."""
    xa, xb = colonna
    for n, riga in enumerate(f.righe(f.zona(xa, ya, xb, yb), 3), start=1):
        for c, k in zip(riga, ['nome', 'lv', 'bl']):
            f.dai(c, f'pac.{n}.{k}')


def inventario(f, sezioni):
    """sezioni = [(nome, titolo stampato, (x_min, x_max), quante righe), ...]
    Le righe sono le prime N sotto il titolo della sezione, nella sua colonna."""
    for nome, titolo, (xa, xb), quante in sezioni:
        t = f.scritta(titolo)
        sotto = [c for c in f.zona(xa, t['y1'], xb, 1)]
        righe = f.righe(sotto[:quante * 3], 3)
        if len(righe) != quante:
            avviso(f'inventario {nome}: {len(righe)} righe invece di {quante}')
        for n, riga in enumerate(righe, start=1):
            for c, k in zip(riga, ['num', 'oggetto', 'ing']):
                f.dai(c, f'inv.{nome}.{n}.{k}')


def ingombro(f):
    f.dai(f.sotto('totale', tol=0.09), 'inv.ingombro')
    f.dai(f.sotto('Soglia', tol=0.09), 'inv.soglia')


def corpo(f, attesi=18):
    """I cerchietti sulla sagoma: le protezioni, in ordine dall'alto.
    Si chiama per ultimo: quel che resta è la sagoma."""
    resto = f.zona(0, 0, 1, 1)
    if len(resto) != attesi:
        avviso(f'sagoma: {len(resto)} caselle invece di {attesi}')
    # L'ordine va riferito alla sagoma, non alla pagina: le due schede hanno
    # proporzioni diverse, quindi si normalizza sul riquadro della figura.
    cx = [c['x'] + c['w'] / 2 for c in resto]
    cy = [c['y'] + c['h'] / 2 for c in resto]
    x0, x1, y0, y1 = min(cx), max(cx), min(cy), max(cy)
    lu = (x1 - x0) or 1
    lv = (y1 - y0) or 1
    resto.sort(key=lambda c: (round(((c['y'] + c['h'] / 2 - y0) / lv) * 14),
                              (c['x'] + c['w'] / 2 - x0) / lu))
    for n, c in enumerate(resto, start=1):
        f.dai(c, f'corpo.{n}')


# ------------------------------------------------------------------ schede

def costruisci_mobile(pagine, parole, dim):
    fogli = [Foglio(pagine[i], parole[i], *dim[i]) for i in range(len(pagine))]

    p1 = fogli[0]
    identita(p1)
    aspetto(p1)

    p2 = fogli[1]
    caratteristiche(p2)
    risorse(p2)
    pacchetti_colonna(p2, (0, 1), 0.44, 1)

    capacita(fogli[2], (0, 1))

    p4 = fogli[3]
    condizioni(p4)
    punti_vita(p4)
    valori_combattimento(p4)
    armi(p4)
    corpo(p4)

    p5 = fogli[4]
    ingombro(p5)
    SIN, DES = (0, 0.5), (0.5, 1)
    inventario(p5, [
        ('abiti', 'Abiti', SIN, 3),
        ('cintura', 'Cintura', SIN, 3),
        ('tasche', 'contenitori', SIN, 5),
        ('armi', 'Armi', SIN, 3),
        ('nascosti', 'nascosti', SIN, 3),
        ('generico', 'Generico', SIN, 3),
        ('armatura', 'd’armatura', DES, 10),
        ('zaino', 'borsa', DES, 10),
    ])

    p6 = fogli[5]
    for c, k in zip(p6.zona(0, 0, 1, 1), ['bio.biografia', 'bio.psicosi', 'bio.aspetto',
                                          'bio.alleati', 'bio.note']):
        p6.dai(c, k)

    return fogli


def costruisci_desktop(pagine, parole, dim):
    fogli = [Foglio(pagine[i], parole[i], *dim[i]) for i in range(len(pagine))]

    p1 = fogli[0]
    identita(p1)
    caratteristiche(p1)
    risorse(p1)
    aspetto(p1)
    condizioni(p1)
    punti_vita(p1)
    valori_combattimento(p1)
    armi(p1)
    pacchetti_colonna(p1, (0, 0.36), p1.scritta('studio')['y1'], p1.scritta('Esperienza')['y0'] - 0.01)
    capacita(p1, (0.58, 1))
    p1.dai(p1.destra('Esperienza'), 'studio.esperienza')
    p1.dai(p1.sotto('Libri'), 'studio.libri')
    p1.dai(p1.sotto('Maestro'), 'studio.maestro')
    for n, riga in enumerate(p1.righe(p1.zona(0, p1.scritta('Studio')['y1'], 0.30, 0.99), 2), start=1):
        p1.dai(riga[0], f'studio.punti.{n}')
        p1.dai(riga[1], f'studio.livello.{n}')
    corpo(p1)

    p2 = fogli[1]
    for s, k in [('Biografia', 'bio.biografia'), ('Psicosi', 'bio.psicosi'),
                 ('fisico', 'bio.aspetto'), ('nemici', 'bio.alleati'), ('Note', 'bio.note')]:
        p2.dai(p2.sotto(s), k)
    ingombro(p2)
    SIN, DES = (0, 0.55), (0.55, 1)
    inventario(p2, [
        ('abiti', 'Abiti', SIN, 3),
        ('cintura', 'Cintura', SIN, 3),
        ('armi', 'Armi', SIN, 3),
        ('tasche', 'contenitori', SIN, 5),
        ('nascosti', 'nascosti', SIN, 3),
        ('zaino', 'borsa', DES, 10),
        ('armatura', 'd’armatura', DES, 10),
        ('generico', 'Generico', DES, 3),
    ])

    return fogli


if __name__ == '__main__':
    mappa = json.load(open(CAMPI))
    fuori = {}
    for formato, costruttore in [('mobile', costruisci_mobile), ('desktop', costruisci_desktop)]:
        print(formato)
        with pdfplumber.open(PDF.format(formato)) as pdf:
            parole = [p.extract_words() for p in pdf.pages]
            dim = [(p.width, p.height) for p in pdf.pages]
        fogli = costruttore(mappa[formato], parole, dim)
        nomi, restanti = {}, 0
        for i, f in enumerate(fogli):
            nomi.update(f.nomi)
            if f.liberi:
                restanti += len(f.liberi)
                print(f'  pg{i+1}: {len(f.liberi)} caselle senza nome')
        fuori[formato] = nomi
        print(f'  → {len(nomi)} caselle con nome, {restanti} senza')

    comuni = set(fuori['mobile'].values()) & set(fuori['desktop'].values())
    print(f'\nvoci condivise fra le due schede: {len(comuni)}')
    for f in ('mobile', 'desktop'):
        solo = sorted(set(fuori[f].values()) - comuni)
        if solo:
            print(f'  solo {f} ({len(solo)}): ' + ', '.join(solo[:12]) + (' …' if len(solo) > 12 else ''))
    json.dump(fuori, open(USCITA, 'w'), separators=(',', ':'), sort_keys=True)
    print(f'\nscritto {USCITA}' + (f'  ({len(avvisi)} avvisi)' if avvisi else ''))
