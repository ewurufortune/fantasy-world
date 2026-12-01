import sys, math
sys.path.insert(0, __import__('os').path.dirname(__import__('os').path.abspath(__file__)))
from lib import *
R = math.radians
SCR = OUT + '/screens/'

def live_button():
    reset()
    camera((1.6, -12, 1.4), (0, 0, 0.05), lens=70)
    gradient_backdrop((.75, .12, .55), (.10, .02, .16), 1.0)
    studio(rim_col=(1, .5, .9), rim2_col=(.5, .7, 1))
    torus(1.72, .34, (0, 0, 0), (R(90), 0, 0), candy('bezel', (.95, .93, .97)))
    rcyl(1.72, .5, (0, .25, 0), (R(90), 0, 0), .2, candy('base', (.18, .08, .25)))
    sphere(1.55, (0, -.15, 0), (1, .62, 1), jelly('red', (1, .08, .06), .75))
    sphere(.85, (0, .05, 0), (1, .5, 1), glow('core', (1, .25, .15), 6))
    point((0, -.4, 0), 120, (1, .3, .2), .6)
    heart(.55, (1.75, -.6, 1.55), (R(90), R(-20), R(18)), jelly('pink', (1, .35, .65), .7))
    heart(.32, (-1.85, -.4, -1.5), (R(90), R(10), R(-25)), jelly('pink2', (1, .5, .8), .7))
    sphere(.16, (-1.7, -.8, 1.6), m=jelly('cyan', (.3, .9, 1), .6))
    sphere(.1, (1.95, -.3, -1.2), m=jelly('yel', (1, .85, .3), .5))
    render('1-live-button')

def phone():
    reset()
    camera((2.2, -12, 1.8), (0, 0, 0), lens=72)
    gradient_backdrop((.25, .55, 1.0), (.04, .05, .2), 1.0)
    studio(rim_col=(1, .4, .8), rim2_col=(.4, .8, 1))
    body = rbox((2.0, .34, 3.9), (0, 0, 0), .42, candy('case', (1, .25, .5)), sub=2)
    scr = plane(1.66, 3.45, (0, -.176, 0), m=image_mat('scr', SCR + 'phone2.png', 1.2))
    cam = sphere(.07, (0, -.2, 1.82), m=candy('cam', (.05, .05, .07)))
    bpy.ops.object.empty_add(location=(0, 0, -.1)); e = bpy.context.object
    for o in (body, scr, cam): o.parent = e
    e.rotation_euler = (R(4), R(-12), R(-14))
    # ring light behind
    torus(2.15, .16, (.2, 1.6, .3), (R(90), 0, 0), glow('ring', (1, .95, .9), 10))
    torus(2.15, .2, (.2, 1.65, .3), (R(90), 0, 0), candy('ringb', (.1, .1, .12)))
    # live pill: jelly red dot top-left
    sphere(.34, (-1.15, -.6, 1.75), (1, .7, 1), jelly('red', (1, .08, .06), .7))
    sphere(.18, (-1.15, -.55, 1.75), m=glow('dot', (1, .3, .2), 8))
    heart(.5, (1.45, -.9, -1.4), (R(90), R(-15), R(15)), jelly('pink', (1, .3, .6), .7))
    heart(.3, (1.6, -.6, -.55), (R(90), R(10), R(-10)), jelly('pink2', (1, .5, .75), .7))
    render('2-phone')

def camera_toy(mode='full', name='3-camera', lens=90):
    """mode: full (icon), fg (transparent camera only), bg (backdrop only)."""
    reset()
    camera((-2.2, -12, 1.8), (.05, 0, .15), lens=lens)
    if mode != 'fg':
        gradient_backdrop((1, .55, .3), (.35, .05, .25), 1.0)
    else:
        bpy.context.scene.render.film_transparent = True
        bpy.context.scene.render.image_settings.color_mode = 'RGBA'
    if mode == 'bg':
        render(name); return
    studio(rim_col=(1, .7, .4), rim2_col=(1, .4, .8), top=.6)
    pink = candy('body', (1, .3, .5)); dark = candy('dark', (.08, .06, .1))
    rbox((2.6, 1.8, 1.9), (.2, .4, -.2), .55, pink)
    rcyl(.95, .9, (.0, -.75, -.2), (R(90), 0, 0), .25, dark)
    torus(.92, .14, (0, -1.2, -.2), (R(90), 0, 0), chrome())
    sphere(.72, (0, -1.0, -.2), (1, .45, 1), mat('lens', (.12, .22, .65), rough=.0, coat=1, trans=.2, ior=1.6))
    sphere(.16, (-.25, -1.3, .05), m=glow('glint', (1, 1, 1), 2.5))
    rbox((1.0, .9, .7), (.5, .5, 1.05), .3, pink)
    sphere(.26, (1.1, -.55, .6), (1, .6, 1), jelly('rec', (1, .07, .05), .7))
    sphere(.14, (1.1, -.5, .6), m=glow('recg', (1, .3, .2), 9))
    point((1.1, -.9, .6), 30, (1, .3, .2))
    sphere(.6, (-1.1, .2, 1.45), (1, 1, 1), candy('reel1', (.62, .42, 1), rough=.22))
    sphere(.6, (.35, .25, 1.75), (1, 1, 1), candy('reel2', (.62, .42, 1), rough=.22))
    render(name)

def headset():
    reset()
    camera((0, -12, .6), (0, 0, -.2), lens=80)
    gradient_backdrop((.15, .9, .85), (.02, .12, .25), 1.0)
    studio(rim_col=(1, .4, .9), rim2_col=(.4, 1, .9))
    band = candy('band', (.25, .1, .35))
    t = torus(1.75, .24, (0, 0, -.55), (R(90), 0, 0), band)
    import bmesh
    bm = bmesh.new(); bm.from_mesh(t.data)
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.y < -0.05], context='VERTS'); bm.to_mesh(t.data); bm.free()
    # cut lower half of torus by covering with cups: just place cups on sides
    cupm = candy('cup', (1, .25, .6)); pad = mat('pad', (.06, .05, .08), rough=.6, coat=0)
    for sx in (-1, 1):
        rcyl(.95, .75, (sx * 1.75, 0, -.75), (0, R(90), 0), .3, cupm)
        torus(.75, .22, (sx * 1.38, 0, -.75), (0, R(90), 0), pad)
        rcyl(.55, .1, (sx * 2.12, 0, -.75), (0, R(90), 0), .04, glow('rgb' + str(sx), (.3, 1, .95) if sx > 0 else (1, .3, .8), 6))
    # boom mic
    bpy.ops.curve.primitive_bezier_curve_add(location=(0, 0, 0))
    c = bpy.context.object; sp = c.data.splines[0]
    sp.bezier_points[0].co = (-1.75, -.4, -.9); sp.bezier_points[0].handle_left = (-1.75, -.4, -.5); sp.bezier_points[0].handle_right = (-1.6, -.6, -1.6)
    sp.bezier_points[1].co = (-.35, -.9, -1.9); sp.bezier_points[1].handle_left = (-1.0, -.9, -2.0); sp.bezier_points[1].handle_right = (0, -.9, -1.85)
    c.data.bevel_depth = .09; c.data.bevel_resolution = 6; c.data.materials.append(band)
    sphere(.28, (-.2, -.9, -1.88), (1.2, 1, 1), jelly('mic', (1, .1, .08), .7))
    sphere(.14, (-.2, -.88, -1.88), m=glow('micg', (1, .3, .2), 8))
    sphere(.12, (1.6, -.8, 1.7), m=jelly('s1', (1, .85, .3), .5))
    sphere(.18, (-1.8, -.6, 1.6), m=jelly('s2', (1, .4, .8), .6))
    render('4-headset')

def chat():
    reset()
    camera((1.2, -12, 1.2), (0, 0, 0), lens=70)
    gradient_backdrop((.65, .35, 1), (.12, .04, .3), 1.0)
    studio(rim_col=(1, .5, .9), rim2_col=(.5, .8, 1))
    bub = jelly('bub', (.3, .7, 1), .7)
    b = rbox((3.4, 1.1, 2.5), (-.1, 0, .25), .9, bub)
    tail = rbox((.8, .9, .8), (-1.05, 0, -1.05), .35, bub, (0, R(30), 0))
    heart(.95, (-.1, -.75, .3), (R(90), 0, 0), candy('h', (1, .1, .25)))
    sphere(.4, (1.55, -.4, 1.45), (1, .7, 1), jelly('red', (1, .08, .06), .7))
    sphere(.2, (1.55, -.35, 1.45), m=glow('rg', (1, .3, .2), 8))
    heart(.4, (1.7, -.7, -1.2), (R(90), R(-15), R(20)), jelly('ph', (1, .45, .7), .7))
    heart(.25, (-1.9, -.8, 1.7), (R(90), R(10), R(-20)), jelly('ph2', (1, .6, .8), .7))
    render('5-chat')

def tv():
    reset()
    camera((-1.6, -12, 1.2), (0, 0, -.1), lens=70)
    gradient_backdrop((1, .45, .6), (.25, .04, .2), 1.0)
    studio(rim_col=(1, .7, .4), rim2_col=(.6, .5, 1))
    shell = candy('shell', (.35, .25, 1))
    rbox((3.6, 1.8, 3.0), (0, .3, -.15), .75, shell)
    rbox((2.9, .3, 2.4), (0, -.5, -.15), .3, candy('bez', (.06, .05, .1)))
    s = plane(2.6, 2.1, (0, -.66, -.15), m=image_mat('scr', SCR + 'tv.png', 1.2))
    for sx in (-1, 1):
        rcyl(.17, .4, (sx * 1.0, -.1, -1.85), (0, 0, 0), .06, candy('leg', (.1, .08, .15)))
    for sx, col in ((-1, (1, .3, .6)), (1, (.4, .9, 1))):
        bpy.ops.mesh.primitive_cylinder_add(radius=.05, depth=1.4, location=(sx * .45, .4, 1.85), rotation=(0, R(sx * 30), 0))
        put(bpy.context.object, chrome())
        sphere(.22, (sx * .8, .4, 2.45), m=jelly('ant' + str(sx), col, .6))
    sphere(.24, (1.45, -.95, .95), (1, .6, 1), jelly('red', (1, .08, .06), .7))
    sphere(.12, (1.45, -.9, .95), m=glow('rg', (1, .3, .2), 8))
    render('6-tv')

def plaque():
    reset()
    camera((1.5, -12, 1.0), (0, 0, 0), lens=70)
    gradient_backdrop((.5, .2, .9), (.08, .02, .18), 1.0)
    studio(rim_col=(1, .8, .4), rim2_col=(.8, .5, 1), key=1.1)
    g = gold()
    rbox((3.2, .35, 3.6), (0, .2, 0), .5, g)
    rbox((2.6, .2, 3.0), (0, -.02, 0), .35, candy('inset', (.12, .05, .2)))
    # big jelly star in the middle
    puffy(star_pts(inner=.5), 1.15, (0, -.25, -.05), m=jelly('star', (1, .1, .35), .7), puff=.32, extrude=.06)
    for k, (x, z, r) in enumerate(((-1.8, 1.7, .14), (1.85, 1.5, .1), (1.9, -1.6, .16), (-1.75, -1.8, .1))):
        sphere(r, (x, -.6, z), m=jelly('c' + str(k), (1, .85, .35), .5))
    render('8-plaque')

def gamepad():
    reset()
    camera((0, -12, 3.2), (0, 0, -.1), lens=86)
    gradient_backdrop((.3, .35, 1), (.05, .03, .2), 1.0)
    studio(rim_col=(1, .3, .8), rim2_col=(.3, .8, 1))
    body = candy('pad', (.6, .3, 1))
    rbox((3.0, 1.0, 1.5), (0, 0, .2), .55, body)
    for sx in (-1, 1):
        sphere(.85, (sx * 1.25, .05, -.45), (1, .85, 1.15), body)
    dk = candy('dk', (.12, .1, .18))
    rbox((.85, .3, .28), (-1.0, -.5, .25), .12, dk); rbox((.28, .3, .85), (-1.0, -.5, .25), .12, dk)
    cols = [(1, .25, .5), (.3, .9, 1), (1, .85, .3), (.4, 1, .6)]
    for (dx, dz), c in zip(((0, .32), (.32, 0), (0, -.32), (-.32, 0)), cols):
        sphere(.17, (1.0 + dx, -.52, .25 + dz), (1, .6, 1), jelly('b%d%d' % (dx * 10, dz * 10), c, .6))
    for sx in (-1, 1):
        rcyl(.26, .3, (sx * .5, -.45, -.35), (R(90), 0, 0), .1, dk)
    sphere(.24, (0, -.5, .55), (1, .6, 1), jelly('red', (1, .07, .05), .7))
    sphere(.12, (0, -.47, .55), m=glow('rg', (1, .3, .2), 8))
    point((0, -1, .55), 25, (1, .3, .2))
    heart(.5, (1.75, -.8, 1.55), (R(90), R(-15), R(15)), jelly('ph', (1, .35, .65), .7))
    sphere(.15, (-1.8, -.6, 1.5), m=jelly('s1', (.3, .9, 1), .6))
    render('7-gamepad')

ALL = dict(live_button=live_button, phone=phone, camera_toy=camera_toy, headset=headset, chat=chat, tv=tv, plaque=plaque, gamepad=gamepad)
if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    for k in args or ALL:
        ALL[k]()
