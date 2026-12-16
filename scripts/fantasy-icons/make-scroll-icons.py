import colorsys,sys
from PIL import Image,ImageDraw,ImageFont
import os
SRC=os.path.join(os.path.dirname(__file__),'../../assets/apps/twitch.webp')  # usage: python3 make-scroll-icons.py assets/apps/fantasy-world
font=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoColorEmoji.ttf',109)
def emoji(ch,size):
    im=Image.new('RGBA',(160,160),(0,0,0,0));d=ImageDraw.Draw(im)
    d.text((10,10),ch,font=font,embedded_color=True)
    im=im.crop(im.getbbox());s=size/max(im.size);return im.resize((max(1,int(im.width*s)),max(1,int(im.height*s))),Image.LANCZOS)
def make(out,hue,sat,val,ch,carve=True,size=92,cut=70):
    global CUT;CUT=cut
    base=Image.open(SRC).convert('RGBA');px=base.load();W,H=base.size
    # erase crown: cream pixels in the emblem box take the banner colour from the box's left edge
    for y in range(95,205):
        for x in range(108,252): px[x,y]=px[x,230+(y-95)%40]
    # recolour the red cloth and the dark backdrop
    for y in range(H):
        for x in range(W):
            r,g,b,a=px[x,y];h,s,v=colorsys.rgb_to_hsv(r/255,g/255,b/255)
            if s>.6 and (h<.04 or h>.96):
                nr,ng,nb=colorsys.hsv_to_rgb(hue,min(1,s*sat),min(1,v*val));px[x,y]=(int(nr*255),int(ng*255),int(nb*255),a)
    e=emoji(ch,size);ep=e.load();cream=(244,226,186)
    m=Image.new('RGBA',e.size,(0,0,0,0));mp=m.load()
    for y in range(e.height):
        for x in range(e.width):
            r,g,b,a=ep[x,y]
            if a<40: continue
            lum=(r*.3+g*.59+b*.11)
            if carve and lum<CUT: continue
            mp[x,y]=cream+(a,)
    base.alpha_composite(m,(180-e.width//2,150-e.height//2))
    base.save(out,'WEBP',quality=88)
o=sys.argv[1]
make(o+'/letters.webp',.08,.9,.75,'✉️',cut=225,size=100)
make(o+'/ravens.webp',.72,.5,.45,'🪶',carve=False,size=104)
make(o+'/market.webp',.30,.8,.55,'⚖️',carve=False)
make(o+'/wares.webp',.1,1,.6,'🛡️',carve=False)
