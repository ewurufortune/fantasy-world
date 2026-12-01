"""Going Live's own rooms: the places streaming happens in Miami, built and rendered in Blender in the Classic rooms'
layer format (Wall, Floor and transparent prop layers the characters stand in front of).

    Blender -b --python scripts/blender-going-live/scenes.py -- [setup studio convention ring awards pitch
                                                                 wynwood calleocho bodyshop sandwich] [--quick]

Needs Pillow importable inside Blender's Python (GL_PYPATH=<dir with PIL>). Each scene writes its layers to
assets/scene/locations/gl-<scene>/ and a preview to outputs/going-live/; `python scripts/blender-vice/emit.py`-style
entries are printed as EXPORTED lines for src/location-assets.ts.

Look: real places, not a neon game world. Night rooms are lit by what's actually in them (monitors, LED strips, a ring
light); event venues by their own rigs (stage wash, arena spots); day scenes by Miami sun. Signs name the real events.
"""
import math, os, random, sys
sys.path[:0] = [p for p in os.environ.get('GL_PYPATH', '').split(':') if p]   # where Pillow lives for Blender's Python
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'blender-vice'))
from streetkit import *          # noqa: F401,F403
import streetkit, roomkit
import bpy
from mathutils import Vector

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
roomkit.QUICK = '--quick' in ARGS
MAC = '/System/Library/Fonts/Supplemental/'
for k, f in (('sans', 'Arial Bold.ttf'), ('sans-regular', 'Arial.ttf'), ('serif', 'Georgia Bold.ttf'), ('serif-regular', 'Georgia.ttf')):
    if not os.path.exists(roomkit.FONTS[k]) and os.path.exists(MAC + f):
        roomkit.FONTS[k] = MAC + f
GL_FONTS = os.path.join(roomkit.ROOT, 'assets', 'fonts', 'going-live')
roomkit.FONTS.update({'tube': os.path.join(GL_FONTS, 'DMSans-SemiBold.ttf'), 'caps': os.path.join(GL_FONTS, 'DMSans-Bold.ttf'),
                      'deco': os.path.join(GL_FONTS, 'DMSans-ExtraBold.ttf'), 'mono': os.path.join(GL_FONTS, 'DMMono-Medium.ttf')})
roomkit.FONTS['black'] = MAC + 'Arial Black.ttf' if os.path.exists(MAC + 'Arial Black.ttf') else roomkit.FONTS['sans']

OUT = os.path.join(roomkit.ROOT, 'outputs', 'going-live')
TEX = os.path.join(OUT, 'tex')
os.makedirs(TEX, exist_ok=True)
TWITCH = '#9146FF'

# ---------------------------------------------------------------- people
# The people in these rooms are the game's own characters: cut-outs baked from the Rive rig
# (node scripts/build-vice-faces.mjs --miami -> assets/vice/npc-poses/<key>-hip|hips.png), stood in the scene by
# projecting their feet and head through the camera after the render, tinted to the light, with a soft contact
# shadow. They go into the room's shell (the Wall and Floor layers), behind every prop layer.
NPC_POSES = os.path.join(roomkit.ROOT, 'assets', 'vice', 'npc-poses')
PEOPLE = []


def cutout(npc, x, y, h=1.72, pose='hip', flip=False, shade=1.0, z=0.0, behind=None):
    """Stand one of Miami's people at (x, y) on the ground (or at height z, a bleacher step). `behind` = (y, z): the
    top edge of something in front of them (a barrier), so everything of them below that line is hidden."""
    PEOPLE.append((npc, pose, (x, y, z), h, flip, shade, behind))


def people_post(mode):
    """export(post=...) hook: composites PEOPLE into the full-frame shell, far ones first."""
    from PIL import Image, ImageDraw, ImageFilter
    tint = {'golden': (1.0, .9, .8), 'day': (1.02, 1.0, .97), 'night': (.8, .68, .92)}[mode]

    def post(im):
        base = im.convert('RGBA')
        depth = lambda p: (Vector(p[2]) - bpy.context.scene.camera.location).length
        for npc, pose, loc, height, flip, shade, behind in sorted(PEOPLE, key=lambda p: -depth(p)):
            f = os.path.join(NPC_POSES, '%s-%s.png' % (npc, pose))
            if not os.path.exists(f):
                print('MISSING PERSON', f)
                continue
            fx, fy = px(loc)
            hx, hy = px((loc[0], loc[1], loc[2] + height))
            cut = Image.open(f).convert('RGBA')
            cut = cut.crop(cut.getchannel('A').getbbox())
            ph = max(4, int(fy - hy))
            pw = max(2, int(cut.width * ph / cut.height))
            cut = cut.resize((pw, ph), Image.LANCZOS)
            if flip:
                cut = cut.transpose(Image.FLIP_LEFT_RIGHT)
            r, g, b, a = cut.split()
            r = r.point(lambda v: min(255, int(v * tint[0] * shade)))
            g = g.point(lambda v: min(255, int(v * tint[1] * shade)))
            b = b.point(lambda v: min(255, int(v * tint[2] * shade)))
            cut = Image.merge('RGBA', (r, g, b, a))
            if behind:
                # hide what the barrier in front covers: rows below its top edge
                edge = int(px((loc[0], behind[0], behind[1]))[1] - (fy - ph))
                if edge <= 0:
                    continue
                if edge < ph:
                    a = cut.getchannel('A')
                    ImageDraw.Draw(a).rectangle((0, edge, pw, ph), fill=0)
                    cut.putalpha(a)
                base.alpha_composite(cut, (int(fx - pw / 2), int(fy - ph)))
                continue
            sh = Image.new('L', base.size, 0)
            ImageDraw.Draw(sh).ellipse((fx - pw * .5, fy - ph * .025, fx + pw * .5, fy + ph * .025), fill=120)
            sh = sh.filter(ImageFilter.GaussianBlur(max(1, ph * .02)))
            base = Image.composite(Image.new('RGBA', base.size, (30, 20, 30, 255)), base, sh)
            base.alpha_composite(cut, (int(fx - pw / 2), int(fy - ph)))
        return base
    return post



def make_room(location_id, seam):
    r = Room(location_id, seam)
    r.preview = OUT
    return r


def seam_for(depth):
    """Pixel row where a wall `depth` metres away meets the floor (camera 1.4 m, horizon row 440, 1600 px focal)."""
    return int(round(streetkit.HORIZON + streetkit.CAM_H / depth * 1600))


# ---------------------------------------------------------------- image panels (screens, banners)
def tex(name, w, h, draw):
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (w, h), '#000000')
    draw(im, ImageDraw.Draw(im))
    p = os.path.join(TEX, name + '.png')
    im.save(p)
    return p


def font(size, bold=True):
    from PIL import ImageFont
    for f in (os.path.join(GL_FONTS, 'DMSans-ExtraBold.ttf' if bold else 'DMSans-Medium.ttf'), MAC + 'Arial Bold.ttf'):
        if os.path.exists(f):
            return ImageFont.truetype(f, size)
    return ImageFont.load_default()


def panel(name, size, loc, path, glow=1.2, rough=0.3):
    """A camera-facing picture (a screen, a banner) of size (w, h) whose bottom centre is at loc."""
    w, h = size
    me = bpy.data.meshes.new(name)
    me.from_pydata([(-w / 2, 0, 0), (w / 2, 0, 0), (w / 2, 0, h), (-w / 2, 0, h)], [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = c
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    o.location = loc
    if rough >= 1.0:          # a pure light-emitting screen: no diffuse, so stage lights can't band across it
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        nt = m.node_tree
        for n in list(nt.nodes):
            nt.nodes.remove(n)
        tx = nt.nodes.new('ShaderNodeTexImage')
        tx.image = bpy.data.images.load(path)
        tx.extension = 'CLIP'
        e = nt.nodes.new('ShaderNodeEmission')
        e.inputs['Strength'].default_value = glow
        nt.links.new(tx.outputs['Color'], e.inputs['Color'])
        out = nt.nodes.new('ShaderNodeOutputMaterial')
        nt.links.new(e.outputs[0], out.inputs[0])
        o.data.materials.append(m)
        return o
    o.data.materials.append(mat_image(name, path, emission=glow, rough=rough))
    return o


def stream_ui(name, w=1280, h=720, title='LIVE', viewers='48.2K', scene='#2a2140', accent=TWITCH):
    """A streaming page on a monitor: the game/cam feed, a LIVE tag, viewer count and a scrolling chat column."""
    rnd = random.Random(name)

    def draw(im, d):
        d.rectangle((0, 0, w, h), fill='#0e0e10')
        fw = int(w * 0.74)
        for y in range(h):
            t = y / h
            d.line((0, y, fw, y), fill=tuple(int(a * (1 - t) + b * t) for a, b in ((60, 40), (40, 30), (90, 70))))
        for k in range(14):
            x0, y0 = rnd.randint(0, fw), rnd.randint(int(h * .3), h)
            d.rectangle((x0, y0, x0 + rnd.randint(40, 160), h), fill=rnd.choice(['#3b2f63', '#2c2550', '#4a3b7a', '#1f1a38']))
        d.ellipse((fw * .38, h * .25, fw * .62, h * .7), fill=scene)
        d.rounded_rectangle((24, 24, 150, 74), 8, fill='#e91916')
        d.text((44, 30), title, font=font(36), fill='white')
        d.text((170, 32), '● ' + viewers, font=font(32), fill='#ff6b6b')
        d.rectangle((fw, 0, w, h), fill='#18181b')
        d.rectangle((fw, 0, w, 60), fill='#1f1f23')
        d.text((fw + 20, 16), 'STREAM CHAT', font=font(24), fill='#efeff1')
        cols = ['#ff7f50', '#1e90ff', '#9acd32', '#ff69b4', '#daa520', '#00ced1', accent]
        y = 76
        while y < h - 30:
            d.text((fw + 16, y), rnd.choice(['xx', 'kek', 'W', 'chat', 'LUL', 'pog']) + str(rnd.randint(1, 99)) + ':', font=font(20), fill=rnd.choice(cols))
            nx = fw + int((w - fw) * 0.36)
            d.rectangle((nx, y + 6, nx + rnd.randint(10, max(11, w - nx - 12)), y + 16), fill='#adadb8')
            y += 34
        d.rectangle((0, h - 8, fw, h), fill=accent)
    return tex(name, w, h, draw)


def banner(name, text_, w=1600, h=400, bg='#9146FF', fg='#ffffff', sub=None, sub_fg=None, border=None):
    def draw(im, d):
        d.rectangle((0, 0, w, h), fill=bg)
        if border:
            d.rectangle((10, 10, w - 10, h - 10), outline=border, width=8)
        f = font(int(h * (0.42 if sub else 0.55)))
        tw = d.textlength(text_, font=f)
        while tw > w * 0.9:
            f = font(int(f.size * 0.92))
            tw = d.textlength(text_, font=f)
        y = h * (0.12 if sub else 0.2)
        d.text(((w - tw) / 2, y), text_, font=f, fill=fg)
        if sub:
            f2 = font(int(h * 0.16))
            sw = d.textlength(sub, font=f2)
            d.text(((w - sw) / 2, h * 0.68), sub, font=f2, fill=sub_fg or fg)
    return tex(name, w, h, draw)


def lit(name, color, strength):
    return mat_emit(name, color, strength)


def led_strip(name, x0, x1, y, z, color, strength=18, light=120):
    o = [box(name, (x1 - x0, 0.03, 0.025), ((x0 + x1) / 2, y, z), lit(name + '-m', color, strength))]
    o.append(area_light(name + ' light', ((x0 + x1) / 2, y - 0.15, z), (x1 - x0, 0.1), light, hexrgb(color), rot=(90, 0, 0)))
    return o


# ======================================================================= the stream setup (your room at night)
def build_setup():
    """Your bedroom streaming setup at night: two monitors, a ring light, a boom mic, LED strips, foam panels and Miami
    through the window."""
    streetkit.light_scene('night', samples=48)
    roomkit.world_color(hexrgb('#140f24'), 0.25)
    FY = 6.4
    room = make_room('gl-setup', seam_for(FY))
    floor = plane('Floor', (14, 10), (0, FY - 5, 0), mat_planks('floor-planks', '#7a5a44', '#4e3626', '#22160e', plank=(1.4, 0.18)))
    room.floor_catcher(floor)
    wall = mat_plain('setup-wall', '#2a2740', rough=0.9)
    WX, WW = 2.5, 2.6
    box('Back wall L', (8.0, 0.2, 3.0), (WX - WW / 2 - 4.0, FY + 0.1, 0), wall)
    box('Back wall top', (14, 0.2, 0.6), (0, FY + 0.1, 2.4), wall)
    box('Back wall R', (3.0, 0.2, 3.0), (WX + WW / 2 + 1.5, FY + 0.1, 0), wall)
    box('Ceiling', (14, 8, 0.1), (0, FY - 3, 3.0), mat_plain('ceiling', '#1d1a2c', rough=0.9))
    # the window: Miami at night, the bay and Brickell's towers far off
    box('Window sill', (WW + 0.12, 0.14, 0.04), (WX, FY - 0.02, 0.85), mat_plain('sill', '#d8d4cc', rough=0.5))
    box('Window under', (WW, 0.2, 0.85), (WX, FY + 0.1, 0), wall)
    for k, x in enumerate((WX - WW / 2, WX, WX + WW / 2)):
        box(f'Mullion {k}', (0.05, 0.06, 1.55), (x, FY + 0.05, 0.85), mat_plain('frame', '#141218', rough=0.4))
    box('Window head', (WW + 0.1, 0.06, 0.05), (WX, FY + 0.05, 2.38), mat_plain('frame', '#141218', rough=0.4))
    bpy.data.objects.remove(bpy.data.objects['Sky'])      # light_scene's own sky sits at 60 m, in front of the towers
    sky_gradient([(0.0, '#7a4a8a'), (0.2, '#3a2a62'), (1.0, '#120e28')], y=200, width=400, height=120, strength=0.9)
    rnd = random.Random(3)
    tower = mat_plain('tower', '#1a1830', rough=0.6)
    winmat = lit('win', '#ffd49a', 4)
    for k in range(26):
        x = 8 + k * 3.4 + rnd.uniform(-1, 1)
        h = rnd.uniform(6, 30) * (1.6 if 8 < k < 16 else 1.0)
        w = rnd.uniform(2.5, 5.5)
        y = 130 + rnd.uniform(-8, 8)
        box(f'Tower {k}', (w, 4, h), (x, y, -3), tower)
        for j in range(int(h / 1.6)):
            for c in range(3):
                if rnd.random() < 0.45:
                    box(f'Tower {k} lit {j}{c}', (w / 4.5, 0.1, 0.5), (x - w / 3 + c * w / 3, y - 2.05, -2.4 + j * 1.6), winmat)
        if rnd.random() < 0.3:
            sphere(f'Tower {k} beacon', 0.4, (x, y - 2, -3 + h + 0.4), lit('beacon', '#ff3b3b', 20))
    plane('Bay', (600, 200), (0, 140, -3.0), mat_water('bay-night', deep='#0c0a24'))
    for k in range(30):
        box(f'Bay glint {k}', (rnd.uniform(1, 4), 0.1, 0.05), (rnd.uniform(5, 100), rnd.uniform(100, 125), -2.95), lit('glint', '#ffcf8a', 2))
    # foam panels and the LED strips
    foam = mat_textured('foam', '#352f55', '#221e3a', 30, 0.95, bump=0.4)
    for r in range(3):
        for c in range(4):
            box(f'Foam {r}{c}', (0.5, 0.06, 0.5), (-3.75 + c * 0.56, FY - 0.03, 1.15 + r * 0.56), foam, bev=0.02)
    led_strip('LED top', -4.5, WX - WW / 2 - 0.05, FY - 0.05, 2.38, '#8a4dff', 22, 160)
    led_strip('LED desk', -2.6, 0.4, FY - 0.05, 0.78, '#ff4fa0', 18, 90)
    # the desk, monitors, PC and mic
    DX = -1.1
    desk = mat_plain('desk', '#1b1a20', rough=0.35)
    box('Desk top', (2.6, 0.75, 0.05), (DX, FY - 0.45, 0.74), desk)
    for sx in (-1.2, 1.2):
        box(f'Desk leg {sx}', (0.06, 0.6, 0.74), (DX + sx, FY - 0.45, 0), mat_plain('leg', '#2a2a32', metal=0.6, rough=0.4))
    for k, (mx, rot) in enumerate(((DX - 0.55, 8), (DX + 0.55, -8))):
        box(f'Monitor {k} body', (1.0, 0.05, 0.6), (mx, FY - 0.5, 1.0), mat_plain('mon', '#0b0b0e', rough=0.3), rot=(0, 0, rot), bev=0.01)
        panel(f'Monitor {k} screen', (0.94, 0.54), (mx, FY - 0.53, 1.03), stream_ui(f'setup-mon-{k}', viewers=['1.2K', '1.2K'][k]), glow=2.4)
        box(f'Monitor {k} stand', (0.05, 0.05, 0.28), (mx, FY - 0.4, 0.75), mat_plain('stand', '#2a2a32', metal=0.6))
    area_light('Monitor glow', (DX, FY - 1.0, 1.3), (2.0, 0.6), 90, hexrgb('#9fb4ff'), rot=(90, 0, 0))
    point_light('Lamp warm', (3.4, FY - 1.2, 2.2), 120, hexrgb('#ffb877'), 0.6)
    area_light('Room fill', (0, 2.5, 2.9), (6, 4), 140, hexrgb('#b8a8ff'))
    box('PC case', (0.25, 0.5, 0.55), (DX + 1.0, FY - 0.45, 0.79), mat_glass('pc-glass', '#20203a', rough=0.1))
    for k, c in enumerate(('#ff4fa0', '#4fd8ff', '#8a4dff')):
        cyl(f'PC fan {k}', 0.07, 0.02, (DX + 0.86, FY - 0.45, 0.88 + k * 0.15), lit(f'fan{k}', c, 12), rot=(0, 90, 0))
    box('Keyboard', (0.5, 0.16, 0.025), (DX - 0.1, FY - 0.7, 0.79), lit('kb', '#6a4dff', 1.5), bev=0.005)
    rod('Mic arm', (DX - 1.15, FY - 0.3, 0.79), (DX - 0.85, FY - 0.6, 1.35), 0.012, mat_plain('arm', '#151518', metal=0.6))
    cyl('Mic', 0.04, 0.17, (DX - 0.82, FY - 0.64, 1.25), mat_plain('mic', '#111114', metal=0.4, rough=0.4), rot=(20, 0, 0))
    # the ON AIR light over the desk
    box('On air box', (0.7, 0.08, 0.22), (DX, FY - 0.02, 1.85), mat_plain('onair', '#151215'), bev=0.01)
    channel_letters('On air', 'ON AIR', (DX, FY - 0.07, 1.96), 0.13, '#ff3b3b', font='sans', glow=14)
    point_light('On air glow', (DX, FY - 0.4, 1.96), 30, hexrgb('#ff3b3b'), 0.2)
    # shelf with figures
    box('Shelf', (1.3, 0.25, 0.04), (-3.0, FY - 0.12, 2.0), mat_plain('shelf', '#1b1a20'))
    for k in range(5):
        cyl(f'Figure {k}', 0.06, 0.2 + 0.05 * (k % 2), (-3.5 + k * 0.25, FY - 0.12, 2.04), mat_plain(f'fig{k}', ['#ffd23f', '#ff5fa8', '#4fd8ff', '#9acd32', '#ffffff'][k], rough=0.4))
    # ---- props: the gaming chair (left) and the ring light (right)
    ch = mat_plain('chair', '#18171e', rough=0.45, coat=0.3)
    acc = mat_plain('chair-acc', '#8a4dff', rough=0.4)
    CX, CY = -2.2, 5.1
    chair = [box('Chair seat', (0.6, 0.6, 0.12), (CX, CY, 0.48), ch, bev=0.05),
             box('Chair back', (0.6, 0.12, 0.9), (CX, CY + 0.3, 0.55), ch, rot=(-8, 0, 0), bev=0.06),
             box('Chair stripe', (0.08, 0.13, 0.85), (CX, CY + 0.28, 0.58), acc, rot=(-8, 0, 0)),
             cyl('Chair post', 0.04, 0.42, (CX, CY, 0.06), mat_plain('post', '#333', metal=0.7))]
    for k in range(5):
        a = k / 5 * math.tau
        chair.append(rod(f'Chair leg {k}', (CX, CY, 0.08), (CX + 0.32 * math.cos(a), CY + 0.32 * math.sin(a), 0.05), 0.025, mat_plain('post', '#333', metal=0.7)))
    room.prop('Gaming chair', chair)
    RX, RY = 2.5, 5.2
    ring = [rod('Ring stand', (RX, RY, 0), (RX, RY, 1.55), 0.015, mat_plain('stand', '#222', metal=0.7))]
    for k in range(3):
        a = k / 3 * math.tau
        ring.append(rod(f'Ring foot {k}', (RX, RY, 0.25), (RX + 0.35 * math.cos(a), RY + 0.35 * math.sin(a), 0), 0.012, mat_plain('stand', '#222', metal=0.7)))
    tor = bpy.ops.mesh.primitive_torus_add(major_radius=0.3, minor_radius=0.03, location=(RX, RY, 1.75), rotation=(math.radians(90), 0, math.radians(-25)))
    t = bpy.context.active_object
    t.name = 'Ring light'
    t.data.materials.append(lit('ringlight', '#fff4e6', 16))
    ring.append(t)
    ring.append(area_light('Ring light fill', (RX - 0.2, RY - 0.4, 1.75), (0.5, 0.5), 140, hexrgb('#fff4e6'), rot=(90, 0, -35)))
    room.prop('Ring light', ring)
    return room, 'night'


# ======================================================================= Allapattah studio (day)
def build_studio():
    """Your Allapattah studio: a brick warehouse with steel windows, three cameras on a set, a green screen, the
    couch and the subathon timer on the wall."""
    streetkit.light_scene('day', samples=48)
    FY = 8.2
    room = make_room('gl-studio', seam_for(FY))
    floor = plane('Floor', (24, 16), (0, FY - 6, 0), mat_textured('concrete', '#9a948c', '#7e7870', 3, 0.6, bump=0.05, coat=0.2))
    room.floor_catcher(floor)
    brick = mat_brick('studio-brick', '#9a5442', '#7e4334', '#c9b8a6')
    box('Back wall', (24, 0.3, 5.0), (0, FY + 0.15, 0), brick)
    box('Ceiling', (24, 12, 0.2), (0, FY - 5, 5.0), mat_plain('ceiling', '#3a3634', rough=0.9))
    for k in range(5):
        box(f'Beam {k}', (24, 0.25, 0.35), (0, FY - k * 2.2, 4.65), mat_plain('beam', '#24262c', metal=0.5, rough=0.5))
    # steel windows with Miami daylight behind
    sky_gradient(SKY_DAY, y=40, width=80, height=40, strength=1.4)
    for k, x in enumerate((-4.2, 4.2)):
        frame = mat_plain('steel', '#1c1e22', metal=0.6, rough=0.4)
        box(f'Window {k} hole', (2.6, 0.32, 2.2), (x, FY + 0.15, 1.6), mat_glass(f'win-glass{k}', '#e6f2f6', 0.08))
        for j in range(5):
            box(f'Window {k} v{j}', (0.04, 0.1, 2.2), (x - 1.3 + j * 0.65, FY - 0.02, 1.6), frame)
        for j in range(4):
            box(f'Window {k} h{j}', (2.6, 0.1, 0.04), (x, FY - 0.02, 1.6 + j * 0.733), frame)
        area_light(f'Window {k} sun', (x, FY - 0.6, 2.7), (2.4, 2.0), 900, hexrgb('#fff4e0'), rot=(70, 0, 0))
    # the green screen on the left, the timer in the middle, the set on the right
    gs = mat_plain('green', '#2fb34a', rough=0.95)
    box('Green screen', (3.2, 0.05, 3.2), (-7.4, FY - 0.3, 0), gs)
    plane('Green floor', (3.2, 1.6), (-7.4, FY - 1.1, 0.005), gs)

    def timer(im, d):
        d.rectangle((0, 0, 1200, 400), fill='#0a0a0c')
        f = font(230)
        d.text((80, 60), '23:59:41', font=f, fill='#ff3b3b')
        d.text((80, 320), 'SUBATHON  ·  +30s PER SUB', font=font(46), fill='#ffb0b0')
    box('Timer case', (2.5, 0.08, 0.88), (0, FY - 0.05, 2.75), mat_plain('timer-case', '#111'), bev=0.02)
    panel('Timer', (2.4, 0.8), (0, FY - 0.1, 2.79), tex('studio-timer', 1200, 400, timer), glow=3.0)
    neon_text('Live neon', 'LIVE', (0, FY - 0.08, 2.1), 0.32, '#ff3b3b', 'caps', light=40, strength=26)
    # set: rug, side table, softboxes
    plane('Rug', (4.0, 2.6), (2.6, FY - 1.8, 0.006), mat_textured('rug', '#c9a27a', '#a8825c', 20, 0.95, bump=0.2))
    for k, x in enumerate((1.0, 4.3)):
        rod(f'Softbox {k} stand', (x, FY - 0.8, 0), (x, FY - 0.8, 1.9), 0.015, mat_plain('stand', '#222', metal=0.7))
        box(f'Softbox {k}', (0.7, 0.3, 0.7), (x, FY - 0.85, 1.9), mat_plain('softbox', '#1a1a1a'), rot=(0, 0, 25 if k else -25))
        box(f'Softbox {k} face', (0.62, 0.02, 0.62), (x, FY - 1.0, 1.94), lit(f'sb{k}', '#fff8ee', 6), rot=(0, 0, 25 if k else -25))
    box('Cable reel', (0.4, 0.4, 0.3), (6.2, FY - 0.4, 0), mat_plain('reel', '#e8a830', rough=0.5))
    # ---- props: the couch (right) and a camera on sticks (left)
    cm = mat_textured('couch', '#c8b8a2', '#b0a08a', 30, 0.9, bump=0.2)
    couch = [box('Couch base', (2.4, 0.9, 0.42), (2.6, 6.5, 0.0), cm, bev=0.06),
             box('Couch back', (2.4, 0.25, 0.5), (2.6, 6.85, 0.42), cm, bev=0.08),
             box('Couch arm L', (0.25, 0.9, 0.3), (1.45, 6.5, 0.42), cm, bev=0.08),
             box('Couch arm R', (0.25, 0.9, 0.3), (3.75, 6.5, 0.42), cm, bev=0.08),
             box('Cushion', (0.5, 0.15, 0.4), (2.0, 6.65, 0.45), mat_plain('cushion', '#9146FF', rough=0.8), rot=(-15, 0, 10), bev=0.06)]
    room.prop('Couch', couch)
    cam = []
    for k, (x, y) in enumerate(((-3.2, 6.0), (-1.4, 6.4))):
        for j in range(3):
            a = j / 3 * math.tau + 0.4
            cam.append(rod(f'Tripod {k} leg {j}', (x, y, 1.25), (x + 0.4 * math.cos(a), y + 0.4 * math.sin(a), 0), 0.015, mat_plain('tripod', '#1d1d20', metal=0.5)))
        cam.append(box(f'Camera {k}', (0.22, 0.38, 0.2), (x, y, 1.25), mat_plain('cam', '#151517', rough=0.35), rot=(0, 0, 30 if k else 15), bev=0.015))
        cam.append(cyl(f'Lens {k}', 0.06, 0.16, (x + 0.06, y + 0.15, 1.35), mat_plain('lens', '#0a0a0c', rough=0.2), rot=(-90, 0, 30 if k else 15)))
        cam.append(sphere(f'Tally {k}', 0.015, (x, y - 0.16, 1.47), lit(f'tally{k}', '#ff2a2a', 25)))
    room.prop('Cameras', cam)
    return room, 'day'


# ======================================================================= TwitchCon show floor
def build_convention():
    """TwitchCon in the Fontainebleau's ballroom: purple truss, the big stage screen, booths and a crowd."""
    streetkit.light_scene('night', samples=48)
    roomkit.world_color(hexrgb('#221a3a'), 0.5)
    FY = 11.0
    room = make_room('gl-convention', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, FY - 12, 0), mat_textured('carpet', '#3a2a6a', '#2e2058', 40, 0.95, bump=0.1))
    room.floor_catcher(floor)
    box('Hall wall', (40, 0.3, 8), (0, FY + 0.15, 0), mat_plain('hall', '#1a1530', rough=0.9))
    box('Hall ceiling', (40, 20, 0.2), (0, FY - 8, 7.5), mat_plain('hall-ceil', '#120f20'))
    # the stage screen
    panel('Main screen', (6.6, 2.9), (0, FY - 0.26, 1.25), banner('tc-main', 'TWITCHCON', 1600, 720, bg=TWITCH, sub='KNIGHT CENTER, MIAMI', sub_fg='#e6dcff'), glow=1.3, rough=1.0)
    box('Screen frame', (6.9, 0.1, 3.2), (0, FY - 0.15, 1.1), mat_plain('frame', '#0c0c10'))
    # truss
    truss = mat_plain('truss', '#c8c8d0', metal=0.8, rough=0.3)
    for x in (-5.0, 5.0):
        for j in range(4):
            rod(f'Truss {x} {j}', (x + (j % 2) * 0.3, FY - 1 - (j // 2) * 0.3, 0), (x + (j % 2) * 0.3, FY - 1 - (j // 2) * 0.3, 6.6), 0.025, truss)
    for j in range(2):
        rod(f'Truss top {j}', (-5, FY - 1 - j * 0.3, 6.6), (5.3, FY - 1 - j * 0.3, 6.6), 0.03, truss)
    for k in range(6):
        x = -4 + k * 1.6
        spot_light(f'Stage spot {k}', (x, FY - 1.2, 6.5), 900, hexrgb(['#9146FF', '#ff4fa0', '#4fd8ff'][k % 3]), size_deg=35, rot=(-20, 0, 0))
        cyl(f'Can {k}', 0.12, 0.25, (x, FY - 1.15, 6.25), mat_plain('can', '#111'))
    # side booths with banners
    for k, (x, label, bg) in enumerate(((-6.4, 'CREATOR CAMP', '#ff4fa0'), (6.4, 'MEET & GREET', '#2fd0c4'))):
        box(f'Booth {k} wall', (3.6, 0.2, 3.0), (x, FY - 2.9, 0), mat_plain(f'booth{k}', '#f4f0ff', rough=0.6))
        panel(f'Booth {k} banner', (3.4, 0.75), (x, FY - 3.05, 2.1), banner(f'tc-booth{k}', label, 1400, 300, bg=bg), glow=1.6)
        for j in range(3):
            panel(f'Booth {k} screen {j}', (0.95, 0.55), (x - 1.1 + j * 1.1, FY - 3.05, 1.1), stream_ui(f'tc-b{k}{j}', 640, 360, viewers=f'{random.Random(j+k).randint(2,90)}K'), glow=2.0)
    # barrier in front of the stage
    for k in range(9):
        box(f'Barrier {k}', (1.9, 0.08, 1.0), (-7.6 + k * 1.9, FY - 2.6, 0), mat_plain('barrier', '#2b2b33', metal=0.6, rough=0.4))
    box('Stage', (14, 2.0, 0.7), (0, FY - 1.0, 0), mat_plain('stage', '#141018', rough=0.5))
    led_strip('Stage edge', -7, 7, FY - 2.02, 0.68, TWITCH, 20, 300)
    area_light('Hall fill', (0, FY - 6, 7), (20, 10), 1600, hexrgb('#b9a4ff'), rot=(0, 0, 0))
    # ---- props: a demo kiosk (left) and the merch table (right)
    k1 = [box('Kiosk base', (1.0, 0.6, 1.0), (-3.6, 7.0, 0), mat_plain('kiosk', '#f4f0ff', rough=0.5), bev=0.02),
          box('Kiosk stripe', (1.01, 0.61, 0.12), (-3.6, 7.0, 0.7), lit('kiosk-stripe', TWITCH, 4)),
          box('Kiosk monitor', (0.9, 0.05, 0.55), (-3.6, 7.0, 1.15), mat_plain('mon', '#0b0b0e')),
          panel('Kiosk screen', (0.84, 0.48), (-3.6, 6.97, 1.18), stream_ui('tc-kiosk', 640, 360, title='DEMO', viewers='PLAY'), glow=2.4)]
    room.prop('Demo kiosk', k1)
    mt = [box('Merch table', (1.8, 0.7, 0.8), (3.8, 7.0, 0), mat_plain('cloth', TWITCH, rough=0.9), bev=0.01)]
    for j in range(5):
        mt.append(box(f'Shirt pile {j}', (0.28, 0.24, 0.06 + 0.02 * j), (3.15 + j * 0.32, 6.95, 0.8), mat_plain(f'tee{j}', ['#1b1b1f', '#f4f0ea', '#9146FF', '#ff4fa0', '#2fd0c4'][j], rough=0.9)))
    mt.append(box('Merch sign', (0.8, 0.05, 0.4), (3.8, 7.3, 0.8), mat_plain('sign', '#f4f0ea')))
    mt.append(painted_text('Merch sign text', 'MERCH', (3.8, 7.27, 0.97), 0.13, '#1b1b1f', 'caps'))
    room.prop('Merch table', mt)
    return room, 'night'


# ======================================================================= the ring at Kaseya Center
def build_ring():
    """Misfits Boxing night at Kaseya Center, from inside the ring: canvas underfoot, ropes, a corner post, the
    crowd's phone lights in the dark and the screens over the arena."""
    streetkit.light_scene('night', samples=48)
    roomkit.world_color(hexrgb('#0b0a14'), 0.3)
    FY = 9.0
    room = make_room('gl-ring', seam_for(FY))
    canvas = plane('Floor', (7.2, 7.2), (0, 4.9, 0.0), mat_textured('canvas', '#e8e2d6', '#d4ccbe', 6, 0.85, bump=0.05))
    room.floor_catcher(canvas)

    def logo(im, d):
        d.rectangle((0, 0, 1000, 1000), fill='#e8e2d6')
        d.ellipse((260, 260, 740, 740), outline='#c8102e', width=24)
        f = font(110)
        tw = d.textlength('MISFITS', font=f)
        d.text(((1000 - tw) / 2, 430), 'MISFITS', font=f, fill='#c8102e')
    m = mat_image('ring-logo', tex('ring-logo', 1000, 1000, logo), 0.0, 0.85)
    lp = bpy.data.meshes.new('Ring logo')
    lp.from_pydata([(-1.6, -1.6, 0), (1.6, -1.6, 0), (1.6, 1.6, 0), (-1.6, 1.6, 0)], [], [(0, 1, 2, 3)])
    uv = lp.uv_layers.new()
    for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
        uv.data[i].uv = c
    lo = bpy.data.objects.new('Ring logo', lp)
    bpy.context.collection.objects.link(lo)
    lo.location = (0, 5.4, 0.004)
    lo.data.materials.append(m)
    apron = mat_plain('apron', '#c8102e', rough=0.7)
    box('Apron back', (7.6, 0.2, 0.9), (0, 8.55, -0.9), apron)
    plane('Arena floor', (60, 40), (0, 25, -1.0), mat_plain('arena-floor', '#0d0c12', rough=0.6))
    # ropes along the back
    rope = mat_plain('rope', '#f4f0ea', rough=0.4, coat=0.4)
    for z in (0.45, 0.85, 1.25):
        rod(f'Back rope {z}', (-3.55, 8.4, z), (3.55, 8.4, z), 0.022, rope)
    for x in (-3.6, 3.6):
        cyl(f'Back post {x}', 0.07, 1.45, (x, 8.4, 0), mat_plain('post', '#d8d8de', metal=0.8, rough=0.3))
        box(f'Back pad {x}', (0.2, 0.2, 1.1), (x, 8.3, 0.25), mat_plain('pad', '#1b1b1f', rough=0.5), bev=0.04)
    # crowd tiers rising into the dark, phone lights
    rnd = random.Random(5)
    seat = mat_plain('crowd', '#1a1622', rough=0.9)
    for r in range(9):
        box(f'Tier {r}', (60, 1.4, 0.8), (0, 13 + r * 1.6, -1 + r * 0.9), seat)
        for k in range(60):
            if rnd.random() < 0.18:
                sphere(f'Phone {r} {k}', 0.05, (rnd.uniform(-28, 28), 12.4 + r * 1.6, -0.1 + r * 0.9 + rnd.uniform(0, 0.4)), lit('phone', '#f4f6ff', 8))
        for k in range(40):
            x = rnd.uniform(-28, 28)
            sphere(f'Head {r} {k}', 0.13, (x, 12.6 + r * 1.6, -0.2 + r * 0.9 + 0.5), mat_plain('head', '#2a2230', rough=0.8))
    # screens and the ring spots
    box('Scoreboard', (5.2, 1.0, 1.6), (0, 14, 3.1), mat_plain('scoreboard', '#0c0c10', rough=0.4))
    panel('Scoreboard face', (5.0, 1.4), (0, 13.48, 3.2), banner('ring-board', 'MISFITS BOXING', 1500, 420, bg='#0c0c10', fg='#ffffff', sub='LIVE FROM LOANDEPOT PARK, LITTLE HAVANA', sub_fg='#ff4b5c', border='#c8102e'), glow=2.0)
    rod('Scoreboard cable L', (-2, 14, 4.7), (-2, 14, 12), 0.02, mat_plain('cable', '#222'))
    rod('Scoreboard cable R', (2, 14, 4.7), (2, 14, 12), 0.02, mat_plain('cable', '#222'))
    for k, (x, y) in enumerate(((-2.5, 2.5), (2.5, 2.5), (-2.5, 7.5), (2.5, 7.5))):
        spot_light(f'Ring spot {k}', (x, y, 7.0), 1800, hexrgb('#fff4e6'), size_deg=40, rot=(0, 0, 0))
    area_light('Ring top', (0, 5, 6.5), (4, 4), 700, hexrgb('#fff8ee'))
    # ---- props: the red corner (stool, bucket) left and the commentary cam right
    corner = [box('Corner stool seat', (0.4, 0.4, 0.05), (-2.9, 7.6, 0.55), mat_plain('stool', '#1b1b1f', rough=0.5), bev=0.01)]
    for sx in (-0.15, 0.15):
        for sy in (-0.15, 0.15):
            corner.append(rod(f'Stool leg {sx}{sy}', (-2.9 + sx, 7.6 + sy, 0.55), (-2.9 + sx * 1.3, 7.6 + sy * 1.3, 0), 0.015, mat_plain('stool-leg', '#c0c0c8', metal=0.8)))
    corner.append(cyl('Bucket', 0.17, 0.32, (-2.4, 7.7, 0), mat_plain('bucket', '#c8102e', rough=0.4)))
    corner.append(cyl('Towel', 0.05, 0.4, (-2.9, 7.75, 0.6), mat_plain('towel', '#f4f0ea', rough=0.9), rot=(0, 90, 0)))
    room.prop('Red corner', corner)
    cam = [box('Ringside camera', (0.3, 0.55, 0.3), (2.9, 7.5, 1.3), mat_plain('cam', '#151517', rough=0.35), rot=(0, 0, -20), bev=0.02),
           rod('Camera pole', (2.9, 7.5, 0), (2.9, 7.5, 1.3), 0.03, mat_plain('pole', '#2a2a30', metal=0.6)),
           sphere('Camera tally', 0.02, (2.85, 7.22, 1.55), lit('tally', '#ff2a2a', 25))]
    room.prop('Ringside camera', cam)
    return room, 'night'


# ======================================================================= The Streamer Awards stage
def build_awards():
    """The Streamer Awards at The Fillmore Miami Beach: a black gloss stage, a gold proscenium, the big screen, the
    podium and the trophies waiting to be handed out."""
    streetkit.light_scene('night', samples=48)
    roomkit.world_color(hexrgb('#120c1e'), 0.3)
    FY = 9.5
    room = make_room('gl-awards', seam_for(FY))
    floor = plane('Floor', (24, 16), (0, FY - 7, 0), mat_plain('stage-gloss', '#0d0b12', rough=0.12, coat=1.0))
    room.floor_catcher(floor)
    box('Back wall', (24, 0.3, 9), (0, FY + 0.15, 0), mat_plain('stage-back', '#140e22', rough=0.9))
    gold = mat_plain('gold', '#d9a93c', metal=1.0, rough=0.25)
    # proscenium arch in steps
    for k in range(3):
        box(f'Arch L {k}', (0.35, 0.3, 6.4 - k * 0.3), (-6.2 + k * 0.4, FY - 0.3 - k * 0.2, 0), gold, bev=0.02)
        box(f'Arch R {k}', (0.35, 0.3, 6.4 - k * 0.3), (6.2 - k * 0.4, FY - 0.3 - k * 0.2, 0), gold, bev=0.02)
        box(f'Arch top {k}', (12.75 - k * 0.8, 0.3, 0.35), (0, FY - 0.3 - k * 0.2, 6.4 - k * 0.3), gold, bev=0.02)
    panel('Awards screen', (6.4, 3.2), (0, FY - 0.1, 0.7), banner('awards-screen', 'THE STREAMER AWARDS', 1600, 800, bg='#1a1030', fg='#f0c860', sub='STREAMER OF THE YEAR', sub_fg='#e6dcff', border='#f0c860'), glow=1.8)
    # lights: gold wash, violet edges, follow spot
    for k in range(7):
        x = -5 + k * 5 / 3
        spot_light(f'Wash {k}', (x, FY - 4, 7.5), 1500, hexrgb('#ffd890' if k % 2 else '#b48aff'), size_deg=45, rot=(30, 0, 0))
    area_light('Front fill', (0, 2.0, 4.0), (8, 2), 1800, hexrgb('#ffe6c4'), rot=(60, 0, 0))
    spot_light('Follow spot', (0, 1, 8), 2500, hexrgb('#fff6e6'), size_deg=18, blend=0.3, rot=(-25, 0, 0))
    # stage steps in front edge
    box('Stage lip', (24, 0.3, 0.06), (0, 1.6, -0.06), gold)
    # ---- props: the podium (left) and the trophy table (right)
    pod = [box('Podium', (0.8, 0.55, 1.15), (-3.3, 7.2, 0), mat_plain('podium', '#1b1424', rough=0.3, coat=0.6), bev=0.03),
           box('Podium front', (0.7, 0.02, 0.5), (-3.3, 6.92, 0.45), gold),
           rod('Podium mic', (-3.3, 7.1, 1.15), (-3.3, 6.95, 1.45), 0.01, mat_plain('mic', '#111', metal=0.5))]
    room.prop('Podium', pod)
    tro = [box('Trophy table', (1.8, 0.6, 0.85), (3.4, 7.2, 0), mat_plain('table-cloth', '#2a1640', rough=0.8), bev=0.02)]
    for k in range(4):
        x = 2.75 + k * 0.43
        tro.append(cyl(f'Trophy {k} base', 0.08, 0.1, (x, 7.15, 0.85), mat_plain('trophy-base', '#111', rough=0.3)))
        tro.append(cyl(f'Trophy {k} stem', 0.025, 0.25, (x, 7.15, 0.95), gold))
        tro.append(cyl(f'Trophy {k} cup', 0.06, 0.16, (x, 7.15, 1.2), gold, r2=0.1))
        tro.append(sphere(f'Trophy {k} star', 0.04, (x, 7.15, 1.4), gold))
    room.prop('Trophies', tro)
    return room, 'night'


# ======================================================================= the charity match on South Beach (day)
FANS = ['kai-cenat', 'ishowspeed', 'pokimane', 'valkyrae', 'duke-dennis', 'qtcinderella', 'ludwig', 'emiru', 'fanum', 'ryan-trahan',
        'tiny-tee', 'clip-king', 'moe-cam', 'gigi-park', 'aphmau', 'jynxzi', 'alix-earle', 'jay-styles', 'coco-lux', 'ari-moon',
        'noah-lyles', 'ellie-fox', 'sam-ortega', 'otis-reed', 'milo-hart', 'night-cashier']


def build_pitch():
    """The Sidemen Charity Match on a sand pitch at South Beach: white lines, the goal, barriers and a crowd, palms,
    the lifeguard tower and the Atlantic behind."""
    streetkit.light_scene('day', samples=48)
    FY = 12.0
    room = make_room('gl-pitch', seam_for(FY))
    sand = mat_textured('sand', '#ead9b4', '#dcc79c', 12, 0.95, bump=0.25)
    floor = plane('Floor', (60, 60), (0, 20, 0), sand)
    room.floor_catcher(floor)
    line = mat_plain('line', '#fbfbf6', rough=0.8)
    plane('Touchline', (30, 0.12), (0, FY - 1.5, 0.004), line)
    plane('Halfway', (0.12, 9), (0, FY - 6, 0.004), line)
    # goal on the left
    post = mat_plain('goal', '#f8f8f8', rough=0.3)
    for x in (-8.2, -4.6):
        cyl(f'Goal post {x}', 0.06, 2.3, (x, FY - 2.4, 0), post)
    rod('Crossbar', (-8.2, FY - 2.4, 2.3), (-4.6, FY - 2.4, 2.3), 0.06, post)
    net = mat_textured('net', '#ffffff', '#d8d8d8', 60, 0.8)
    box('Net back', (3.6, 0.02, 2.2), (-6.4, FY - 1.2, 0), net)
    # barriers with banners and the crowd behind
    for k, x in enumerate(range(-14, 15, 4)):
        panel(f'Board {k}', (3.9, 0.7), (x, FY - 0.8, 0), banner(f'pitch-board{k % 3}', ['SIDEMEN CHARITY MATCH', 'CRANDON PARK', 'KEY BISCAYNE'][k % 3], 1400, 250, bg=['#111111', '#e8c547', '#d62828'][k % 3], fg=['#ffffff', '#111111', '#ffffff'][k % 3]), glow=0.6, rough=0.5)
    rnd = random.Random(2)
    bl = mat_plain('bleacher', '#c9ced8', metal=0.5, rough=0.4)
    for r in range(5):
        box(f'Bleacher {r}', (32, 0.8, 0.12), (0, FY + 0.4 + r * 0.8, 0.35 + r * 0.45), bl)
        box(f'Bleacher riser {r}', (32, 0.05, 0.45), (0, FY + r * 0.8, r * 0.45), bl)
        # the crowd: Miami's own people standing on the steps, behind the boards and clear of the goal
        for k in range(17):
            x = -15.5 + (k + rnd.uniform(0.15, 0.85)) * 31 / 17
            if (-9.2 < x < -3.8) or rnd.random() < 0.15:
                continue
            cutout(rnd.choice(FANS), x, FY + 0.4 + r * 0.8, h=rnd.uniform(1.62, 1.85), pose=rnd.choice(('hip', 'hips')),
                   flip=rnd.random() < 0.5, shade=0.9 + 0.025 * r, z=0.47 + r * 0.45, behind=(FY - 0.8, 0.7))
    # the beach behind: palms, a lifeguard tower, the ocean
    plane('Ocean', (200, 60), (0, 60, 0.02), mat_water('atlantic', deep='#1aa7b5'))
    for k, (x, y, h) in enumerate(((-11, 18, 7.5), (-3, 20, 8.5), (6, 18.5, 7.0), (12, 21, 8.0))):
        palm(f'Palm {k}', x, y, h=h, lean=(rnd.uniform(-0.6, 0.6), 0), seed=k + 3, dark=False)
    tw = mat_plain('tower', '#ff9fb2', rough=0.6)
    for sx in (-0.6, 0.6):
        rod(f'Tower leg {sx}', (8 + sx, 24, 0), (8 + sx * 0.7, 24, 2.0), 0.06, mat_plain('leg', '#f4f0ea'))
    box('Tower hut', (1.8, 1.6, 1.4), (8, 24, 2.0), tw, bev=0.05)
    box('Tower roof', (2.2, 2.0, 0.15), (8, 24, 3.4), mat_plain('roof', '#33c4c4'))
    # ---- props: the bench (right) and a ball bag (left)
    bench = [box('Bench seat', (2.4, 0.5, 0.08), (4.0, 7.2, 0.45), mat_plain('bench', '#f4f0ea', rough=0.5)),
             box('Bench back', (2.4, 0.08, 0.5), (4.0, 7.45, 0.55), mat_plain('bench', '#f4f0ea', rough=0.5))]
    for sx in (-1.1, 1.1):
        bench.append(box(f'Bench leg {sx}', (0.06, 0.45, 0.45), (4.0 + sx, 7.2, 0), mat_plain('bench-leg', '#2a2a30', metal=0.6)))
    bench += cooler('Bench cooler', 5.5, 7.1, '#d62828')
    room.prop('Bench', bench)
    balls = [box('Ball bag', (0.5, 0.4, 0.55), (-3.8, 7.1, 0), mat_textured('bag', '#1b1b1f', '#111', 20, 0.7), bev=0.08)]
    for k in range(4):
        balls.append(sphere(f'Ball {k}', 0.11, (-3.3 + k * 0.25, 7.0 + (k % 2) * 0.2, 0.11), mat_textured(f'ball{k}', '#ffffff', '#222222', 8, 0.5, contrast=(0.62, 0.66))))
    room.prop('Balls', balls)
    return room, 'day'



# ======================================================================= Miami street spots (day and night)
def mural(name, w, h, seed, palette):
    """A painted wall: big soft shapes, a face-sized portrait, bold strokes and a tag, like the Wynwood walls."""
    rnd = random.Random(seed)

    def draw(im, d):
        d.rectangle((0, 0, w, h), fill=palette[0])
        for k in range(16):
            r = rnd.randint(h // 6, h // 2)
            x, y = rnd.randint(-r, w), rnd.randint(-r // 2, h)
            d.ellipse((x - r, y - r, x + r, y + r), fill=rnd.choice(palette[1:]))
        for k in range(10):
            pts = [(rnd.randint(0, w), rnd.randint(0, h)) for _ in range(4)]
            d.line(pts, fill=rnd.choice(palette), width=rnd.randint(h // 40, h // 14), joint='curve')
        cx, cy, r = int(w * rnd.uniform(.3, .7)), int(h * .5), int(h * .3)
        d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=palette[-1])
        d.ellipse((cx - r * .55, cy - r * .2, cx - r * .15, cy + r * .1), fill=palette[0])
        d.ellipse((cx + r * .15, cy - r * .2, cx + r * .55, cy + r * .1), fill=palette[0])
        d.arc((cx - r * .5, cy, cx + r * .5, cy + r * .6), 10, 170, fill=palette[0], width=max(4, h // 60))
        f = font(int(h * .14))
        d.text((int(w * .06), int(h * .78)), rnd.choice(['MIAMI', '305', 'WYNWOOD', 'VIBES']), font=f, fill=palette[1])
    return tex(name, w, h, draw)


def build_wynwood():
    """Wynwood Walls in the afternoon: three warehouse walls painted top to bottom, a gallery door, a food truck on
    the corner and palms over the roofline."""
    streetkit.light_scene('day', samples=48)
    FY = 8.6
    room = make_room('gl-wynwood', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_textured('wyn-concrete', '#b9b2a8', '#a39c92', 2.5, 0.75, bump=0.06))
    room.floor_catcher(floor)
    plane('Wyn kerb', (40, 0.25), (0, FY - 1.3, 0.005), mat_plain('kerb', '#e6dfd2', rough=0.7))
    PALS = [['#1b1b3a', '#ff5fa8', '#ffd23f', '#2fd0c4', '#ff7a2f', '#f4f0ea'],
            ['#f4f0ea', '#3a6ad8', '#ff4b5c', '#ffd23f', '#1b1b3a', '#7fd47a'],
            ['#ffd23f', '#1b1b3a', '#ff5fa8', '#9146ff', '#2fd0c4', '#f4f0ea']]
    for k, (x0, x1, h) in enumerate(((-9.0, -3.2, 4.2), (-3.2, 2.6, 3.6), (2.6, 9.0, 4.6))):
        w = x1 - x0
        box(f'Warehouse {k}', (w, 0.4, h), ((x0 + x1) / 2, FY + 0.2, 0), mat_plain(f'wh{k}', '#d9d2c6', rough=0.9))
        panel(f'Mural {k}', (w - 0.06, h - 0.06), ((x0 + x1) / 2, FY - 0.01, 0.0), mural(f'wyn-mural{k}', int(w * 220), int(h * 220), 7 + k, PALS[k]), glow=0.0, rough=0.85)
        box(f'Parapet {k}', (w, 0.45, 0.12), ((x0 + x1) / 2, FY + 0.2, h), mat_plain('parapet', '#efe9de'))
    box('Gallery door', (1.1, 0.06, 2.2), (0.9, FY - 0.04, 0), mat_plain('gallery-glass', '#6f8fa8', rough=0.08, coat=1.0, metal=0.3))
    box('Gallery inside', (1.0, 0.05, 2.1), (0.9, FY + 0.05, 0.05), lit('gallery-in', '#fff6e6', 1.2))
    box('Gallery door frame', (1.2, 0.05, 2.3), (0.9, FY - 0.01, 0), mat_plain('door-frame', '#151518', metal=0.5))
    painted_text('Gallery sign', 'GALLERY  ·  OPEN', (0.9, FY - 0.06, 2.45), 0.12, '#151518', 'caps')
    for k, (x, h, ln) in enumerate(((-6.5, 7.0, 0.5), (-1.0, 8.0, -0.4), (5.5, 7.5, 0.6))):
        palm(f'Wyn palm {k}', x, FY + 3.5, h=h, lean=(ln, 0), seed=20 + k, dark=False)
    # the food truck on the right corner
    tr = mat_plain('truck', '#2fd0c4', rough=0.35, coat=0.6)
    box('Food truck body', (4.2, 2.0, 2.3), (6.6, FY - 2.3, 0.4), tr, bev=0.08)
    box('Food truck window', (1.8, 0.04, 0.9), (6.2, FY - 3.31, 1.4), lit('truck-win', '#ffe6b0', 2.5))
    box('Food truck awning', (2.2, 0.6, 0.05), (6.2, FY - 3.55, 2.35), mat_plain('awning', '#ff5fa8'), rot=(-12, 0, 0))
    painted_text('Truck name', 'AREPAS', (6.2, FY - 3.32, 2.0), 0.22, '#1b1b3a', 'caps')
    for sx in (-1.4, 1.4):
        cyl(f'Truck wheel {sx}', 0.4, 0.25, (6.6 + sx, FY - 3.3, 0.4), mat_plain('tyre', '#121216'), rot=(90, 0, 0))
    # ---- props: a paint ladder with cans (left), a bench and scooter (right)
    lad = mat_plain('ladder', '#e8e2d6', metal=0.5, rough=0.4)
    L = [rod('Ladder L', (-3.9, 7.3, 0), (-3.6, 7.9, 2.6), 0.025, lad), rod('Ladder R', (-3.3, 7.3, 0), (-3.0, 7.9, 2.6), 0.025, lad)]
    for k in range(7):
        z = 0.3 + k * 0.33
        t = z / 2.6
        L.append(rod(f'Rung {k}', (-3.9 + 0.3 * t, 7.3 + 0.6 * t, z), (-3.3 + 0.3 * t, 7.3 + 0.6 * t, z), 0.018, lad))
    for k, c in enumerate(('#ff5fa8', '#ffd23f', '#2fd0c4', '#3a6ad8')):
        L.append(cyl(f'Spray can {k}', 0.04, 0.2, (-2.7 + k * 0.12, 7.2, 0), mat_plain(f'can{k}', c, rough=0.3, metal=0.4)))
    room.prop('Paint ladder', L)
    B = [box('Bench', (1.6, 0.45, 0.08), (3.4, 7.2, 0.42), mat_plain('bench', '#c97a3a', rough=0.6))]
    for sx in (-0.7, 0.7):
        B.append(box(f'Bench leg {sx}', (0.08, 0.4, 0.42), (3.4 + sx, 7.2, 0), mat_plain('bench-leg', '#222', metal=0.6)))
    B += scooter('Wyn scooter', 1.9, 7.4, '#ff7a8a')
    room.prop('Bench', B)
    return room, 'day'


def build_calleocho():
    """Calle Ocho at golden hour: Domino Park's arcade, a ventanita selling cafecito, the cigar shop and the mural of
    the old men playing, with the rooster on the corner."""
    streetkit.light_scene('golden', samples=48)
    FY = 8.6
    room = make_room('gl-calleocho', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_tiles('c8-sidewalk', '#d8c7b0', '#cbb9a0', '#a8977f', size=0.6, rough=0.7, bump=0.15))
    room.floor_catcher(floor)
    stucco = mat_stucco('c8-stucco', '#f6d28a', '#eac27a')
    box('Shop row', (10, 0.4, 3.6), (-5.0, FY + 0.2, 0), stucco)
    box('Shop row cornice', (10.2, 0.55, 0.18), (-5.0, FY + 0.15, 3.3), mat_plain('cornice', '#fff4e2'))
    # the ventanita: a walk-up window with a red awning
    box('Ventanita hole', (1.8, 0.42, 1.0), (-1.4, FY + 0.2, 1.0), mat_plain('vent-dark', '#3a2416', rough=0.8))
    for k in range(3):
        box(f'Vent shelf {k}', (1.6, 0.2, 0.03), (-1.4, FY + 0.35, 1.25 + k * 0.25), mat_plain('shelf', '#c89a6a'))
        for j in range(8):
            cyl(f'Vent cup {k}{j}', 0.035, 0.08, (-2.05 + j * 0.18, FY + 0.32, 1.28 + k * 0.25), mat_plain('cup', '#f4f0ea', rough=0.4))
    point_light('Vent bulb', (-1.4, FY + 0.1, 1.85), 40, hexrgb('#ffd9a0'), 0.2)
    box('Ventanita counter', (2.0, 0.4, 0.06), (-1.4, FY - 0.15, 1.0), mat_plain('counter', '#8a4a2a', rough=0.4, coat=0.4))
    box('Ventanita awning', (2.4, 0.9, 0.05), (-1.4, FY - 0.4, 2.3), mat_plain('awning-red', '#c8102e', rough=0.7), rot=(-15, 0, 0))
    channel_letters('Cafe sign', 'CAFECITO', (-1.4, FY - 0.05, 2.75), 0.36, '#7a2a12', font='caps', glow=0.4)
    painted_text('Price board', 'COLADA  $1.50  ·  PASTELITOS', (-1.4, FY - 0.03, 2.0), 0.08, '#3a1a0e', 'caps')
    # cigar shop to the left
    box('Cigar window', (2.2, 0.06, 1.5), (-4.4, FY - 0.02, 0.6), mat_glass('cigar-glass', '#3a2a20', 0.1))
    box('Cigar shelves glow', (2.0, 0.2, 1.3), (-4.4, FY + 0.2, 0.7), lit('cigar-in', '#d88a4a', 1.0))
    channel_letters('Cigar sign', 'TABAQUERÍA', (-4.4, FY - 0.05, 2.45), 0.3, '#1b3a2a', font='caps', glow=0.2)
    # Domino Park arcade on the right: white columns, a tiled roof, tables in the shade
    for k in range(5):
        cyl(f'Arcade column {k}', 0.14, 2.7, (1.0 + k * 1.3, FY - 0.6, 0), mat_plain('column', '#fbf6ee', rough=0.6))
    box('Arcade beam', (6.0, 0.4, 0.3), (3.6, FY - 0.6, 2.7), mat_plain('beam', '#fbf6ee'))
    box('Arcade roof', (6.4, 1.8, 0.12), (3.6, FY + 0.1, 3.0), mat_plain('roof-tile', '#b5502a', rough=0.8), rot=(8, 0, 0))
    box('Arcade back wall', (6.4, 0.3, 3.0), (3.6, FY + 1.0, 0), mat_stucco('arcade-wall', '#fbf0de'))
    channel_letters('Domino sign', 'DOMINO PARK', (3.6, FY - 0.82, 2.78), 0.22, '#1b3a5a', font='caps', glow=0.2)
    for k in range(2):
        x = 2.3 + k * 2.6
        box(f'Domino table {k}', (0.9, 0.9, 0.05), (x, FY + 0.2, 0.72), mat_plain('table', '#f4f0ea', rough=0.5))
        cyl(f'Domino leg {k}', 0.06, 0.72, (x, FY + 0.2, 0), mat_plain('leg', '#2a2a30', metal=0.6))
        for j in range(4):
            a = j * math.pi / 2
            cyl(f'Domino stool {k}{j}', 0.18, 0.45, (x + 0.75 * math.cos(a), FY + 0.2 + 0.75 * math.sin(a), 0), mat_plain('stool', '#2fa8a0', rough=0.5))
    for k, (x, h) in enumerate(((-8.0, 7.0), (1.4, 8.2), (8.5, 7.5))):
        palm(f'C8 palm {k}', x, FY + 4, h=h, lean=(0.4 * (-1) ** k, 0), seed=40 + k, dark=False)
    # street life: a tiled base band, the domino mural, string lights, plants, a bistro table and the regulars
    box('Tile band', (10, 0.03, 0.9), (-5.0, FY - 0.01, 0), mat_tiles('c8-band', '#2a6fb0', '#f4f0ea', '#d8cfc0', size=0.15, rough=0.3, coat=0.4))
    panel('Domino mural', (2.2, 1.6), (-7.2, FY - 0.02, 1.05), mural('c8-mural', 660, 480, 31, ['#2a6fb0', '#ffd23f', '#c8102e', '#f4f0ea', '#2f8f6f', '#f6d28a']), glow=0.0, rough=0.85)
    box('Awning stripes', (2.4, 0.9, 0.051), (-1.4, FY - 0.4, 2.3), mat_tiles('c8-stripe', '#f4f0ea', '#c8102e', '#c8102e', size=0.2, rough=0.7, vertical=True), rot=(-15, 0, 0))
    bulbs = lit('bulb', '#ffd59a', 14)
    for k in range(22):
        x = -6.8 + k * 0.62
        sphere(f'String bulb {k}', 0.04, (x, FY - 1.2, 3.05 - 0.18 * math.sin(math.pi * (k % 6) / 5)), bulbs)
    rod('String wire', (-6.8, FY - 1.2, 3.05), (6.2, FY - 1.2, 3.05), 0.004, mat_plain('wire', '#222'))
    point_light('String glow L', (-3.5, FY - 1.4, 2.8), 60, hexrgb('#ffd59a'), 0.5)
    point_light('String glow R', (3.0, FY - 1.4, 2.8), 60, hexrgb('#ffd59a'), 0.5)
    for k, x in enumerate((-6.2, -2.8, 0.2)):
        objs = plant(f'C8 plant {k}', x, FY - 0.35, 0.9, pot='#c86a4a')
    box('Bistro table', (0.6, 0.6, 0.04), (-0.2, FY - 1.0, 0.74), mat_plain('bistro', '#f4f0ea', metal=0.3))
    cyl('Bistro leg', 0.04, 0.74, (-0.2, FY - 1.0, 0), mat_plain('leg', '#2a2a30', metal=0.6))
    cyl('Cafecito cups', 0.05, 0.06, (-0.1, FY - 1.0, 0.78), mat_plain('cup', '#f4f0ea'))
    # the regulars: Miami's own people (cut-outs from the character rig), at the window and around the domino tables
    cutout('cafecito-lady', -1.75, FY - 0.45, h=1.64)
    cutout('keith-lee', -0.9, FY - 0.5, h=1.82, pose='hips', flip=True)
    cutout('shop-owner', -4.9, FY - 0.35, h=1.74)
    cutout('raf-montes', 2.9, FY - 0.1, h=1.76, pose='hips')
    cutout('coach-ozzy', 4.4, FY - 0.15, h=1.74, flip=True)
    # ---- props: the rooster statue (left) and a fruit stand (right)
    rm = mat_plain('rooster', '#e8b23a', rough=0.35, coat=0.5)
    R = [box('Rooster plinth', (0.7, 0.7, 0.5), (-3.6, 7.2, 0), mat_plain('plinth', '#f4f0ea')),
         sphere('Rooster body', 0.32, (-3.6, 7.2, 0.95), rm, scale=(1.2, 0.8, 0.9)),
         sphere('Rooster head', 0.15, (-3.3, 7.2, 1.35), mat_plain('rooster-head', '#c8102e', rough=0.4)),
         box('Rooster tail', (0.12, 0.3, 0.5), (-3.95, 7.2, 1.05), mat_plain('rooster-tail', '#2f8f6f', rough=0.4), rot=(0, -25, 0)),
         cyl('Rooster legs', 0.05, 0.25, (-3.6, 7.2, 0.5), mat_plain('rooster-leg', '#e8b23a'))]
    room.prop('Rooster statue', R)
    F = [box('Fruit stand', (1.6, 0.7, 0.85), (3.3, 7.1, 0), mat_wood('stand-wood', '#b07a45', '#6b4220'), bev=0.02),
         box('Fruit awning', (1.8, 0.9, 0.04), (3.3, 7.1, 1.9), mat_plain('stripe', '#2fa8a0'), rot=(-10, 0, 0))]
    for sx in (-0.75, 0.75):
        F.append(rod(f'Stand pole {sx}', (3.3 + sx, 6.8, 0.85), (3.3 + sx, 6.8, 1.85), 0.02, mat_plain('pole', '#ddd')))
    rnd = random.Random(8)
    for k in range(26):
        F.append(sphere(f'Fruit {k}', 0.07, (3.3 + rnd.uniform(-0.7, 0.7), 7.0 + rnd.uniform(-0.25, 0.25), 0.9 + rnd.uniform(0, 0.08)), mat_plain(f'fruit{k % 4}', ['#ff7a2f', '#ffd23f', '#7fbf3f', '#c8102e'][k % 4], rough=0.4)))
    room.prop('Fruit stand', F)
    return room, 'golden'


def build_bodyshop():
    """Hialeah Customs on a hot afternoon: two bays under a white canopy, a car on the lift getting wrapped, tyre racks
    and wrap rolls, and a lowered coupe out front."""
    streetkit.light_scene('day', samples=48)
    FY = 8.6
    room = make_room('gl-bodyshop', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_textured('lot', '#9e9a94', '#8a8680', 1.5, 0.7, bump=0.08, coat=0.15))
    room.floor_catcher(floor)
    wall = mat_plain('shop-wall', '#f4f2ee', rough=0.8)
    TOP = 2.75
    for x0, x1 in ((-9, -5.4), (-1.0, -0.4), (4.0, 9)):
        box(f'Pier {x0}', (x1 - x0, 0.4, TOP), ((x0 + x1) / 2, FY + 0.2, 0), wall)
    box('Fascia', (18.2, 0.6, 0.8), (0, FY - 0.1, TOP), mat_plain('fascia', '#111114', rough=0.4))
    channel_letters('Shop sign', 'HIALEAH CUSTOMS', (-0.8, FY - 0.42, TOP + 0.38), 0.4, '#ff4b2b', font='deco', glow=1.5)
    painted_text('Shop sub', 'WRAPS · TINT · WHEELS · AUDIO', (5.0, FY - 0.42, 1.9), 0.13, '#111114', 'caps')
    inside = mat_plain('bay-inside', '#3a3c42', rough=0.8)
    for k, (cx, w) in enumerate(((-3.2, 4.4), (1.8, 4.4))):
        box(f'Bay {k} back', (w, 0.2, TOP), (cx, FY + 5, 0), inside)
        box(f'Bay {k} ceiling', (w, 5, 0.1), (cx, FY + 2.5, TOP), inside)
        plane(f'Bay {k} floor', (w, 5), (cx, FY + 2.5, 0.003), mat_plain('epoxy', '#5a5e66', rough=0.25, coat=0.6))
        area_light(f'Bay {k} light', (cx, FY + 2.4, TOP - 0.1), (w - 0.4, 3), 600, hexrgb('#f4f8ff'))
    for sx in (-3.2, 1.8):
        box(f'Bay divider {sx}', (0.2, 5, TOP), (sx + 2.3 if sx < 0 else sx + 2.3, FY + 2.5, 0), inside)
    # car on the lift, half wrapped in purple
    car('Lift car', -3.2, FY + 2.8, color='#9146ff', facing=1)
    for sx in (-1.7, 1.7):
        box(f'Lift post {sx}', (0.2, 0.2, 2.6), (-3.2 + sx, FY + 1.6, 0), mat_plain('lift', '#d62828', metal=0.4, rough=0.5))
    car('Bay 2 car', 1.8, FY + 2.9, color='#f4f2ee', facing=-1)
    for k in range(4):
        cyl(f'Wrap roll {k}', 0.12, 1.5, (4.6 + k * 0.32, FY - 0.25, 0), mat_plain(f'wrap{k}', ['#9146ff', '#ff4b2b', '#2fd0c4', '#111114'][k], rough=0.3, coat=0.6))
    for k, (x, h) in enumerate(((-7.5, 7.2), (7.0, 8.0))):
        palm(f'Shop palm {k}', x, FY + 6, h=h, lean=(0.5, 0), seed=60 + k, dark=False)
    # shop life: a red stripe, posters and wall tyres, a lit OPEN sign, the mechanics, drums and a pressure washer
    for x0, x1 in ((-9, -5.4), (-1.0, -0.4), (4.0, 9)):
        box(f'Shop stripe {x0}', (x1 - x0, 0.42, 0.18), ((x0 + x1) / 2, FY + 0.2, 0.9), mat_plain('stripe-red', '#ff4b2b', rough=0.5))
    for k, (x, c) in enumerate(((-4.6, '#9146ff'), (-3.7, '#2fd0c4'), (0.9, '#ffd23f'))):
        box(f'Poster {k}', (0.7, 0.02, 1.0), (x, FY + 4.88, 1.3), mat_plain(f'poster{k}', c, rough=0.7))
        painted_text(f'Poster {k} text', ['WRAPS', 'TINT', 'RIMS'][k], (x, FY + 4.86, 1.65), 0.12, '#111114', 'caps')
    for k in range(3):
        cyl(f'Wall tyre {k}', 0.32, 0.22, (2.2 + k * 0.75, FY + 4.85, 1.7), mat_plain('tyre', '#121216', rough=0.75), rot=(90, 0, 0))
        cyl(f'Wall rim {k}', 0.18, 0.23, (2.2 + k * 0.75, FY + 4.85, 1.7), mat_plain('rim', '#d8d8de', metal=1, rough=0.2), rot=(90, 0, 0))
    neon_text('Open neon', 'OPEN', (-0.7, FY - 0.08, 2.0), 0.16, '#ff4b2b', 'caps', light=30, strength=24)
    box('Tool chest', (0.9, 0.5, 1.0), (-0.6, FY + 4.5, 0), mat_plain('chest', '#c8102e', rough=0.35, coat=0.6), bev=0.015)
    cutout('dash-delgado', -4.6, FY + 2.0, h=1.75, pose='hips')
    cutout('shop-owner', 3.2, FY + 2.2, h=1.72, flip=True)
    cutout('cleetus-mcfarland', 4.3, FY + 1.0, h=1.8)
    for k, (x, c) in enumerate(((-1.25, '#2f6fa8'), (-0.65, '#2f8f6f'))):
        drum(f'Drum {k}', x, FY - 0.4, c)
    box('Washer', (0.5, 0.4, 0.6), (4.5, FY - 0.6, 0), mat_plain('washer', '#ffd23f', rough=0.4), bev=0.03)
    rod('Washer hose', (4.3, FY - 0.6, 0.3), (3.4, FY - 1.2, 0.01), 0.015, mat_plain('hose', '#111'))
    plane('Wet patch', (2.5, 1.4), (3.2, FY - 1.6, 0.003), mat_wet('wet', '#7a7672', '#6a6662', scale=1.0, puddles=0.8))
    # ---- props: a lowered coupe out front (left), the tyre rack (right)
    room.prop('Coupe', car('Coupe', -4.6, 7.4, color='#111114', facing=1))
    T = [box('Tyre rack', (1.4, 0.6, 0.06), (3.6, 7.2, 1.2), mat_plain('rack', '#2a2a30', metal=0.6))]
    for sx in (-0.65, 0.65):
        T.append(box(f'Rack upright {sx}', (0.06, 0.6, 1.9), (3.6 + sx, 7.2, 0), mat_plain('rack', '#2a2a30', metal=0.6)))
    T += tyre_stack('Tyres low', 3.3, 7.2, 3) + tyre_stack('Tyres high', 3.9, 7.2, 2)
    room.prop('Tyre rack', T)
    return room, 'day'


def build_sandwich():
    """La Sandwicherie on 14th Street at 2 AM: the bright sandwich bar open to the sidewalk, stools at the counter,
    the menu board, a scooter at the kerb and South Beach's Deco glow up the street."""
    streetkit.light_scene('night', samples=48)
    roomkit.world_color(hexrgb('#1a1430'), 0.35)
    FY = 8.6
    room = make_room('gl-sandwich', seam_for(FY))
    floor = plane('Floor', (40, 30), (0, 12, 0), mat_wet('sb-sidewalk', '#7a7484', '#6a6476', scale=0.8, puddles=0.2))
    room.floor_catcher(floor)
    stucco = mat_stucco('sb-stucco', '#f8efe4', '#ece2d6')
    box('Building L', (5.0, 0.4, 4.0), (-6.5, FY + 0.2, 0), mat_stucco('deco-pink', '#f4b8cc', '#e8a8bc'))
    box('Building R', (4.0, 0.4, 4.0), (6.0, FY + 0.2, 0), mat_stucco('deco-mint', '#b8ecd8', '#a8dcc8'))
    box('Sandwich bar back', (8.0, 0.3, 3.2), (0, FY + 1.9, 0), stucco)
    box('Sandwich bar roof', (8.0, 2.2, 0.15), (0, FY + 0.8, 3.0), stucco)
    box('Sandwich bar header', (8.0, 0.35, 0.9), (0, FY - 0.2, 2.6), mat_plain('header', '#1b1b1f', rough=0.5))
    channel_letters('Sandwich sign', 'La Sandwicherie', (0, FY - 0.4, 2.85), 0.42, '#ffd23f', font='tube-script', glow=10)
    point_light('Sign glow', (0, FY - 1.0, 2.9), 120, hexrgb('#ffd23f'), 0.6)
    # the bar inside: counter, menu, fridge
    box('Counter', (6.0, 0.6, 1.05), (0, FY + 0.6, 0), mat_plain('counter-front', '#2fa8a0', rough=0.4, coat=0.5))
    box('Counter top', (6.2, 0.75, 0.05), (0, FY + 0.55, 1.05), mat_plain('counter-top', '#f4f0ea', rough=0.3, coat=0.6))
    box('Sneeze glass', (5.0, 0.03, 0.4), (0, FY + 0.6, 1.1), mat_glass('sneeze', '#e6f2f6', 0.05))
    for k in range(10):
        box(f'Topping tray {k}', (0.4, 0.25, 0.06), (-2.25 + k * 0.5, FY + 0.7, 1.08), mat_plain(f'top{k}', ['#c8102e', '#7fbf3f', '#ffd23f', '#f4f0ea', '#ff7a2f'][k % 5], rough=0.6))
    def menu(im, d):
        d.rectangle((0, 0, 1400, 500), fill='#1b1b1f')
        f, f2 = font(56), font(38)
        d.text((40, 30), 'SANDWICHES', font=f, fill='#ffd23f')
        for i, (n, p) in enumerate((('Le Parisien', '9'), ('Tuna', '10'), ('Turkey', '10'), ('Vegetarian', '9'), ('Prosciutto', '12'))):
            d.text((40, 120 + i * 70), n, font=f2, fill='#f4f0ea'); d.text((560, 120 + i * 70), '$' + p, font=f2, fill='#ffd23f')
        d.text((760, 30), 'SMOOTHIES', font=f, fill='#2fd0c4')
        for i, n in enumerate(('Mango', 'Strawberry', 'Papaya', 'Banana')):
            d.text((760, 120 + i * 70), n, font=f2, fill='#f4f0ea')
    panel('Menu board', (3.6, 1.3), (0, FY + 1.72, 1.45), tex('sb-menu', 1400, 500, menu), glow=1.4, rough=1.0)
    box('Fridge', (0.9, 0.6, 2.0), (3.4, FY + 1.4, 0), mat_plain('fridge', '#d8dce4', metal=0.5, rough=0.3))
    box('Fridge glow', (0.75, 0.05, 1.7), (3.4, FY + 1.08, 0.15), lit('fridge-in', '#e6f6ff', 2.5))
    area_light('Bar tubes', (0, FY + 0.8, 2.9), (6, 1.5), 900, hexrgb('#f6faff'))
    for k in range(4):
        box(f'Tube {k}', (1.2, 0.08, 0.04), (-2.4 + k * 1.6, FY + 0.8, 2.94), lit('tube', '#f6faff', 12))
    neon_text('Open neon', 'OPEN 24/7', (-6.5, FY - 0.08, 2.4), 0.26, '#ff4fa0', 'caps', light=40, strength=24)
    neon_text('Deco neon', 'HOTEL', (6.0, FY - 0.08, 3.1), 0.3, '#2fd0c4', 'caps', light=40, strength=22)
    streetkit.street_glow(-2.0, 2.0, 400)
    # ---- props: stools at the street counter (left), a scooter at the kerb (right)
    st = []
    for k in range(4):
        x = -3.8 + k * 0.6
        st.append(cyl(f'Stool seat {k}', 0.17, 0.06, (x, 7.4, 0.72), mat_plain('stool-top', '#c8102e', rough=0.4, coat=0.5)))
        st.append(cyl(f'Stool post {k}', 0.03, 0.72, (x, 7.4, 0), mat_plain('chrome', '#d8d8de', metal=1, rough=0.2)))
    st.append(box('Street counter', (2.6, 0.35, 0.05), (-2.9, 7.7, 1.05), mat_plain('counter-top', '#f4f0ea', rough=0.3, coat=0.6)))
    st.append(box('Street counter leg', (2.6, 0.05, 1.05), (-2.9, 7.85, 0), mat_plain('counter-front', '#2fa8a0', rough=0.4)))
    room.prop('Counter stools', st)
    room.prop('Scooter', scooter('Kerb scooter', 3.4, 7.2, '#ffd23f'))
    return room, 'night'

SCENES = {'setup': build_setup, 'studio': build_studio, 'convention': build_convention, 'ring': build_ring,
          'awards': build_awards, 'pitch': build_pitch, 'wynwood': build_wynwood, 'calleocho': build_calleocho,
          'bodyshop': build_bodyshop, 'sandwich': build_sandwich}


def grade(room_id, mode):
    """streetkit's humid Miami grade, reading this script's layer list."""
    import shutil
    src = os.path.join(OUT, room_id + '.json')
    dst_dir = os.path.join(roomkit.ROOT, 'outputs', 'blender-vice')
    os.makedirs(dst_dir, exist_ok=True)
    shutil.copy(src, os.path.join(dst_dir, room_id + '.json'))
    streetkit.grade_layers(room_id, mode)


if __name__ == '__main__':
    which = [a for a in ARGS if not a.startswith('--')] or list(SCENES)
    for name in which:
        PEOPLE.clear()
        r, mode = SCENES[name]()
        if roomkit.QUICK:
            bpy.context.scene.cycles.samples = 12
        if '--check' in ARGS:
            bpy.context.scene.render.filepath = os.path.join(OUT, r.id + '-check.png')
            bpy.ops.render.render(write_still=True)
            continue
        r.render()
        r.export(bloom=0.3 if mode == 'night' else 0.15, post=people_post(mode) if PEOPLE else None)
        grade(r.id, mode)
