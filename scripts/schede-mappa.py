"""
Prepara le schede per l'editor HTML dell'app.

Da ciascun PDF compilabile ricava:
  · l'immagine di ogni pagina (WebP)  -> src/assets/schede/pagine/
  · la mappa dei campi in coordinate  -> src/data/schede-campi.json
    normalizzate 0..1 (x, y, larghezza, altezza) con il tipo del campo.

Così l'app disegna la scheda come immagine e ci sovrappone veri campi HTML:
compilabili su iPhone, Android e desktop, dove il visualizzatore PDF del
browser non permette di scrivere.
"""
import json
import os

import pypdfium2 as pdfium
from pypdf import PdfReader

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SRC = os.path.join(BASE, 'src', 'assets', 'schede')
PAGINE = os.path.join(SRC, 'pagine')
DATI = os.path.join(BASE, 'src', 'data', 'schede-campi.json')

# larghezza di rendering: circa i pixel fisici di un telefono retina
LARGHEZZA = {'mobile': 1170, 'desktop': 1400}


def estrai(formato):
    pdf = os.path.join(SRC, f'scheda-{formato}.pdf')
    r = PdfReader(pdf)
    doc = pdfium.PdfDocument(pdf)
    pagine = []
    indice = {p.indirect_reference.idnum: i for i, p in enumerate(r.pages)}

    for i, pg in enumerate(r.pages):
        W = float(pg.mediabox.right) - float(pg.mediabox.left)
        H = float(pg.mediabox.top) - float(pg.mediabox.bottom)

        scala = LARGHEZZA[formato] / W
        img = doc[i].render(scale=scala).to_pil().convert('RGB')
        nome = f'{formato}-{i + 1}.webp'
        img.save(os.path.join(PAGINE, nome), 'WEBP', quality=82, method=6)

        campi, salti = [], []
        for a in pg.get('/Annots') or []:
            o = a.get_object()
            # collegamenti interni: il "Menù" della scheda mobile
            if str(o.get('/Subtype')) == '/Link':
                azione = o.get('/A')
                dest = azione.get('/D') if azione else o.get('/Dest')
                meta = indice.get(dest[0].idnum) if dest else None
                if meta is None:
                    continue
                lx0, ly0, lx1, ly1 = [float(v) for v in o['/Rect']]
                salti.append({
                    'a': meta,
                    'x': round(lx0 / W, 5), 'y': round((H - ly1) / H, 5),
                    'w': round((lx1 - lx0) / W, 5), 'h': round((ly1 - ly0) / H, 5),
                })
                continue
            if str(o.get('/Subtype')) != '/Widget':
                continue
            x0, y0, x1, y1 = [float(v) for v in o['/Rect']]
            spunta = str(o.get('/FT')) == '/Btn'
            multi = bool(int(o.get('/Ff', 0)) & 4096)
            campi.append({
                'id': str(o['/T']),
                't': 's' if spunta else ('m' if multi else 't'),
                'x': round(x0 / W, 5),
                'y': round((H - y1) / H, 5),
                'w': round((x1 - x0) / W, 5),
                'h': round((y1 - y0) / H, 5),
            })

        # ordine di tabulazione: dall'alto al basso, da sinistra a destra
        campi.sort(key=lambda c: (round(c['y'] * 220), c['x']))
        pagine.append({
            'img': nome,
            'w': round(W, 2), 'h': round(H, 2),
            'campi': campi, 'salti': salti,
        })
        print(f'  {nome}  {img.size[0]}x{img.size[1]}  campi {len(campi)}  salti {len(salti)}')

    return pagine


if __name__ == '__main__':
    os.makedirs(PAGINE, exist_ok=True)
    fuori = {}
    for f in ('mobile', 'desktop'):
        print(f)
        fuori[f] = estrai(f)
    with open(DATI, 'w') as fp:
        json.dump(fuori, fp, separators=(',', ':'))
    peso = sum(os.path.getsize(os.path.join(PAGINE, p['img']))
               for v in fuori.values() for p in v)
    print(f'\nimmagini {peso/1e6:.2f} MB · mappa {os.path.getsize(DATI)/1e3:.0f} kB')
