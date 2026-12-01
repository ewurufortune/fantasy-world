import fs from 'node:fs';
import {createCanvas} from '@napi-rs/canvas';
import {characterFactory} from './rive-offline.mjs';
const looks=JSON.parse(fs.readFileSync('strategy/assets/circle-appearances.json'));
const make=await characterFactory();
for(const key of ['circle_social_normani','circle_social_winnieharlow']){
 const actor=make(looks[key]),canvas=createCanvas(1200,1250),ctx=canvas.getContext('2d');
 const size=1250/1238;
 for(let i=0;i<12;i++){ctx.clearRect(0,0,1200,1250);actor.draw(ctx,{x:(1200-792*size)/2,size,eyebrows:looks[key].eyebrows,dt:1/60});}
 const pixels=ctx.getImageData(0,0,1200,1250).data;let minX=1200,minY=1250,maxX=0,maxY=0;for(let y=0;y<1250;y++)for(let x=0;x<1200;x++)if(pixels[(y*1200+x)*4+3]>20){minX=Math.min(minX,x);minY=Math.min(minY,y);maxX=Math.max(maxX,x);maxY=Math.max(maxY,y);}
 const cropHeight=(maxY-minY)*.48,cropWidth=cropHeight*340/420;const portrait=createCanvas(340,420);portrait.getContext('2d').drawImage(canvas,(minX+maxX-cropWidth)/2,minY-12,cropWidth,cropHeight,0,0,340,420);
 fs.writeFileSync(`strategy/assets/portraits/${key}.png`,portrait.toBuffer('image/png'));
 console.log(`Refreshed ${key}`);
}
