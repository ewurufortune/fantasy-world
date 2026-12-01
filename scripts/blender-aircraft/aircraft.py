"""Renders a distinct picture for each aircraft in Classic's Luxury Store (assets/luxury/aircraft/<slug>.png).

    pip install bpy pillow            # Blender 5.x as a Python module
    python scripts/blender-aircraft/aircraft.py [--quick] [slug ...]

Every aircraft is built from kit.py's parts by one parametric builder (`plane`), in the same glossy, single-colour
product style as the store's existing jet and helicopter paintings: three-quarter front view, transparent background.
The shapes are generic: no logos, liveries or registration marks.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402
from kit import *  # noqa: E402,F401,F403

OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'luxury', 'aircraft'))

# The store's paint finishes (LUXURY_FINISHES in src/strategy/luxury-store.mjs).
PAINT = {'turquoise': '#10c9d8', 'ruby': '#bd233d', 'sapphire': '#275ac4', 'rose': '#eb83b5',
         'gold': '#c3a16a', 'pearl': '#f4f3ef', 'graphite': '#303642'}


# ------------------------------------------------------------------ fuselage
def stations(L, R=1.0, nose=2.0, tail=4.5, tail_up=0.55, tail_tip=0.1, droop=-0.18, w=1.0, ht=1.0, hb=1.0,
             nose_pow=0.5, tail_pow=1.5):
    """Body stations (x, half width, half height top, half height bottom, z centre); nose at +L/2."""
    xn, xt = L / 2, -L / 2
    rows = []
    for s in (0.0, 0.01, 0.03, 0.07, 0.12, 0.2, 0.3, 0.42, 0.56, 0.7, 0.84, 0.94, 1.0):
        f = (1 - (1 - s) ** 2) ** nose_pow
        f = max(f, 0.012)
        rows.append((xn - s * nose * R, w * R * f, ht * R * f, hb * R * f, droop * R * (1 - f)))
    cab_end = xt + tail * R
    for s in (0.0, 0.18, 0.36, 0.54, 0.72, 0.88, 1.0):
        f = 1 - (1 - tail_tip) * s ** tail_pow
        rows.append((cab_end - s * tail * R, w * R * f, ht * R * f, hb * R * f ** 1.6, tail_up * R * s ** 1.4))
    return rows


def z_at(st, x, side='top'):
    """Approximate body top/bottom height at station x (linear between rows)."""
    for a, b in zip(st, st[1:]):
        if a[0] >= x >= b[0]:
            t = (a[0] - x) / max(a[0] - b[0], 1e-6)
            r = [p + (q - p) * t for p, q in zip(a, b)]
            return r[4] + (r[2] if side == 'top' else -r[3]), r[1], r[4]
    r = st[-1]
    return r[4] + (r[2] if side == 'top' else -r[3]), r[1], r[4]


# ------------------------------------------------------------------ helpers
def windows(st, M, name, screen, side, power, frames=True, frame_mat=None):
    if screen:
        for tag, ys in (('L', '+'), ('R', '-')):
            o = decal(st, screen, M.glass, 0.022, name + 'Screen' + tag, ys, power)
            c = prism_xy(o.name + 'gap', [(-99, -0.035), (99, -0.035), (99, 0.035), (-99, 0.035)])
            boolean(o, c, 'DIFFERENCE')
    if side:
        if frames:
            grown = []
            for poly in side:
                cx = sum(p[0] for p in poly) / len(poly)
                cz = sum(p[1] for p in poly) / len(poly)
                grown.append([(x + math.copysign(0.03, x - cx), z + math.copysign(0.03, z - cz)) for x, z in poly])
            decal(st, grown, frame_mat or M.silver, 0.011, name + 'Frames', None, power)
        decal(st, side, M.glass, 0.022, name + 'Windows', None, power)


def door(st, M, name, x, z, w, h, power):
    decal(st, [rounded_rect(x, z, w + 0.05, h + 0.05, min(w, h) * 0.22)], M.silver, 0.008, name, None, power)
    decal(st, [rounded_rect(x, z, w, h, min(w, h) * 0.2)], M.paint, 0.014, name + 'In', None, power)


def leg(name, top, bottom, r, wdt, M, twin=False, bogie=False, strut_r=0.06):
    strut(name + 'Strut', top, bottom, strut_r, M.silver)
    bx, by, bz = bottom
    if bogie:
        for dx in (-r * 1.15, r * 1.15):
            for s in (-1, 1):
                wheel(name + f'W{dx}{s}', (bx + dx, by + s * (wdt * 0.62 + strut_r), bz), r, wdt, M)
        box(name + 'Beam', (bx, by, bz + r * 0.1), (r * 2.6, strut_r * 1.6, strut_r * 1.4), M.silver)
        return
    if twin:
        for s in (-1, 1):
            wheel(name + f'W{s}', (bx, by + s * (wdt * 0.62 + strut_r), bz), r, wdt, M)
    else:
        wheel(name + 'W', (bx, by, bz), r, wdt, M)


def wing_sections(root_x, root_y, root_z, root_c, span, sweep, taper, dihedral, tip, thick_tip=0.8):
    """Main wing sections out to the +Y tip, with a wingtip style."""
    tx = root_x - math.tan(math.radians(sweep)) * span
    tz = root_z + math.tan(math.radians(dihedral)) * span
    tc = root_c * taper
    y_tip = root_y + span
    sec = [(root_x, root_y, root_z, root_c, 1.0, 0)]
    if tip == 'kink':  # airliner yehudi: extra chord inboard
        k = 0.32
        sec = [(root_x, root_y, root_z, root_c * 1.0, 1.0, 0),
               (root_x - (root_x - tx) * k, root_y + span * k, root_z + (tz - root_z) * k, root_c * 0.62, 0.95, 0)]
        tip = 'blended'
    elif tip in ('split', 'raked', 'curved', 'blended', 'none', 'small', 'tank'):
        k = 0.33
        sec.append((root_x - (root_x - tx) * k, root_y + span * k, root_z + (tz - root_z) * k,
                    root_c + (tc - root_c) * k * 1.25, 0.95, 0))
    if tip == 'raked':
        sec.append((tx, y_tip, tz, tc, thick_tip, 0))
        sec.append((tx - tc * 0.7, y_tip + span * 0.07, tz + 0.03 * span, tc * 0.25, thick_tip * 0.8, 0))
        return sec
    sec.append((tx, y_tip, tz, tc, thick_tip, 0))
    if tip in ('blended', 'split'):
        h = span * 0.11
        sec.append((tx - tc * 0.12, y_tip + h * 0.25, tz + h * 0.2, tc * 0.75, thick_tip * 0.9, 55))
        sec.append((tx - tc * 0.42, y_tip + h * 0.36, tz + h * 1.0, tc * 0.36, thick_tip * 0.8, 84))
    elif tip == 'curved':
        h = span * 0.1
        sec.append((tx - tc * 0.2, y_tip + h * 0.35, tz + h * 0.3, tc * 0.7, thick_tip * 0.9, 50))
        sec.append((tx - tc * 0.75, y_tip + h * 0.5, tz + h * 0.95, tc * 0.25, thick_tip * 0.8, 80))
    elif tip == 'small':
        sec.append((tx - tc * 0.1, y_tip + span * 0.015, tz + span * 0.01, tc * 0.8, thick_tip * 0.8, 20))
    return sec


def add_wing(name, sec, M, thick=0.12, camber=0.02):
    return wing(name, sec, M.paint, thick=thick, camber=camber)


def split_lower(name, sec, M, span):
    """The downward half of a split-scimitar winglet."""
    lx, y, z, c, ts, _ = sec[-3]
    h = span * 0.05
    s2 = [(lx - c * 0.05, y, z, c * 0.6, ts, 0), (lx - c * 0.3, y + h * 0.3, z - h * 0.2, c * 0.5, ts, -50),
          (lx - c * 0.6, y + h * 0.45, z - h * 0.9, c * 0.2, ts, -70)]
    wing(name, s2, M.paint, thick=0.1)


def nacelle_prop(name, front, r, length, M, blades=4, prop_r=1.4, spinner=0.5, below=0.0):
    """Turboprop nacelle along X with a propeller in front."""
    fx, fy, fz = front
    st = [(0.0, r * 0.55, r * 0.55, r * 0.55, 0.0), (-0.15 * length, r * 0.92, r * 0.92, r * 0.95, 0.0),
          (-0.45 * length, r, r, r * 1.05 + below, -below * 0.5), (-0.8 * length, r * 0.72, r * 0.7, r * 0.6, -below * 0.2),
          (-length, r * 0.08, r * 0.08, r * 0.06, 0.05 * r)]
    n = body(name, st, M.paint, samples=60, seg=40)
    n.location = front
    propeller(name + 'Prop', (fx - 0.02, fy, fz), prop_r, blades, M, spinner_len=spinner)
    lathe(name + 'Exh', [(0.0, r * 0.14), (-0.3 * r, r * 0.16)], M.dark, origin=(fx - 0.3 * length, fy + r * 0.9, fz))
    return n


# ------------------------------------------------------------------ the builder
def plane(M, *, L, R=1.0, nose=2.0, tail=4.6, tail_up=0.55, droop=-0.18, w=1.0, ht=1.0, hb=1.0, nose_pow=0.5,
          power=2.15, screen='jet', win=None, win2=None, doors=(), hump=None,
          wing_pos='low', wing_x=0.0, root_c=None, span=None, sweep=30, taper=0.3, dihedral=5, tip='blended',
          wing_thick=0.12, engines='rear2', eng_r=0.45, eng_len=2.4, eng_y=None, eng_x=None, eng_z=None,
          prop_r=1.4, blades=4, tail_type='T', fin_h=None, fin_c=None, fin_sweep=40, stab_span=None, stab_c=None,
          gear_h=None, nose_gear_x=None, main_r=0.32, nose_r=0.22, twin_mains=False, bogie_mains=False,
          main_pairs=1, wing_struts=False, nose_twin=False, wheel_pants=False):
    st = stations(L, R, nose, tail, tail_up, droop=droop, w=w, ht=ht, hb=hb, nose_pow=nose_pow)
    body('Fuselage', st, M.paint, samples=200, seg=88, power=power)
    xn = L / 2
    xc0 = xn - nose * R
    # ---------------- cockpit glass
    if screen == 'jet':  # business jet: big wraparound panes
        a = xn - nose * R * 0.42
        b = xn - nose * R * 0.95
        sc = [[(a, -0.02 * R), (a - (a - b) * 0.55, 0.62 * R), (b, 0.72 * R), (b, 0.28 * R), (a - (a - b) * 0.3, 0.02 * R)]]
    elif screen == 'airliner':
        a = xn - nose * R * 0.3
        b = xn - nose * R * 0.8
        sc = [[(a, 0.02 * R), (a - (a - b) * 0.42, 0.5 * R), (b, 0.6 * R), (b, 0.22 * R), (a - (a - b) * 0.25, -0.02 * R)]]
    elif screen == 'mask':  # A350-style dark eye mask
        a = xn - nose * R * 0.28
        b = xn - nose * R * 0.85
        sc = [[(a, 0.0), (a - (a - b) * 0.4, 0.46 * R), (b, 0.56 * R), (b - 0.25 * R, 0.4 * R), (b, 0.18 * R),
               (a - (a - b) * 0.3, -0.04 * R)]]
    elif screen == 'canopy':  # light aircraft: windscreen over the roof
        a = xn - nose * R * 0.62
        b = xn - nose * R * 1.25
        sc = [[(a, 0.25 * R), (a - (a - b) * 0.55, 1.6 * R), (b, 1.6 * R), (b, 0.5 * R), (a - (a - b) * 0.2, 0.22 * R)]]
    else:
        sc = None
    side = []
    for rows in (win, win2):
        if not rows:
            continue
        x0, x1, n, z, rx, rz, pw = rows
        for i in range(n):
            x = x0 + (x1 - x0) * i / max(n - 1, 1)
            if any(abs(x - d[0]) < d[2] / 2 + rx * 1.1 for d in doors):
                continue
            side.append(ellipse_poly(x, z * R, rx, rz, n=28, power=pw))
    windows(st, M, 'Cab', sc, side, power, frames=(win is not None and win[4] > 0.13))
    for i, (x, z, dw, dh) in enumerate(doors):
        door(st, M, f'Door{i}', x, z * R, dw, dh, power)
    # ---------------- 747 hump
    if hump:
        hx0, hx1, hh = hump
        hs = [(hx0, 0.02, 0.02, 0.02, R * 0.2), (hx0 - 0.5 * R, 0.62 * R, 0.55 * R, 0.5 * R, R * 0.12),
              (hx0 - 1.6 * R, 0.93 * R, hh * R, 0.7 * R, R * 0.1), (hx1 + 1.5 * R, 0.95 * R, hh * R, 0.7 * R, R * 0.1),
              (hx1, 0.9 * R, 0.9 * R, 0.7 * R, R * 0.1)]
        body('Hump', hs, M.paint, samples=90, seg=64, power=2.1)
        up = [ellipse_poly(hx0 - 2.2 * R - 0.55 * R * i, (hh - 0.3) * R, 0.09 * R, 0.12 * R, n=24, power=2.4)
              for i in range(int((hx0 - hx1 - 4.0 * R) / (0.55 * R)))]
        decal(hs, up, M.glass, 0.02, 'HumpWin', None, 2.1, seg=64, samples=120)
        hsc = [[(hx0 - 0.25 * R, 0.5 * R), (hx0 - 0.7 * R, 0.98 * R), (hx0 - 1.2 * R, 1.05 * R), (hx0 - 1.2 * R, 0.62 * R)]]
        for tag, ys in (('L', '+'), ('R', '-')):
            o = decal(hs, hsc, M.glass, 0.022, 'HumpScreen' + tag, ys, 2.1, seg=64, samples=120)
            c = prism_xy(o.name + 'gap', [(-99, -0.03), (99, -0.03), (99, 0.03), (-99, 0.03)])
            boolean(o, c, 'DIFFERENCE')
    # ---------------- wing
    root_c = root_c or L * 0.2
    span = span or L * 0.45
    rz = {'low': -0.62 * hb * R, 'mid': -0.1 * R, 'high': 0.8 * ht * R}[wing_pos]
    sec = wing_sections(wing_x + root_c * 0.5, 0.0, rz, root_c, span, sweep, taper, dihedral, tip)
    add_wing('Wing', sec, M, thick=wing_thick)
    if tip == 'split':
        for s in (1, -1):
            pass
        lsec = wing_sections(wing_x + root_c * 0.5, 0.0, rz, root_c, span, sweep, taper, dihedral, 'blended')
        split_lower('WingletLow', lsec, M, span)
    if wing_pos == 'high':
        # a fairing where the wing meets the roof
        fs = [(wing_x + root_c * 0.65, 0.02, 0.02, 0.02, rz), (wing_x + root_c * 0.45, 0.45 * R, 0.2 * R, 0.1, rz),
              (wing_x - root_c * 0.5, 0.45 * R, 0.2 * R, 0.1, rz), (wing_x - root_c * 0.75, 0.02, 0.02, 0.02, rz)]
        body('WingFairing', fs, M.paint, samples=40, seg=40)
    else:
        fs = [(wing_x + root_c * 0.62, 0.02, 0.02, 0.02, rz + 0.05 * R), (wing_x + root_c * 0.4, 0.95 * w * R, 0.3 * R, 0.3 * R, rz + 0.1 * R),
              (wing_x - root_c * 0.45, 0.95 * w * R, 0.3 * R, 0.32 * R, rz + 0.1 * R), (wing_x - root_c * 0.75, 0.02, 0.02, 0.02, rz + 0.15 * R)]
        body('Belly', fs, M.paint, samples=50, seg=48)
    if wing_struts:
        for s in (-1, 1):
            strut(f'WStrut{s}', (wing_x + root_c * 0.1, s * 0.9 * w * R, -0.6 * hb * R),
                  (wing_x - root_c * 0.05, s * span * 0.55, rz + 0.05), 0.05 * R, M.paint)

    def wing_point(frac, chord_frac=0.0):
        y = span * frac
        x = wing_x + root_c * 0.5 - math.tan(math.radians(sweep)) * y - chord_frac * root_c * (1 - (1 - taper) * frac)
        z = rz + math.tan(math.radians(dihedral)) * y
        return x, y, z

    # ---------------- engines
    if engines in ('rear2', 'rear3'):
        ex = eng_x if eng_x is not None else -L / 2 + tail * R * 0.78
        ey = eng_y if eng_y is not None else w * R * 0.92 + eng_r * 1.15
        ez = eng_z if eng_z is not None else 0.38 * R
        for s in (-1, 1):
            turbofan(f'Eng{s}', (ex, s * ey, ez), eng_len, eng_r, M)
            # pylon (horizontal stub)
            pr = [(ex - eng_len * 0.25, s * 0.2 * R, ez - 0.02, eng_len * 0.55, 1, 0),
                  (ex - eng_len * 0.3, s * (ey - eng_r * 0.6), ez, eng_len * 0.45, 1, 0)]
            rr = wing_rings(pr, thick=0.14, camber=0)
            if s < 0:
                rr = [list(reversed(x)) for x in rr]
            loft(f'Pylon{s}', rr, M.paint, auto=35)
        if engines == 'rear3':
            # centre engine: S-duct intake on the spine, exhaust at the tail cone
            cx = ex + 0.3
            z_top = z_at(st, cx)[0]
            cs = [(cx + 0.2, 0.02, 0.02, 0.02, z_top + eng_r * 0.6), (cx, eng_r * 0.95, eng_r * 0.95, eng_r * 0.9, z_top + eng_r * 0.7),
                  (cx - 1.2, eng_r * 0.95, eng_r * 0.8, eng_r * 1.0, z_top + eng_r * 0.4), (-L / 2 - 0.1, eng_r * 0.7, eng_r * 0.7, eng_r * 0.7, tail_up * R)]
            body('CentreDuct', cs, M.paint, samples=60, seg=48)
            lip = lathe('CentreLip', [(0.0, eng_r * 0.82), (-0.05, eng_r * 0.86), (-0.1, eng_r * 0.82)], M.chrome, seg=48,
                        origin=(cx + 0.02, 0, z_top + eng_r * 0.72), cap_start=False, cap_end=False)
            cyl('CentreIn', (cx - 0.02, 0, z_top + eng_r * 0.72), eng_r * 0.8, 0.06, M.dark, rot=(0, math.pi / 2, 0))
    elif engines == 'overwing':
        for s in (-1, 1):
            x, y, z = wing_point(0.42, 0.25)
            turbofan(f'Eng{s}', (x + eng_len * 0.25, s * y, z + eng_r * 2.0), eng_len, eng_r, M)
            fin(f'Pylon{s}', [(x + 0.1, z + 0.05, s * y, eng_len * 0.55, 1), (x, z + eng_r * 1.3, s * y, eng_len * 0.6, 1)],
                M.paint, thick=0.12)
    elif engines in ('wing2', 'wing4'):
        fr = [eng_y] if engines == 'wing2' else list(eng_y)
        for i, frac in enumerate(fr):
            for s in (-1, 1):
                x, y, z = wing_point(frac)
                fx = x + eng_len * 0.55
                fz = z - eng_r * 1.15
                turbofan(f'Eng{i}{s}', (fx, s * y, fz), eng_len, eng_r, M)
                fin(f'Pylon{i}{s}', [(x + eng_len * 0.15, fz + eng_r * 0.85, s * y, eng_len * 0.9, 1),
                                      (x + 0.1, z - 0.05, s * y, eng_len * 0.85, 1)], M.paint, thick=0.12)
    elif engines == 'prop2wing':
        for s in (-1, 1):
            frac = eng_y if eng_y is not None else 0.3
            x, y, z = wing_point(frac)
            below = 0.0 if wing_pos == 'high' else 0.15
            nz = z + (-eng_r * 0.15 if wing_pos == 'high' else eng_r * 0.15)
            nacelle_prop(f'Nac{s}', (x + eng_len * 0.38, s * y, nz), eng_r, eng_len, M, blades=blades, prop_r=prop_r,
                         spinner=eng_r * 1.1, below=below)
    elif engines == 'prop1':
        propeller('Prop', (xn - 0.02, 0, droop * R * 0.9), prop_r, blades, M, spinner_len=nose * R * 0.28)
    # ---------------- tail
    fin_h = fin_h or 2.4 * R
    fin_c = fin_c or 3.2 * R
    x_tail = -L / 2 + 0.25 * R
    zt = tail_up * R + 0.25 * R
    root_le = x_tail + fin_c + 0.2 * R
    top_le = root_le - math.tan(math.radians(fin_sweep)) * fin_h
    top_c = fin_c * (0.62 if tail_type == 'T' else 0.45)
    fin('Fin', [(root_le + 0.9 * R, zt - 0.25 * R, 0.0, fin_c + 1.0 * R, 1.0), (root_le, zt + 0.3 * R, 0.0, fin_c, 1.0),
                (top_le, zt + fin_h, 0.0, top_c, 0.9)], M.paint, thick=0.11)
    stab_span = stab_span or fin_h * 1.3
    stab_c = stab_c or fin_c * 0.6
    if tail_type == 'T':
        sz = zt + fin_h - 0.02 * R
        sx = top_le + top_c * 0.25
    elif tail_type == 'cruciform':
        sz = zt + fin_h * 0.45
        sx = root_le - math.tan(math.radians(fin_sweep)) * fin_h * 0.45 + 0.1
    else:
        sz = tail_up * R * 0.75
        sx = x_tail + stab_c * 1.6
    wing('HStab', [(sx + stab_c * 0.15, 0.0, sz, stab_c, 1, 0),
                   (sx - math.tan(math.radians(fin_sweep * 0.85)) * stab_span, stab_span, sz + 0.06 * stab_span, stab_c * 0.45, 0.8, 0)],
         M.paint, thick=0.1)
    if tail_type == 'T':
        lathe('Bullet', [(0.0, 0.0), (-0.3 * R, 0.14 * R), (-top_c * 0.9, 0.14 * R), (-top_c * 1.05, 0.0)], M.paint,
              origin=(top_le + 0.1, 0, sz + 0.02), seg=32)
    # ---------------- gear
    gear_h = gear_h or 1.1 * R
    ground = -hb * R - gear_h
    ngx = nose_gear_x if nose_gear_x is not None else xn - nose * R * 0.85
    nz_top = z_at(st, ngx, 'bottom')[0] + 0.05
    leg('Nose', (ngx, 0, nz_top), (ngx + 0.05, 0, ground + nose_r), nose_r, nose_r * 0.6, M, twin=nose_twin)
    mx, my, mz = wing_point(0.0, 0.62) if wing_pos == 'low' else (wing_x - root_c * 0.35, 0.95 * w * R, -0.5 * hb * R)
    for p in range(main_pairs):
        for s in (-1, 1):
            off = 0.0 if wing_pos != 'low' else span * (0.17 if main_pairs == 1 else 0.06 + 0.05 * p)
            y = s * max(off, 0.9 * w * R * (1.0 if wing_pos == 'low' else 1.1))
            x = mx - p * main_r * 3.4
            top = (x + 0.1, y * 0.95, mz if wing_pos == 'low' else -0.4 * hb * R)
            leg(f'Main{p}{s}', top, (x, y * 1.02, ground + main_r), main_r, main_r * 0.62, M, twin=twin_mains,
                bogie=bogie_mains)
            if wheel_pants:
                sphere(f'Pant{p}{s}', (x, y * 1.02, ground + main_r * 1.08), main_r * 0.95, M.paint, scale=(1.7, 0.42, 0.85))
    if wheel_pants:
        sphere('PantN', (ngx + 0.05, 0, ground + nose_r * 1.08), nose_r * 0.95, M.paint, scale=(1.7, 0.45, 0.85))
    sphere('Beacon', (sx - 0.1, 0, z_at(st, sx)[0] + 0.02) if False else (xc0 - 2 * R, 0, ht * R + 0.02), 0.06 * R, M.red,
           scale=(1.6, 1, 0.6))
    return st


# ------------------------------------------------------------------ the 20 store aircraft
# slug: (finish, kwargs). Proportions are in fuselage radii (R = 1).
AIRCRAFT = {
    # long-range business jets
    'bombardier-global-7500': ('pearl', dict(L=24, nose=2.6, tail=5.5, win=(6.6, -6.4, 13, 0.25, 0.2, 0.25, 2.2),
                                             doors=((8.0, 0.0, 0.9, 1.5),), wing_x=-1.2, root_c=5.2, span=11.5, sweep=33,
                                             taper=0.28, tip='blended', engines='rear2', eng_r=0.62, eng_len=3.0,
                                             fin_h=3.4, fin_c=3.6, gear_h=1.0)),
    'gulfstream-g650': ('graphite', dict(L=22, nose=2.5, tail=5.4, win=(6.1, -5.9, 9, 0.25, 0.27, 0.32, 2.0),
                                         doors=((7.4, 0.0, 0.9, 1.5),), wing_x=-1.0, root_c=5.0, span=10.6, sweep=34,
                                         taper=0.3, tip='blended', engines='rear2', eng_r=0.62, eng_len=3.0, fin_h=3.4,
                                         fin_c=3.6, gear_h=1.0)),
    'dassault-falcon-8x': ('sapphire', dict(L=21, nose=2.4, tail=5.2, win=(5.6, -4.6, 11, 0.25, 0.2, 0.24, 2.4),
                                            doors=((6.9, 0.0, 0.9, 1.5),), wing_x=-0.8, root_c=5.0, span=10.6, sweep=34,
                                            taper=0.3, tip='blended', engines='rear3', eng_r=0.5, eng_len=2.6,
                                            tail_type='cruciform', fin_h=3.4, fin_c=3.8, gear_h=1.0)),
    'embraer-lineage-1000e': ('gold', dict(L=27, nose=2.4, tail=5.8, screen='airliner',
                                           win=(8.2, -7.8, 22, 0.28, 0.13, 0.18, 2.3), doors=((9.6, 0.0, 0.8, 1.55),),
                                           wing_x=0.2, root_c=5.6, span=13.0, sweep=28, taper=0.28, tip='blended',
                                           engines='wing2', eng_y=0.33, eng_r=0.72, eng_len=2.8, tail_type='conventional',
                                           fin_h=4.2, fin_c=4.2, gear_h=1.15, twin_mains=True, nose_twin=True)),
    'cessna-citation-longitude': ('ruby', dict(L=18, nose=2.4, tail=4.9, win=(4.6, -3.6, 8, 0.24, 0.24, 0.28, 2.4),
                                               doors=((5.9, 0.0, 0.85, 1.45),), wing_x=-0.6, root_c=4.4, span=9.0,
                                               sweep=28, taper=0.34, tip='small', engines='rear2', eng_r=0.55,
                                               eng_len=2.5, fin_h=3.3, fin_c=3.4, gear_h=0.95)),
    'hondajet-elite': ('rose', dict(L=14, nose=2.8, tail=4.2, nose_pow=0.62,
                                    win=(2.3, -1.9, 4, 0.25, 0.26, 0.3, 2.2), doors=((3.5, 0.0, 0.8, 1.35),),
                                    wing_x=0.3, root_c=3.6, span=7.4, sweep=4, taper=0.5, tip='small',
                                    engines='overwing', eng_r=0.5, eng_len=2.1, fin_h=2.6, fin_c=2.6, gear_h=0.85)),
    'pilatus-pc-24': ('turquoise', dict(L=15, nose=2.3, tail=4.5, win=(3.0, -2.4, 6, 0.25, 0.23, 0.27, 2.6),
                                        doors=((4.1, 0.0, 0.85, 1.4),), wing_x=0.0, root_c=4.0, span=7.6, sweep=10,
                                        taper=0.42, tip='small', engines='rear2', eng_r=0.52, eng_len=2.3,
                                        fin_h=2.9, fin_c=3.0, gear_h=0.95)),
    # turboprops and pistons
    'beechcraft-king-air-350i': ('pearl', dict(L=15, nose=2.6, tail=4.6, droop=-0.2,
                                               win=(2.6, -2.8, 6, 0.25, 0.26, 0.26, 2.0), doors=((-3.6, 0.0, 0.8, 1.3),),
                                               wing_x=0.4, root_c=3.6, span=8.4, sweep=3, taper=0.5, dihedral=6,
                                               tip='small', engines='prop2wing', eng_y=0.3, eng_r=0.48, eng_len=3.4,
                                               prop_r=1.35, blades=4, tail_type='T', fin_h=3.0, fin_c=2.8,
                                               fin_sweep=34, gear_h=1.05)),
    'piper-m600': ('sapphire', dict(L=13, R=1.0, nose=3.2, tail=4.2, droop=-0.05, nose_pow=0.38, ht=1.15, w=0.95,
                                    screen='canopy', win=(0.6, -1.4, 3, 0.4, 0.3, 0.26, 2.6), wing_x=0.4,
                                    root_c=2.8, span=7.6, sweep=2, taper=0.55, dihedral=6, tip='small',
                                    engines='prop1', prop_r=1.55, blades=4, tail_type='conventional', fin_h=2.4,
                                    fin_c=2.5, fin_sweep=40, gear_h=1.0, main_r=0.36, nose_r=0.28)),
    'cessna-152': ('ruby', dict(L=11, R=1.0, nose=2.6, tail=4.2, droop=-0.05, nose_pow=0.4, ht=1.3, w=0.9, hb=0.9,
                                screen='canopy', win=(0.2, -0.5, 2, 0.6, 0.32, 0.32, 3.0), wing_pos='high',
                                wing_x=0.2, root_c=2.4, span=7.6, sweep=0, taper=0.85, dihedral=2, tip='none',
                                wing_struts=True, engines='prop1', prop_r=1.45, blades=2, tail_type='conventional',
                                fin_h=2.2, fin_c=2.4, fin_sweep=42, gear_h=1.2, main_r=0.36, nose_r=0.3,
                                wheel_pants=True)),
    'piper-seneca-v': ('gold', dict(L=12, R=1.0, nose=2.9, tail=4.0, droop=-0.08, nose_pow=0.42, ht=1.15, w=0.95,
                                    screen='canopy', win=(0.4, -1.2, 3, 0.4, 0.3, 0.27, 2.6), wing_x=0.5,
                                    root_c=2.7, span=7.0, sweep=1, taper=0.75, dihedral=7, tip='none',
                                    engines='prop2wing', eng_y=0.36, eng_r=0.42, eng_len=2.6, prop_r=1.15, blades=3,
                                    tail_type='conventional', fin_h=2.4, fin_c=2.4, fin_sweep=40, gear_h=1.0,
                                    main_r=0.32, nose_r=0.26)),
    # airliners
    'boeing-747-8': ('pearl', dict(L=34, R=1.0, nose=2.1, tail=6.4, screen='airliner', hump=(14.2, 3.0, 1.45),
                                   win=(9.6, -10.6, 45, 0.25, 0.08, 0.12, 2.3),
                                   doors=((14.5, 0.0, 0.42, 1.0), (6.0, 0.0, 0.42, 1.0), (-2.6, 0.0, 0.42, 1.0)),
                                   wing_x=0.0, root_c=8.6, span=16.5, sweep=37, taper=0.22, tip='raked',
                                   engines='wing4', eng_y=(0.38, 0.68), eng_r=0.62, eng_len=2.8, tail_type='conventional',
                                   fin_h=5.2, fin_c=5.0, stab_span=6.4, stab_c=3.4, gear_h=1.6, twin_mains=False,
                                   bogie_mains=True, main_pairs=2, nose_twin=True, main_r=0.3, nose_r=0.28)),
    'airbus-a380': ('sapphire', dict(L=28, R=1.0, nose=2.0, tail=5.6, ht=1.3, hb=1.0, w=0.98, droop=-0.3,
                                     screen='airliner', win=(9.4, -8.8, 40, 0.0, 0.07, 0.11, 2.3),
                                     win2=(8.6, -8.0, 38, 0.95, 0.07, 0.11, 2.3),
                                     doors=((11.0, -0.1, 0.4, 0.95), (3.8, -0.1, 0.4, 0.95), (-3.4, -0.1, 0.4, 0.95),
                                            (6.6, 1.05, 0.38, 0.85)),
                                     wing_x=-0.5, root_c=9.8, span=15.5, sweep=33, taper=0.22, tip='blended',
                                     engines='wing4', eng_y=(0.36, 0.64), eng_r=0.6, eng_len=2.6,
                                     tail_type='conventional', fin_h=5.0, fin_c=5.6, stab_span=6.4, stab_c=3.6,
                                     gear_h=1.4, bogie_mains=True, main_pairs=2, nose_twin=True, main_r=0.3, nose_r=0.27)),
    'boeing-787-dreamliner': ('turquoise', dict(L=28, R=1.0, nose=2.4, tail=6.0, screen='airliner',
                                                win=(9.6, -9.6, 40, 0.25, 0.09, 0.15, 2.3),
                                                doors=((11.4, 0.0, 0.42, 1.0), (4.2, 0.0, 0.42, 1.0),
                                                       (-4.6, 0.0, 0.42, 1.0)),
                                                wing_x=-0.4, root_c=7.4, span=15.8, sweep=32, taper=0.22,
                                                dihedral=7, tip='raked', engines='wing2', eng_y=0.31, eng_r=0.95,
                                                eng_len=3.8, tail_type='conventional', fin_h=4.8, fin_c=4.8,
                                                stab_span=5.6, stab_c=3.0, gear_h=1.5, bogie_mains=True,
                                                nose_twin=True, main_r=0.32, nose_r=0.27)),
    'airbus-a350': ('graphite', dict(L=29, R=1.0, nose=2.3, tail=6.0, screen='mask',
                                     win=(9.8, -9.8, 40, 0.25, 0.09, 0.15, 2.3),
                                     doors=((11.8, 0.0, 0.42, 1.0), (4.4, 0.0, 0.42, 1.0), (-4.8, 0.0, 0.42, 1.0)),
                                     wing_x=-0.4, root_c=7.8, span=15.6, sweep=31, taper=0.22, dihedral=6, tip='curved',
                                     engines='wing2', eng_y=0.31, eng_r=0.95, eng_len=3.8, tail_type='conventional',
                                     fin_h=4.8, fin_c=5.0, stab_span=5.6, stab_c=3.0, gear_h=1.5, bogie_mains=True,
                                     nose_twin=True, main_r=0.32, nose_r=0.27)),
    'boeing-737-max': ('ruby', dict(L=22, R=1.0, nose=2.2, tail=5.2, screen='airliner', droop=-0.25,
                                    win=(6.8, -7.0, 30, 0.25, 0.12, 0.17, 2.3),
                                    doors=((8.6, 0.0, 0.5, 1.1), (-7.9, 0.0, 0.5, 1.1)),
                                    wing_x=0.2, root_c=6.0, span=10.5, sweep=27, taper=0.25, dihedral=6, tip='split',
                                    engines='wing2', eng_y=0.38, eng_r=0.72, eng_len=2.8, tail_type='conventional',
                                    fin_h=4.0, fin_c=4.0, stab_span=4.3, stab_c=2.6, gear_h=1.0, twin_mains=True,
                                    nose_twin=True, main_r=0.34, nose_r=0.26)),
    'airbus-a320neo': ('rose', dict(L=22, R=1.0, nose=2.2, tail=5.2, screen='airliner',
                                    win=(6.6, -7.2, 30, 0.25, 0.12, 0.17, 2.3),
                                    doors=((8.4, 0.0, 0.5, 1.1), (-8.0, 0.0, 0.5, 1.1)),
                                    wing_x=0.3, root_c=6.0, span=10.8, sweep=25, taper=0.26, dihedral=6, tip='blended',
                                    engines='wing2', eng_y=0.36, eng_r=0.8, eng_len=3.0, tail_type='conventional',
                                    fin_h=4.2, fin_c=4.2, stab_span=4.2, stab_c=2.6, gear_h=1.15, twin_mains=True,
                                    nose_twin=True, main_r=0.36, nose_r=0.26)),
    'atr-72-600': ('turquoise', dict(L=20, R=1.0, nose=2.2, tail=5.0, screen='airliner', hb=0.95,
                                     win=(5.2, -5.6, 18, 0.25, 0.14, 0.17, 2.3), doors=((-6.8, 0.0, 0.55, 1.15),),
                                     wing_pos='high', wing_x=0.6, root_c=3.2, span=12.5, sweep=2, taper=0.55,
                                     dihedral=1, tip='none', engines='prop2wing', eng_y=0.3, eng_r=0.55, eng_len=4.2,
                                     prop_r=1.9, blades=6, tail_type='T', fin_h=4.0, fin_c=3.6, fin_sweep=36,
                                     stab_span=3.6, stab_c=2.0, gear_h=0.8, twin_mains=True, nose_twin=True,
                                     main_r=0.36, nose_r=0.24)),
    'bombardier-crj900': ('graphite', dict(L=24, R=1.0, nose=2.6, tail=5.6, screen='airliner',
                                           win=(7.0, -5.8, 24, 0.25, 0.12, 0.16, 2.3),
                                           doors=((9.0, 0.0, 0.55, 1.15),), wing_x=0.4, root_c=4.8, span=10.5,
                                           sweep=27, taper=0.3, dihedral=5, tip='blended', engines='rear2',
                                           eng_r=0.62, eng_len=3.0, fin_h=3.8, fin_c=3.8, gear_h=0.95, twin_mains=True,
                                           nose_twin=True, main_r=0.3, nose_r=0.24)),
    'de-havilland-canada-dash-8-400': ('gold', dict(L=25, R=1.0, nose=2.3, tail=5.4, screen='airliner', hb=0.95,
                                                    win=(7.0, -6.6, 22, 0.25, 0.13, 0.17, 2.3),
                                                    doors=((8.6, 0.0, 0.55, 1.15), (-8.2, 0.0, 0.55, 1.15)),
                                                    wing_pos='high', wing_x=0.8, root_c=3.4, span=13.4, sweep=2,
                                                    taper=0.55, dihedral=1, tip='none', engines='prop2wing',
                                                    eng_y=0.29, eng_r=0.62, eng_len=5.4, prop_r=2.0, blades=6,
                                                    tail_type='T', fin_h=4.4, fin_c=3.8, fin_sweep=36, stab_span=3.8,
                                                    stab_c=2.1, gear_h=1.7, twin_mains=True, nose_twin=True,
                                                    main_r=0.4, nose_r=0.26)),
}


def normalize(size=14.0):
    """Scale the whole aircraft so its largest dimension is `size` units, centred on the origin."""
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    bpy.context.view_layer.update()
    lo = Vector((1e9, 1e9, 1e9))
    hi = -lo
    for o in meshes:
        for c in o.bound_box:
            p = o.matrix_world @ Vector(c)
            lo = Vector(map(min, lo, p))
            hi = Vector(map(max, hi, p))
    k = size / max(hi - lo)
    mid = (lo + hi) / 2
    root = bpy.data.objects.new('Root', None)
    bpy.context.collection.objects.link(root)
    for o in meshes:
        o.parent = root
    root.scale = (k, k, k)
    root.location = -mid * k


def compress(path, colors=256):
    from PIL import Image
    im = Image.open(path).convert('RGBA')
    q = im.quantize(colors=colors, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)
    q.save(path, optimize=True)
    return os.path.getsize(path)


def main():
    args = sys.argv[1:]
    quick = '--quick' in args
    out_dir = OUT
    if '--out' in args:
        out_dir = args[args.index('--out') + 1]
    os.makedirs(out_dir, exist_ok=True)
    slugs = [a for a in args if a in AIRCRAFT] or list(AIRCRAFT)
    for slug in slugs:
        finish, kw = AIRCRAFT[slug]
        s = reset()
        s.cycles.samples = 16 if quick else 64
        M = Mats(PAINT[finish])
        plane(M, **kw)
        normalize()
        studio()
        cam = camera((22, 17, 6.0), (0, 0, 0), 60)
        frame_camera(cam, margin=0.035, margin_y=0.07)
        path = os.path.join(out_dir, f'{slug}.png')
        s.render.filepath = path
        bpy.ops.render.render(write_still=True)
        size = compress(path)
        print('wrote', path, size, flush=True)


if __name__ == '__main__':
    main()
