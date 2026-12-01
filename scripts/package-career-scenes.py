"""Package existing image layers into editable OpenRaster scenes; no generated characters."""
from pathlib import Path
from zipfile import ZipFile,ZIP_STORED,ZIP_DEFLATED
from xml.etree.ElementTree import Element,SubElement,tostring
from io import BytesIO
import json
from PIL import Image,ImageOps
root=Path(__file__).resolve().parents[1]
for scene in json.loads((root/'assets/scene/career/layers.json').read_text()):
    layers=[]
    for a in scene['layers']:
        im=Image.open(a['source']).convert('RGBA').resize((a['width'],a['height']),Image.Resampling.LANCZOS)
        x=a['x']
        if scene['id']=='press-room' and a['name']=='Executive desk — right': im=ImageOps.mirror(im)
        if scene['id']=='press-room' and a['name']=='Visitor chair 1': x=580
        layers.append((a['name'],x,a['y'],im))
    composite=Image.new('RGBA',(1920,1080))
    for name,x,y,im in layers: composite.alpha_composite(im,(x,y))
    directory=root/'assets/scene/career'/scene['id']
    composite.save(directory/'preview.png')
    xml=Element('image',{'w':'1920','h':'1080','name':scene['id'],'version':'0.0.3'});stack=SubElement(xml,'stack')
    with ZipFile(directory/(scene['id']+'.ora'),'w') as z:
        z.writestr('mimetype','image/openraster',compress_type=ZIP_STORED)
        for i,(name,x,y,im) in enumerate(reversed(layers)):
            src=f'data/layer{i}.png';data=BytesIO();im.save(data,format='PNG');z.writestr(src,data.getvalue(),compress_type=ZIP_DEFLATED)
            SubElement(stack,'layer',{'name':name,'src':src,'x':str(x),'y':str(y),'opacity':'1.0','visibility':'visible','composite-op':'svg:src-over'})
        z.writestr('stack.xml',tostring(xml,encoding='UTF-8',xml_declaration=True))
        data=BytesIO();composite.save(data,format='PNG');z.writestr('mergedimage.png',data.getvalue())
        composite.thumbnail((256,256));data=BytesIO();composite.save(data,format='PNG');z.writestr('Thumbnails/thumbnail.png',data.getvalue())
    print(directory/(scene['id']+'.ora'))
