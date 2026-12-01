import fs from 'node:fs';
import {createCanvas,loadImage} from '@napi-rs/canvas';
import {characterFactory} from './rive-offline.mjs';
import {validateAppearance} from '../../src/character.mjs';
process.chdir(new URL('../..',import.meta.url).pathname);
const dir='assets/ui/tactics',out='artwork/tactics-character-scenes';fs.mkdirSync(dir,{recursive:true});fs.mkdirSync(out,{recursive:true});
const make=await characterFactory(),roster=JSON.parse(fs.readFileSync('strategy/assets/circle-appearances.json'));
const cast=[];for(const [id,look] of Object.entries(roster)){try{validateAppearance(look);cast.push({id,look});}catch{}}
if(cast.length<30)throw Error('Not enough valid existing character appearances');
const jobs=[
 ['recruit',2,2,'plus','pair'],['socialEvent',10,2,'tickets','pair'],['changeLeader',26,2,'crown','pair'],
 ['community',7,16,'heart','pair'],['petition',26,2,'petition','single'],['press',7,1,'mic','single'],['protest',11,6,'stand','pair'],
 ['charity',21,16,'donation','pair'],['concert',31,1,'notes','performance'],['dramatize',5,20,'drama','pair'],['symbol',26,1,'ribbon','single'],['wear',26,1,'shirt','single'],['funeral',12,12,'candle','pair'],
 ['fundraise',7,2,'cash','pair'],['boycott',8,3,'stop','pair'],['strike',11,3,'pause','pair'],['noncooperation',8,8,'broken','pair'],['harass',37,20,'alert','pair'],['picket',11,1,'placard','single'],['hunger',12,1,'plate','single'],
 ['train',31,1,'up','performance'],['rest',1,1,'moon','seated'],['hide',23,1,'eye','single'],['leave',15,1,'exit','single'],['travel',15,1,'plane','single']
];
const cv=createCanvas(960,640),c=cv.getContext('2d'),bench=await loadImage('assets/scene/locations/street/layer-0.png');
const palettes=['#30273e','#293f54','#4a293e','#254b48','#49382e','#383553','#35462e','#4c3035'];
function line(points,color='#f6d7ed',width=12){c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
function rect(x,y,w,h,fill,r=10){c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
function circle(x,y,r,fill){c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,7);c.fill();}
function heart(x,y,s,color){c.save();c.translate(x,y);c.scale(s,s);c.fillStyle=color;c.beginPath();c.moveTo(0,30);c.bezierCurveTo(-70,-5,-45,-65,0,-30);c.bezierCurveTo(45,-65,70,-5,0,30);c.fill();c.restore();}
function indicator(type,x,y){c.save();c.translate(x,y);c.scale(1.05,1.05);const pink='#ef9dc8',cream='#fff0d2',blue='#9bcbeb',gold='#edcf7e';
 switch(type){
 case'plus':circle(0,0,52,'#749f90');line([[-25,0],[25,0]],cream);line([[0,-25],[0,25]],cream);break;
 case'tickets':c.rotate(-.18);rect(-62,-37,124,74,pink);line([[-23,-27],[-23,27]],cream,3);circle(18,0,15,cream);break;
 case'crown':c.fillStyle=gold;c.beginPath();c.moveTo(-60,26);c.lineTo(-70,-35);c.lineTo(-25,-8);c.lineTo(0,-48);c.lineTo(25,-8);c.lineTo(70,-35);c.lineTo(60,26);c.closePath();c.fill();rect(-60,35,120,13,cream,4);break;
 case'heart':heart(0,0,1.1,pink);break;
 case'petition':rect(-49,-64,98,128,cream);rect(-23,-71,46,18,pink);line([[-24,0],[-5,21],[30,-24]],'#719c91',9);break;
 case'mic':rect(-17,-62,34,75,blue,17);line([[-27,-8],[-27,12],[0,29],[27,12],[27,-8]],cream,5);line([[0,28],[0,65]],cream,5);line([[-22,65],[22,65]],cream,5);break;
 case'stand':case'placard':rect(-62,-55,124,80,pink);rect(-6,25,12,60,cream,2);line([[0,-37],[0,-8]],cream,9);circle(0,8,5,cream);break;
 case'donation':rect(-59,-19,118,76,blue);line([[-24,-8],[24,-8]],'#435464',5);heart(0,35,.42,pink);circle(0,-48,18,gold);break;
 case'notes':case'up':line([[-24,34],[-24,-37],[31,-49],[31,20]],pink,9);circle(-37,36,17,blue);circle(18,23,17,blue);if(type==='up')line([[61,31],[61,-26],[45,-9],[61,-26],[78,-9]],gold,7);break;
 case'drama':rect(-54,-46,69,91,pink,25);rect(0,-22,69,91,blue,25);circle(-35,-15,4,cream);circle(-12,-15,4,cream);line([[-38,9],[-24,19],[-10,9]],cream,5);circle(22,7,4,cream);circle(46,7,4,cream);circle(34,34,11,cream);break;
 case'ribbon':line([[-32,58],[25,-32],[14,-54],[-14,-54],[-25,-32],[32,58]],pink,20);break;
 case'shirt':c.fillStyle=blue;c.beginPath();c.moveTo(-25,-43);c.lineTo(-65,-22);c.lineTo(-48,8);c.lineTo(-31,0);c.lineTo(-31,55);c.lineTo(31,55);c.lineTo(31,0);c.lineTo(48,8);c.lineTo(65,-22);c.lineTo(25,-43);c.quadraticCurveTo(0,-15,-25,-43);c.fill();heart(0,9,.4,pink);break;
 case'candle':rect(-22,-12,44,79,cream,5);c.fillStyle=gold;c.beginPath();c.ellipse(0,-38,14,25,.15,0,7);c.fill();break;
 case'cash':rect(-63,-24,126,70,'#83b39d');rect(-12,-24,24,70,cream,1);circle(55,35,25,gold);break;
 case'stop':circle(0,0,53,pink);line([[-27,-27],[27,27]],cream,13);break;
 case'pause':rect(-38,-45,25,90,gold,5);rect(13,-45,25,90,gold,5);break;
 case'broken':c.strokeStyle=blue;c.lineWidth=13;c.beginPath();c.ellipse(-39,-13,32,19,-.5,0,7);c.stroke();c.beginPath();c.ellipse(39,20,32,19,-.5,0,7);c.stroke();line([[4,-46],[-8,-14],[10,-7],[-3,39]],pink,7);break;
 case'alert':rect(-37,-66,74,132,blue);rect(-26,-47,52,85,'#34424c',4);circle(0,53,5,cream);circle(35,-40,27,pink);line([[35,-54],[35,-36]],cream,5);circle(35,-24,3,cream);break;
 case'plate':circle(0,0,58,cream);circle(0,0,43,'#bbb1c5');circle(0,0,38,cream);line([[-47,-47],[47,47]],pink,10);break;
 case'moon':circle(0,0,47,gold);circle(22,-18,43,palettes[1]);break;
 case'eye':c.strokeStyle=blue;c.lineWidth=7;c.beginPath();c.ellipse(0,0,64,33,0,0,7);c.stroke();circle(0,0,17,cream);line([[-51,48],[51,-48]],pink,9);break;
 case'exit':rect(-60,-63,68,126,blue,4);rect(-49,-51,48,102,'#303448',2);line([[-12,0],[66,0],[43,-24],[66,0],[43,24]],gold,10);break;
 case'plane':c.fillStyle=blue;c.beginPath();c.moveTo(-69,-22);c.lineTo(66,-54);c.lineTo(20,62);c.lineTo(-8,8);c.closePath();c.fill();line([[-8,8],[66,-54]],cream,4);break;
 }c.restore();}
const manifest=[];
for(let j=0;j<jobs.length;j++){
 const [id,action,otherAction,cue,layout]=jobs[j];const first=cast[(j*3+4)%cast.length],second=cast[(j*3+13)%cast.length];const a=make(first.look),b=make(second.look);
 for(let f=0;f<20;f++){c.fillStyle=layout==='seated'?palettes[1]:palettes[j%palettes.length];c.fillRect(0,0,960,640);
 if(layout==='pair'){c.save();c.beginPath();c.rect(0,110,960,530);c.clip();a.draw(c,{x:-375,y:-275,size:1.45,action,talking:![12,15,24].includes(action),eyebrows:[11,8].includes(action)?3:1});b.draw(c,{x:105,y:-275,size:1.45,flip:true,action:otherAction,eyebrows:otherAction===20?2:1});c.restore();indicator(cue,480,85);}
 else if(layout==='seated'){c.drawImage(bench,95,250,620,213);a.draw(c,{x:115,y:-54,size:.62,seated:true,action:1,eyebrows:2});indicator(cue,760,210);}
 else if(layout==='performance'){a.draw(c,{x:-115,y:-110,size:.95,action,musicMode:3,eyebrows:1});indicator(cue,720,260);}
 else {c.save();c.beginPath();c.rect(0,100,960,540);c.clip();a.draw(c,{x:-175,y:-280,size:1.4,action,talking:action===7,eyebrows:action===12?2:1});c.restore();indicator(cue,735,285);}
 }
 fs.writeFileSync(`${out}/${id}.png`,cv.toBuffer('image/png'));manifest.push({id,characters:[first.id,...(layout==='pair'?[second.id]:[])],action,cue,layout});console.log(id);
}
fs.writeFileSync(`${out}/manifest.json`,JSON.stringify(manifest,null,2));process.exit(0);
