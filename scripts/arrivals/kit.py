"""Shared drawing kit for the hand-made SVG places.

Every room is 1200 x 800 with the floor line at y=440. In play the camera mostly shows the wall from
about y=250 down and the whole floor, so the detail belongs on the lower wall and the floor.
"""
F = 440
FONT = "Futura, 'Avenir Next', 'Helvetica Neue', Arial, sans-serif"


class Svg:
    def __init__(self):
        self.defs = []
        self.body = []
        self.n = 0

    # ---- definitions ----
    def _id(self, p):
        self.n += 1
        return f"{p}{self.n}"

    def lin(self, *stops, x2=0, y2=1, x1=0, y1=0):
        """Linear gradient; stops are (offset, colour[, opacity]). Vertical by default."""
        i = self._id("g")
        s = "".join(f'<stop offset="{st[0]}" stop-color="{st[1]}"' + (f' stop-opacity="{st[2]}"' if len(st) > 2 else "") + "/>" for st in stops)
        self.defs.append(f'<linearGradient id="{i}" x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}">{s}</linearGradient>')
        return f"url(#{i})"

    def rad(self, *stops, cx=.5, cy=.5, r=.5):
        i = self._id("r")
        s = "".join(f'<stop offset="{st[0]}" stop-color="{st[1]}"' + (f' stop-opacity="{st[2]}"' if len(st) > 2 else "") + "/>" for st in stops)
        self.defs.append(f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r="{r}">{s}</radialGradient>')
        return f"url(#{i})"

    def clip(self, inner):
        i = self._id("c")
        self.defs.append(f'<clipPath id="{i}">{inner}</clipPath>')
        return f"url(#{i})"

    def pattern(self, w, h, inner):
        i = self._id("p")
        self.defs.append(f'<pattern id="{i}" width="{w}" height="{h}" patternUnits="userSpaceOnUse">{inner}</pattern>')
        return f"url(#{i})"

    def add(self, *parts):
        self.body.extend(parts)

    def render(self):
        filters = """
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="softer" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="haze" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="28"/></filter>
<filter id="neon" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur in="SourceGraphic" stdDeviation="4" result="b"/><feGaussianBlur in="SourceGraphic" stdDeviation="10" result="c"/><feMerge><feMergeNode in="c"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="veins" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".012 .03" numOctaves="4" seed="11"/><feColorMatrix type="matrix" values="0 0 0 0 .55  0 0 0 0 .5  0 0 0 0 .45  0 0 0 -2.4 1.25"/></filter>
<filter id="grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix type="matrix" values="0 0 0 0 .5  0 0 0 0 .4  0 0 0 0 .3  0 0 0 .06 0"/></filter>
<filter id="sandgrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".6" numOctaves="3" seed="9"/><feColorMatrix type="matrix" values="0 0 0 0 .55  0 0 0 0 .42  0 0 0 0 .25  0 0 0 .22 0"/></filter>
<filter id="water" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".004 .06" numOctaves="3" seed="5"/><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 -3 1.6"/></filter>
<filter id="concrete" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="4" seed="21"/><feColorMatrix type="matrix" values="0 0 0 0 .3  0 0 0 0 .3  0 0 0 0 .32  0 0 0 .16 -.02"/></filter>
"""
        return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 800" width="2400" height="1600">\n'
                f"<defs>{filters}{''.join(self.defs)}</defs>\n" + "\n".join(self.body) + "\n</svg>\n")


# ---------- generic pieces ----------
def rect(x, y, w, h, fill, rx=0, extra=""):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{rx}" fill="{fill}" {extra}/>'


def ell(cx, cy, rx, ry, fill, extra=""):
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" {extra}/>'


def path(d, fill="none", extra=""):
    return f'<path d="{d}" fill="{fill}" {extra}/>'


def text(x, y, s, size, fill, weight=800, spacing=2, extra="", anchor="middle"):
    return (f'<text x="{x}" y="{y}" font-family="{FONT}" font-size="{size}" font-weight="{weight}" '
            f'letter-spacing="{spacing}" text-anchor="{anchor}" fill="{fill}" {extra}>{s}</text>')


def shadow(cx, cy, rx, ry=8, op=.28):
    return ell(cx, cy, rx, ry, "#2A1C12", f'opacity="{op}" filter="url(#soft)"')


def glow(svg, cx, cy, rx, ry, colour, op=.7):
    g = svg.rad((0, colour, op), (.5, colour, op * .3), (1, colour, 0))
    return ell(cx, cy, rx, ry, g)


# ---------- walls ----------
def wall(svg, top, bottom, mid=None):
    stops = [(0, top), (1, bottom)] if mid is None else [(0, top), (.55, mid), (1, bottom)]
    svg.add(rect(0, 0, 1200, F, svg.lin(*stops)))


def wall_shade(svg, op=.18):
    svg.add(rect(0, 200, 1200, F - 200, svg.lin((0, "#2A1C12", 0), (1, "#2A1C12", op))))


def skirting(svg, colour, trim=None, h=14):
    svg.add(rect(0, F - h, 1200, h, colour))
    if trim:
        svg.add(rect(0, F - h, 1200, 2, trim))
    svg.add(rect(0, F - 2, 1200, 2, "#000", extra='opacity=".25"'))


def panels(svg, xs, y, w, h, stroke, fill="none"):
    for x in xs:
        svg.add(rect(x, y, w, h, fill, 3, f'stroke="{stroke}" stroke-width="2"'))


# ---------- floors ----------
def perspective(svg, colour, op=.6, rows=(470, 510, 562, 628, 710), spread=240, width=1.4):
    """Tile seams: rows get wider towards the viewer and the joints fan out from the back wall."""
    s = [f'<g stroke="{colour}" stroke-width="{width}" opacity="{op}">']
    for y in rows:
        s.append(f'<line x1="0" y1="{y}" x2="1200" y2="{y}"/>')
    for i in range(-2, 13):
        x = i * 120 - 60
        s.append(f'<line x1="{x}" y1="{F}" x2="{600 + (x - 600) * 2 + 0}" y2="800"/>')
    s.append("</g>")
    return "".join(s)


def floor_base(svg, top, bottom, mid=None):
    stops = [(0, top), (1, bottom)] if mid is None else [(0, top), (.3, mid), (1, bottom)]
    svg.add(rect(0, F, 1200, 360, svg.lin(*stops)))


def floor_marble(svg, top="#E4D8C6", mid="#F3ECE1", bottom="#E6DCCD", seam="#CBB89E", inlay="#2B2235"):
    floor_base(svg, top, bottom, mid)
    svg.add(rect(0, F, 1200, 360, "#fff", extra='filter="url(#veins)" opacity=".28"'))
    svg.add(perspective(svg, seam, .7))
    if inlay:
        for x in (236, 460, 690, 920):
            svg.add(path(f"M{x} 510 l9 -5 l9 5 l-9 5z", inlay, 'opacity=".7"'))
        for x in (170, 500, 830, 1150):
            svg.add(path(f"M{x} 628 l12 -7 l12 7 l-12 7z", inlay, 'opacity=".7"'))


def floor_wood(svg, light="#C99A63", dark="#8E5F36", seam="#3B2618", herringbone=False):
    floor_base(svg, light, dark)
    s = [f'<g stroke="{seam}" opacity=".35" stroke-width="1.3">']
    if herringbone:
        for row, y in enumerate((440, 462, 488, 520, 558, 604, 658, 722, 800)):
            pass
    ys = [440 + 6 * k + .45 * k * k for k in range(0, 40) if 440 + 6 * k + .45 * k * k < 800]
    for k, y in enumerate(ys):
        s.append(f'<line x1="0" y1="{y:.1f}" x2="1200" y2="{y:.1f}"/>')
        if k + 1 < len(ys):
            step = 150 + k * 22
            for x in range((k * 97) % step - step, 1300, step):
                s.append(f'<line x1="{x}" y1="{y:.1f}" x2="{x}" y2="{ys[k + 1]:.1f}"/>')
    s.append("</g>")
    svg.add("".join(s))
    svg.add(rect(0, F, 1200, 360, "#fff", extra='filter="url(#grain)"'))


def floor_carpet(svg, top, bottom):
    floor_base(svg, top, bottom)
    svg.add(rect(0, F, 1200, 360, "#fff", extra='filter="url(#grain)" opacity="1.4"'))


def floor_concrete(svg, top="#8C8F96", bottom="#5E626B", seam="#3A3D44"):
    floor_base(svg, top, bottom)
    svg.add(rect(0, F, 1200, 360, "#fff", extra='filter="url(#concrete)"'))
    svg.add(perspective(svg, seam, .35, rows=(500, 620)))


def floor_glossy(svg, top, bottom, seam, op=.5):
    floor_base(svg, top, bottom)
    svg.add(perspective(svg, seam, op))


def contact(svg, op=.32):
    svg.add(rect(0, F, 1200, 36, svg.lin((0, "#1E140C", op), (1, "#1E140C", 0))))


def vignette(svg, op=.24):
    svg.add(rect(0, 0, 1200, 800, svg.rad((.6, "#000", 0), (1, "#140A06", op), cy=.55, r=.75)))


def reflection(svg, x, w, colour, op=.45, h=300):
    """A soft vertical smear of light on a shiny floor below a bright object."""
    g = svg.rad((0, colour, op), (.55, colour, op * .35), (1, colour, 0), cx=.5, cy=0, r=1)
    clip = svg.clip(f'<rect x="0" y="{F}" width="1200" height="360"/>')
    svg.add(f'<g clip-path="{clip}">' + ell(x + w / 2, F, w * .55, h * .8, g, 'filter="url(#haze)"') + "</g>")


# ---------- skies & windows ----------
def sky(svg, kind):
    if kind == "dusk":
        return svg.lin((0, "#2A2252"), (.45, "#6B3F7E"), (.78, "#D8738A"), (1, "#F7B37E"))
    if kind == "night":
        return svg.lin((0, "#0E0B26"), (.6, "#271E55"), (1, "#4A2D6E"))
    if kind == "day":
        return svg.lin((0, "#58B7F0"), (.7, "#A9E0FA"), (1, "#E3F6FF"))
    if kind == "sunset":
        return svg.lin((0, "#3B2A6B"), (.4, "#B8508A"), (.75, "#F28A5C"), (1, "#FFD28A"))
    return svg.lin((0, "#BFE6FA"), (1, "#F4FBFF"))


def skyline(svg, x, y, w, h, colour="#1B1438", lights="#FFD98A", seed=3):
    import random
    r = random.Random(seed)
    s = []
    bx = x
    while bx < x + w:
        bw = r.randint(18, 44)
        bh = r.randint(int(h * .25), int(h * .95))
        s.append(rect(bx, y + h - bh, bw, bh, colour))
        if r.random() < .35:
            s.append(rect(bx + bw / 2 - 1, y + h - bh - 10, 2, 10, colour))
        for wy in range(int(y + h - bh + 6), int(y + h - 4), 9):
            for wx in range(int(bx + 4), int(bx + bw - 4), 7):
                if r.random() < .28:
                    s.append(rect(wx, wy, 3, 4, lights, extra='opacity=".9"'))
        bx += bw + r.randint(1, 4)
    return "".join(s)


def palm(x, base, height, colour, lean=0):
    top_x, top_y = x + lean, base - height
    trunk = path(f"M{x - 4} {base} Q{x + lean * .3} {base - height * .5} {top_x - 2} {top_y} L{top_x + 3} {top_y} Q{x + lean * .3 + 6} {base - height * .5} {x + 4} {base}Z", colour)
    fronds = ""
    for dx, dy, c in ((-52, 14, -30), (-40, -22, -10), (-6, -40, 4), (34, -26, 14), (52, 12, 30), (20, 22, 10)):
        fronds += path(f"M{top_x} {top_y} Q{top_x + dx * .5} {top_y + dy - 18} {top_x + dx} {top_y + dy} Q{top_x + dx * .45} {top_y + dy * .4 - 4} {top_x} {top_y}Z", colour)
    return trunk + fronds


def plant(svg, x, pot="#E9E2D6", leaf="#3F8A55", big=1.0, base=F):
    s = [shadow(x, base, 34 * big, 5)]
    s.append(path(f"M{x - 24 * big} {base - 56 * big} h{48 * big} l-6 {56 * big} h-{36 * big}z", pot))
    s.append(rect(x - 27 * big, base - 60 * big, 54 * big, 7 * big, pot, 3, 'opacity=".9"'))
    for i, (dx, dy, rot) in enumerate(((-18, -90, -30), (16, -100, 28), (-24, -130, -40), (20, -138, 32), (-6, -160, -8), (2, -118, 4))):
        s.append(ell(x + dx * big, base + dy * big, 15 * big, 30 * big, leaf, f'transform="rotate({rot} {x + dx * big} {base + dy * big})"'))
    s.append(path(f"M{x} {base - 56 * big} q-2 -40 -2 -90", "none", f'stroke="#2F6B41" stroke-width="3"'))
    return "".join(s)


def spot_beam(svg, x, top, tx, colour, op=.22, spread=110):
    g = svg.lin((0, colour, op), (1, colour, 0))
    return path(f"M{x - 10} {top} L{x + 10} {top} L{tx + spread} {F + 120} L{tx - spread} {F + 120}Z", g)


def rope_barrier(x1, x2, y, gold="#D4A84E", rope="#8E1F3C"):
    s = []
    n = max(2, int((x2 - x1) / 120) + 1)
    xs = [x1 + (x2 - x1) * i / (n - 1) for i in range(n)]
    for a, b in zip(xs, xs[1:]):
        s.append(path(f"M{a} {y - 52} Q{(a + b) / 2} {y - 22} {b} {y - 52}", "none", f'stroke="{rope}" stroke-width="7" stroke-linecap="round"'))
    for x in xs:
        s.append(ell(x, y, 16, 5, "#2A1C12", 'opacity=".3" filter="url(#soft)"'))
        s.append(rect(x - 3, y - 62, 6, 62, gold))
        s.append(ell(x, y - 2, 13, 4, gold))
        s.append(f'<circle cx="{x}" cy="{y - 66}" r="7" fill="{gold}"/>')
    return "".join(s)
