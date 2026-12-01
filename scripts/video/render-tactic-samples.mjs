import fs from 'node:fs';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {characterFactory} from './rive-offline.mjs';
process.chdir(new URL('../..',import.meta.url).pathname);
const out='artwork/tactics-character-samples';fs.mkdirSync(out,{recursive:true});
const make=await characterFactory(),looks=JSON.parse(fs.readFileSync('scripts/video/trailer-looks.json')),others=JSON.parse(fs.readFileSync('scripts/video/drama-looks.json'));
const girl=make(looks.you),boy=make(others[0]);
const canvas=createCanvas(960,640),c=canvas.getContext('2d');
function bg(){c.fillStyle='#30273e';c.fillRect(0,0,960,640);}
function bubble(){c.fillStyle='#eee3f4';c.beginPath();c.roundRect(420,70,120,65,24);c.fill();c.beginPath();c.moveTo(438,130);c.lineTo(432,153);c.lineTo(462,130);c.fill();c.fillStyle='#84649b';for(let x=448;x<518;x+=32){c.beginPath();c.arc(x,102,5,0,7);c.fill();}}
for(let i=0;i<25;i++){bg();girl.draw(c,{x:-490,y:-330,size:1.7,action:7,talking:true,eyebrows:1});boy.draw(c,{x:95,y:-330,size:1.7,flip:true,action:1,eyebrows:1});bubble();}
fs.writeFileSync(out+'/talk-privately.png',canvas.toBuffer('image/png'));
const bench=await loadImage('assets/scene/locations/street/layer-0.png');
for(let i=0;i<25;i++){bg();c.drawImage(bench,120,245,720,248);girl.draw(c,{x:98,y:-30,size:.6,seated:true,action:7,talking:true,eyebrows:1});boy.draw(c,{x:365,y:-30,size:.6,flip:true,seated:true,action:1,eyebrows:1});}
fs.writeFileSync(out+'/hang-out.png',canvas.toBuffer('image/png'));
console.log(out);process.exit(0);
