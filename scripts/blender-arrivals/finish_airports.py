"""Writes each city's airport street front from the Blender renders (airport.py): the terminal's name board in the
city's colour, at dusk or at night. Writes assets/arrivals/<city>/jet.jpg and the shared assets/arrivals/jet.jpg.

    python scripts/blender-arrivals/finish_airports.py
"""
import json
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
SRC = os.path.join(ROOT, 'outputs', 'blender-arrivals')
FONT = os.path.join(ROOT, 'scripts', 'blender', 'fonts', 'InterDisplay-Bold.otf')
K = 1.5  # pixels per art unit

# city: (name on the board, code, light, board colour) — the names and colours of the painted fronts they replace
AIRPORTS = {
    None: ('Departures', '', 'dusk', '#2a2440'),
    'poppywood': ('Poppywood International', 'PWD', 'dusk', '#E8664F'),
    'seoul': ('Incheon Airport', 'ICN', 'dusk', '#1E3A6A'),
    'london': ('Heathrow', 'LHR', 'night', '#4A2A6A'),
    'atlanta': ('Hartsfield–Jackson', 'ATL', 'dusk', '#1E4A52'),
    'tokyo': ('Haneda', 'HND', 'dusk', '#B8283A'),
    'paris': ('Charles de Gaulle', 'CDG', 'dusk', '#1E2A5A'),
    'lagos': ('Murtala Muhammed', 'LOS', 'dusk', '#1E7A4A'),
    'rio': ('Galeão', 'GIG', 'dusk', '#F2A21E'),
    'newyork': ('JFK', 'JFK', 'night', '#1E2A44'),
}


def spaced(d, xy, text, font, fill, spacing):
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=font, fill=fill, anchor='lm')
        x += d.textlength(ch, font=font) + spacing


def width(d, text, font, spacing):
    return sum(d.textlength(ch, font=font) + spacing for ch in text) - spacing


def front(city):
    name, code, light, colour = AIRPORTS[city]
    pts = json.load(open(os.path.join(SRC, 'airport-points.json')))
    im = Image.open(os.path.join(SRC, f'airport-{light}.png')).convert('RGB')
    x0, x1, y0, y1 = [v * K for v in pts['board']]
    pad = 3
    board = Image.new('RGBA', im.size)
    d = ImageDraw.Draw(board)
    d.rectangle((x0 + pad, y0 + pad, x1 - pad, y1 - pad), fill=colour)
    d.rectangle((x0 + pad, y1 - pad - 4, x1 - pad, y1 - pad), fill=(0, 0, 0, 70))
    text = name.upper()
    size, spacing = 44, 7
    f = ImageFont.truetype(FONT, size)
    cf = ImageFont.truetype(FONT, 26)
    cw = width(d, code, cf, 3) if code else 0
    room = (x1 - x0) - 2 * pad - 44 - (cw + 30 if code else 0)
    while width(d, text, f, spacing) > room and size > 18:
        size -= 1
        spacing = max(2, size * 0.16)
        f = ImageFont.truetype(FONT, size)
    cy = (y0 + y1) / 2 - 1
    spaced(d, (x0 + pad + 22, cy), text, f, '#ffffff', spacing)
    if code:
        spaced(d, (x1 - pad - 22 - cw, cy), code, cf, (255, 255, 255, 190), 3)
    glow = board.filter(ImageFilter.GaussianBlur(14 if light == 'night' else 8))
    im = im.convert('RGBA')
    im.alpha_composite(glow)
    im.alpha_composite(board)
    out = os.path.join(ROOT, 'assets', 'arrivals', *( [city] if city else []), 'jet.jpg')
    im.convert('RGB').save(out, quality=86, optimize=True, progressive=True)
    print('wrote', out, os.path.getsize(out))


if __name__ == '__main__':
    for c in AIRPORTS:
        front(c)
    pts = json.load(open(os.path.join(SRC, 'airport-points.json')))
    print('sign box for entrance-plan FRONTS:', [round(v) for v in pts['board']], 'door', pts['door'], 'sill', pts['sill'])
