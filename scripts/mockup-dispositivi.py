"""
Prepara il mockup dei dispositivi per la pagina d'ingresso.

Il file di partenza ha i dispositivi su fondo bianco: qui il fondo
viene tolto (riempimento dai bordi, così le parti chiare degli schermi
restano intatte) e l'immagine viene raddrizzata, perché il generatore
del mockup l'aveva prodotta specchiata.
"""
import os
import sys
from collections import deque

from PIL import Image

SORGENTE = os.path.expanduser('~/Desktop/Senza titolo - 30 luglio 2026, 08.50.05-2.png')
DESTINAZIONE = os.path.join(os.path.dirname(os.path.abspath(__file__)),
                            '..', 'src', 'assets', 'mockup', 'dispositivi.webp')
LARGHEZZA = 1200
# Soglia prudente: il piedistallo del monitor è grigio chiarissimo, quasi
# come il fondo. Alzando l'aggressività sparirebbe anche lui, quindi si
# preferisce lasciare l'ombra morbida, che sul fondo scuro legge come alone
# — lo stesso effetto del mockup di riferimento.
SOGLIA = 238        # da qui in su il pixel è fondo
NEUTRO = 16         # scarto massimo fra i canali perché sia grigio/bianco
SFUMA = 34          # ampiezza della sfumatura sul bordo


def scontorna(im: Image.Image) -> Image.Image:
    """Toglie il fondo bianco partendo dai bordi, senza intaccare
    le zone chiare interne ai dispositivi."""
    im = im.convert('RGBA')
    w, h = im.size
    px = im.load()

    fondo = bytearray(w * h)
    coda = deque()

    def chiaro(x, y):
        r, g, b, _ = px[x, y]
        return min(r, g, b) >= SOGLIA and max(r, g, b) - min(r, g, b) <= NEUTRO

    for x in range(w):
        for y in (0, h - 1):
            if not fondo[y * w + x] and chiaro(x, y):
                fondo[y * w + x] = 1
                coda.append((x, y))
    for y in range(h):
        for x in (0, w - 1):
            if not fondo[y * w + x] and chiaro(x, y):
                fondo[y * w + x] = 1
                coda.append((x, y))

    while coda:
        x, y = coda.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < w and 0 <= ny < h and not fondo[ny * w + nx] and chiaro(nx, ny):
                fondo[ny * w + nx] = 1
                coda.append((nx, ny))

    # Il fondo sparisce del tutto: l'ombra chiara che vi era disegnata non
    # deve trasformarsi in un alone luminoso sul fondo scuro della pagina.
    for y in range(h):
        riga = y * w
        for x in range(w):
            r, g, b, a = px[x, y]
            if fondo[riga + x]:
                px[x, y] = (r, g, b, 0)
            else:
                chiarezza = min(r, g, b)
                # ciò che resta di chiaro e neutro è ombra: si sfuma, così
                # l'alone digrada invece di finire di netto
                if chiarezza > SOGLIA - SFUMA and max(r, g, b) - chiarezza <= NEUTRO:
                    quota = (chiarezza - (SOGLIA - SFUMA)) / SFUMA
                    px[x, y] = (r, g, b, int(a * max(0.0, 1 - quota)))
    return im


if __name__ == '__main__':
    if not os.path.exists(SORGENTE):
        sys.exit(f'Manca il file di partenza:\n  {SORGENTE}')

    im = Image.open(SORGENTE)
    im = scontorna(im)
    # il mockup era specchiato: così le scritte dell'app si leggono
    im = im.transpose(Image.FLIP_LEFT_RIGHT)
    ritaglio = im.getbbox()
    if ritaglio:
        im = im.crop(ritaglio)
    im = im.resize((LARGHEZZA, round(im.height * LARGHEZZA / im.width)), Image.LANCZOS)

    os.makedirs(os.path.dirname(DESTINAZIONE), exist_ok=True)
    im.save(DESTINAZIONE, 'WEBP', quality=86, method=6)
    print(im.size, round(os.path.getsize(DESTINAZIONE) / 1024), 'kB')
