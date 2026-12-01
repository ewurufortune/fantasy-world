import fs from 'node:fs';
import {createCanvas,loadImage,Path2D,DOMMatrix} from '@napi-rs/canvas';
import Rive from '@rive-app/canvas-advanced';
import {defaultAppearance,toRiveAppearance,playAction} from '../../src/character.mjs';
import {postureAction} from '../../src/seated-actions.mjs';
globalThis.Path2D=Path2D;globalThis.DOMMatrix=DOMMatrix;globalThis.document={createElement:()=>({getContext:()=>null})};globalThis.requestAnimationFrame=()=>0;
export async function characterFactory(rivePath = 'assets/character/episodes.riv'){
 const r=await Rive({wasmBinary:fs.readFileSync('node_modules/@rive-app/canvas-advanced/rive.wasm')});
 const pending=[];
 const RI=r.RenderImage.extend('OfflineImage',{__construct:function(){this.__parent.__construct.call(this);},decode(){}});
 const loader=new r.CustomFileAssetLoader({loadContents(asset,bytes){if(!asset.isImage)return false;const img=new RI();asset.setRenderImage(img);pending.push(loadImage(Buffer.from(bytes)).then(im=>{img.bitmap=im;img.size(im.width,im.height);}));return true;}});
 const file=await r.load(fs.readFileSync(rivePath),loader,false);await Promise.all(pending);
 const RR=r.Renderer.extend('OfflineRenderer',{
  __construct:function(ctx){this.__parent.__construct.call(this);this.ctx=ctx;this.alphas=[1];},
  save(){this.ctx.save();this.alphas.push(this.alphas.at(-1));},restore(){this.ctx.restore();this.alphas.pop();},transform(a,b,c,d,e,f){this.ctx.transform(a,b,c,d,e,f);},modulateOpacity(a){this.alphas[this.alphas.length-1]*=a;},
  _getMatrix(out){const m=this.ctx.getTransform();[m.a,m.b,m.c,m.d,m.e,m.f].forEach((v,i)=>out[i]=v);},
  _drawPath(p,paint){const path=p.Lb();paint.Pc(this.ctx,path,p.jc===r.FillRule.evenOdd?'evenodd':'nonzero',this.alphas.at(-1));p.lc(path);},
  _clipPath(p){const path=p.Lb();this.ctx.clip(path,p.jc===r.FillRule.evenOdd?'evenodd':'nonzero');p.lc(path);},
  _drawRiveImage(img,blend,alpha){if(!img.bitmap||alpha<.001)return;const c=this.ctx;c.save();c.globalAlpha=alpha*this.alphas.at(-1);c.drawImage(img.bitmap,0,0);c.restore();},
  _drawImageMesh(img,blend,alpha,vp,vl,up,ul,ip,il){if(alpha<.001)return;const v=r.HEAPF32.slice(vp>>2,(vp>>2)+vl),uv=r.HEAPF32.slice(up>>2,(up>>2)+ul),ind=r.HEAPU16.slice(ip>>1,(ip>>1)+il),im=img.bitmap,c=this.ctx;
   for(let i=0;i<il;i+=3){const idx=[ind[i],ind[i+1],ind[i+2]],p=idx.map(n=>[v[n*2],v[n*2+1]]),s=idx.map(n=>[uv[n*2]*im.width,uv[n*2+1]*im.height]);const x=s[1][0]-s[0][0],y=s[1][1]-s[0][1],z=s[2][0]-s[0][0],w=s[2][1]-s[0][1],det=x*w-y*z;if(Math.abs(det)<1e-8)continue;const X=p[1][0]-p[0][0],Y=p[1][1]-p[0][1],Z=p[2][0]-p[0][0],W=p[2][1]-p[0][1],a=(X*w-Z*y)/det,b=(Y*w-W*y)/det,d=(W*x-Y*z)/det,k=(Z*x-X*z)/det;c.save();c.globalAlpha=alpha*this.alphas.at(-1);c.beginPath();c.moveTo(...p[0]);c.lineTo(...p[1]);c.lineTo(...p[2]);c.closePath();c.clip();c.transform(a,b,k,d,p[0][0]-a*s[0][0]-k*s[0][1],p[0][1]-b*s[0][0]-d*s[0][1]);c.drawImage(im,0,0);c.restore();}
  }
 });
 return function make(appearance){const art=file.defaultArtboard(),vm=file.defaultArtboardViewModel(art).defaultInstance(),sm=new r.StateMachineInstance(art.stateMachineByIndex(0),art);sm.bindViewModelInstance(vm);for(const [k,v] of Object.entries(toRiveAppearance({...defaultAppearance,...appearance})))vm.number(k).value=v;let old='';return {art,vm,sm,draw(ctx,{x=0,y=0,size=1,flip=false,talking=false,action=1,seated=false,eyebrows=1,musicMode=0,dt=1/24}={}){vm.number('musicMode').value=musicMode;vm.number('talkMode').value=talking?1:0;vm.number('eyebrows').value=eyebrows;vm.number('postureMode').value=seated?1:0;const key=action+'-'+seated;if(key!==old){playAction({setNumber:(k,v)=>{const p=vm.number(k);if(p)p.value=v;},fireTrigger:k=>vm.trigger(k)?.trigger()},postureAction(action,seated?'seated':'standing'));old=key;}sm.advanceAndApply(dt);art.advance(dt);ctx.save();ctx.translate(x+(flip?792*size:0),y);ctx.scale(flip?-size:size,size);const bounds=art.bounds,k=Math.min(792/(bounds.maxX-bounds.minX),1238/(bounds.maxY-bounds.minY));ctx.translate((792-(bounds.maxX-bounds.minX)*k)/2-bounds.minX*k,(1238-(bounds.maxY-bounds.minY)*k)/2-bounds.minY*k);ctx.scale(k,k);const renderer=new RR(ctx);art.draw(renderer);renderer.delete();ctx.restore();}};};
}
