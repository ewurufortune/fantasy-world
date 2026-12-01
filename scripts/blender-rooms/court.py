"""County Courthouse: the courtroom (judge's bench, witness box, jury box, gallery) and the steps outside."""
import math, os, sys, random
sys.path.insert(0, os.path.dirname(__file__))
from roomkit import *

CAM_H, HORIZON, LENS = 1.4, 440, 30


def seal(x, y, z, r, top, bottom, ring='#b88a35', face='#24365c'):
    gold = mat_plain('seal-gold-' + top, ring, rough=0.28, metal=1)
    navy = mat_plain('seal-face-' + top, face, rough=0.45)
    cream = mat_plain('seal-cream-' + top, '#efe4c8', rough=0.5)
    objs = [cyl('Seal rim', r, 0.05, (x, y, z), gold, rot=(90, 0, 0), verts=128),
            cyl('Seal face', r * 0.88, 0.055, (x, y, z), navy, rot=(90, 0, 0), verts=128),
            cyl('Seal inner rim', r * 0.6, 0.06, (x, y, z), gold, rot=(90, 0, 0), verts=128),
            cyl('Seal centre', r * 0.55, 0.065, (x, y, z), cream, rot=(90, 0, 0), verts=128)]
    # scales of justice in the centre
    objs.append(box('Scale post', (0.025, 0.02, r * 0.75), (x, y - 0.075, z - r * 0.4), gold))
    objs.append(box('Scale beam', (r * 0.75, 0.02, 0.022), (x, y - 0.075, z + r * 0.3), gold))
    for sx in (-1, 1):
        objs.append(cyl(f'Scale pan {sx}', r * 0.12, 0.02, (x + sx * r * 0.34, y - 0.075, z - r * 0.02), gold, r2=r * 0.16))
        for k in (-1, 1):
            objs.append(box(f'Scale string {sx}{k}', (0.004, 0.004, r * 0.3), (x + sx * r * 0.34 + k * r * 0.08, y - 0.075, z), gold, rot=(0, -k * 14, 0)))
    objs.append(text('Seal top', top, (x, y - 0.06, z + r * 0.73), r * 0.14, gold, 'serif', 0.004, spacing=1.15))
    objs.append(text('Seal bottom', bottom, (x, y - 0.06, z - r * 0.75), r * 0.12, gold, 'serif', 0.004, spacing=1.15))
    return objs


def panelled_wall(y, x0, x1, z1, wood, trim, molding):
    """Wainscot-style raised panels across a wall (two rows), plus a cornice."""
    objs = []
    width = x1 - x0
    n = max(1, round(width / 1.05))
    pw = width / n
    for i in range(n):
        cx = x0 + pw * (i + 0.5)
        for row, (zb, h) in enumerate(((0.18, 1.0), (1.32, z1 - 1.52))):
            objs.append(box(f'Panel frame {y}{i}{row}', (pw - 0.06, 0.03, h), (cx, y - 0.015, zb), trim, bev=0.008))
            objs.append(box(f'Panel {y}{i}{row}', (pw - 0.22, 0.05, h - 0.16), (cx, y - 0.03, zb + 0.08), wood, bev=0.02))
    objs.append(box(f'Chair rail {y}', (width, 0.07, 0.08), ((x0 + x1) / 2, y - 0.035, 1.22), molding, bev=0.012))
    objs.append(box(f'Skirting {y}', (width, 0.06, 0.18), ((x0 + x1) / 2, y - 0.03, 0), molding, bev=0.008))
    return objs


def leather_chair(name, x, y, mat_leather, frame, high=False, facing=0):
    objs = []
    back_h = 0.95 if high else 0.55
    objs.append(box(name + ' seat', (0.56, 0.52, 0.12), (x, y, 0.42), mat_leather, bev=0.04))
    objs.append(box(name + ' back', (0.56, 0.14, back_h), (x, y + 0.27, 0.5), mat_leather, bev=0.05))
    for sx in (-1, 1):
        objs.append(box(name + f' arm {sx}', (0.07, 0.45, 0.06), (x + sx * 0.3, y + 0.02, 0.62), frame, bev=0.02))
        objs.append(box(name + f' arm post {sx}', (0.04, 0.04, 0.2), (x + sx * 0.3, y - 0.12, 0.42), frame))
    objs.append(cyl(name + ' column', 0.03, 0.36, (x, y, 0.06), frame))
    for k in range(5):
        a = k * 2 * math.pi / 5
        objs.append(box(name + f' leg {k}', (0.04, 0.32, 0.03), (x + math.sin(a) * 0.15, y + math.cos(a) * 0.15, 0.03), frame, rot=(0, 0, -math.degrees(a))))
    if facing:
        e = parent_all(name, objs)
        e.location = (x, y, 0)
        for o in objs:
            o.location.x -= x
            o.location.y -= y
        e.rotation_euler.z = math.radians(facing)
        objs.append(e)
    return objs


def build_courtroom():
    reset(samples=128, exposure=-0.55)
    world_color(hexrgb('#9fb6cf'), 0.4)
    camera(CAM_H, HORIZON, LENS)
    back, half = 6.9, 4.4
    room = Room('courtroom', round(px((0, back, 0))[1]))

    walnut = mat_wood('walnut', '#7d4828', '#5a3119', 7, rough=0.32, coat=0.7, axis='Z', distortion=3)
    walnut_h = mat_wood('walnut-h', '#7d4828', '#5a3119', 7, rough=0.32, coat=0.7, axis='X', distortion=3)
    trim = mat_wood('trim', '#6d3e20', '#3a1e0d', 4, rough=0.3, coat=0.7, axis='X')
    molding = mat_wood('molding', '#5e3419', '#341a0b', 5, rough=0.3, coat=0.8, axis='X')
    plaster = mat_textured('plaster', '#e8dcc2', '#dccfb3', scale=2, rough=0.8, bump=0.03)
    carpet = mat_textured('carpet', '#5e1d24', '#4c151b', scale=60, rough=0.95, bump=0.2, sheen=0.3)
    floorboards = mat_planks('court-floor', '#8c5a32', '#6c4224', '#2a170b', plank=(1.4, 0.12), rough=0.3, coat=0.7)

    plane('Floor', (2 * half, back + 1), (0, (back - 1) / 2, 0), floorboards)
    room.floor_catcher(bpy.data.objects['Floor'])
    # carpet runner in the well
    plane('Carpet', (3.4, back - 1.5), (0.15, back / 2 + 0.2, 0.004), carpet)
    box('Back wall', (2 * half, 0.2, 5), (0, back + 0.1, 0), plaster)
    for side in (-1, 1):
        box(f'Side wall {side}', (0.2, back + 1, 5), (side * (half + 0.1), back / 2, 0), plaster)
    panelled_wall(back, -half, half, 2.3, walnut, trim, molding)
    for side in (-1, 1):
        box(f'Side panel {side}', (0.04, back + 1, 2.3), (side * (half - 0.02), back / 2, 0), walnut_h)
    box('Cornice', (2 * half, 0.18, 0.14), (0, back - 0.09, 2.3), molding, bev=0.02)

    # tall windows at both ends of the back wall, with daylight behind
    sky = mat_emit('window-sky', '#d9e8f5', 2.2)
    win_frame = mat_plain('win-frame', '#efe7d6', rough=0.4)
    for sx in (-3.55, 3.55):
        box(f'Window light {sx}', (1.15, 0.02, 2.1), (sx, back + 0.05, 2.75), sky)
        box(f'Window surround {sx}', (1.35, 0.08, 0.1), (sx, back - 0.02, 2.68), win_frame)
        for k in range(3):
            box(f'Window mullion {sx}{k}', (0.05, 0.06, 2.1), (sx - 0.38 + k * 0.38, back - 0.01, 2.75), win_frame)
        for k in range(4):
            box(f'Window transom {sx}{k}', (1.15, 0.06, 0.04), (sx, back - 0.01, 2.75 + k * 0.6), win_frame)
        drape = mat_textured(f'drape{sx}', '#6e1e26', '#4e1219', scale=8, rough=0.85, bump=0.2, sheen=0.7)
        for side in (-1, 1):
            for k in range(6):
                cyl(f'Drape {sx}{side}{k}', 0.07, 2.4, (sx + side * (0.62 + k * 0.06), back - 0.12 - (k % 2) * 0.05, 2.62), drape, verts=16)
        area_light(f'Window spill {sx}', (sx, back - 0.3, 3.6), (1.2, 2.0), 260, (0.9, 0.95, 1.0), rot=(60, 0, 0))

    # judge's bench on a dais, centre back
    jy = back - 1.05
    box('Dais', (4.0, 1.6, 0.18), (0, back - 0.8, 0), molding, bev=0.01)
    box('Bench front', (3.3, 0.6, 1.12), (0, jy, 0.18), walnut, bev=0.012)
    box('Bench top', (3.45, 0.85, 0.07), (0, jy + 0.12, 1.55), molding, bev=0.015)
    for k in range(3):
        box(f'Bench panel {k}', (0.95, 0.03, 0.82), (-1.05 + k * 1.05, jy - 0.31, 0.52), trim, bev=0.012)
        box(f'Bench inset {k}', (0.8, 0.04, 0.68), (-1.05 + k * 1.05, jy - 0.325, 0.59), walnut, bev=0.015)
    box('Bench base', (3.4, 0.66, 0.1), (0, jy, 0.18), molding, bev=0.01)
    brass = mat_plain('brass', '#c39a45', metal=1, rough=0.22)
    box('Nameplate', (0.62, 0.02, 0.1), (0, jy - 0.33, 1.38), brass, bev=0.004)
    text('Nameplate text', 'THE HONORABLE J. ALVAREZ', (0, jy - 0.345, 1.43), 0.035, mat_plain('engrave', '#2a1d0e', rough=0.5), 'serif', 0.001)
    # gavel, block, desk lamp, files
    box('Sound block', (0.16, 0.16, 0.035), (0.75, jy + 0.0, 1.62), molding, bev=0.01)
    cyl('Gavel head', 0.04, 0.16, (0.72, jy - 0.02, 1.7), molding, rot=(0, 90, 20), bev=0.004)
    cyl('Gavel handle', 0.012, 0.26, (0.8, jy - 0.02, 1.7), molding, rot=(90, 0, 70))
    cyl('Bench lamp base', 0.07, 0.03, (-1.1, jy + 0.1, 1.62), brass)
    cyl('Bench lamp stem', 0.012, 0.3, (-1.1, jy + 0.1, 1.64), brass)
    box('Bench lamp shade', (0.42, 0.12, 0.1), (-1.1, jy + 0.02, 1.92), mat_plain('banker-green', '#1d5a3a', rough=0.15, coat=0.8), bev=0.04)
    area_light('Bench lamp', (-1.1, jy + 0.02, 1.9), (0.35, 0.08), 18, (1, 0.8, 0.55), rot=(180, 0, 0))
    for k in range(3):
        box(f'Case file {k}', (0.3, 0.38, 0.03), (-0.4 + k * 0.03, jy + 0.05, 1.62 + k * 0.03), mat_plain(f'case{k}', ['#c9b27a', '#b89a62', '#d6c08c'][k], rough=0.7), rot=(0, 0, k * 5 - 4))
    # judge's high-back chair behind the bench
    oxblood = mat_textured('oxblood', '#5a1a1a', '#3c0f10', scale=18, rough=0.45, bump=0.06, coat=0.3)
    box('Judge chair back', (0.75, 0.18, 1.1), (0, back - 0.35, 0.95), oxblood, bev=0.08)
    for k in range(5):
        sphere(f'Chair stud {k}', 0.012, (-0.3 + k * 0.15, back - 0.45, 2.03), brass)
    # seal and lettering above
    seal(0, back - 0.02, 2.82, 0.4, 'COUNTY OF POPPYWOOD', 'SUPERIOR COURT')
    # flags on poles either side of the bench
    for sx, (c1, c2) in ((-2.0, ('#1f3f8f', '#1a3478')), (2.0, ('#7a1f2b', '#651823'))):
        cyl(f'Flag pole {sx}', 0.025, 2.75, (sx, back - 0.5, 0.18), brass)
        sphere(f'Flag finial {sx}', 0.05, (sx, back - 0.5, 2.98), brass)
        cyl(f'Flag stand {sx}', 0.18, 0.06, (sx, back - 0.5, 0.18), brass, r2=0.12)
        fl = mat_textured(f'flag{sx}', c1, c2, scale=3, rough=0.7, bump=0.25, sheen=0.4, contrast=(0.45, 0.55))
        for k in range(7):
            cyl(f'Flag fold {sx}{k}', 0.05, 1.2, ((sx - 0.035 * k) if sx < 0 else (sx + 0.035 * k), back - 0.5 + 0.025 * (k % 2), 1.55), fl, verts=16, r2=0.035)
    # witness box to the right of the bench
    wx = 2.95
    box('Witness box', (1.1, 0.9, 1.05), (wx, back - 1.15, 0.18), walnut, bev=0.012)
    box('Witness rail', (1.2, 1.0, 0.06), (wx, back - 1.15, 1.23), molding, bev=0.015)
    box('Witness panel', (0.9, 0.03, 0.7), (wx, back - 1.61, 0.48), trim, bev=0.012)
    leather_chair('Witness chair', wx, back - 0.95, oxblood, mat_plain('chair-frame', '#2a1b10', rough=0.4))
    cyl('Witness mic stem', 0.008, 0.28, (wx - 0.2, back - 1.5, 1.41), mat_plain('mic', '#151515', metal=0.6, rough=0.3), rot=(-25, 0, 0))
    sphere('Witness mic', 0.025, (wx - 0.2, back - 1.62, 1.66), mat_plain('mic-head', '#202020', rough=0.5), scale=(1, 1, 1.6))
    # jury box on the left
    jx0, jx1, jyb = -4.3, -2.1, back - 1.5
    box('Jury riser', (jx1 - jx0, 1.4, 0.25), ((jx0 + jx1) / 2, jyb + 0.55, 0), molding)
    for row, (yy, zz) in enumerate(((jyb + 0.25, 0), (jyb + 0.95, 0.25))):
        for k in range(4):
            leather_chair(f'Juror {row}{k}', jx0 + 0.32 + k * 0.56, yy, oxblood, mat_plain('chair-frame', '#2a1b10', rough=0.4))
            if zz:
                for o in [o for o in bpy.context.scene.objects if o.name.startswith(f'Juror {row}{k}')]:
                    o.location.z += zz
    box('Jury rail', (jx1 - jx0, 0.12, 0.95), ((jx0 + jx1) / 2, jyb - 0.15, 0), walnut, bev=0.012)
    box('Jury rail cap', (jx1 - jx0 + 0.06, 0.18, 0.06), ((jx0 + jx1) / 2, jyb - 0.15, 0.95), molding, bev=0.015)
    for k in range(4):
        box(f'Jury panel {k}', (0.48, 0.03, 0.6), (jx0 + 0.3 + k * 0.55, jyb - 0.22, 0.18), trim, bev=0.012)
    # ceiling pendants
    for sx in (-2.4, 0.15, 2.6):
        cyl(f'Pendant rod {sx}', 0.01, 1.2, (sx, 4.2, 3.6), brass)
        sphere(f'Pendant globe {sx}', 0.22, (sx, 4.2, 3.45), mat_emit('globe', '#ffe2b0', 6))
        point_light(f'Pendant light {sx}', (sx, 4.2, 3.4), 160, (1, 0.83, 0.6), 0.22)
    area_light('Key', (0.5, 1.5, 3.8), (5, 2), 380, (1, 0.9, 0.78), rot=(-55, 0, 0))

    # ---- props: counsel table (front left) and the gallery bar (front right)
    tbl = []
    tx, ty = -2.75, 4.7
    tbl.append(box('Table top', (2.1, 0.95, 0.06), (tx, ty, 0.74), molding, bev=0.015))
    tbl.append(box('Table apron', (1.95, 0.85, 0.12), (tx, ty, 0.62), walnut_h, bev=0.01))
    tbl.append(box('Table modesty', (1.9, 0.03, 0.5), (tx, ty - 0.38, 0.14), walnut_h, bev=0.006))
    for sx in (-0.95, 0.95):
        for sy in (-0.4, 0.4):
            tbl.append(cyl(f'Table leg {sx}{sy}', 0.035, 0.62, (tx + sx, ty + sy, 0), molding, r2=0.025))
    tbl.append(box('Legal pad', (0.22, 0.3, 0.012), (tx + 0.35, ty - 0.12, 0.8), mat_plain('yellow-pad', '#f3e27a', rough=0.7), rot=(0, 0, -8)))
    tbl.append(box('Laptop base', (0.34, 0.24, 0.018), (tx - 0.3, ty - 0.05, 0.8), mat_plain('laptop', '#b7babd', metal=0.8, rough=0.3), bev=0.004))
    tbl.append(box('Laptop lid', (0.34, 0.015, 0.23), (tx - 0.3, ty + 0.07, 0.81), mat_plain('laptop-lid', '#b7babd', metal=0.8, rough=0.3), rot=(-18, 0, 0), bev=0.004))
    tbl.append(box('Briefcase', (0.45, 0.14, 0.33), (tx + 0.82, ty + 0.1, 0.8), mat_textured('briefcase', '#3a2414', '#2a180c', 20, 0.4, bump=0.05, coat=0.4), bev=0.02))
    tbl.append(box('Briefcase handle', (0.14, 0.03, 0.04), (tx + 0.82, ty + 0.1, 1.14), mat_plain('bc-handle', '#2a180c', rough=0.4), bev=0.01))
    tbl.append(cyl('Water glass', 0.035, 0.11, (tx - 0.75, ty - 0.2, 0.8), mat_glass('tumbler', '#ffffff', 0.0)))
    tbl.append(cyl('Water jug', 0.06, 0.22, (tx - 0.85, ty, 0.8), mat_glass('jug', '#f0f8ff', 0.0), r2=0.05))
    for k in range(3):
        tbl.append(box(f'Brief {k}', (0.24, 0.32, 0.005), (tx + 0.05 + k * 0.02, ty - 0.1, 0.8 + k * 0.005), mat_plain(f'brief{k}', '#f5f3ec', rough=0.8), rot=(0, 0, 6 * k - 10)))
    tbl.append(box('Nameplate counsel', (0.3, 0.06, 0.07), (tx - 0.25, ty - 0.38, 0.8), brass, rot=(-20, 0, 0), bev=0.01))
    for k, sx in enumerate((-0.55, 0.45)):
        tbl.extend(leather_chair(f'Counsel chair {k}', tx + sx, ty + 0.65, oxblood, mat_plain('chair-frame2', '#1e130b', rough=0.4)))
    room.prop('Counsel table', tbl)

    bar = []
    gx0, gx1, gy = 1.75, 4.4, 4.55
    n = 12
    bar.append(box('Bar rail', (gx1 - gx0, 0.1, 0.07), ((gx0 + gx1) / 2, gy, 0.92), molding, bev=0.02))
    bar.append(box('Bar base', (gx1 - gx0, 0.12, 0.12), ((gx0 + gx1) / 2, gy, 0), molding, bev=0.01))
    for k in range(n + 1):
        x = gx0 + k * (gx1 - gx0) / n
        bar.append(cyl(f'Baluster {k}', 0.028, 0.8, (x, gy, 0.12), walnut, verts=24, r2=0.022, bev=0.0))
        bar.append(sphere(f'Baluster knob {k}', 0.034, (x, gy, 0.5), walnut))
    bar.append(box('Bar post', (0.14, 0.14, 1.1), (gx0 - 0.02, gy, 0), molding, bev=0.015))
    bar.append(sphere('Bar finial', 0.07, (gx0 - 0.02, gy, 1.15), molding))
    # gallery pew behind the bar
    py_ = gy + 0.75
    bar.append(box('Pew seat', (gx1 - gx0, 0.45, 0.06), ((gx0 + gx1) / 2, py_, 0.43), walnut_h, bev=0.015))
    bar.append(box('Pew back', (gx1 - gx0, 0.07, 0.55), ((gx0 + gx1) / 2, py_ + 0.24, 0.48), walnut_h, bev=0.015))
    bar.append(box('Pew back cap', (gx1 - gx0, 0.1, 0.05), ((gx0 + gx1) / 2, py_ + 0.24, 1.03), molding, bev=0.015))
    bar.append(box('Pew end', (0.08, 0.6, 1.05), (gx0 + 0.04, py_ + 0.02, 0), molding, bev=0.015))
    room.prop('Gallery bar', bar)
    return room


def build_steps():
    reset(samples=128, exposure=-2.2)
    world_sky(sun_elevation=30, sun_rotation=125, strength=0.35)
    camera(CAM_H, HORIZON, LENS)
    room = Room('courthouse-steps', 700)
    limestone = mat_textured('limestone', '#e6dccb', '#cfc3ad', scale=1.6, rough=0.7, bump=0.06, contrast=(0.25, 0.85))
    limestone_v = mat_tiles('limestone-blocks', '#e3d9c6', '#dcd1bd', '#b5a990', size=1.2, row=0.5, offset=0.5, rough=0.7, coat=0, bump=0.3, vertical=True, mortar=0.006, mottle=1.5)
    granite = mat_textured('granite', '#9a958c', '#7d786f', scale=30, rough=0.55, bump=0.05, coat=0.2)
    pavement = mat_tiles('pavement', '#bdb6a9', '#b3ac9f', '#8f897d', size=0.9, rough=0.65, coat=0.05, bump=0.2, mottle=3)
    bronze = mat_plain('bronze', '#6e4d24', metal=1, rough=0.32)
    plane('Floor', (40, 30), (0, 10, 0), pavement)
    room.floor_catcher(bpy.data.objects['Floor'])
    # steps rising toward the portico
    y0, run, rise, nsteps = 5.7, 0.33, 0.17, 7
    for i in range(nsteps):
        box(f'Step {i}', (14, run * (nsteps - i) + 3, rise), (0, y0 + i * run + (run * (nsteps - i) + 3) / 2, i * rise), limestone, bev=0.012)
    top_z = nsteps * rise
    top_y = y0 + nsteps * run
    # cheek walls with bronze lamps
    for sx in (-4.6, 4.6):
        box(f'Cheek wall {sx}', (1.1, nsteps * run + 1.2, top_z + 0.55), (sx, y0 + nsteps * run / 2 + 0.3, 0), granite, bev=0.02)
        cyl(f'Lamp post {sx}', 0.08, 1.9, (sx, y0 + 0.45, top_z + 0.55), bronze, r2=0.05)
        sphere(f'Lamp globe {sx}', 0.2, (sx, y0 + 0.45, top_z + 2.6), mat_emit('lamp-globe', '#fff1d6', 3.5))
        cyl(f'Lamp cap {sx}', 0.12, 0.08, (sx, y0 + 0.45, top_z + 2.78), bronze, r2=0.03)
    # columns
    col_y = top_y + 0.9
    for i, cx in enumerate((-3.6, -1.8, 1.8, 3.6, -5.4, 5.4)):
        box(f'Plinth {i}', (1.15, 1.15, 0.35), (cx, col_y, top_z), limestone, bev=0.01)
        cyl(f'Torus {i}', 0.52, 0.12, (cx, col_y, top_z + 0.35), limestone, verts=64, bev=0.04)
        shaft = cyl(f'Shaft {i}', 0.45, 7.0, (cx, col_y, top_z + 0.47), limestone, verts=96, r2=0.4)
        # flutes
        for k in range(20):
            a = k * 2 * math.pi / 20
            cyl(f'Flute {i}-{k}', 0.035, 7.0, (cx + math.sin(a) * 0.425, col_y + math.cos(a) * 0.425, top_z + 0.5), mat_plain('flute-shadow', '#b9ad96', rough=0.75), verts=8, r2=0.03)
    # facade behind the columns: blocks, bronze doors, lettering
    fac_y = col_y + 3.2
    box('Facade', (22, 0.5, 10), (0, fac_y + 0.25, top_z), limestone_v)
    plane('Portico floor', (22, fac_y - top_y), (0, (fac_y + top_y) / 2, top_z + 0.001), mat_tiles('portico', '#d8cdb8', '#cdc1ab', '#a89b82', size=0.8, rough=0.5, coat=0.1, bump=0.2))
    for dx in (-1.6, 1.6):
        box(f'Door surround {dx}', (1.7, 0.2, 2.75), (dx, fac_y - 0.05, top_z), granite, bev=0.02)
        box(f'Door {dx}', (1.4, 0.12, 2.4), (dx, fac_y - 0.1, top_z), bronze, bev=0.01)
        for k in range(2):
            for j in range(3):
                box(f'Door panel {dx}{k}{j}', (0.55, 0.04, 0.62), (dx - 0.32 + k * 0.64, fac_y - 0.17, top_z + 0.15 + j * 0.75), mat_plain('bronze-dark', '#4f3617', metal=1, rough=0.38), bev=0.012)
        box(f'Door transom {dx}', (1.4, 0.06, 0.25), (dx, fac_y - 0.12, top_z + 2.45), mat_glass('transom', '#6b5a40', 0.1))
    box('Lintel', (7.0, 0.35, 0.75), (0, fac_y - 0.1, top_z + 2.72), limestone, bev=0.02)
    text('Courthouse name', 'COUNTY COURTHOUSE', (0, fac_y - 0.3, top_z + 3.06), 0.27, mat_plain('incised', '#7a6a4f', rough=0.6), 'serif', 0.015, spacing=1.25)
    # banner flags hanging between columns
    for sx, c in ((-2.7, '#7a1f2b'), (2.7, '#1f3c78')):
        bn = mat_textured(f'banner{sx}', c, c, 4, 0.8, bump=0.1, sheen=0.4)
        box(f'Banner {sx}', (0.9, 0.03, 2.2), (sx, col_y + 0.4, top_z + 0.9), bn, bev=0.005)
        seal(sx, col_y + 0.37, top_z + 2.35, 0.28, 'POPPYWOOD', 'EST. 1921', ring='#d4b26a', face=c)
    # trees in planters either side at street level
    leaf = mat_textured('leaves', '#3d6b2f', '#24451c', scale=6, rough=0.7, bump=0.4, sheen=0.4)
    for sx in (-6.4, 6.4):
        box(f'Planter {sx}', (1.4, 1.4, 0.6), (sx, 6.4, 0), granite, bev=0.03)
        cyl(f'Trunk {sx}', 0.1, 2.2, (sx, 6.4, 0.6), mat_textured('bark', '#4a3726', '#2f2216', 20, 0.9, bump=0.5))
        random.seed(int(abs(sx) * 10))
        for k in range(18):
            sphere(f'Leaf {sx}{k}', random.uniform(0.45, 0.75), (sx + random.uniform(-0.9, 0.9), 6.4 + random.uniform(-0.6, 0.6), 2.8 + random.uniform(-0.3, 1.4)), leaf)
    sun_light('Sun', (-48, 0, -35), 6.0, (1.0, 0.9, 0.76), 1.5)

    # ---- props: the press podium behind the characters and TV cameras either side
    pod = []
    px_, py_ = 0.15, 6.05
    pod.append(box('Podium body', (0.75, 0.5, 1.12), (px_, py_, 0), mat_wood('podium', '#5e3419', '#341a0b', 4, axis='Z'), bev=0.015))
    pod.append(box('Podium top', (0.85, 0.6, 0.05), (px_, py_ - 0.03, 1.12), mat_wood('podium-top', '#6d3e20', '#3a1e0d', 4), rot=(-10, 0, 0), bev=0.01))
    pod.append(box('Podium plate', (0.5, 0.02, 0.5), (px_, py_ - 0.26, 0.45), mat_plain('podium-plate', '#22365c', rough=0.4), bev=0.01))
    pod.extend(seal(px_, py_ - 0.3, 0.7, 0.16, 'POPPYWOOD', 'COURT', ring='#d4b26a'))
    random.seed(9)
    brands = ['#d32f2f', '#1565c0', '#f9a825', '#2e7d32', '#6a1b9a', '#ef6c00', '#00838f', '#c2185b', '#37474f']
    for k in range(13):
        a = math.radians(-70 + k * 140 / 12)
        L = random.uniform(0.25, 0.42)
        bx_ = px_ + math.sin(a) * 0.18
        bz = 1.17 + random.uniform(0, 0.05)
        hx = bx_ + math.sin(a) * L * 0.5
        hy = py_ - 0.12 - L * 0.55
        hz = bz + L * 0.8
        pod.append(rod(f'Mic stem {k}', (bx_, py_ - 0.1, bz), (hx, hy, hz), 0.008, mat_plain('mic-stem', '#1a1a1a', metal=0.5, rough=0.35)))
        pod.append(cyl(f'Mic head {k}', 0.028, 0.09, (hx, hy, hz - 0.02), mat_plain('mic-foam', '#151515', rough=0.8), rot=(-35, 0, 0)))
        pod.append(box(f'Mic flag {k}', (0.07, 0.07, 0.05), (hx, hy + 0.03, hz - 0.1), mat_plain(f'flag{k}', brands[k % len(brands)], rough=0.4), bev=0.008))
    room.prop('Press podium', pod)

    for side, (cx, cy) in (('left', (-2.55, 4.55)), ('right', (2.85, 4.5))):
        cam_objs = []
        tri = mat_plain('tripod', '#1d1f22', metal=0.6, rough=0.35)
        body = mat_plain('cam-body', '#2a2c30', rough=0.35, coat=0.3)
        for k in range(3):
            a = k * 2 * math.pi / 3 + 0.4
            cam_objs.append(rod(f'{side} tripod leg {k}', (cx + math.sin(a) * 0.45, cy + math.cos(a) * 0.45, 0), (cx, cy, 1.35), 0.016, tri))
        cam_objs.append(cyl(f'{side} tripod head', 0.06, 0.12, (cx, cy, 1.33), tri))
        flip = 1 if side == 'left' else -1
        cam_objs.append(box(f'{side} camera body', (0.55, 0.22, 0.28), (cx, cy, 1.45), body, rot=(0, 0, 90 + flip * 25), bev=0.02))
        cam_objs.append(cyl(f'{side} camera lens', 0.08, 0.28, (cx + flip * 0.3, cy - 0.12, 1.59), mat_plain('lens', '#111215', rough=0.2, coat=1), rot=(90, 0, -flip * 65)))
        cam_objs.append(box(f'{side} viewfinder', (0.14, 0.12, 0.1), (cx - flip * 0.1, cy + 0.02, 1.73), body, bev=0.01))
        cam_objs.append(box(f'{side} station tag', (0.16, 0.01, 0.1), (cx, cy - 0.12, 1.6), mat_plain(f'{side}-tag', '#c62828' if side == 'left' else '#1565c0', rough=0.4), rot=(0, 0, flip * 25)))
        cam_objs.append(cyl(f'{side} cable', 0.012, 1.4, (cx, cy + 0.1, 0.02), mat_plain('cable', '#111111', rough=0.6), rot=(90, 0, 40 * flip)))
        room.prop(f'TV camera {side}', cam_objs)
    return room


if __name__ == '__main__':
    which = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not which or 'courtroom' in which:
        r = build_courtroom(); r.render(); r.export(bloom=0.25)
    if not which or 'steps' in which:
        r = build_steps(); r.render(); r.export(bloom=0.2)
