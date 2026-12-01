# Going Live's Apps-tab icons, rendered in Blender as glossy jelly images (not flat vector icons).
# Each icon is a rounded candy tile with a puffy enamel symbol on top, lit by a big top-left softbox so it gets
# the thick white gleam, chrome-ish rim and saturated colour of Popstar's original glossy art.
#   python scripts/blender-app-icons/icons.py [out_dir] [name ...]     (needs the `bpy` module, Blender 4.2+)
import bpy, math, sys, os
from mathutils import Vector

OUT=sys.argv[1] if len(sys.argv)>1 else 'assets/apps/going-live'
ONLY=set(sys.argv[2:])
SIZE=int(os.environ.get('ICON_SIZE','360'))

def hexrgb(h,a=1.0):
    h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(((x+0.055)/1.055)**2.4 if x>0.04045 else x/12.92 for x in c)+(a,)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc=bpy.context.scene
    sc.render.engine='CYCLES';sc.cycles.device='CPU';sc.cycles.samples=int(os.environ.get('ICON_SAMPLES','96'))
    sc.cycles.use_denoising=True
    sc.render.resolution_x=sc.render.resolution_y=SIZE;sc.render.film_transparent=False
    sc.view_settings.view_transform='AgX';sc.view_settings.look='AgX - Punchy'
    w=bpy.data.worlds.new('w');sc.world=w;w.use_nodes=True
    w.node_tree.nodes['Background'].inputs[0].default_value=hexrgb('#1a1a22');w.node_tree.nodes['Background'].inputs[1].default_value=0.6
    cam=bpy.data.cameras.new('cam');cam.type='ORTHO';cam.ortho_scale=1.88
    co=bpy.data.objects.new('cam',cam);sc.collection.objects.link(co);sc.camera=co;co.location=(0,0,10)
    def area(name,loc,size,power,color='#ffffff',rot=None):
        l=bpy.data.lights.new(name,'AREA');l.size=size;l.energy=power;l.color=hexrgb(color)[:3]
        o=bpy.data.objects.new(name,l);sc.collection.objects.link(o);o.location=loc
        d=Vector((0,0,0))-Vector(loc);o.rotation_euler=d.to_track_quat('-Z','Y').to_euler()
        return o
    area('key',(-3.2,3.6,5.5),3.2,900)          # the big top-left softbox: the white gleam
    area('fill',(2.5,-1.5,6),5,180,'#dfe6ff')   # soft front fill
    area('rim',(3.5,-3.5,1.2),2.5,500,'#ffd9f2') # warm rim along the lower right edges

def mat(name,color,rough=0.12,coat=1.0,sss=0.0,metal=0.0,emit=None,ramp=None):
    m=bpy.data.materials.new(name);m.use_nodes=True;nt=m.node_tree;b=nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value=rough;b.inputs['Metallic'].default_value=metal
    b.inputs['Coat Weight'].default_value=coat;b.inputs['Coat Roughness'].default_value=0.02
    b.inputs['Specular IOR Level'].default_value=0.6
    if sss:
        b.inputs['Subsurface Weight'].default_value=sss;b.inputs['Subsurface Radius'].default_value=(0.4,0.25,0.2);b.inputs['Subsurface Scale'].default_value=0.15
    if ramp:
        # a diagonal gradient across the tile, top-left to bottom-right, in object space
        tc=nt.nodes.new('ShaderNodeTexCoord');mp=nt.nodes.new('ShaderNodeMapping')
        mp.inputs['Rotation'].default_value=(0,0,math.radians(ramp.get('angle',-45)))
        mp.inputs['Scale'].default_value=(0.5,0.5,0.5);mp.inputs['Location'].default_value=(0.5,0.5,0)
        g=nt.nodes.new('ShaderNodeTexGradient');cr=nt.nodes.new('ShaderNodeValToRGB')
        stops=ramp['stops'];el=cr.color_ramp.elements
        while len(el)<len(stops):el.new(0.5)
        for e,(pos,c) in zip(el,stops):e.position=pos;e.color=hexrgb(c)
        nt.links.new(tc.outputs['Object'],mp.inputs['Vector']);nt.links.new(mp.outputs['Vector'],g.inputs['Vector'])
        nt.links.new(g.outputs['Fac'],cr.inputs['Fac']);nt.links.new(cr.outputs['Color'],b.inputs['Base Color'])
        if sss:nt.links.new(cr.outputs['Color'],b.inputs['Subsurface Radius'])
    else:
        b.inputs['Base Color'].default_value=hexrgb(color)
    if emit:
        b.inputs['Emission Color'].default_value=hexrgb(emit[0]);b.inputs['Emission Strength'].default_value=emit[1]
    return m

def link(o):
    bpy.context.scene.collection.objects.link(o);return o

def smooth(o,levels=2):
    for p in o.data.polygons:p.use_smooth=True
    s=o.modifiers.new('sub','SUBSURF');s.levels=s.render_levels=levels
    return o

def tile(m,depth=0.5):
    bpy.ops.mesh.primitive_cube_add(size=2,location=(0,0,-depth/2))
    o=bpy.context.object;o.scale=(1,1,depth/2);bpy.ops.object.transform_apply(scale=True)
    bv=o.modifiers.new('bev','BEVEL');bv.width=0.34;bv.segments=12;bv.limit_method='NONE'
    for p in o.data.polygons:p.use_smooth=True
    o.data.materials.append(m);return o

def shape(points,m,depth=0.12,bevel=0.08,z=0.0,closed=True,cyclic=True,res=24,thick=None,handles='AUTO'):
    """A puffy 2D shape: a bezier outline extruded with a round bevel (thick=stroke width for open strokes)."""
    cu=bpy.data.curves.new('c','CURVE');cu.dimensions='2D' if thick is None else '3D';cu.resolution_u=res
    sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(points)-1)
    for bp,(x,y) in zip(sp.bezier_points,points):
        bp.co=(x,y,0);bp.handle_left_type=bp.handle_right_type=handles
    sp.use_cyclic_u=cyclic
    if thick is None:
        cu.fill_mode='BOTH';cu.extrude=depth;cu.bevel_depth=bevel;cu.bevel_resolution=10
    else:
        cu.bevel_depth=thick;cu.bevel_resolution=10;cu.use_fill_caps=True
    o=link(bpy.data.objects.new('s',cu));o.location.z=z+depth+bevel
    o.data.materials.append(m)
    return o

def circle_pts(cx,cy,r,n=8,rx=None):
    rx=rx or r
    return [(cx+rx*math.cos(2*math.pi*i/n),cy+r*math.sin(2*math.pi*i/n)) for i in range(n)]

def rrect_pts(cx,cy,w,h,r,n=3):
    pts=[]
    for (ox,oy,a0) in ((w/2-r,h/2-r,0),(-w/2+r,h/2-r,90),(-w/2+r,-h/2+r,180),(w/2-r,-h/2+r,270)):
        for i in range(n):
            a=math.radians(a0+90*i/(n-1));pts.append((cx+ox+r*math.cos(a),cy+oy+r*math.sin(a)))
    return pts

def sphere(loc,r,m,scale=(1,1,1)):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r,location=loc,segments=48,ring_count=24)
    o=bpy.context.object;o.scale=scale;bpy.ops.object.shade_smooth();o.data.materials.append(m);return o

def rbox(loc,size,m,bevel=0.08):
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);o=bpy.context.object;o.scale=size
    bpy.ops.object.transform_apply(scale=True)
    bv=o.modifiers.new('b','BEVEL');bv.width=bevel;bv.segments=10;bv.limit_method='NONE'
    for p in o.data.polygons:p.use_smooth=True
    o.data.materials.append(m);return o

def torus(loc,R,r,m,scale=(1,1,1),rot=(0,0,0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R,minor_radius=r,location=loc,major_segments=96,minor_segments=32,rotation=rot)
    o=bpy.context.object;o.scale=scale;bpy.ops.object.shade_smooth();o.data.materials.append(m);return o

def star_pts(cx,cy,R,r,n=5,rot=90):
    return [(cx+(R if i%2==0 else r)*math.cos(math.radians(rot+180*i/n)),cy+(R if i%2==0 else r)*math.sin(math.radians(rot+180*i/n))) for i in range(2*n)]

FONT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../../assets/fonts/going-live/DMSans-ExtraBold.ttf'))
def text(body,loc,size,m,depth=0.05,bevel=0.03):
    cu=bpy.data.curves.new('t','FONT');cu.body=body;cu.font=bpy.data.fonts.load(FONT,check_existing=True)
    cu.size=size;cu.align_x='CENTER';cu.align_y='CENTER';cu.extrude=depth;cu.bevel_depth=bevel;cu.bevel_resolution=6
    o=link(bpy.data.objects.new('t',cu));o.location=loc;o.data.materials.append(m);return o

PEARL=lambda:mat('pearl','#fbf8ff',rough=0.18,sss=0.25)
GOLD=lambda:mat('gold','#ffc93a',rough=0.16,metal=0.85)

# ---------------- the icons ----------------
def rankings():
    tile(mat('t','',sss=0.1,ramp={'stops':[(0,'#3b3d46'),(0.5,'#1d1e24'),(1,'#0d0d10')]}))
    ink=mat('ink','#101113',rough=0.2,coat=0.6)
    for x,h,c,n in ((-0.5,0.6,'#c9ccd6','2'),(0.5,0.45,'#8f929c','3'),(0,0.9,'#3ddc97','1')):
        rbox((x,-0.7+h/2,0.18),(0.46,h,0.3),mat('b',c,rough=0.1,sss=0.35,metal=0.0),bevel=0.12)
        text(n,(x,-0.7+h-0.2,0.36),0.3,ink,depth=0.02,bevel=0.01)
    up=[(0,0.7),(0.17,0.5),(0.07,0.5),(0.07,0.32),(-0.07,0.32),(-0.07,0.5),(-0.17,0.5)]
    shape(up,PEARL(),depth=0.04,bevel=0.05,z=0.1,handles='VECTOR')
def browser():
    tile(mat('t','',sss=0.1,ramp={'stops':[(0,'#7fe3ff'),(0.5,'#2aa7ff'),(1,'#1556e0')]}))
    torus((0,0,0.12),0.62,0.09,PEARL())
    shape([(0.4,0.4),(-0.1,0.1),(0.1,-0.1)],mat('r','#ff3b3b',sss=0.2),depth=0.03,bevel=0.04,z=0.08,handles='VECTOR')
    shape([(-0.4,-0.4),(0.1,-0.1),(-0.1,0.1)],PEARL(),depth=0.03,bevel=0.04,z=0.08,handles='VECTOR')
    sphere((0,0,0.26),0.07,mat('c','#d9dce6',rough=0.08,metal=0.9))
def instagram():
    tile(mat('t','',sss=0.1,ramp={'angle':-60,'stops':[(0,'#7b3cff'),(0.35,'#e1306c'),(0.7,'#ff6a3d'),(1,'#ffd25a')]}))
    p=PEARL()
    shape(rrect_pts(0,0,1.18,1.18,0.34,5),p,thick=0.085,cyclic=True,z=0.05)
    torus((0,0,0.14),0.27,0.08,p)
    sphere((0.33,0.33,0.15),0.08,p)
def mail():
    tile(mat('t','',sss=0.1,ramp={'stops':[(0,'#ff8a7a'),(0.5,'#ff4b3a'),(1,'#c4261a')]}))
    rbox((0,-0.04,0.12),(1.24,0.86,0.22),PEARL(),bevel=0.12)
    shape([(-0.56,0.34),(0,-0.08),(0.56,0.34)],mat('f','#ff4b3a',sss=0.2),thick=0.06,cyclic=False,z=0.2,handles='VECTOR')
def messages():
    tile(mat('t','',sss=0.1,ramp={'stops':[(0,'#8af07a'),(0.5,'#34c759'),(1,'#16903a')]}))
    p=PEARL()
    sphere((0,0.08,0.12),0.62,p,scale=(1,0.78,0.32))
    shape([(-0.36,-0.2),(-0.58,-0.56),(-0.08,-0.34)],p,depth=0.04,bevel=0.07,z=0.0,handles='VECTOR')
def shopping():
    # Bayfront: a pearl tote on graphite with a green jelly B, the store's mark
    tile(mat('t','',sss=0.1,ramp={'stops':[(0,'#3b3d46'),(0.5,'#1d1e24'),(1,'#0d0d10')]}))
    p=PEARL()
    shape([(-0.42,0.12),(0.42,0.12),(0.5,-0.66),(-0.5,-0.66)],p,depth=0.12,bevel=0.09,z=0.0,handles='VECTOR')
    for dx in (-0.06,0.06):shape([(-0.2+dx,0.08),(-0.18+dx,0.38),(dx,0.5),(0.18+dx,0.38),(0.2+dx,0.08)],p,thick=0.035,cyclic=False,z=0.0)
    text('B',(0,-0.28,0.5),0.62,mat('g','#3ddc97',rough=0.1,sss=0.35),depth=0.04,bevel=0.03)
def tiktok():
    tile(mat('t','',sss=0.05,ramp={'stops':[(0,'#2a2a32'),(0.5,'#141418'),(1,'#050506')]}))
    def note(dx,dy,m,z):
        a=shape([(0.1,0.58),(0.1,-0.3)],m,thick=0.09,cyclic=False,z=z,handles='VECTOR');a.location.x+=dx;a.location.y+=dy
        sphere((-0.12+dx,-0.32+dy,z+0.14),0.25,m,scale=(1.05,0.88,0.45))
        b=shape([(0.1,0.58),(0.24,0.44),(0.42,0.38)],m,thick=0.08,cyclic=False,z=z);b.location.x+=dx;b.location.y+=dy
    note(-0.05,0.04,mat('cy','#25f4ee',sss=0.3,emit=('#25f4ee',0.15)),0.0)
    note(0.05,-0.04,mat('pk','#fe2c55',sss=0.3,emit=('#fe2c55',0.15)),0.02)
    note(0,0,PEARL(),0.05)
def x_app():
    tile(mat('t','',sss=0.05,ramp={'stops':[(0,'#2a2a32'),(0.5,'#141418'),(1,'#050506')]}))
    p=PEARL()
    shape([(-0.46,0.52),(0.46,-0.52)],p,thick=0.1,cyclic=False,z=0.05,handles='VECTOR')
    shape([(0.46,0.52),(-0.46,-0.52)],p,thick=0.1,cyclic=False,z=0.0,handles='VECTOR')
def brands():
    tile(mat('t','',sss=0.15,ramp={'stops':[(0,'#fffaf0'),(0.55,'#f1e8d8'),(1,'#d9cbb2')]}))
    # a puffy merch tee with a red LIVE dot printed on the chest
    tee=[(-0.2,0.6),(-0.62,0.42),(-0.78,0.08),(-0.5,-0.02),(-0.44,0.16),(-0.44,-0.6),(0.44,-0.6),(0.44,0.16),(0.5,-0.02),(0.78,0.08),(0.62,0.42),(0.2,0.6),(0,0.46)]
    shape(tee,mat('tee','#1d1e24',rough=0.15,coat=1.0,sss=0.1),depth=0.06,bevel=0.1,z=0.0,handles='VECTOR').data.splines[0].resolution_u=4
    sphere((0,0.02,0.32),0.17,mat('dot','#ff4b3a',rough=0.08,sss=0.3,emit=('#ff4b3a',0.6)),scale=(1,1,0.45))

ICONS={'ledger':rankings,'browser':browser,'instagram':instagram,'mail':mail,'messages':messages,'shopping':shopping,'tiktok':tiktok,'x':x_app,'brands':brands}

os.makedirs(OUT,exist_ok=True)
for name,fn in ICONS.items():
    if ONLY and name not in ONLY:continue
    reset();fn()
    bpy.context.scene.render.filepath=os.path.abspath(os.path.join(OUT,f'{name}.png'))
    bpy.ops.render.render(write_still=True);print('rendered',name)
