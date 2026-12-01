import sys
from fx import *

def on_air():
    b = bg('assets/vice/live-premiere.jpg', box=(180, 0, 900, 540), blur=9, bright=.75, sat=1.15)
    b = vignette(b, .5)
    c = frame_char('dash-head', (1560, 210, 1080))
    c = light_char(c, key=(.75, .85, 1.1), key_dir=(-1, -.3), key_amt=.4, ambient=(.82, .8, .92),
                   rim=(1, .25, .85), rim_dir=(1, -.2), rim_w=16, rim_amt=1.4, rim2=(.35, .55, 1), rim2_dir=(-1, -.3))
    out = add(b, glow_from_alpha(c, (.9, .2, .8), 60, .35))
    out = over(out, c)
    g, d = tally(850, 170, 58)
    out = add(out, g); out = over(out, d)
    out = bloom(out, .72, 26, .5)
    out = grade(vignette(out, .35, 2.5), lift=(.02, .0, .04), sat=1.08)
    return grain(out, .018)

def ring_light():
    cx, cy, R = 512, 400, 360
    b = radial(512, 470, 720, (.13, .12, .15), (.035, .035, .045), 1.2)
    ring = lambda w: (lambda d, S: d.ellipse(((cx - R) * S, (cy - R) * S, (cx + R) * S, (cy + R) * S), outline='white', width=int(w * S)))
    b = add(b, light_layer(ring(60), (1, .95, .9), 50, .55))
    b = add(b, light_layer(ring(26), (1, .97, .94), 9, .9))
    b = add(b, light_layer(ring(12), (1, 1, 1), 1.5, 1.0))
    b = add(b, light_layer(lambda d, S: d.ellipse(((cx - R) * S, (cy - R) * S, (cx + R) * S, (cy + R) * S), fill='white'), (1, .9, .85), 140, .12))
    c = frame_char('coco-head', (1418, 110, 1250))
    c = light_char(c, key=(1.05, 1, .95), key_dir=(0, -1), key_amt=.35, ambient=(.95, .9, .9),
                   rim=(1, .97, .92), rim_dir=(1, -.6), rim_w=12, rim_amt=1.0, rim2=(1, .97, .92), rim2_dir=(-1, -.6))
    out = over(b, c)
    out = bloom(out, .8, 20, .45)
    out = grade(vignette(out, .45, 2.4), sat=1.05)
    return grain(out, .02)

def hype():
    b = radial(512, 380, 760, (.55, .2, .95), (.06, .03, .16), .9)
    def rays(d, S):
        for k in range(14):
            a0 = k * (2 * math.pi / 14) + .1
            pts = [(512 * S, 380 * S)]
            for a in (a0, a0 + .11):
                pts.append(((512 + 1400 * math.cos(a)) * S, (380 + 1400 * math.sin(a)) * S))
            d.polygon(pts, fill='white')
    b = add(b, light_layer(rays, (1, .5, 1), 14, .16))
    b = add(b, bokeh(40, [(1, .3, .7), (.3, .8, 1), (1, .85, .3)], 6, 22, seed=5, alpha=(.35, .9), blur=1.5))
    c = frame_char('ari-head-42', (900, 150, 1980))
    c = light_char(c, key=(1.05, .95, 1), key_dir=(0, -1), key_amt=.3, ambient=(.95, .88, .98),
                   rim=(.3, .9, 1), rim_dir=(-1, -.3), rim_w=10, rim_amt=1.3, rim2=(1, .3, .8), rim2_dir=(1, -.3))
    out = add(b, glow_from_alpha(c, (.7, .3, 1), 50, .5))
    out = over(out, c)
    out = bloom(out, .75, 22, .4)
    out = grade(vignette(out, .4, 2.3), sat=1.1)
    return grain(out, .018)

def viewfinder():
    b = bg('assets/vice/live-hero.jpg', box=(420, 0, 960, 540), blur=12, bright=.6, sat=1.1)
    c = frame_char('dash-head-43', (1330, 150, 1150))
    c = light_char(c, key=(1, .92, .85), key_dir=(-1, -.4), key_amt=.45, ambient=(.85, .82, .9),
                   rim=(1, .45, .7), rim_dir=(1, -.3), rim_w=14, rim_amt=1.1)
    out = over(vignette(b, .5), c)
    m, L, T, W = 120, 190, 54, 1
    col = (243, 241, 236, 255)
    def corners(d, S):
        r = T // 2
        for (x, y, sx, sy) in ((m, m, 1, 1), (N - m, m, -1, 1), (m, N - m, 1, -1), (N - m, N - m, -1, -1)):
            d.rounded_rectangle((min(x, x + sx * L) * S, min(y, y + sy * T) * S - (T if sy < 0 else 0) * S * 0, max(x, x + sx * L) * S, max(y, y + sy * T) * S), r * S, fill=col)
            d.rounded_rectangle((min(x, x + sx * T) * S, min(y, y + sy * L) * S, max(x, x + sx * T) * S, max(y, y + sy * L) * S), r * S, fill=col)
    cl = draw_layer(corners)
    out = add(out, cl[..., 3:4] * .25 * blur_a(cl[..., 3], 18)[..., None])
    out = over(out, cl)
    g, d = tally(800, 225, 46)
    out = add(out, g); out = over(out, d)
    out = bloom(out, .8, 20, .35)
    return grain(grade(out, sat=1.05), .016)

def miami_irl():
    b = bg('assets/vice/live-irl24.jpg', box=(0, 0, 620, 540), blur=10, bright=1.0, sat=1.2)
    b = grade(b, gain=(1.1, .85, .85), lift=(.05, 0, .04))
    sun = light_layer(lambda d, S: d.ellipse((780 * S, 180 * S, 1060 * S, 460 * S), fill='white'), (1, .7, .4), 90, .9)
    b = add(b, sun)
    c = frame_char('dash-phone', (1500, 200, 1150))
    c = light_char(c, key=(1.1, .9, .75), key_dir=(1, -.3), key_amt=.45, ambient=(.85, .72, .78),
                   rim=(1, .75, .35), rim_dir=(1, -.4), rim_w=16, rim_amt=1.5)
    out = add(b, glow_from_alpha(c, (1, .5, .3), 50, .3))
    out = over(out, c)
    out = bloom(out, .7, 30, .55)
    out = grade(vignette(out, .4, 2.3), sat=1.08)
    return grain(out, .02)

def subathon():
    b = bg('assets/vice/live-subathon.jpg', box=(150, 0, 660, 540), blur=7, bright=.55, sat=1.2)
    b = add(b, light_layer(lambda d, S: d.ellipse((330 * S, 160 * S, 700 * S, 420 * S), fill='white'), (1, .2, .15), 110, .35))
    c = frame_char('milo-beanie', (1500, 180, 1120))
    c = light_char(c, key=(1, .85, .8), key_dir=(-.6, -1), key_amt=.35, ambient=(.72, .66, .7),
                   rim=(1, .18, .12), rim_dir=(1, -.5), rim_w=16, rim_amt=1.6, rim2=(1, .25, .18), rim2_dir=(-1, -.5))
    out = over(vignette(b, .45), c)
    out = bloom(out, .7, 26, .5)
    out = grade(vignette(out, .4, 2.2), lift=(.02, 0, 0), sat=1.1)
    return grain(out, .022)

def rivals():
    b = bg('assets/vice/live-fightcard.jpg', box=(120, 0, 840, 540), blur=10, bright=.55, sat=1.1)
    y, x = np.mgrid[0:N, 0:N].astype(np.float32) / N
    split = np.clip((x - .5) * 3 + .5, 0, 1)[..., None]
    b = b * (np.array((.55, .75, 1.3)) * (1 - split) + np.array((1.3, .6, .55)) * split)
    left = frame_char('dash-head', (1420, 200, 1450), flip=True)  # faces right
    left = left.transform((N, N), Image.AFFINE, (1, 0, 250, 0, 1, 0))
    left = light_char(left, key=(.8, .9, 1.2), key_dir=(-1, -.3), key_amt=.4, ambient=(.75, .78, .95), rim=(.35, .6, 1), rim_dir=(-1, -.2), rim_w=14, rim_amt=1.5)
    right = frame_char('coco-head', (1320, 170, 1450), flip=True)
    right = right.transform((N, N), Image.AFFINE, (1, 0, -250, 0, 1, 0))
    right = light_char(right, key=(1.2, .85, .8), key_dir=(1, -.3), key_amt=.4, ambient=(.92, .75, .75), rim=(1, .3, .25), rim_dir=(1, -.2), rim_w=14, rim_amt=1.5)
    out = over(b, left); out = over(out, right)
    spark = light_layer(lambda d, S: d.ellipse((440 * S, 300 * S, 584 * S, 760 * S), fill='white'), (1, .95, .9), 40, .55)
    out = add(out, spark)
    out = bloom(out, .72, 24, .45)
    return grain(grade(vignette(out, .45, 2.2), sat=1.08), .02)

def award():
    b = bg('assets/vice/live-festival.jpg', box=(200, 0, 760, 540), blur=11, bright=.55, sat=1.1)
    b = grade(b, gain=(.9, .75, 1.1))
    beam = light_layer(lambda d, S: d.polygon([(430 * S, -20 * S), (594 * S, -20 * S), (860 * S, N * S), (164 * S, N * S)], fill='white'), (1, .9, .7), 30, .28)
    b = add(b, beam)
    b = add(b, bokeh(55, [(1, .8, .3), (1, .9, .55), (.95, .6, 1)], 4, 12, seed=11, alpha=(.5, 1), blur=1))
    c = frame_char('coco-praise', (990, 0, 1420))
    c = light_char(c, key=(1.15, 1, .8), key_dir=(0, -1), key_amt=.45, ambient=(.88, .8, .85),
                   rim=(1, .82, .4), rim_dir=(0, -1), rim_w=14, rim_amt=1.5, rim2=(.8, .5, 1), rim2_dir=(1, .3))
    out = add(b, glow_from_alpha(c, (1, .75, .35), 60, .35))
    out = over(out, c)
    out = bloom(out, .72, 28, .5)
    return grain(grade(vignette(out, .45, 2.3), sat=1.08), .02)

ALL = dict(on_air=on_air, ring_light=ring_light, hype=hype, viewfinder=viewfinder, miami_irl=miami_irl,
           subathon=subathon, rivals=rivals, award=award)
for k in (sys.argv[1:] or ALL):
    save(ALL[k](), k); print(k)
