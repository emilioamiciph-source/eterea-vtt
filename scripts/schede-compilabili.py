"""
Rende compilabili le due schede di Eterea trasformando ogni casella
in un campo modulo AcroForm indipendente.

  · caselle normali            -> campo di testo (accetta testo e numeri)
  · colonna "Ing." (ingombro)  -> casella di spunta
  · Stanco/Sanguinante/
    Stordito/Rallentato        -> casella di spunta

Non viene toccata la grafica: si aggiungono solo le annotazioni /Widget.
"""
import json, sys
import pdfplumber
from pypdf import PdfReader, PdfWriter
from pypdf.generic import (
    DictionaryObject, NameObject, NumberObject, TextStringObject,
    ArrayObject, FloatObject, BooleanObject, DecodedStreamObject, IndirectObject,
)

ORIG = '/Users/emilioamici/Sites/eterea-vtt/src/assets/schede/originali/'

# Corpo del testo richiesto: 35 sulla scheda mobile (pagina alta 2532 pt).
# Sulla desktop (pagina alta 842 pt) si usa lo stesso corpo in proporzione,
# altrimenti il testo non entrerebbe nelle caselle da 14 pt.
CORPO_MOBILE  = 35
CORPO_DESKTOP = round(35 * 842 / 2532, 1)
SRC  = '/Users/emilioamici/Sites/eterea-vtt/src/assets/schede/'

# ---------------------------------------------------------------- utility

def rect(x0, y0, x1, y1):
    return ArrayObject([FloatObject(v) for v in (x0, y0, x1, y1)])


def ap_stream(writer, w, h, contenuto):
    """XObject di apparenza (Form) delle dimensioni della casella."""
    st = DecodedStreamObject()
    st.set_data(contenuto.encode('latin-1'))
    st[NameObject('/Type')] = NameObject('/XObject')
    st[NameObject('/Subtype')] = NameObject('/Form')
    st[NameObject('/FormType')] = NumberObject(1)
    st[NameObject('/BBox')] = rect(0, 0, w, h)
    st[NameObject('/Resources')] = DictionaryObject()
    return writer._add_object(st)


def segno_di_spunta(w, h):
    """Spunta disegnata a mano: due segmenti spessi, leggibili anche a 8pt."""
    m = min(w, h)
    s = max(0.8, m * 0.16)
    return (f'q {s:.2f} w 1 J 1 j 0 g\n'
            f'{m*0.22:.2f} {h/2:.2f} m {m*0.42:.2f} {h*0.28:.2f} l '
            f'{m*0.82:.2f} {h*0.75:.2f} l S Q\n')


def campo_testo(writer, pagina_h, box, nome, multilinea, corpo):
    x0, top, x1, bottom = box
    y0, y1 = pagina_h - bottom, pagina_h - top
    a = DictionaryObject()
    a[NameObject('/Type')] = NameObject('/Annot')
    a[NameObject('/Subtype')] = NameObject('/Widget')
    a[NameObject('/FT')] = NameObject('/Tx')
    a[NameObject('/T')] = TextStringObject(nome)
    a[NameObject('/Rect')] = rect(x0 + 0.6, y0 + 0.6, x1 - 0.6, y1 - 0.6)
    a[NameObject('/F')] = NumberObject(4)
    a[NameObject('/DA')] = TextStringObject(f'/Helv {corpo:g} Tf 0 g')
    a[NameObject('/Q')] = NumberObject(1)          # testo centrato
    a[NameObject('/Ff')] = NumberObject(4096 if multilinea else 0)
    a[NameObject('/MK')] = DictionaryObject()
    return writer._add_object(a)


def campo_spunta(writer, pagina_h, box, nome):
    x0, top, x1, bottom = box
    y0, y1 = pagina_h - bottom, pagina_h - top
    w, h = x1 - x0, y1 - y0
    n = DictionaryObject()
    n[NameObject('/Yes')] = ap_stream(writer, w, h, segno_di_spunta(w, h))
    n[NameObject('/Off')] = ap_stream(writer, w, h, '')
    ap = DictionaryObject()
    ap[NameObject('/N')] = n
    a = DictionaryObject()
    a[NameObject('/Type')] = NameObject('/Annot')
    a[NameObject('/Subtype')] = NameObject('/Widget')
    a[NameObject('/FT')] = NameObject('/Btn')
    a[NameObject('/T')] = TextStringObject(nome)
    a[NameObject('/Rect')] = rect(x0, y0, x1, y1)
    a[NameObject('/F')] = NumberObject(4)
    a[NameObject('/V')] = NameObject('/Off')
    a[NameObject('/AS')] = NameObject('/Off')
    a[NameObject('/AP')] = ap
    a[NameObject('/MK')] = DictionaryObject()
    a[NameObject('/DA')] = TextStringObject('/ZaDb 0 Tf 0 g')
    return writer._add_object(a)


def acroform(writer, campi):
    helv = DictionaryObject()
    helv[NameObject('/Type')] = NameObject('/Font')
    helv[NameObject('/Subtype')] = NameObject('/Type1')
    helv[NameObject('/BaseFont')] = NameObject('/Helvetica')
    helv[NameObject('/Encoding')] = NameObject('/WinAnsiEncoding')
    zadb = DictionaryObject()
    zadb[NameObject('/Type')] = NameObject('/Font')
    zadb[NameObject('/Subtype')] = NameObject('/Type1')
    zadb[NameObject('/BaseFont')] = NameObject('/ZapfDingbats')
    fonts = DictionaryObject()
    fonts[NameObject('/Helv')] = writer._add_object(helv)
    fonts[NameObject('/ZaDb')] = writer._add_object(zadb)
    dr = DictionaryObject()
    dr[NameObject('/Font')] = fonts
    af = DictionaryObject()
    af[NameObject('/Fields')] = ArrayObject(campi)
    af[NameObject('/DR')] = dr
    af[NameObject('/DA')] = TextStringObject('/Helv 0 Tf 0 g')
    af[NameObject('/NeedAppearances')] = BooleanObject(True)
    writer._root_object[NameObject('/AcroForm')] = writer._add_object(af)


# ---------------------------------------------------------------- mobile

def costruisci_mobile():
    """I widget esistono già (Canva li esporta condividendo lo stesso campo):
    li stacchiamo dal genitore comune e li rendiamo campi indipendenti."""
    w = PdfWriter(clone_from=ORIG + 'scheda-mobile.pdf')
    campi, conta = [], {'testo': 0, 'spunta': 0}

    for i, pg in enumerate(w.pages):
        H = float(pg.mediabox.top)
        tenuti = []
        for ref in list(pg.get('/Annots') or []):
            o = ref.get_object()
            if str(o.get('/Subtype')) != '/Widget':
                tenuti.append(ref)          # i link del "Menù" restano
                continue
            x0, y0, x1, y1 = [float(v) for v in o['/Rect']]
            bw, bh = x1 - x0, y1 - y0
            box = (x0, H - y1, x1, H - y0)
            spunta = bw < 50 and bh < 50
            n = conta['spunta' if spunta else 'testo'] = conta['spunta' if spunta else 'testo'] + 1
            nome = f'{"Spunta" if spunta else "Campo"}_p{i+1}_{n:03d}'
            nuovo = (campo_spunta(w, H, box, nome) if spunta
                     else campo_testo(w, H, box, nome, bh > 150, CORPO_MOBILE))
            nuovo.get_object()[NameObject('/P')] = pg.indirect_reference
            tenuti.append(nuovo)
            campi.append(nuovo)
        pg[NameObject('/Annots')] = ArrayObject(tenuti)

    acroform(w, campi)
    w.write(SRC + 'scheda-mobile.pdf')
    print('mobile  ->', conta, 'totale', len(campi))


# ---------------------------------------------------------------- desktop

def rileva_caselle(path):
    """Le caselle sono curve bianche con bordo: le ricaviamo dalla grafica."""
    pagine = []
    with pdfplumber.open(path) as pdf:
        for p in pdf.pages:
            trovate = []
            for c in p.curves:
                if not c.get('fill'):
                    continue
                f = c.get('non_stroking_color')
                if not f or tuple(round(v, 2) for v in f) != (1.0, 1.0, 1.0):
                    continue
                bw, bh = c['x1'] - c['x0'], c['bottom'] - c['top']
                if bw < 6 or bh < 6 or bw > 600 or bh > 220:
                    continue
                trovate.append((c['x0'], c['top'], c['x1'], c['bottom']))
            uniche = []
            for b in sorted(trovate, key=lambda t: (t[1], t[0])):
                if any(all(abs(b[k] - u[k]) < 2 for k in range(4)) for u in uniche):
                    continue
                uniche.append(b)
            pagine.append(uniche)
    return pagine


def costruisci_desktop():
    caselle = rileva_caselle(ORIG + 'scheda-desktop.pdf')
    w = PdfWriter(clone_from=ORIG + 'scheda-desktop.pdf')
    campi, conta = [], {'testo': 0, 'spunta': 0}

    for i, pg in enumerate(w.pages):
        H = float(pg.mediabox.top)
        tenuti = list(pg.get('/Annots') or [])
        for box in caselle[i]:
            bw, bh = box[2] - box[0], box[3] - box[1]
            spunta = bw < 11 and bh < 11        # solo le caselline da 8pt
            n = conta['spunta' if spunta else 'testo'] = conta['spunta' if spunta else 'testo'] + 1
            nome = f'{"Spunta" if spunta else "Campo"}_p{i+1}_{n:03d}'
            nuovo = (campo_spunta(w, H, box, nome) if spunta
                     else campo_testo(w, H, box, nome, bh > 40, CORPO_DESKTOP))
            nuovo.get_object()[NameObject('/P')] = pg.indirect_reference
            tenuti.append(nuovo)
            campi.append(nuovo)
        pg[NameObject('/Annots')] = ArrayObject(tenuti)

    acroform(w, campi)
    w.write(SRC + 'scheda-desktop.pdf')
    print('desktop ->', conta, 'totale', len(campi))


if __name__ == '__main__':
    costruisci_mobile()
    costruisci_desktop()
