// Reenacts a famous moment shot-for-shot over its original audio.
// Usage: node scripts/video/render-reenactment.mjs <timing.json> <audio> [out.mp4] [--preview]
// timing.json: {"duration":28,"words":[{"text":"Yo","start":6.8,"end":7.0,"speaker":"rival"},...]}
// speaker is "star" (the winner at the lectern) or "rival" (the one who walks up and takes the mic).
import fs from 'node:fs';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas';
import {characterFactory} from './rive-offline.mjs';
process.chdir(path.resolve(import.meta.dirname,'../..'));
const args=process.argv.slice(2).filter(a=>!a.startsWith('--')),preview=process.argv.includes('--preview');
const [timingPath,audioPath,outPath='output/reenactment/reenactment.mp4']=args;
fs.mkdirSync(path.dirname(outPath),{recursive:true});
GlobalFonts.registerFromPath('assets/fonts/branding/BebasNeue-Regular.ttf','Bebas');
const timing=JSON.parse(fs.readFileSync(timingPath)),words=timing.words;
const W=1080,H=1920,FPS=30,END=3,CLIP=timing.duration,T=CLIP+END;
const cv=createCanvas(W,H),c=cv.getContext('2d');
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x<.5?2*x*x:1-(-2*x+2)**2/2;};

// Talking spans: consecutive words from one speaker, bridged over short pauses.
const spans={star:[],rival:[]};
for(const w of words){const s=spans[w.speaker],last=s.at(-1);if(last&&w.start-last.end<.45)last.end=w.end;else s.push({start:w.start,end:w.end});}
const talking=(who,t)=>spans[who].some(s=>t>=s.start&&t<=s.end);
const rivalStart=spans.rival[0]?.start??CLIP*.3,rivalEnd=spans.rival.at(-1)?.end??CLIP*.7;
// Beats of the original: he walks up, takes the mic, says his piece, shrugs, hands it back and leaves.
const walkIn=[rivalStart-2.2,rivalStart-.5],grab=rivalStart-.35,giveBack=rivalEnd+.6,walkOut=[rivalEnd+1.4,rivalEnd+3.6];

const rooms='assets/scene/locations/awards/';
const wall=await loadImage(rooms+'layer-5.png'),floor=await loadImage(rooms+'layer-4.png'),title=await loadImage(rooms+'layer-3.png'),lectern=await loadImage(rooms+'layer-2.png'),sculptL=await loadImage(rooms+'layer-1.png'),sculptR=await loadImage(rooms+'layer-0.png');
const icon=await loadImage('assets/branding/essential-popstar-2-icon.png');
const make=await characterFactory();
const looks=JSON.parse(fs.readFileSync('scripts/video/drama-looks.json'));
// Winner: long blonde hair, gown. Rival: dark shades, black tee.
const star=make({...looks[4],headwear:0,femaleShirtStyle:11,hairColor:4,femaleHairStyle:6,lipColor:2,earrings:2,necklace:2,jewelryColor:0});
const rival=make({...looks[1],maleHairStyle:1,hairColor:1,glasses:3,shirtStyle:6,shirtVariant:1,necklace:0,pendant:0,headwear:0});

// Room is 1920x1080, scaled to fill the 1920 height and framed on the lectern.
const S=1.9,OX=-1300*S+520;
function room(t,zoom){c.save();c.translate(W/2,H*.62);c.scale(zoom,zoom);c.translate(-W/2,-H*.62);c.translate(OX,0);c.scale(S,S);
 c.drawImage(wall,0,0,1920,648);c.drawImage(floor,0,648,1920,432);c.drawImage(sculptL,180,385,115,285);c.drawImage(sculptR,1625,385,115,285);c.restore();}
function lecternLayer(zoom){c.save();c.translate(W/2,H*.62);c.scale(zoom,zoom);c.translate(-W/2,-H*.62);c.translate(OX,0);c.scale(S,S);c.drawImage(lectern,1260,585,350,415);c.restore();}
// Character box is 792x1238 at size 1; x/y is its top-left.
// The art sits between ~18% and ~70% of the box height, so place by the feet.
const SIZE=1.62,BOX=792*SIZE;
function place(actor,cx,feet,zoom,opts){c.save();c.translate(W/2,H*.62);c.scale(zoom,zoom);c.translate(-W/2,-H*.62);actor.draw(c,{x:cx-BOX/2,y:feet-.70*1238*SIZE,size:SIZE,dt:1/FPS,...opts});c.restore();}
const STARX=730,RIVALX=300,STARFEET=1600,RIVALFEET=1760;
function crowd(t){const booing=t>rivalEnd-.5&&t<walkOut[1];for(let i=0;i<16;i++){const x=i*74-20,bob=Math.sin(t*(booing?7:3)+i*1.7)*(booing?16:6),y=1795+Math.sin(i*2.3)*24+bob;c.fillStyle=i%2?'#120a1c':'#1a1028';c.beginPath();c.arc(x,y,44,0,7);c.fill();c.fillRect(x-48,y+20,96,200);if(i%3===0&&(booing||t<2.5)){c.save();c.translate(x+20,y+10);c.rotate(-.4+Math.sin(t*6+i)*.25);c.fillRect(-10,-150,20,150);c.restore();}}}
function caption(t){const shown=words.filter(w=>w.start<=t);if(!shown.length)return;const cur=shown.at(-1),who=cur.speaker;
 // Current phrase: words since the last pause or speaker change.
 let i=words.indexOf(cur);while(i>0&&words[i-1].speaker===who&&words[i].start-words[i-1].end<.6)i--;
 const phrase=words.slice(i,words.indexOf(cur)+1);if(t-cur.end>1.2)return;
 const lines=[];let row=[];c.font='96px Bebas';for(const w of phrase.slice(-10)){if(c.measureText([...row,w].map(x=>x.text).join(' ')).width>W-140&&row.length){lines.push(row);row=[];}row.push(w);}lines.push(row);
 const y0=1560-Math.min(lines.length,3)*100;lines.slice(-3).forEach((r,li)=>{const s=r.map(x=>x.text).join(' ').toUpperCase(),w=c.measureText(s).width;let x=(W-w)/2;for(const word of r){const txt=word.text.toUpperCase()+' ';c.lineWidth=14;c.strokeStyle='#000';c.lineJoin='round';c.strokeText(txt,x,y0+li*100);c.fillStyle=word===cur?(who==='rival'?'#ffd84a':'#ff8fd0'):'#fff';c.fillText(txt,x,y0+li*100);x+=c.measureText(txt).width;}});}
function banner(){c.fillStyle='#0d0716cc';c.beginPath();c.roundRect(60,90,W-120,92,46);c.fill();c.font='58px Bebas';c.textAlign='center';c.fillStyle='#ffe3a1';c.fillText('REENACTED IN ESSENTIAL POPSTAR 2',W/2,155);c.textAlign='left';}
function endCard(t){const u=t-CLIP;c.fillStyle=`rgba(14,6,22,${clamp(u/.4)*.92})`;c.fillRect(0,0,W,H);if(u<.3)return;const k=ease((u-.3)/.5),s=1+Math.sin(u*4)*.02;c.save();c.globalAlpha=k;c.translate(W/2,760);c.scale(s,s);c.save();c.beginPath();c.roundRect(-210,-210,420,420,90);c.clip();c.drawImage(icon,-210,-210,420,420);c.restore();c.restore();
 c.globalAlpha=k;c.textAlign='center';c.font='140px Bebas';c.fillStyle='#ffe3a1';c.fillText('ESSENTIAL POPSTAR 2',W/2,1150);c.font='84px Bebas';c.fillStyle='#fff';c.fillText('THE RIVALS ARE REAL',W/2,1270);c.fillStyle='#ff8fd0';c.font='76px Bebas';c.fillText('PLAY FREE NOW',W/2,1390);c.textAlign='left';c.globalAlpha=1;}
function render(t){
 c.resetTransform();c.fillStyle='#120a1e';c.fillRect(0,0,W,H);
 // Camera pushes in when he grabs the mic, eases back when he leaves.
 const zoom=1+.12*ease((t-grab)/1.2)-.12*ease((t-giveBack)/1.5);
 room(t,zoom);
 const hasMic=t>=grab&&t<giveBack;
 // Rival: walk in from the left, stand beside her, walk back out.
 let rx=-700,rOpts={action:1};
 if(t>=walkIn[0]&&t<walkIn[1]){rx=-600+(RIVALX+600)*ease((t-walkIn[0])/(walkIn[1]-walkIn[0]));rOpts={action:29};}
 else if(t>=walkIn[1]&&t<walkOut[0]){rx=RIVALX;rOpts={action:t>rivalEnd&&t<giveBack?5:t>rivalStart+((rivalEnd-rivalStart)*.55)&&t<rivalEnd?6:1,musicMode:hasMic?1:0,talking:talking('rival',t),eyebrows:3};}
 else if(t>=walkOut[0]&&t<walkOut[1]){rx=RIVALX-(RIVALX+600)*ease((t-walkOut[0])/(walkOut[1]-walkOut[0]));rOpts={action:29,flip:true};}
 const starOpts={musicMode:hasMic?0:1,talking:talking('star',t),action:t>=grab&&t<walkOut[1]?(t<rivalEnd?20:12):1,eyebrows:t>=grab&&t<walkOut[1]?2:1};
 place(star,STARX,STARFEET,zoom,{...starOpts,flip:true});
 lecternLayer(zoom);
 if(rx>-650)place(rival,rx,RIVALFEET,zoom,rOpts);
 crowd(t);
 if(t<CLIP){caption(t);banner();}
 if(t>=CLIP)endCard(t);
}
if(preview){const shots=[1,rivalStart-1.2,rivalStart+1,(rivalStart+rivalEnd)/2,rivalEnd+.8,walkOut[0]+1,CLIP+1.5];for(let f=0;f<=Math.ceil(Math.max(...shots)*FPS);f++){const t=f/FPS;render(t);const hit=shots.find(s=>Math.round(s*FPS)===f);if(hit!==undefined)fs.writeFileSync(path.join(path.dirname(outPath),`preview-${hit.toFixed(1)}.png`),cv.toBuffer('image/png'));}process.exit(0);}
const ff=process.env.FFMPEG||'ffmpeg';
const proc=spawn(ff,['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',`${W}x${H}`,'-r',`${FPS}`,'-i','pipe:0','-i',audioPath,'-t',`${T}`,'-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-filter_complex',`[1:a]atrim=0:${CLIP},afade=t=out:st=${(CLIP-.4).toFixed(2)}:d=0.4,apad=whole_dur=${T}[a]`,'-map','0:v','-map','[a]','-movflags','+faststart',outPath],{stdio:['pipe','inherit','inherit']});
const done=new Promise((r,j)=>proc.on('close',n=>n?j(Error('ffmpeg '+n)):r()));
for(let f=0;f<T*FPS;f++){render(f/FPS);if(!proc.stdin.write(Buffer.from(c.getImageData(0,0,W,H).data)))await new Promise(r=>proc.stdin.once('drain',r));}
proc.stdin.end();await done;console.log('DONE',outPath);
