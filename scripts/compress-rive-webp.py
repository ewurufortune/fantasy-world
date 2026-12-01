# Repacks the PNGs embedded in a Rive export as high-quality WebP (quality 90): episodes.riv goes from ~55 MB to ~13 MB.
# RGB under transparent pixels is kept (exact) and alpha stays lossless, so filtered mesh edges draw the same; images
# with an ICC profile stay PNG. Images are FileAssetContents.bytes (property 212): key varuint, length varuint, bytes,
# and the .riv format has no offsets or checksums, so each image is swapped by rewriting its length and bytes.
# The native character view (src/native-character-document.ts) unpacks PNG and WebP images lazily.
# Run after every export from the Rive editor, after `npm run rive:moves`:
#   pip install pillow && python3 scripts/compress-rive-webp.py assets/character/episodes.riv assets/character/episodes.riv 90
import sys,io,os
from multiprocessing import Pool
from PIL import Image
src,dst,q=sys.argv[1],sys.argv[2],int(sys.argv[3])
SIG=b'\x89PNG\r\n\x1a\n'
def varuint(n):
    out=bytearray()
    while True:
        b=n&127;n>>=7
        if n: out.append(b|128)
        else: out.append(b);return bytes(out)
buf=open(src,'rb').read()
imgs=[];i=0
while True:
    i=buf.find(SIG,i)
    if i<0: break
    end=buf.find(b'IEND',i)+8;lv=varuint(end-i);key=varuint(212);ls=i-len(lv)
    assert buf[ls:i]==lv and buf[ls-len(key):ls]==key,('layout',i)
    imgs.append((ls,i,end));i=end
def enc(t):
    ls,s,e=t;png=buf[s:e]
    if b'iCCP' in png[:4096]: return None  # colour-managed: keep as PNG
    im=Image.open(io.BytesIO(png));im.load()
    im=im.convert('RGBA') if im.mode not in('RGB','RGBA') else im
    o=io.BytesIO();im.save(o,'WEBP',quality=q,method=6,exact=True,alpha_quality=100)
    w=o.getvalue()
    return w if len(w)<len(png) else None
with Pool() as p: res=p.map(enc,imgs,chunksize=8)
parts=[];last=0;n=0
for (ls,s,e),w in zip(imgs,res):
    if w is None: continue
    parts+= [buf[last:ls],varuint(len(w)),w];last=e;n+=1
parts.append(buf[last:]);out=b''.join(parts)
open(dst,'wb').write(out)
print(f'{n}/{len(imgs)} converted: {len(buf)/1048576:.1f} MB -> {len(out)/1048576:.1f} MB')
