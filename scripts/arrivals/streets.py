"""Street fronts for the arrival scene, drawn with the Essential Popstar 2.5 place kit (kit.py, copied from
ArtSource/Places/kit). Each is 1200 x 800: the building front stands on the pavement line y=440, the pavement
runs to the kerb at y=600 and the street fills the rest. The entrance is centred on DOOR_X; the carpet runs from
it to the kerb and the crowd stands either side of it in three rows.

    python3 scripts/arrivals/streets.py            # all of them
    python3 scripts/arrivals/streets.py club       # one

writes assets/arrivals/<id>.jpg (1800 x 1200) with headless Chrome (CHROME=<path to chrome> to use another one).
"""
import os, sys, subprocess, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

DOOR_X, DOOR_W, DOOR_H = 820, 128, 196
# a door this tall keeps its frame below the trim of a default canopy, so the name on the canopy stays readable
UNDER_CANOPY = DOOR_H - 26
KERB = 600
CHROME = os.environ.get("CHROME", shutil.which("google-chrome") or "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")


# ---------- shared street pieces ----------
def night_sky(s, kind="night", seed=3, lights="#FFD98A"):
    s.add(rect(0, 0, 1200, F, sky(s, kind)))
    for i, (x, y, r) in enumerate(((90, 40, 1.6), (240, 80, 1.2), (410, 30, 1.4), (530, 95, 1), (700, 55, 1.6), (880, 25, 1.2), (1010, 85, 1.4), (1140, 45, 1))):
        s.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#FFFFFF" opacity=".8"/>')
    s.add(skyline(s, 0, 70, 1200, 150, "#140F2C", lights, seed))


def pavement(s, top="#59546B", bottom="#3E3A50", seam="#2C2938"):
    s.add(rect(0, F, 1200, KERB - F, s.lin((0, top), (1, bottom))))
    s.add(rect(0, F, 1200, KERB - F, "#fff", extra='filter="url(#concrete)" opacity=".8"'))
    # paving slabs: rows widen towards the viewer, joints fan out from the building
    g = [f'<g stroke="{seam}" stroke-width="1.4" opacity=".55">']
    for y in (468, 502, 546):
        g.append(f'<line x1="0" y1="{y}" x2="1200" y2="{y}"/>')
    for i in range(-2, 14):
        x = i * 100
        g.append(f'<line x1="{x}" y1="{F}" x2="{600 + (x - 600) * 1.35}" y2="{KERB}"/>')
    g.append("</g>")
    s.add("".join(g))
    s.add(rect(0, F, 1200, 26, s.lin((0, "#140C08", .38), (1, "#140C08", 0))))


def street(s):
    s.add(rect(0, KERB, 1200, 14, s.lin((0, "#9C98AA"), (1, "#6B6780"))))
    s.add(rect(0, KERB, 1200, 2, "#C9C5D6"))
    s.add(rect(0, KERB + 14, 1200, 800 - KERB - 14, s.lin((0, "#262331"), (1, "#14121C"))))
    s.add(rect(0, KERB + 14, 1200, 800 - KERB - 14, "#fff", extra='filter="url(#concrete)" opacity=".5"'))
    s.add(rect(0, KERB + 14, 1200, 18, s.lin((0, "#000", .4), (1, "#000", 0))))
    for x in range(-40, 1240, 150):
        s.add(rect(x, 742, 80, 7, "#E9E1C2", 2, 'opacity=".75"'))


def carpet(s, colour=("#B3152E", "#D0213D", "#8C0E22"), edge="#E8C46E"):
    top_l, top_r = DOOR_X - DOOR_W / 2 - 6, DOOR_X + DOOR_W / 2 + 6
    bot_l, bot_r = DOOR_X - 105, DOOR_X + 105
    g = s.lin((0, colour[0]), (.5, colour[1]), (1, colour[2]))
    d = f"M{top_l} {F} L{top_r} {F} L{bot_r} {KERB} L{bot_l} {KERB}Z"
    s.add(path(d, g))
    s.add(path(d, "#fff", 'filter="url(#grain)" opacity="1.4"'))
    s.add(path(f"M{top_l} {F} L{bot_l} {KERB}", "none", f'stroke="{edge}" stroke-width="3"'))
    s.add(path(f"M{top_r} {F} L{bot_r} {KERB}", "none", f'stroke="{edge}" stroke-width="3"'))


def stanchions(s, gold="#D4A84E", rope="#B3264F"):
    """Posts along both sides of the carpet, roped together, smaller towards the building."""
    for side in (-1, 1):
        pts = []
        for t in (.08, .36, .66, .96):
            y = F + (KERB - F) * t
            x = DOOR_X + side * (DOOR_W / 2 + 26 + (105 - DOOR_W / 2) * t + 10)
            pts.append((x, y, .72 + .38 * t))
        for (ax, ay, ak), (bx, by, bk) in zip(pts, pts[1:]):
            s.add(path(f"M{ax} {ay - 52 * ak} Q{(ax + bx) / 2} {(ay + by) / 2 - 26 * (ak + bk) / 2} {bx} {by - 52 * bk}", "none", f'stroke="{rope}" stroke-width="{8 * (ak + bk) / 2}" stroke-linecap="round"'))
        for x, y, k in pts:
            s.add(ell(x, y, 14 * k, 4 * k, "#2A1C12", 'opacity=".35" filter="url(#soft)"'))
            s.add(rect(x - 3 * k, y - 62 * k, 6 * k, 62 * k, gold))
            s.add(ell(x, y - 2, 12 * k, 4 * k, gold))
            s.add(f'<circle cx="{x}" cy="{y - 66 * k}" r="{7 * k}" fill="{gold}"/>')


def door(s, frame, glass="#1B1426", glow_c="#FFD9A0", double=True, arch=False, h=DOOR_H):
    """`h` shortens the door so its frame clears a sign or awning above it (UNDER_CANOPY under a default canopy)."""
    x0, y0 = DOOR_X - DOOR_W / 2, F - h
    s.add(glow(s, DOOR_X, F - h / 2, DOOR_W * 1.1, h * .75, glow_c, .35))
    if arch:
        s.add(path(f"M{x0 - 12} {F} V{y0 + 30} Q{DOOR_X} {y0 - 50} {x0 + DOOR_W + 12} {y0 + 30} V{F}Z", frame))
        s.add(path(f"M{x0} {F} V{y0 + 34} Q{DOOR_X} {y0 - 32} {x0 + DOOR_W} {y0 + 34} V{F}Z", glass))
    else:
        s.add(rect(x0 - 12, y0 - 12, DOOR_W + 24, h + 12, frame, 4))
        s.add(rect(x0, y0, DOOR_W, h, glass, 2))
    # warm light spilling through the glass
    s.add(rect(x0 + 6, y0 + 10, DOOR_W - 12, h - 10, s.lin((0, glow_c, .12), (1, glow_c, .5)), 2))
    if double:
        s.add(rect(DOOR_X - 1.5, y0 + 4, 3, h - 4, frame))
        for x in (DOOR_X - 14, DOOR_X + 9):
            s.add(rect(x, F - h / 2 - 22, 5, 44, "#E8C46E", 2))
    s.add(rect(x0 - 20, F - 6, DOOR_W + 40, 6, "#000", 0, 'opacity=".25"'))


def canopy(s, colour, trim, text_s=None, text_c="#fff", depth=34, lift=0):
    """`lift` raises it clear of a tall (arched) door."""
    x0, x1, y = DOOR_X - DOOR_W / 2 - 62, DOOR_X + DOOR_W / 2 + 62, F - DOOR_H - 34 - lift
    s.add(path(f"M{x0} {y} H{x1} L{x1 + 18} {y + depth} H{x0 - 18}Z", colour))
    s.add(rect(x0 - 18, y + depth, x1 - x0 + 36, 7, trim))
    s.add(rect(x0 - 18, y + depth + 7, x1 - x0 + 36, 10, s.lin((0, "#000", .3), (1, "#000", 0))))
    if text_s:
        s.add(text(DOOR_X, y + depth - 10, text_s, 13, text_c, 800, 3))


def windows(s, xs, y, w, h, frame, glow_c, interior=None, mullion=True):
    for x in xs:
        s.add(rect(x - 6, y - 6, w + 12, h + 12, frame, 3))
        s.add(rect(x, y, w, h, s.lin((0, "#2A1F3E"), (1, "#3B2A4E"))))
        s.add(rect(x, y, w, h, s.lin((0, glow_c, .5), (1, glow_c, .15))))
        if interior:
            s.add(interior(x, y, w, h))
        if mullion:
            s.add(rect(x + w / 2 - 1.5, y, 3, h, frame))
        s.add(path(f"M{x} {y + h} L{x + w * .35} {y} H{x + w * .5} L{x + w * .15} {y + h}Z", "#fff", 'opacity=".07"'))


def lamp(s, x, colour="#FFE3A6"):
    s.add(rect(x - 3, 200, 6, F + 70 - 200, "#1E1A2A"))
    s.add(ell(x, F + 70, 14, 4, "#000", 'opacity=".35" filter="url(#soft)"'))
    s.add(path(f"M{x} 204 q0 -18 22 -18 h10", "none", 'stroke="#1E1A2A" stroke-width="5"'))
    s.add(rect(x + 26, 184, 18, 14, "#1E1A2A", 3))
    s.add(glow(s, x + 35, 200, 70, 60, colour, .55))
    s.add(ell(x + 35, 199, 8, 3, colour))


def finish(s):
    contact(s, .25)
    s.add(rect(0, 0, 1200, 800, s.rad((.62, "#000", 0), (1, "#05030A", .45), cy=.5, r=.78)))
    return s


def building(s, top, bottom, x0=40, x1=1160, roof=70, cornice="#000", cornice_op=.25):
    s.add(rect(x0, roof, x1 - x0, F - roof, s.lin((0, top), (1, bottom))))
    s.add(rect(x0 - 10, roof - 12, x1 - x0 + 20, 16, cornice, 2, f'opacity="{cornice_op}"'))
    s.add(rect(x0, F - 40, x1 - x0, 40, s.lin((0, "#000", 0), (1, "#000", .22))))


# ---------- the venues ----------
def label():
    s = Svg(); night_sky(s, "dusk", 5)
    building(s, "#F4D9C6", "#E6BFA6", roof=90, cornice="#C77E5E", cornice_op=.9)
    s.add(rect(40, 150, 1120, 8, "#D99677"))
    peach = '<circle cx="0" cy="0" r="17" fill="#FF9E7A"/><path d="M0 -15 q8 -14 20 -12 q-6 10 -20 12z" fill="#5AA36E"/><path d="M-6 -10 q-6 10 0 22" stroke="#E8795A" stroke-width="2.5" fill="none"/>'
    s.add(f'<g transform="translate(566 122)">{peach}</g>')
    s.add(text(760, 133, "PEACH RECORDS", 34, "#2B2235", 900, 8))
    def gold_disc(x, y, w, h):
        out = ""
        for i in range(2):
            cx = x + w * (.3 + .4 * i)
            out += rect(cx - 22, y + 40, 44, 44, "#3B2C24", 2) + f'<circle cx="{cx}" cy="{y + 62}" r="15" fill="#E8C46E"/><circle cx="{cx}" cy="{y + 62}" r="4" fill="#3B2C24"/>'
        return out
    windows(s, (90, 330), 215, 210, 175, "#B8714F", "#FFD9A6", gold_disc)
    windows(s, (980,), 215, 140, 175, "#B8714F", "#FFD9A6", None)
    canopy(s, "#E8795A", "#B8553A", "RECORDS", "#FFF5EC")
    door(s, "#B8714F", "#2A1F2E", "#FFD9A6")
    s.add(plant(s, 700, "#F0E6DA", "#3F8A55", .55) + plant(s, 940, "#F0E6DA", "#3F8A55", .55))
    pavement(s); carpet(s, ("#E8795A", "#F08E6C", "#C95E40"), "#FFE3C8"); stanchions(s, "#E8C46E", "#B8553A"); street(s)
    lamp(s, 30); lamp(s, 1130)
    return finish(s)


def arena():
    s = Svg(); night_sky(s, "night", 8)
    for x, tx, c in ((200, 120, "#3EE7FF"), (520, 640, "#FF3EA5"), (980, 1080, "#B45CFF")):
        g = s.lin((0, c, 0), (1, c, .28))
        s.add(path(f"M{tx - 50} 0 L{tx + 50} 0 L{x + 8} {F - 250} L{x - 8} {F - 250}Z", g))
    building(s, "#2A2446", "#1A1530", x0=0, x1=1200, roof=110, cornice="#8A5CFF", cornice_op=.9)
    # the big screen
    s.add(rect(150, 140, 520, 170, "#0C0818", 6))
    led = s.lin((0, "#6B2BD6"), (.45, "#D6338F"), (1, "#FF8A4C"), x2=1, y2=0)
    s.add(rect(162, 152, 496, 146, led, 3))
    s.add(rect(162, 152, 496, 146, s.pattern(8, 8, '<rect width="8" height="8" fill="none" stroke="#0C0818" stroke-width="1.6"/>'), 3, 'opacity=".75"'))
    # the show on the screen and the arena's name on the marquee are written live (entrance-signs.tsx)
    s.add(glow(s, 410, 225, 330, 130, "#D6338F", .3))
    # marquee bulbs over the entrance
    s.add(rect(DOOR_X - 150, 150, 300, 64, "#120D22", 6, 'stroke="#E8C46E" stroke-width="4"'))
    for i in range(16):
        x = DOOR_X - 140 + i * 18.6
        s.add(f'<circle cx="{x}" cy="144" r="4" fill="#FFE6A8"/><circle cx="{x}" cy="220" r="4" fill="#FFE6A8"/>')
    for x in (1010, 1110):
        s.add(rect(x - 30, 140, 60, 230, s.lin((0, "#FF3EA5"), (1, "#8A5CFF")), 3) + text(x, 260, "LIVE", 18, "#fff", 900, 3, f'transform="rotate(-90 {x} 255)"'))
    door(s, "#8A5CFF", "#120D22", "#C9A7FF")
    pavement(s, "#4B4760", "#33304A"); carpet(s, ("#5E2BA8", "#7B3CD6", "#401A7A"), "#C9A7FF"); stanchions(s, "#C9A7FF", "#5E2BA8"); street(s)
    lamp(s, 60, "#C9A7FF")
    reflection(s, 150, 520, "#D6338F", .2)
    return finish(s)


def studio():
    s = Svg(); night_sky(s, "night", 12, "#9FF3EE")
    building(s, "#2B3542", "#1C2530", roof=80, cornice="#3FD0C9", cornice_op=.7)
    # corrugated cladding
    s.add(rect(40, 80, 1120, F - 80, s.pattern(14, 10, '<rect width="14" height="10" fill="none"/><line x1="0" y1="0" x2="0" y2="10" stroke="#3A4656" stroke-width="2"/>'), extra='opacity=".6"'))
    s.add(text(420, 160, "STARLIGHT STUDIOS", 40, "#9FF3EE", 900, 8, 'filter="url(#neon)"'))
    s.add(text(420, 160, "STARLIGHT STUDIOS", 40, "#E8FFFD", 900, 8, 'opacity=".5"'))
    s.add(rect(DOOR_X - 70, 168, 140, 44, "#2A0B12", 6, 'stroke="#FF4A5E" stroke-width="3"'))
    s.add(text(DOOR_X, 199, "ON AIR", 24, "#FF6B7A", 900, 6, 'filter="url(#neon)"'))
    def booth(x, y, w, h):
        return rect(x + 20, y + h - 60, w - 40, 22, "#1C2530", 3) + "".join(rect(x + 30 + i * 18, y + h - 56, 10, 12, c, 2) for i, c in enumerate(("#3FD0C9", "#FF4A5E", "#E8C46E", "#3FD0C9", "#9FF3EE")))
    windows(s, (90, 330), 230, 200, 140, "#141B23", "#9FF3EE", booth)
    # roller door for gear loading
    s.add(rect(990, 250, 140, 190, "#3A4656", 2))
    s.add(rect(990, 250, 140, 190, s.pattern(10, 12, '<line x1="0" y1="11" x2="10" y2="11" stroke="#25303C" stroke-width="2"/>')))
    door(s, "#3FD0C9", "#0E151D", "#9FF3EE", double=False)
    pavement(s, "#4C5563", "#343C49"); carpet(s, ("#1E6E6A", "#2A8C86", "#145452"), "#9FF3EE"); stanchions(s, "#9FF3EE", "#1E6E6A"); street(s)
    lamp(s, 60, "#9FF3EE")
    return finish(s)


def club():
    s = Svg(); night_sky(s, "night", 21, "#FF9CC6")
    building(s, "#1D0F38", "#120A24", roof=60, cornice="#FF3EA5", cornice_op=.8)
    s.add(rect(40, 60, 1120, F - 60, s.pattern(40, 40, '<path d="M0 20 L20 0 L40 20 L20 40Z" fill="none" stroke="#3A1F5E" stroke-width="1.5"/><circle cx="20" cy="20" r="2" fill="#5A3A86"/>'), extra='opacity=".75"'))
    s.add(text(DOOR_X, 170, "VELOUR", 72, "#FF5FB7", 900, 16, 'filter="url(#neon)"'))
    s.add(text(DOOR_X, 170, "VELOUR", 72, "#FFE3F2", 900, 16, 'opacity=".55"'))
    s.add(path(f"M{DOOR_X - 170} 192 h340", "none", 'stroke="#3EE7FF" stroke-width="3" filter="url(#neon)"'))
    s.add(text(DOOR_X, 216, "MEMBERS &amp; GUESTS", 13, "#3EE7FF", 700, 6))
    # porthole windows glowing from the dance floor
    for x, c in ((140, "#FF3EA5"), (300, "#3EE7FF"), (460, "#B45CFF")):
        s.add(f'<circle cx="{x}" cy="290" r="52" fill="#0C0818" stroke="#B45CFF" stroke-width="6"/>')
        s.add(f'<circle cx="{x}" cy="290" r="46" fill="{s.rad((0, c, .9), (1, c, .15))}"/>')
    s.add(glow(s, 300, 290, 330, 120, "#B45CFF", .25))
    # padded velvet door
    s.add(glow(s, DOOR_X, F - DOOR_H / 2, 140, 160, "#FF3EA5", .3))
    s.add(rect(DOOR_X - DOOR_W / 2 - 12, F - DOOR_H - 12, DOOR_W + 24, DOOR_H + 12, "#FF3EA5", 6, 'filter="url(#neon)"'))
    door(s, "#FF3EA5", "#1A0B1F", "#FF9CC6", double=False)
    s.add(rect(DOOR_X - DOOR_W / 2 + 10, F - DOOR_H + 14, DOOR_W - 20, DOOR_H - 24, s.pattern(24, 24, '<path d="M0 12 L12 0 L24 12 L12 24Z" fill="none" stroke="#5E1238" stroke-width="2"/>'), 2, 'opacity=".8"'))
    pavement(s, "#3A3450", "#252034"); carpet(s, ("#5E1238", "#8E1F55", "#3E0A24"), "#FF9CC6"); stanchions(s, "#E8C46E", "#C8306A"); street(s)
    reflection(s, DOOR_X - 150, 300, "#FF3EA5", .2)
    return finish(s)


def events():
    s = Svg(); night_sky(s, "night", 30)
    for x, tx in ((240, 120), (1000, 1120), (620, 560)):
        g = s.lin((0, "#FFF2C4", 0), (1, "#FFF2C4", .3))
        s.add(path(f"M{tx - 60} 0 L{tx + 60} 0 L{x + 10} {F - 300} L{x - 10} {F - 300}Z", g))
    building(s, "#F3ECE1", "#E1D5C2", roof=100, cornice="#C9A45A", cornice_op=1)
    s.add(path("M360 100 L600 40 L840 100Z", "#EDE3D3") + path("M360 100 L600 40 L840 100", "none", 'stroke="#C9A45A" stroke-width="5"'))
    # the hall's name, the awning and the boards are written live for the city and this week's event (entrance-signs.tsx)
    # columns
    for x in range(110, 1160, 150):
        if abs(x - DOOR_X) < 110:
            continue
        s.add(rect(x - 20, 170, 40, F - 170, s.lin((0, "#FFFFFF"), (.5, "#ECE3D4"), (1, "#D4C7B0"), x2=1, y2=0)))
        for k in range(1, 4):
            s.add(rect(x - 20 + k * 10, 176, 2, F - 182, "#C8B999", 0, 'opacity=".6"'))
        s.add(rect(x - 28, 162, 56, 12, "#E4D8C2") + rect(x - 28, F - 12, 56, 12, "#E4D8C2"))
    # step-and-repeat boards between columns
    for x0 in (155, 455):
        s.add(rect(x0, 230, 140, 180, "#F7F5FA", 2, 'stroke="#D8D2E6" stroke-width="2"'))
    canopy(s, "#7D0B20", "#C9A45A", lift=40)
    door(s, "#B08A3E", "#3B1A1A", "#FFE2A6", arch=True)
    pavement(s, "#4A4458", "#2E2A3A"); carpet(s); stanchions(s); street(s)
    lamp(s, 30, "#FFE2A6"); lamp(s, 1130, "#FFE2A6")
    return finish(s)


def home():
    s = Svg(); night_sky(s, "dusk", 40)
    building(s, "#E8DCC8", "#D3C4AB", roof=40, cornice="#B08A3E", cornice_op=.9)
    def apt(x, y, w, h):
        return rect(x + 8, y + h - 18, w - 16, 6, "#B08A3E", 2, 'opacity=".6"')
    for row, y in enumerate((70, 170)):
        windows(s, [90 + i * 140 for i in range(8) if abs(90 + i * 140 + 45 - DOOR_X) > 60 or row == 0], y, 90, 70, "#B8A98F", "#FFE7C2", apt)
    windows(s, (90, 230, 370, 510), 290, 90, 110, "#B8A98F", "#FFE7C2", None)
    windows(s, (1030,), 290, 90, 110, "#B8A98F", "#FFE7C2", None)
    canopy(s, "#2B2235", "#B08A3E")  # the building's name is written live
    door(s, "#B08A3E", "#2A221C", "#FFE7C2", h=UNDER_CANOPY)
    s.add(plant(s, 700, "#2B2235", "#3F8A55", .6) + plant(s, 940, "#2B2235", "#3F8A55", .6))
    pavement(s, "#5A5566", "#3E3A4A"); carpet(s, ("#2B2235", "#3B3048", "#1E1726"), "#B08A3E"); street(s)
    lamp(s, 30); lamp(s, 1130)
    return finish(s)


def backlot():
    s = Svg(); night_sky(s, "night", 47, "#FFE2A6")
    # searchlights sweeping over the lot
    for x, tx in ((300, 140), (980, 1140)):
        g = s.lin((0, "#FFF2C4", 0), (1, "#FFF2C4", .32))
        s.add(path(f"M{tx - 55} 0 L{tx + 55} 0 L{x + 9} {F - 260} L{x - 9} {F - 260}Z", g))
    # the water tower behind the stages
    s.add(rect(150, 40, 150, 92, s.lin((0, "#C9C2B4"), (1, "#9C9486")), 10) + path("M140 44 L225 8 L310 44Z", "#8A8276"))
    s.add(text(225, 98, "BACKLOT", 22, "#3A2A2A", 900, 4))
    for x in (165, 285):
        s.add(rect(x - 3, 130, 6, 80, "#6E675C"))
    s.add(path("M168 140 L282 200 M282 140 L168 200", "none", 'stroke="#6E675C" stroke-width="3"'))
    # the sound stage: a tall hangar with a curved roof and a big painted number
    s.add(path(f"M40 {F} V150 Q600 70 1160 150 V{F}Z", s.lin((0, "#E9E1D2"), (1, "#C9BEA9"))))
    s.add(path("M40 150 Q600 70 1160 150", "none", 'stroke="#A89A80" stroke-width="10"'))
    for x in range(80, 1160, 60):
        s.add(rect(x, 150, 2, F - 150, "#BCAF96", 0, 'opacity=".55"'))
    s.add(text(300, 300, "7", 150, "#B3152E", 900, 0, 'opacity=".9"'))
    s.add(text(300, 340, "SOUND STAGE", 20, "#5A4A3A", 900, 6))
    s.add(rect(40, F - 40, 1120, 40, s.lin((0, "#000", 0), (1, "#000", .22))))
    # the stage door with its red light: rolling when lit
    s.add(rect(440, 270, 120, 170, "#7A6E5E", 2) + rect(446, 276, 108, 164, s.pattern(10, 12, '<line x1="0" y1="11" x2="10" y2="11" stroke="#5E5446" stroke-width="2"/>')))
    s.add(f'<circle cx="500" cy="252" r="9" fill="#FF2A3A" filter="url(#neon)"/>')
    s.add(text(500, 236, "ROLLING", 11, "#FF6B7A", 900, 3))
    # the studio gate: an arch over the entrance with the lot's name in lights
    x0, x1 = DOOR_X - DOOR_W / 2 - 40, DOOR_X + DOOR_W / 2 + 40
    for x in (x0, x1 - 28):
        s.add(rect(x, 196, 28, F - 196, s.lin((0, "#F4EBDA"), (1, "#D8CBB2"), x2=1, y2=0), 2))
    s.add(rect(x0 - 24, 138, x1 - x0 + 48, 62, "#1E1A2A", 6, 'stroke="#C9A45A" stroke-width="4"'))
    # the lot's name in lights is written live (entrance-signs.tsx)
    for i in range(14):
        x = x0 - 14 + i * (x1 - x0 + 28) / 13
        s.add(f'<circle cx="{x}" cy="132" r="3.6" fill="#FFE6A8"/><circle cx="{x}" cy="206" r="3.6" fill="#FFE6A8"/>')
    door(s, "#C9A45A", "#2A221C", "#FFE2A6")
    # posters of what's shooting either side of the gate
    for x, c1, c2, title in ((640, "#7B3CD6", "#FF5FB7", "NOW SHOOTING"), (1010, "#2A4AD6", "#3EE7FF", "COMING SOON")):
        s.add(rect(x - 52, 220, 104, 150, "#1E1A2A", 3) + rect(x - 46, 226, 92, 138, s.lin((0, c1), (1, c2))))
        s.add(f'<circle cx="{x}" cy="290" r="22" fill="#fff" opacity=".25"/>' + text(x, 350, title, 9, "#fff", 900, 2))
    pavement(s, "#5A5566", "#3E3A4A"); carpet(s, ("#B3152E", "#D0213D", "#8C0E22"), "#E8C46E"); stanchions(s); street(s)
    # a director's chair out on the pavement
    s.add(rect(1080, 470, 6, 60, "#8E5F36") + rect(1116, 470, 6, 60, "#8E5F36") + rect(1076, 488, 50, 8, "#B3152E") + rect(1080, 452, 42, 16, "#B3152E"))
    s.add(text(1101, 464, "DIRECTOR", 7, "#fff", 900, 1))
    lamp(s, 30, "#FFE2A6"); lamp(s, 1130, "#FFE2A6")
    return finish(s)


def yacht():
    s = Svg(); s.add(rect(0, 0, 1200, F, sky(s, "sunset")))
    s.add(glow(s, 250, 300, 260, 120, "#FFD28A", .6))
    s.add(f'<circle cx="250" cy="300" r="46" fill="#FFE2A6"/>')
    # the bay: open water to the horizon, the sun's path across it
    s.add(rect(0, 300, 1200, F - 300, s.lin((0, "#C9708A"), (.25, "#5E6FA8"), (1, "#24406E"))))
    for i, y in enumerate(range(308, F, 12)):
        w = 40 + i * 14
        s.add(rect(250 - w / 2, y, w, 3, "#FFD9A0", 1, f'opacity="{.55 - i * .03:.2f}"'))
    # the hull, bow off to the right, with a gold sheer line, portholes and her name
    s.add(path(f"M30 {F} L30 230 L1000 230 Q1150 232 1190 300 L1160 {F}Z", s.lin((0, "#FFFFFF"), (1, "#DCD8D2"))))
    s.add(path("M30 246 L1000 246 Q1135 248 1176 300", "none", 'stroke="#D4A84E" stroke-width="5"'))
    s.add(rect(30, F - 34, 1140, 34, "#1C2A4A"))
    for x in range(80, 1100, 70):
        if abs(x - DOOR_X) > 110:
            s.add(f'<circle cx="{x}" cy="330" r="9" fill="#1C2A4A" stroke="#C9C2B4" stroke-width="3"/>')
    s.add(text(330, 300, "SERENADE", 34, "#B8913F", 900, 10))
    # stainless rails along the deck edges
    for y in (230,):
        s.add(path(f"M30 {y - 22} H1000", "none", 'stroke="#E6EBEE" stroke-width="3"'))
        for x in range(40, 1000, 48):
            s.add(rect(x, y - 22, 2, 22, "#E6EBEE"))
    # the decks above: tinted glass bands, the radar arch and a flag
    s.add(rect(140, 150, 760, 80, "#F4F1EA", 6) + rect(170, 168, 700, 38, s.lin((0, "#2A3A5A"), (1, "#1C2840")), 4))
    s.add(rect(260, 92, 520, 58, "#F4F1EA", 6) + rect(290, 106, 460, 28, s.lin((0, "#2A3A5A"), (1, "#1C2840")), 4))
    for x in range(190, 840, 60):
        s.add(rect(x, 172, 30, 30, "#FFD9A0", 2, 'opacity=".8"'))
    s.add(path("M420 92 L470 30 H650 L700 92", "none", 'stroke="#F4F1EA" stroke-width="12" stroke-linejoin="round"'))
    s.add(rect(520, 8, 4, 30, "#C9C2B4") + rect(524, 10, 34, 18, "#E04A6A"))
    door(s, "#D4A84E", "#1B1F2E", "#FFE0B0", double=False)
    # the dock: teak boards to the kerb, the gangway carpet up into the hull
    pavement(s, "#9C7A58", "#6E5440", "#3E2E20"); carpet(s, ("#1C2A4A", "#2A3E6A", "#141E36"), "#D4A84E"); stanchions(s, "#D4A84E", "#1C2A4A"); street(s)
    for x in (120, 1080):
        s.add(rect(x - 14, F + 30, 28, 40, "#1C2A4A", 6) + ell(x, F + 30, 16, 6, "#2A3E6A"))
    s.add(path(f"M120 {F + 36} Q300 {F - 20} 360 {F - 60}", "none", 'stroke="#E8DCC0" stroke-width="4"'))
    s.add(path(f"M1080 {F + 36} Q1000 {F - 20} 960 {F - 60}", "none", 'stroke="#E8DCC0" stroke-width="4"'))
    lamp(s, 30, "#FFE2A6"); lamp(s, 1130, "#FFE2A6")
    return finish(s)


def police():
    s = Svg(); night_sky(s, "dusk", 17, "#BFD8FF")
    building(s, "#5C6E86", "#465670", roof=80, cornice="#2E3E58", cornice_op=.9)
    # a white band with the department's name and the badge between the words
    s.add(rect(40, 118, 1120, 62, "#EEF2F6"))
    s.add(rect(40, 176, 1120, 6, "#2F5FB8"))
    # the department's name either side of the badge is written live (entrance-signs.tsx)
    badge = ''.join(f'<path d="M0 -26 L8 -8 L26 -8 L12 4 L18 24 L0 12 L-18 24 L-12 4 L-26 -8 L-8 -8Z" fill="{c}" transform="scale({k})"/>' for c, k in (("#B8913F", 1), ("#E8C46E", .8)))
    s.add(f'<g transform="translate(620 148)">{badge}</g>')
    def blinds(x, y, w, h):
        return "".join(rect(x + 2, y + k, w - 4, 3, "#1E2C48", 0, 'opacity=".35"') for k in range(6, int(h), 12))
    windows(s, (90, 300, 510), 230, 160, 130, "#EEF2F6", "#FFF1D6", blinds)
    # the blue lamp over the door
    s.add(rect(DOOR_X - 5, F - DOOR_H - 64, 10, 24, "#1E2C48"))
    s.add(glow(s, DOOR_X, F - DOOR_H - 76, 70, 46, "#3A7BFF", .7))
    s.add(rect(DOOR_X - 22, F - DOOR_H - 94, 44, 34, "#4F8BFF", 6) + text(DOOR_X, F - DOOR_H - 71, "POLICE", 9, "#FFFFFF", 900, 1))
    door(s, "#EEF2F6", "#1B2433", "#DCE8FF")
    s.add(plant(s, 690, "#D9DDE2", "#3F8A55", .5) + plant(s, 950, "#D9DDE2", "#3F8A55", .5))
    pavement(s, "#7A7F8A", "#5A5F6A"); carpet(s, ("#3E4654", "#4A5364", "#2E3440"), "#C9D3DC"); stanchions(s, "#C9D3DC", "#2F5FB8"); street(s)
    # a patrol car at the kerb, its light bar flashing
    cx, cy = 260, 690
    s.add(ell(cx, cy + 38, 190, 14, "#000", 'opacity=".35" filter="url(#soft)"'))
    s.add(path(f"M{cx - 180} {cy + 30} V{cy - 6} Q{cx - 170} {cy - 22} {cx - 120} {cy - 26} L{cx - 70} {cy - 66} H{cx + 70} L{cx + 120} {cy - 26} Q{cx + 175} {cy - 20} {cx + 180} {cy - 2} V{cy + 30}Z", "#F2F4F6"))
    s.add(path(f"M{cx - 60} {cy - 58} H{cx + 62} L{cx + 102} {cy - 26} H{cx - 100}Z", "#22303E"))
    s.add(rect(cx - 180, cy, 360, 18, "#1A1C22"))
    s.add(text(cx, cy + 14, "POLICE", 14, "#FFFFFF", 900, 6))
    for wx in (cx - 110, cx + 110):
        s.add(f'<circle cx="{wx}" cy="{cy + 30}" r="26" fill="#141416"/><circle cx="{wx}" cy="{cy + 30}" r="11" fill="#9AA2A8"/>')
    s.add(rect(cx - 40, cy - 78, 40, 12, "#FF2A3A", 4) + rect(cx, cy - 78, 40, 12, "#2A6AFF", 4))
    s.add(glow(s, cx - 20, cy - 72, 120, 50, "#FF2A3A", .45) + glow(s, cx + 20, cy - 72, 120, 50, "#2A6AFF", .45))
    lamp(s, 1130, "#E8F0FF")
    return finish(s)


def court():
    s = Svg(); night_sky(s, "dusk", 26)
    building(s, "#EADBBC", "#D8C6A2", roof=110, cornice="#BFA77A", cornice_op=1)
    # the pediment and the court's name on the frieze
    s.add(path("M330 110 L600 36 L870 110Z", "#E4D3B0") + path("M330 110 L600 36 L870 110", "none", 'stroke="#BFA77A" stroke-width="6"'))
    s.add(f'<circle cx="600" cy="86" r="18" fill="#D9B04A"/><circle cx="600" cy="86" r="12" fill="#22345A"/>')
    s.add(rect(40, 118, 1120, 50, "#E4D3B0"))
    # the court's name on the frieze is written live (entrance-signs.tsx)
    # columns along the front, the doors between two of them
    for x in range(110, 1160, 130):
        if abs(x - DOOR_X) < 100:
            continue
        s.add(rect(x - 24, 176, 48, 12, "#F2E8D2", 2) + rect(x - 18, 188, 36, F - 200, s.lin((0, "#FBF4E4"), (1, "#E2D3B4"), x2=1, y2=0)))
        for k in (-9, 0, 9):
            s.add(rect(x + k - 1, 192, 2, F - 210, "#CDBB98", 0, 'opacity=".6"'))
        s.add(rect(x - 24, F - 14, 48, 14, "#F2E8D2", 2))
    door(s, "#BFA77A", "#2A2018", "#FFE0A8", arch=True)
    pavement(s, "#9C9586", "#7A7466"); carpet(s, ("#2E4A3E", "#3A5A4C", "#1F3A2E"), "#D9B04A"); stanchions(s, "#D9B04A", "#2E4A3E"); street(s)
    lamp(s, 30, "#FFE2A6"); lamp(s, 1130, "#FFE2A6")
    return finish(s)



# ---------- the big homes and the private jet (venues/mansion.py, beach.py, island.py, jet.py) ----------
def modern_house(s, wall="#F7F4EE", shade="#E4DED2", glass_c="#FFD9A8"):
    """A white modern house: two stacked boxes with flat roofs and walls of lit glass, the door in the lower one."""
    s.add(rect(60, 190, 1080, F - 190, s.lin((0, wall), (1, shade)), 2))
    s.add(rect(40, 176, 1120, 18, "#FFFFFF", 2) + rect(40, 194, 1120, 6, "#000", 0, 'opacity=".12"'))
    s.add(rect(220, 70, 640, 106, s.lin((0, wall), (1, shade)), 2) + rect(200, 58, 680, 14, "#FFFFFF", 2))
    for x0, x1, y0, y1 in ((250, 830, 88, 160), (90, 680, 230, F - 20), (960, 1110, 230, F - 20)):
        s.add(rect(x0, y0, x1 - x0, y1 - y0, s.lin((0, "#2A2440"), (1, "#3A2E4E"))))
        s.add(rect(x0, y0, x1 - x0, y1 - y0, s.lin((0, glass_c, .55), (1, glass_c, .2))))
        for x in range(int(x0) + 70, int(x1), 70):
            s.add(rect(x - 1.5, y0, 3, y1 - y0, "#2B2A30"))
        s.add(path(f"M{x0} {y1} L{x0 + (x1 - x0) * .2} {y0} H{x0 + (x1 - x0) * .28} L{x0 + (x1 - x0) * .08} {y1}Z", "#fff", 'opacity=".08"'))
    s.add(rect(700, 190, 240, F - 190, s.lin((0, "#B98A5E"), (1, "#8E6440")), 0))
    for y in range(196, F, 16):
        s.add(rect(700, y, 240, 2, "#6E4A2C", 0, 'opacity=".5"'))


def mansion():
    s = Svg(); s.add(rect(0, 0, 1200, F, sky(s, "sunset")))
    s.add(glow(s, 980, 250, 260, 120, "#FFD28A", .5))
    # the hills behind, dry gold grass, and the city haze far below on the left
    s.add(path("M0 260 Q200 170 420 220 T820 200 T1200 230 V440 H0Z", s.lin((0, "#B9A06A"), (1, "#8E7A4E"))))
    s.add(skyline(s, 0, 250, 260, 40, "#7A6A8A", "#FFD98A", 61))
    for x, h, lean in ((40, 300, -14), (1150, 320, 16), (1080, 260, 10)):
        s.add(palm(x, F, h, "#2E3A2A", lean))
    modern_house(s)
    s.add(text(380, 214, "MULHOLLAND", 15, "#B8913F", 900, 8))
    door(s, "#2B2A30", "#1B1426", "#FFE0B0")
    s.add(plant(s, 650, "#F2EEE6", "#3F8A55", .7) + plant(s, 990, "#F2EEE6", "#3F8A55", .7))
    # the drive: pale stone to the kerb, the gate posts either side
    pavement(s, "#D8D0C0", "#B5AC9A", "#9A907E"); carpet(s, ("#F2EEE6", "#FFFFFF", "#DCD5C8"), "#B8913F"); stanchions(s, "#B8913F", "#F2EEE6"); street(s)
    for x in (560, 1080):
        s.add(rect(x - 18, F - 40, 36, KERB - F + 40, s.lin((0, "#F4F1EA"), (1, "#D8D2C6")), 3) + rect(x - 24, F - 52, 48, 14, "#FFFFFF", 3))
    lamp(s, 30, "#FFE2A6")
    return finish(s)


def beach_house():
    s = Svg(); s.add(rect(0, 0, 1200, F, sky(s, "sunset")))
    s.add(glow(s, 180, 250, 260, 120, "#FFD28A", .6))
    s.add(f'<circle cx="180" cy="250" r="40" fill="#FFE2A6"/>')
    s.add(rect(0, 250, 1200, 60, s.lin((0, "#C9708A"), (1, "#4E6FA8"))))
    for x, h, lean in ((30, 330, 12), (1170, 300, -14)):
        s.add(palm(x, F, h, "#2E3A2A", lean))
    modern_house(s, "#FBFAF6", "#E9E4DA", "#FFE2B8")
    s.add(text(380, 214, "MALIBU", 16, "#4E8FB0", 900, 10))
    door(s, "#E9E4DA", "#1B2430", "#FFE2B8")
    s.add(plant(s, 650, "#E9E2D6", "#5E9A55", .7) + plant(s, 990, "#E9E2D6", "#5E9A55", .7))
    # the sand up to the house, a boardwalk carpet, surfboards against the wall
    pavement(s, "#EAD7AE", "#D2BC8E", "#BCA57A"); carpet(s, ("#B58A60", "#C69A6C", "#9C7450"), "#F4EFE4"); street(s)
    for k, c in enumerate(("#F2C14E", "#4FB3C8", "#F07A5A")):
        x = 1000 + k * 30
        s.add(ell(x, F - 70, 13, 72, c, f'transform="rotate({-8 + k * 6} {x} {F - 70})"'))
    lamp(s, 30, "#FFE2A6")
    return finish(s)


def island():
    s = Svg(); s.add(rect(0, 0, 1200, F, sky(s, "day")))
    s.add(rect(0, 240, 1200, 80, s.lin((0, "#3FC4C8"), (1, "#2D93BC"))))
    for i, y in enumerate(range(252, 320, 10)):
        s.add(rect(0, y, 1200, 2, "#E8F6FA", 0, f'opacity="{.4 - i * .04:.2f}"'))
    for x, h, lean in ((40, 340, 14), (140, 300, -10), (1080, 330, -16), (1170, 290, 12)):
        s.add(palm(x, F, h, "#2E5A3A", lean))
    # the villa: white stone and teak under a deep overhanging roof
    s.add(rect(230, 200, 760, F - 200, s.lin((0, "#F7F2E8"), (1, "#E2D8C6")), 2))
    s.add(path("M190 206 L600 120 L1030 206Z", "#8E5F36") + rect(186, 200, 848, 12, "#6E472C", 2))
    for x0, x1 in ((260, 680), (960, 980)):
        s.add(rect(x0, 236, x1 - x0, F - 256, s.lin((0, "#2A3A4A"), (1, "#22303E"))))
        s.add(rect(x0, 236, x1 - x0, F - 256, s.lin((0, "#FFE7C2", .45), (1, "#FFE7C2", .15))))
    s.add(rect(700, 212, 240, F - 212, s.lin((0, "#A57048"), (1, "#7E5434"))))
    door(s, "#6E472C", "#1B1426", "#FFE7C2")
    s.add(plant(s, 650, "#E9E2D6", "#3F8A55", .7) + plant(s, 990, "#E9E2D6", "#3F8A55", .7))
    # the jetty boards up from the water to the door
    pavement(s, "#EAD7AE", "#D2BC8E", "#BCA57A"); carpet(s, ("#B58A60", "#C69A6C", "#9C7450"), "#F4EFE4"); stanchions(s, "#D4A84E", "#F4EFE4")
    s.add(rect(0, KERB, 1200, 800 - KERB, s.lin((0, "#3FC4C8"), (1, "#1E7BA8"))))
    for k, x in enumerate(range(-40, 1240, 110)):
        s.add(ell(x, 650 + (k % 3) * 45, 34, 3, "#E8F6FA", 'opacity=".5"'))
    s.add(rect(DOOR_X - 105, KERB, 210, 800 - KERB, s.lin((0, "#B58A60"), (1, "#8E6644"))))
    for y in range(KERB + 12, 800, 22):
        s.add(rect(DOOR_X - 105, y, 210, 2, "#5E4430", 0, 'opacity=".6"'))
    return finish(s)


def jet():
    s = Svg(); s.add(rect(0, 0, 1200, F, sky(s, "sunset")))
    s.add(glow(s, 260, 330, 280, 110, "#FFD28A", .55))
    # the airfield: a hangar and the tower on the horizon
    s.add(rect(0, 330, 1200, F - 330, s.lin((0, "#6A6470"), (1, "#4E4A56"))))
    s.add(path("M20 330 V250 Q150 200 280 250 V330Z", "#8A8496") + rect(1040, 210, 26, 120, "#8A8496") + rect(1024, 190, 58, 24, "#2E3A52", 4))
    s.add(f'<circle cx="1053" cy="186" r="4" fill="#FF5A4A" filter="url(#neon)"/>')
    # the fuselage, nose to the right: white with a navy cheat line, portholes and the airstair door
    body = s.lin((0, "#FFFFFF"), (.7, "#ECEAE6"), (1, "#C9C6C0"))
    s.add(path(f"M-20 150 H960 Q1120 152 1190 250 Q1180 300 1100 330 H-20Z", body))
    s.add(path("M1030 168 Q1100 180 1150 214 L1112 222 Q1070 196 1024 190Z", "#1C2638"))
    s.add(rect(-20, 286, 1110, 10, "#1E2A44") + rect(-20, 298, 1100, 4, "#C9A24E"))
    for x in range(60, 980, 76):
        if abs(x - DOOR_X) > 100:
            s.add(ell(x, 214, 14, 20, "#2A2440", 'stroke="#D8D4CC" stroke-width="4"') + ell(x - 3, 208, 5, 8, "#FFD9A8", 'opacity=".6"'))
    s.add(text(300, 270, "SKYLARK", 22, "#1E2A44", 900, 12))
    # the door in the hull, open, and the airstair down to the apron
    x0, y0 = DOOR_X - DOOR_W / 2, 170
    s.add(glow(s, DOOR_X, 240, DOOR_W * 1.1, 120, "#FFE0B0", .35))
    s.add(rect(x0 - 8, y0 - 8, DOOR_W + 16, 170, "#D8D4CC", 18) + rect(x0, y0, DOOR_W, 160, s.lin((0, "#FFE0B0", .7), (1, "#C99A63", .9)), 14))
    for k in range(6):
        y = 330 + k * (F - 330) / 6
        s.add(rect(x0 - 6 - k * 4, y, DOOR_W + 12 + k * 8, 8, "#E6E3DE", 2) + rect(x0 - 6 - k * 4, y + 8, DOOR_W + 12 + k * 8, 4, "#000", 0, 'opacity=".2"'))
    for side in (-1, 1):
        x = DOOR_X + side * (DOOR_W / 2 + 10)
        s.add(path(f"M{x} 330 L{x + side * 26} {F}", "none", 'stroke="#C9C6C0" stroke-width="5"'))
    # the engine pod at the tail, the wing root under the hull
    s.add(ell(120, 128, 120, 34, s.lin((0, "#FFFFFF"), (1, "#D8D4CC"))) + ell(232, 128, 12, 30, "#2A2B30"))
    s.add(path("M380 330 L700 330 L560 380 L300 380Z", s.lin((0, "#E6E3DE"), (1, "#B9B5AE"))))
    for x in (200, 980):
        s.add(rect(x - 4, 330, 8, F - 340, "#9A9AA0") + ell(x, F - 14, 20, 16, "#202024"))
    pavement(s, "#5C5E63", "#4E5055", "#3A3C40"); carpet(s); stanchions(s); street(s)
    return finish(s)


# ---------- the cities abroad (src/game/cities.js) ----------
def dubai_skyline(s, base=330, colour="#2A2050", lights="#FFD98A"):
    # the Burj on the left, the towers of the marina along the horizon
    s.add(skyline(s, 0, base - 160, 1200, 160, colour, lights, 41))
    s.add(path(f"M150 {base} L160 {base - 120} L166 {base - 200} L170 {base - 280} L172 {base - 300} L174 {base - 280} L178 {base - 200} L184 {base - 120} L194 {base}Z", colour))
    s.add(path(f"M1000 {base} L1004 {base - 210} Q1030 {base - 250} 1050 {base - 210} L1054 {base}Z", colour))


def palm_hotel():
    s = Svg(); night_sky(s, "dusk", 44)
    dubai_skyline(s)
    building(s, "#F6EBD6", "#E3CFA8", roof=70, cornice="#C9A24E", cornice_op=.95)
    # gold arches along the front, warm light behind
    for x in (90, 250, 410, 980, 1100):
        s.add(path(f"M{x - 54} {F - 30} V200 Q{x} 130 {x + 54} 200 V{F - 30}Z", "#C9A24E"))
        s.add(path(f"M{x - 44} {F - 30} V204 Q{x} 146 {x + 44} 204 V{F - 30}Z", s.lin((0, "#FFE7B8"), (1, "#E8B870"))))
        s.add(path(f"M{x - 44} 230 Q{x} 180 {x + 44} 230", "none", 'stroke="#C9A24E" stroke-width="3"'))
    s.add(rect(560, 82, 520, 50, "#2B1F14", 4))
    s.add(text(DOOR_X, 117, "THE PALM ROYALE", 28, "#F2D48A", 900, 10))
    door(s, "#C9A24E", "#2B1F14", "#FFE0A0", arch=True)
    for x in (640, 1000):
        s.add(palm(x, F, 250, "#2E5A3A", -10 if x < 800 else 10))
    pavement(s, "#E8DCC4", "#CDBB9A", "#B8A47E"); carpet(s, ("#B3152E", "#D0213D", "#8C0E22"), "#E8C46E"); stanchions(s, "#E8C46E", "#8C0E22"); street(s)
    lamp(s, 30, "#FFE2A6"); lamp(s, 1130, "#FFE2A6")
    return finish(s)


def marina():
    s = Svg(); s.add(rect(0, 0, 1200, F, sky(s, "dusk")))
    dubai_skyline(s, 300, "#3A2A5E", "#FFE0A0")
    s.add(rect(0, 300, 1200, F - 300, s.lin((0, "#4A3A72"), (1, "#1E2A4E"))))
    for i, y in enumerate(range(308, F, 12)):
        s.add(rect(100 + i * 30, y, 300 - i * 10, 2, "#FFD98A", 1, f'opacity="{.4 - i * .03:.2f}"'))
    # the hull, dark navy with a gold sheer line, bow to the right
    s.add(path(f"M30 {F} L30 230 L1000 230 Q1150 232 1190 300 L1160 {F}Z", s.lin((0, "#24304E"), (1, "#141C30"))))
    s.add(path("M30 246 L1000 246 Q1135 248 1176 300", "none", 'stroke="#D4A84E" stroke-width="5"'))
    for x in range(80, 1100, 70):
        if abs(x - DOOR_X) > 110:
            s.add(f'<circle cx="{x}" cy="330" r="9" fill="#FFD9A0" stroke="#D4A84E" stroke-width="3" opacity=".9"/>')
    s.add(text(330, 300, "AL NOOR", 34, "#D4A84E", 900, 12))
    s.add(path("M30 208 H1000", "none", 'stroke="#E6EBEE" stroke-width="3"'))
    s.add(rect(140, 150, 760, 80, "#1C2438", 6) + rect(170, 168, 700, 38, s.lin((0, "#FFD9A0", .8), (1, "#E8A060", .6)), 4))
    s.add(rect(260, 92, 520, 58, "#1C2438", 6) + rect(290, 106, 460, 28, s.lin((0, "#FFD9A0", .7), (1, "#E8A060", .5)), 4))
    s.add(ell(830, 112, 70, 10, "#2E3A52") + text(830, 116, "H", 12, "#F4EFE4", 900, 0))
    s.add(rect(520, 8, 4, 84, "#C9C2B4") + rect(524, 10, 34, 18, "#2E7D4F"))
    door(s, "#D4A84E", "#1B1F2E", "#FFE0B0", double=False)
    pavement(s, "#E2D8C4", "#C4B79E", "#A8987E"); carpet(s, ("#F2EEE6", "#FFFFFF", "#D8D0C2"), "#D4A84E"); stanchions(s, "#D4A84E", "#1C2A4A"); street(s)
    lamp(s, 30, "#FFE2A6"); lamp(s, 1130, "#FFE2A6")
    return finish(s)


def desert():
    s = Svg(); s.add(rect(0, 0, 1200, F, s.lin((0, "#0E0B26"), (.55, "#2A1E55"), (1, "#7A4A6E"))))
    for x, y, r in ((90, 40, 1.6), (240, 80, 1.2), (410, 30, 1.4), (530, 95, 1), (700, 55, 1.6), (880, 25, 1.2), (1010, 85, 1.4), (1140, 45, 1), (330, 140, 1), (960, 150, 1.2)):
        s.add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="#FFFFFF" opacity=".85"/>')
    s.add(f'<circle cx="1040" cy="110" r="30" fill="#FFF3D6"/><circle cx="1052" cy="102" r="27" fill="#1A1440"/>')
    # dunes on the horizon
    s.add(path(f"M0 {F - 120} Q200 {F - 220} 420 {F - 140} Q640 {F - 70} 860 {F - 170} Q1040 {F - 230} 1200 {F - 130} V{F} H0Z", s.lin((0, "#C08A5E"), (1, "#8E5E3E"))))
    # the camp: a big Bedouin tent with the entrance flap open, lanterns, the drone show above
    s.add(path(f"M140 {F} L180 200 L500 160 L{DOOR_X} 130 L1140 160 L1180 {F}Z", s.lin((0, "#3A2414"), (1, "#24160C"))))
    s.add(path(f"M140 {F} L180 200 L500 160 L{DOOR_X} 130 L1140 160 L1180 {F}Z", s.pattern(60, 20, '<path d="M0 10 h60" stroke="#C9A24E" stroke-width="2" opacity=".5"/><path d="M0 4 l10 6 l10 -6 l10 6 l10 -6 l10 6 l10 -6" fill="none" stroke="#B3152E" stroke-width="2" opacity=".6"/>')))
    for x in (180, 500, DOOR_X, 1140):
        s.add(rect(x - 4, 130, 8, F - 130, "#8E6A40"))
    s.add(glow(s, DOOR_X, F - 100, 160, 140, "#FFB060", .55))
    s.add(path(f"M{DOOR_X - 90} {F} L{DOOR_X - 70} {F - 220} L{DOOR_X} {F - 250} L{DOOR_X + 70} {F - 220} L{DOOR_X + 90} {F}Z", s.lin((0, "#FFD9A0"), (1, "#E89040"))))
    for x in range(220, 1120, 90):
        if abs(x - DOOR_X) > 120:
            s.add(f'<line x1="{x}" y1="186" x2="{x}" y2="204" stroke="#8E6A40" stroke-width="2"/>' + ell(x, 214, 9, 12, "#FFC060", 'filter="url(#neon)"'))
    for i in range(40):
        x, y = 260 + (i * 97) % 680, 30 + (i * 53) % 80
        s.add(f'<circle cx="{x}" cy="{y}" r="2.4" fill="{["#3EE7FF", "#FF5FB7", "#FFE6A8"][i % 3]}" filter="url(#neon)"/>')
    s.add(rect(300, 262, 340, 56, "#24160C", 8, 'stroke="#C9A24E" stroke-width="3"') + text(470, 300, "DESERT ROSE", 28, "#F2D48A", 900, 12))
    pavement(s, "#D9B482", "#BE965E", "#A27C48"); carpet(s, ("#8C0E22", "#B3152E", "#5E0A16"), "#E8C46E"); stanchions(s, "#E8C46E", "#8C0E22"); street(s)
    # torches either side
    for x in (60, 1140):
        s.add(rect(x - 3, F - 120, 6, 120, "#3A2414") + ell(x, F - 128, 10, 18, "#FFB040", 'filter="url(#neon)"'))
    return finish(s)


def harajuku():
    s = Svg(); night_sky(s, "dusk", 52, "#FFC2E0")
    building(s, "#FDE6F0", "#F6C8DC", roof=60, cornice="#FF5FA8", cornice_op=.9)
    # pastel stripes and a big kawaii sign
    s.add(rect(40, 60, 1120, F - 60, s.pattern(80, 80, '<rect width="40" height="80" fill="#FFFFFF" opacity=".25"/>')))
    s.add(rect(560, 84, 520, 84, "#FFFFFF", 42, 'stroke="#FF5FA8" stroke-width="6"'))
    s.add(text(DOOR_X, 140, "HARAJUKU HALL", 36, "#FF3E8A", 900, 6))
    s.add(text(DOOR_X, 196, "原宿ホール", 22, "#7A4FB0", 900, 10))
    # posters of idols in the windows
    def posters(x, y, w, h):
        cols = ("#FF9EC8", "#9ED8FF", "#FFE07A")
        out = ""
        for i in range(3):
            px = x + 12 + i * (w - 24) / 3
            out += rect(px, y + 14, (w - 24) / 3 - 8, h - 28, cols[i], 4) + f'<circle cx="{px + ((w - 24) / 3 - 8) / 2}" cy="{y + 54}" r="16" fill="#fff" opacity=".8"/>'
        return out
    windows(s, (80, 330), 230, 220, 150, "#FF5FA8", "#FFF3F8", posters)
    # vertical neon signs
    for x, c, t in ((1010, "#3EE7FF", "ライブ"), (1100, "#FFE07A", "ファン")):
        s.add(rect(x - 26, 180, 52, 200, "#1A1030", 6, f'stroke="{c}" stroke-width="3"'))
        for k, ch in enumerate(t):
            s.add(text(x, 230 + k * 50, ch, 30, c, 900, 0, 'filter="url(#neon)"'))
    canopy(s, "#FF5FA8", "#D63E86", "FAN MEETING", "#FFFFFF")
    door(s, "#FF5FA8", "#2A1030", "#FFD9EC")
    for x in (640, 1000):
        s.add(plant(s, x, "#FFFFFF", "#FF9EC8", .5))
    pavement(s, "#B8AEC2", "#8E849A", "#6E647A"); carpet(s, ("#FF8EBC", "#FFA8CC", "#E06A9E"), "#FFFFFF"); stanchions(s, "#FFFFFF", "#FF5FA8"); street(s)
    lamp(s, 30, "#FFD9EC"); lamp(s, 1130, "#FFD9EC")
    return finish(s)


def dome():
    s = Svg(); night_sky(s, "night", 61, "#FFFFFF")
    # the dome's white roof rising behind the entrance block
    s.add(path(f"M-60 330 Q600 -20 1260 330Z", s.lin((0, "#F4F6FA"), (1, "#C9D0DC"))))
    for k in range(1, 9):
        s.add(path(f"M{-60 + k * 165} 330 Q{600 + (k - 4.5) * 40} {60 + abs(k - 4.5) * 30} {600 + (k - 4.5) * 120} 140", "none", 'stroke="#AEB6C4" stroke-width="2" opacity=".6"'))
    building(s, "#2A3448", "#1A2232", roof=230, cornice="#3EA8FF", cornice_op=.9)
    s.add(rect(140, 250, 500, 150, "#0C1220", 6))
    led = s.lin((0, "#2B6BD6"), (.5, "#D6338F"), (1, "#FFB04C"), x2=1, y2=0)
    s.add(rect(150, 260, 480, 130, led, 3))
    s.add(text(390, 320, "TOKYO DOME", 40, "#FFFFFF", 900, 10))
    s.add(text(390, 360, "TONIGHT · SOLD OUT", 16, "#FFE3F2", 700, 6))
    s.add(glow(s, 390, 320, 300, 110, "#D6338F", .3))
    s.add(rect(DOOR_X - 120, 250, 240, 40, "#3EA8FF", 6) + text(DOOR_X, 278, "GATE 22", 22, "#0C1220", 900, 6))
    for x in (1010, 1110):
        s.add(rect(x - 30, 250, 60, 160, s.lin((0, "#FF3EA5"), (1, "#3EA8FF")), 3) + text(x, 330, "東京", 22, "#fff", 900, 0, f'transform="rotate(-90 {x} 330)"'))
    door(s, "#3EA8FF", "#0C1220", "#BFE0FF")
    pavement(s, "#5A6070", "#3E4454", "#2C3140"); carpet(s, ("#2B4BA8", "#3E62D0", "#1A3080"), "#BFE0FF"); stanchions(s, "#BFE0FF", "#2B4BA8"); street(s)
    lamp(s, 60, "#BFE0FF")
    reflection(s, 150, 480, "#D6338F", .18)
    return finish(s)


def cycladic(s, x0, x1, top, shutters=(), dome_at=None):
    s.add(rect(x0, top, x1 - x0, F - top, s.lin((0, "#FFFFFF"), (1, "#ECE8DE")), 4))
    s.add(rect(x0, top - 6, x1 - x0, 10, "#F6F3EC", 4))
    if dome_at:
        cx, w = dome_at
        s.add(path(f"M{cx - w} {top} Q{cx} {top - w * 1.4} {cx + w} {top}Z", "#1E5FAE"))
        s.add(rect(cx - 2, top - w * 0.72 - 24, 4, 20, "#F6F3EC") + rect(cx - 9, top - w * 0.72 - 18, 18, 4, "#F6F3EC"))
    for x, y, w, h in shutters:
        s.add(rect(x, y, w, h, "#1E5FAE", 3) + rect(x + w / 2 - 1, y, 2, h, "#174C8C"))


def bougainvillea(s, x, y, w, h, seed=1):
    import random
    r = random.Random(seed)
    for _ in range(int(w * h / 90)):
        s.add(f'<circle cx="{x + r.random() * w:.0f}" cy="{y + r.random() * h:.0f}" r="{r.randint(5, 10)}" fill="{r.choice(["#E03A8A", "#C42A74", "#F05AA0"])}"/>')
    for _ in range(int(w / 20)):
        s.add(f'<circle cx="{x + r.random() * w:.0f}" cy="{y + r.random() * h:.0f}" r="6" fill="#3F8A55"/>')


def paradise():
    s = Svg(); s.add(rect(0, 0, 1200, F, sky(s, "day")))
    s.add(f'<circle cx="1080" cy="80" r="40" fill="#FFF6D6"/>')
    s.add(rect(0, 250, 1200, 90, s.lin((0, "#3FA6D8"), (1, "#1E6EA8"))))
    for i, y in enumerate(range(258, 340, 10)):
        s.add(rect(0, y, 1200, 2, "#E8F6FA", 0, f'opacity="{.35 - i * .03:.2f}"'))
    cycladic(s, 60, 1140, 190, ((110, 240, 64, 110), (220, 240, 64, 110), (330, 240, 64, 110), (980, 240, 64, 110)), dome_at=(600, 60))
    bougainvillea(s, 80, 196, 220, 50, 3); bougainvillea(s, 940, 196, 180, 50, 4)
    s.add(text(600, 290, "PARADISE", 34, "#1E5FAE", 900, 12))
    s.add(text(600, 318, "BEACH  CLUB", 14, "#1E5FAE", 800, 10))
    # straw parasols on the sand either side of the gate
    for x in (150, 360, 1040):
        s.add(rect(x - 2, F - 150, 4, 150, "#8E6A40") + path(f"M{x - 70} {F - 140} Q{x} {F - 190} {x + 70} {F - 140}Z", "#D8B878"))
    door(s, "#1E5FAE", "#1B2A3E", "#BFE6FA", double=False)
    for x in (650, 990):
        s.add(palm(x, F, 270, "#2E5A3A", -12 if x < 800 else 12))
    pavement(s, "#F2E2C2", "#E2CCA0", "#D2BA8A"); carpet(s, ("#1E5FAE", "#2E78C8", "#174C8C"), "#FFFFFF"); stanchions(s, "#F6F3EC", "#1E5FAE")
    s.add(rect(0, KERB, 1200, 800 - KERB, s.lin((0, "#EAD7AE"), (1, "#D2BC8E"))))
    s.add(rect(0, KERB + 90, 1200, 800 - KERB - 90, s.lin((0, "#3FC4C8"), (1, "#1E7BA8"))))
    s.add(path(f"M0 {KERB + 90} Q150 {KERB + 80} 300 {KERB + 92} T600 {KERB + 90} T900 {KERB + 92} T1200 {KERB + 88}", "none", 'stroke="#FFFFFF" stroke-width="6" opacity=".8"'))
    return finish(s)


def cavo():
    import math
    s = Svg(); s.add(rect(0, 0, 1200, F, sky(s, "sunset")))
    s.add(glow(s, 200, 200, 240, 110, "#FFD28A", .6))
    s.add(f'<circle cx="200" cy="200" r="42" fill="#FFE2A6"/>')
    s.add(rect(0, 200, 1200, 60, s.lin((0, "#C9708A"), (1, "#5E6FA8"))))
    # the windmills on the hill behind
    s.add(path("M560 230 Q780 120 1200 140 V240 H560Z", "#C8A880"))
    for x, h in ((800, 80), (920, 92), (1050, 78)):
        b = 200
        s.add(rect(x - 14, b - h, 28, h, "#F6F3EC", 3) + path(f"M{x - 16} {b - h} Q{x} {b - h - 22} {x + 16} {b - h}Z", "#8E6A40"))
        for k in range(6):
            a = k * math.pi / 3 + .3
            cx, cy = x, b - h + 12
            s.add(f'<line x1="{cx}" y1="{cy}" x2="{cx + math.cos(a) * 46:.0f}" y2="{cy + math.sin(a) * 46:.0f}" stroke="#6E5440" stroke-width="2"/>')
            s.add(path(f"M{cx} {cy} L{cx + math.cos(a) * 44:.0f} {cy + math.sin(a) * 44:.0f} L{cx + math.cos(a + .25) * 40:.0f} {cy + math.sin(a + .25) * 40:.0f}Z", "#F7F3EA", 'opacity=".9"'))
    cycladic(s, 40, 1160, 222, ((90, 330, 60, 90), (190, 330, 60, 90), (1010, 300, 60, 100)))
    bougainvillea(s, 60, 228, 260, 40, 7); bougainvillea(s, 960, 228, 200, 40, 8)
    s.add(rect(300, 250, 380, 44, "#1E5FAE", 22) + text(490, 280, "CAVO  SUNSET  CLUB", 20, "#FFFFFF", 900, 8))
    for i in range(14):
        x = DOOR_X - 170 + i * 26
        s.add(f'<circle cx="{x}" cy="{226 + abs(6.5 - i) * 1.4:.0f}" r="4" fill="#FFE2A6" filter="url(#neon)"/>')
    door(s, "#1E5FAE", "#1B2A3E", "#FFD9A0", double=False)
    s.add(plant(s, 690, "#F6F3EC", "#3F8A55", .55) + plant(s, 960, "#F6F3EC", "#3F8A55", .55))
    pavement(s, "#EFE8DC", "#DCD2C2", "#C4B8A4"); carpet(s, ("#1E5FAE", "#2E78C8", "#174C8C"), "#FFFFFF"); stanchions(s, "#F6F3EC", "#1E5FAE"); street(s)
    lamp(s, 30, "#FFE2A6"); lamp(s, 1130, "#FFE2A6")
    return finish(s)


# ---------- homes abroad ----------
def hills():
    """Emirates Hills: a sand-stone villa behind its gate, mashrabiya screens, palms, the Burj on the skyline."""
    s = Svg(); s.add(rect(0, 0, 1200, F, sky(s, "sunset")))
    s.add(glow(s, 300, 260, 300, 110, "#FFD28A", .5))
    dubai_skyline(s, 300, "#8E6A86", "#FFE0A0")
    s.add(rect(0, 280, 1200, 40, s.lin((0, "#7FB86A"), (1, "#5E9A4E"))))
    for x, h, lean in ((40, 300, -12), (480, 280, -6), (1150, 320, 14)):
        s.add(palm(x, F, h, "#2E5A3A", lean))
    s.add(rect(80, 180, 1040, F - 180, s.lin((0, "#F4E6CC"), (1, "#E2CCA4")), 2))
    s.add(rect(60, 166, 1080, 18, "#FBF3E2", 2) + rect(60, 184, 1080, 5, "#C9A24E"))
    s.add(rect(300, 96, 600, 72, s.lin((0, "#F4E6CC"), (1, "#E6D2AE")), 2) + rect(286, 86, 628, 12, "#FBF3E2", 2))
    # mashrabiya screens: a carved lattice in front of lit glass
    lattice = s.pattern(22, 22, '<rect width="22" height="22" fill="#C9A24E"/><circle cx="11" cy="11" r="7" fill="#FFE2B0"/><rect x="9" y="0" width="4" height="22" fill="#B8913F" opacity=".5"/>')
    for x0, x1, y0, y1 in ((120, 560, 220, F - 30), (980, 1100, 220, F - 30), (340, 860, 108, 158)):
        s.add(rect(x0, y0, x1 - x0, y1 - y0, lattice, 2) + rect(x0 - 6, y0 - 6, x1 - x0 + 12, 6, "#C9A24E"))
    s.add(text(DOOR_X, 210, "EMIRATES HILLS", 15, "#9A7A30", 900, 8))
    door(s, "#C9A24E", "#2B1F14", "#FFE0A0", arch=True)
    for x in (640, 1000):
        s.add(plant(s, x, "#E8D6B0", "#3F8A55", .65))
    pavement(s, "#E8DCC4", "#CDBB9A", "#B8A47E"); carpet(s, ("#E8DCC4", "#F4ECDA", "#D6C6A6"), "#C9A24E"); stanchions(s, "#C9A24E", "#E8DCC4"); street(s)
    for x in (580, 1060):
        s.add(rect(x - 20, F - 60, 40, KERB - F + 60, s.lin((0, "#F4E6CC"), (1, "#D8C29A")), 3) + rect(x - 26, F - 72, 52, 14, "#C9A24E", 3))
    lamp(s, 30, "#FFE2A6")
    return finish(s)


def azabu():
    """Azabu: a cedar fence and a roofed wooden gate, a cherry tree over the wall, Tokyo Tower in the dusk behind."""
    import random
    s = Svg(); night_sky(s, "dusk", 71, "#FFE0B0")
    # Tokyo Tower
    tx = 300
    s.add(path(f"M{tx - 40} 300 L{tx - 6} 60 L{tx + 6} 60 L{tx + 40} 300Z", "#E0482E"))
    s.add(path(f"M{tx - 28} 300 L{tx - 4} 120 L{tx + 4} 120 L{tx + 28} 300Z", "#2A2252"))
    for y in (130, 200, 250):
        s.add(rect(tx - 6 - (y - 60) * .14, y, 12 + (y - 60) * .28, 8, "#FFFFFF"))
    s.add(rect(tx - 1.5, 20, 3, 40, "#E0482E"))
    # the house behind the fence: dark roof, paper windows
    s.add(rect(80, 230, 1040, 100, s.lin((0, "#EFE8DA"), (1, "#DCD2C0"))))
    s.add(path("M50 236 L140 180 H1060 L1150 236Z", "#3A3E48") + rect(50, 236, 1100, 8, "#2A2E36"))
    for x in range(110, 1100, 60):
        s.add(rect(x, 250, 50, 60, "#FFF2D8", 1) + rect(x + 24, 250, 2, 60, "#7A5636") + rect(x, 278, 50, 2, "#7A5636"))
    # cedar fence
    s.add(rect(0, 320, 1200, F - 320, s.lin((0, "#7A5A3E"), (1, "#5A4230"))))
    for x in range(0, 1200, 18):
        s.add(rect(x, 320, 2, F - 320, "#3E2C1E", 0, 'opacity=".6"'))
    s.add(rect(0, 314, 1200, 10, "#4A3426"))
    # the cherry tree over the wall
    r = random.Random(4)
    s.add(path(f"M1020 {F} Q1010 330 980 250 M1000 300 Q1060 260 1110 240", "none", 'stroke="#4A322C" stroke-width="14" stroke-linecap="round"'))
    for _ in range(60):
        s.add(f'<circle cx="{960 + r.random() * 220:.0f}" cy="{170 + r.random() * 120:.0f}" r="{r.randint(14, 26)}" fill="{r.choice(["#FFC2D6", "#FF9EC0", "#FFD6E4"])}" opacity=".95"/>')
    # the gate: posts, a little tiled roof, the name plate
    s.add(rect(DOOR_X - 100, 236, 200, 20, "#2A2E36") + path(f"M{DOOR_X - 120} 240 L{DOOR_X - 90} 210 H{DOOR_X + 90} L{DOOR_X + 120} 240Z", "#3A3E48"))
    for x in (DOOR_X - 90, DOOR_X + 90):
        s.add(rect(x - 10, 256, 20, F - 256, "#6A4A30"))
    s.add(rect(DOOR_X + 104, 300, 34, 90, "#F4ECD8", 2) + text(DOOR_X + 121, 330, "麻", 22, "#2A2A2A", 900, 0) + text(DOOR_X + 121, 362, "布", 22, "#2A2A2A", 900, 0))
    door(s, "#6A4A30", "#2A1F18", "#FFD9A0", double=False)
    # stone lanterns either side
    for x in (620, 1080):
        s.add(rect(x - 16, F - 70, 32, 70, "#8E8A82") + rect(x - 26, F - 96, 52, 30, "#9A968C") + rect(x - 14, F - 90, 28, 18, "#FFD9A0") + path(f"M{x - 34} {F - 96} L{x} {F - 124} L{x + 34} {F - 96}Z", "#7E7A72"))
    pavement(s, "#9A968E", "#7E7A72", "#5E5A54"); carpet(s, ("#B8B2A6", "#CCC6BA", "#9E9A8E"), "#6A4A30"); stanchions(s, "#2A2E36", "#9E3A34"); street(s)
    lamp(s, 30, "#FFE2C0")
    return finish(s)


def cliffs():
    """The cliffside villa: whitewash, blue shutters and a chapel dome, bougainvillea, the Aegean below the sky."""
    s = Svg(); s.add(rect(0, 0, 1200, F, sky(s, "sunset")))
    s.add(glow(s, 980, 230, 260, 100, "#FFD28A", .6))
    s.add(f'<circle cx="980" cy="232" r="38" fill="#FFE2A6"/>')
    s.add(rect(0, 240, 1200, 80, s.lin((0, "#C9708A"), (1, "#3E6FA8"))))
    cycladic(s, 40, 1160, 200, ((110, 250, 64, 100), (220, 250, 64, 100), (980, 250, 64, 100), (1070, 250, 64, 100)), dome_at=(420, 56))
    s.add(rect(340, 120, 160, 80, s.lin((0, "#FFFFFF"), (1, "#ECE8DE")), 4))
    s.add(path("M340 120 Q420 70 500 120Z", "#1E5FAE") + rect(416, 66, 8, 30, "#F6F3EC") + rect(406, 76, 28, 6, "#F6F3EC"))
    bougainvillea(s, 50, 206, 280, 60, 9); bougainvillea(s, 960, 206, 180, 50, 10)
    s.add(text(DOOR_X, 236, "VILLA  ·  ΒΙΛΑ", 15, "#1E5FAE", 900, 8))
    # a pergola over the door
    for x in range(DOOR_X - 120, DOOR_X + 130, 24):
        s.add(rect(x, F - DOOR_H - 46, 8, 14, "#B8A48A"))
    s.add(rect(DOOR_X - 130, F - DOOR_H - 34, 260, 8, "#B8A48A"))
    door(s, "#1E5FAE", "#1B2A3E", "#FFD9A0", double=False)
    s.add(plant(s, 650, "#F6F3EC", "#7E8E50", .6) + plant(s, 990, "#F6F3EC", "#7E8E50", .6))
    pavement(s, "#EFE8DC", "#DCD2C2", "#C4B8A4"); carpet(s, ("#F6F3EC", "#FFFFFF", "#E2DCD0"), "#1E5FAE"); stanchions(s, "#F6F3EC", "#1E5FAE"); street(s)
    lamp(s, 30, "#FFE2A6"); lamp(s, 1130, "#FFE2A6")
    return finish(s)


# ---------- London and Paris ----------
def stone_columns(s, xs, top, colour="#F2ECDF", shade="#D8CFBE"):
    for x in xs:
        s.add(rect(x - 14, top, 28, F - top, s.lin((0, colour), (1, shade))))
        s.add(rect(x - 20, top - 10, 40, 12, colour, 2))
        s.add(rect(x - 20, F - 12, 40, 12, shade, 2))


def lfw():
    s = Svg(); s.add(rect(0, 0, 1200, F, sky(s, "dusk")))
    s.add(skyline(s, 0, 120, 1200, 140, "#2A2240", "#FFD98A", 61))
    building(s, "#EEE7D8", "#D6CCB8", roof=80, cornice="#CFC5B0", cornice_op=.95)
    s.add(path("M40 80 L600 20 L1160 80Z", "#E6DECD"))
    stone_columns(s, (110, 230, 350, 470, 1050, 1130), 110)
    windows(s, (580, 1000), 140, 60, 90, "#CFC5B0", "#FFE2A6")
    s.add(rect(560, 60, 520, 60, "#141418", 3))
    s.add(text(DOOR_X, 99, "LONDON FASHION WEEK", 24, "#FFFFFF", 900, 6))
    s.add(rect(160, 160, 320, 40, "#141418", 2))
    s.add(text(320, 188, "THE SHOWS", 20, "#FF4F9A", 900, 8))
    door(s, "#141418", "#0E0E14", "#FFFFFF")
    pavement(s, "#D9D2C4", "#B9B0A0", "#9E9584"); carpet(s, ("#141418", "#24242C", "#0A0A0E"), "#FFFFFF"); stanchions(s, "#D4D4DA", "#141418"); street(s)
    lamp(s, 30, "#FFE2A6"); lamp(s, 1130, "#FFE2A6")
    return finish(s)


def pfw():
    s = Svg(); s.add(rect(0, 0, 1200, F, sky(s, "sunset")))
    # the Eiffel Tower far off on the left
    s.add(path("M150 300 L180 60 L210 300 L196 300 L180 120 L164 300Z", "#3A2A4A"))
    s.add(rect(158, 200, 44, 6, "#3A2A4A")); s.add(rect(170, 140, 20, 4, "#3A2A4A"))
    # the glass vault of the Grand Palais behind the stone front
    s.add(path("M300 250 Q760 -40 1180 250Z", s.lin((0, "#BFD8E8"), (1, "#7FA6BE"))))
    for k in range(1, 12):
        x = 300 + k * 74
        s.add(path(f"M{x} 250 Q{740} {-20 + abs(k - 6) * 18} {740} 40", "none", 'stroke="#3E5A4E" stroke-width="2" opacity=".6"'))
    building(s, "#EFE6D2", "#D8CCB2", x0=300, x1=1180, roof=230, cornice="#C9A24E", cornice_op=.9)
    stone_columns(s, (380, 470, 560, 1080, 1150), 260)
    s.add(rect(600, 150, 440, 44, "#1E2A4E", 3))
    s.add(text(DOOR_X, 180, "PARIS FASHION WEEK", 22, "#F2D48A", 900, 6))
    door(s, "#C9A24E", "#1B2236", "#FFE8B0", arch=True)
    s.add(plant(s, 660, "#F2EEE6", "#4E7A3E", .7) + plant(s, 980, "#F2EEE6", "#4E7A3E", .7))
    pavement(s, "#E8DFCC", "#CDBF9F", "#B8A98A"); carpet(s, ("#F6F2EA", "#FFFFFF", "#E2DCD0"), "#C9A24E"); stanchions(s, "#C9A24E", "#1E2A4E"); street(s)
    lamp(s, 40, "#FFE2A6"); lamp(s, 1130, "#FFE2A6")
    return finish(s)


def mayfair():
    s = Svg(); night_sky(s, "dusk", 71)
    building(s, "#9C4E38", "#7E3E2C", roof=60, cornice="#E6DECD", cornice_op=.95)
    for y in (150, 260):
        s.add(rect(40, y - 8, 1120, 6, "#E6DECD"))
    windows(s, (90, 210, 330, 450, 1000, 1100), 80, 60, 56, "#E6DECD", "#FFE2A6")
    windows(s, (90, 210, 330, 450, 1000, 1100), 180, 60, 66, "#E6DECD", "#FFE2A6")
    windows(s, (90, 210, 330, 450), 290, 60, 100, "#E6DECD", "#FFE2A6")
    canopy(s, "#1E4A3A", "#D4A84E", "THE MAYFAIR GRAND", "#F2D48A", 40, 10)
    door(s, "#1E4A3A", "#14100C", "#FFE0A0")
    s.add(plant(s, 660, "#2B2A33", "#3F7A45", .8) + plant(s, 980, "#2B2A33", "#3F7A45", .8))
    pavement(s, "#CFC8BA", "#ADA595", "#948C7C"); carpet(s, ("#1E4A3A", "#2A6650", "#143326"), "#D4A84E"); stanchions(s, "#D4A84E", "#1E4A3A"); street(s)
    lamp(s, 30, "#FFE2A6"); lamp(s, 1130, "#FFE2A6")
    return finish(s)


def abbey():
    s = Svg(); s.add(rect(0, 0, 1200, F, sky(s, "day")))
    for x, r in ((80, 70), (200, 90), (1060, 80), (1150, 60)):
        s.add(f'<circle cx="{x}" cy="{F - 170}" r="{r}" fill="#5E8A4E"/>')
    building(s, "#FAF8F2", "#E6E2D8", x0=300, x1=1100, roof=120, cornice="#2B2A33", cornice_op=.25)
    windows(s, (360, 480, 1000), 160, 64, 90, "#FFFFFF", "#CFE2EE")
    windows(s, (360, 480, 1000), 300, 64, 100, "#FFFFFF", "#CFE2EE")
    s.add(rect(580, 150, 380, 44, "#FFFFFF", 4, 'stroke="#2B2A33" stroke-width="2"'))
    s.add(text(DOOR_X - 50, 180, "ABBEY ROW STUDIOS", 22, "#2B2A33", 900, 6))
    door(s, "#FFFFFF", "#1E1D22", "#FFE2A6", double=False)
    # the zebra crossing out front
    for k in range(7):
        x = 120 + k * 48
        s.add(path(f"M{x} {KERB + 30} L{x + 30} {KERB + 30} L{x + 10} 800 L{x - 30} 800Z", "#F4F1EA", 'opacity=".9"'))
    pavement(s, "#D6D0C4", "#B6AE9E", "#9C9484"); carpet(s, ("#2B2A33", "#3B3A44", "#1E1D22"), "#F4F1EA"); stanchions(s, "#C9C5D6", "#2B2A33")
    street(s)
    for k in range(7):
        x = 120 + k * 48
        s.add(path(f"M{x} {KERB + 30} L{x + 30} {KERB + 30} L{x + 10} 790 L{x - 30} 790Z", "#F4F1EA", 'opacity=".85"'))
    lamp(s, 1130, "#FFE2A6")
    return finish(s)


def montaigne():
    s = Svg(); night_sky(s, "dusk", 77)
    building(s, "#EFE6D2", "#D8CCB2", roof=70, cornice="#7C8592", cornice_op=.95)
    s.add(rect(40, 40, 1120, 34, "#7C8592"))
    for y in (150, 250):
        s.add(rect(40, y, 1120, 6, "#D8CCB2"))
        s.add(rect(60, y - 4, 1080, 18, s.pattern(16, 18, '<path d="M8 0 V18 M0 9 Q8 0 16 9" stroke="#2B2A33" stroke-width="1.6" fill="none"/>'), extra='opacity=".8"'))
    windows(s, (80, 190, 300, 410, 1040, 1100), 90, 56, 56, "#F6F0E2", "#FFE2A6")
    windows(s, (80, 190, 300, 410, 1040, 1100), 180, 56, 66, "#F6F0E2", "#FFE2A6")
    for x in (80, 190, 300, 410):
        s.add(path(f"M{x - 12} 300 H{x + 68} L{x + 80} 336 H{x - 24}Z", "#B8283A"))
        s.add(rect(x - 6, 340, 68, 90, s.lin((0, "#2A1F3E"), (1, "#3B2A4E"))))
        s.add(rect(x - 6, 340, 68, 90, s.lin((0, "#FFE2A6", .5), (1, "#FFE2A6", .15))))
    s.add(text(DOOR_X - 40, 140, "HÔTEL MONTAIGNE", 24, "#C9A24E", 900, 6))
    canopy(s, "#B8283A", "#C9A24E", None, "#fff", 34, 6)
    door(s, "#2B2A33", "#14100C", "#FFE0A0")
    s.add(plant(s, 660, "#2B2A33", "#3F7A45", .8) + plant(s, 980, "#2B2A33", "#3F7A45", .8))
    pavement(s, "#DCD4C4", "#BBB09C", "#A19680"); carpet(s, ("#B3152E", "#D0213D", "#8C0E22"), "#C9A24E"); stanchions(s, "#C9A24E", "#8C0E22"); street(s)
    lamp(s, 30, "#FFE2A6"); lamp(s, 1130, "#FFE2A6")
    return finish(s)


def rivoli():
    s = Svg(); night_sky(s, "night", 83, "#FF9CC6")
    building(s, "#E6DCC6", "#C9BCA2", roof=60, cornice="#7C8592", cornice_op=.9)
    windows(s, (80, 200, 320, 440, 1000, 1100), 90, 60, 60, "#F2EADA", "#FFD9A0")
    # the arcade: arches along the ground floor
    for x in (100, 260, 420, 1000, 1150):
        s.add(path(f"M{x - 70} {F} V250 Q{x} 190 {x + 70} 250 V{F}Z", "#1A0F24"))
        s.add(path(f"M{x - 70} {F} V250 Q{x} 190 {x + 70} 250 V{F}Z", s.lin((0, "#FF3EA5", .25), (1, "#B45CFF", .1))))
    s.add(text(DOOR_X, 220, "LE RIVOLI", 64, "#FF5FB7", 900, 14, 'filter="url(#neon)"'))
    s.add(text(DOOR_X, 220, "LE RIVOLI", 64, "#FFE3F2", 900, 14, 'opacity=".55"'))
    door(s, "#FF3EA5", "#1A0B1F", "#FF9CC6", double=False)
    pavement(s, "#3A3450", "#252034"); carpet(s, ("#5E1238", "#8E1F55", "#3E0A24"), "#FF9CC6"); stanchions(s, "#E8C46E", "#C8306A"); street(s)
    reflection(s, DOOR_X - 150, 300, "#FF3EA5", .2)
    return finish(s)


VENUES = {"label": label, "arena": arena, "studio": studio, "club": club, "events": events, "backlot": backlot, "yacht": yacht, "police": police, "court": court, "home": home,
          "mansion": mansion, "beach": beach_house, "island": island, "jet": jet,
          "palm": palm_hotel, "marina": marina, "desert": desert, "harajuku": harajuku, "dome": dome, "paradise": paradise, "cavo": cavo,
          "hills": hills, "azabu": azabu, "cliffs": cliffs,
          "lfw": lfw, "pfw": pfw, "mayfair": mayfair, "abbey": abbey, "montaigne": montaigne, "rivoli": rivoli}

if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    out = os.path.join(here, "..", "..", "assets", "arrivals")
    tmp = os.path.join(here, "out")
    os.makedirs(out, exist_ok=True); os.makedirs(tmp, exist_ok=True)
    for name in sys.argv[1:] or VENUES:
        open(f"{tmp}/{name}.svg", "w").write(VENUES[name]().render())
        open(f"{tmp}/{name}.html", "w").write(f'<!doctype html><html><head><style>html,body{{margin:0;background:#000}}img{{display:block;width:1800px;height:1200px}}</style></head><body><img src="{name}.svg"></body></html>')
        subprocess.run([CHROME, "--headless=new", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1800,1200",
                        f"--screenshot={tmp}/{name}.png", f"file://{tmp}/{name}.html"], stderr=subprocess.DEVNULL, stdout=subprocess.DEVNULL)
        if shutil.which("sips"):
            subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", "86", f"{tmp}/{name}.png", "--out", f"{out}/{name}.jpg"], stdout=subprocess.DEVNULL)
        else:
            from PIL import Image
            Image.open(f"{tmp}/{name}.png").convert("RGB").save(f"{out}/{name}.jpg", quality=86)
        print(name, "ok")
