import fs from 'node:fs';
import {createCanvas} from '@napi-rs/canvas';
import {characterFactory} from './rive-offline.mjs';
import {toRiveAppearance} from '../../src/character.mjs';
const looks=JSON.parse(fs.readFileSync('strategy/assets/circle-appearances.json')),keys=JSON.parse(fs.readFileSync('output/hair-redistribution.json')).keys;
const make=await characterFactory(),actor=make(looks[keys[0]]),canvas=createCanvas(1200,1250),ctx=canvas.getContext('2d');
for(let i=0;i<keys.length;i++){
 const key=keys[i],a=looks[key];for(const [k,v] of Object.entries(toRiveAppearance(a)))actor.vm.number(k).value=v;
 const size=1250/1238;ctx.clearRect(0,0,1200,1250);actor.draw(ctx,{x:(1200-792*size)/2,size,eyebrows:a.eyebrows,action:0,dt:1/60});
 const px=ctx.getImageData(0,0,1200,1250).data;let x0=1200,y0=1250,x1=0,y1=0;
 for(let y=0;y<1250;y++)for(let x=0;x<1200;x++)if(px[(y*1200+x)*4+3]>20){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}
 const h=(y1-y0)*.48,w=h*340/420,p=createCanvas(340,420);p.getContext('2d').drawImage(canvas,(x0+x1-w)/2,y0-12,w,h,0,0,340,420);fs.writeFileSync(`strategy/assets/portraits/${key}.png`,p.toBuffer('image/png'));
 if(i%25===0)console.log('Rendered',i+1,'/',keys.length);
}
console.log('Finished',keys.length,'portraits');
