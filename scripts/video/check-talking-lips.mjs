// Render speech and gesture samples against an explicit Rive export.
// node scripts/video/check-talking-lips.mjs /path/to/episodes.riv /path/to/output.png
import fs from 'node:fs';
import {createCanvas} from '@napi-rs/canvas';
import {characterFactory} from './rive-offline.mjs';
const make = await characterFactory(process.argv[2]);
const canvas = createCanvas(1600, 1040), ctx = canvas.getContext('2d');
ctx.fillStyle = '#ddd9d3'; ctx.fillRect(0,0,1600,1040);
const cases = [
 ['Rest',false,0,0],['Talking',true,0,0],['Laugh',false,10,0],['Shrug',false,4,0],
 ['Talk / dark lips',true,0,6],['Talk / nude lips',true,0,3],['Talk / rose lips',true,0,1],['Wave',false,14,0]
];
for (let i=0;i<cases.length;i++) {
 const [label,talking,action,lipColor]=cases[i];
 const actor=make({bodyType:i%2,headStyle:4,skinTone:0,hairSet:0,lips:3,mouth:3,lipColor});
 const frame=createCanvas(792,1238), c=frame.getContext('2d');
 for(let j=0;j<18;j++){c.clearRect(0,0,792,1238);actor.draw(c,{talking,action,dt:1/24});}
 const x=i%4*400,y=Math.floor(i/4)*520;
 ctx.drawImage(frame,x,y+30,396,619);
 ctx.fillStyle='#181820';ctx.font='20px sans-serif';ctx.fillText(label,x+12,y+24);
}
fs.writeFileSync(process.argv[3],canvas.toBuffer('image/png'));
