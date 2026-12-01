// Reenacts a disappointed-mentor rant in the label office over its original audio.
// Usage: node scripts/video/render-label-rant.mjs <timing.json> <audio> [out.mp4] [--preview]
// timing.json: {"duration":30,"words":[{"text":"I","start":1.2,"end":1.3,"speaker":"exec"},...]}
// speaker is "exec" (the label boss doing the yelling) or "artist" (our popstar taking it).
import fs from 'node:fs';
import path from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas';
import {characterFactory} from './rive-offline.mjs';
const args=process.argv.slice(2).filter(a=>!a.startsWith('--')),preview=process.argv.includes('--preview');
const [timingPath,audioPath,outPath='output/reenactment/label-rant.mp4']=args.map(a=>path.resolve(a));
process.chdir(path.resolve(import.meta.dirname,'../..'));
fs.mkdirSync(path.dirname(outPath),{recursive:true});
GlobalFonts.registerFromPath('assets/fonts/branding/BebasNeue-Regular.ttf','Bebas');
const timing=JSON.parse(fs.readFileSync(timingPath)),words=timing.words;
const W=1080,H=1920,FPS=30,END=3,CLIP=timing.duration,T=CLIP+END;
const cv=createCanvas(W,H),c=cv.getContext('2d');
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x<.5?2*x*x:1-(-2*x+2)**2/2;};
const ff=process.env.FFMPEG||'ffmpeg';

// Loudness per video frame, so the camera punches in when the yelling peaks.
const pcm=spawnSync(ff,['-v','error','-i',audioPath,'-ac','1','-ar','8000','-f','f32le','-'],{maxBuffer:1<<28}).stdout;
const samples=new Float32Array(pcm.buffer,pcm.byteOffset,pcm.length>>2),per=8000/FPS,loud=[];
for(let f=0;f*per<samples.length;f++){let s=0;for(let i=f*per|0;i<Math.min(samples.length,(f+1)*per);i++)s+=samples[i]**2;loud.push(Math.sqrt(s/per));}
const peak=[...loud].sort((a,b)=>a-b)[Math.floor(loud.length*.97)]||1;
const smooth=[];let acc=0;for(const v of loud){acc=Math.max(v/peak,acc*.86);smooth.push(Math.min(1,acc));}
const level=t=>smooth[Math.min(smooth.length-1,Math.floor(t*FPS))]||0;

// Talking spans per speaker, bridged over short pauses.
const spans={exec:[],artist:[]};
for(const w of words){const s=spans[w.speaker],last=s.at(-1);if(last&&w.start-last.end<.45)last.end=w.end;else s.push({start:w.start,end:w.end});}
const talking=(who,t)=>spans[who].some(s=>t>=s.start&&t<=s.end);
// Rant beats: each exec phrase cycles accusation, pointing and leaning in; the loudest ones get the pointing.
const execBeats=spans.exec.map((s,i)=>{let m=0;for(let t=s.start;t<=s.end;t+=1/FPS)m=Math.max(m,level(t));return {...s,action:m>.85?6:[11,22,11,6][i%4]};});

const room='assets/scene/locations/office/';
const L=async n=>loadImage(room+`layer-${n}.png`);
const wall=await L(13),floor=await L(9),desk=await L(2),chair=await L(4);
const icon=await loadImage('assets/branding/essential-popstar-2-icon.png');
const make=await characterFactory();
// Exec: sleek black blowout and a blazer. Artist: bouncy curls, red crop top.
const cast=JSON.parse(fs.readFileSync('scripts/video/kinetic-cast-looks.json')).map(l=>l.appearance);
const exec=make({...cast[3],bodyType:1,hairSet:2,skinTone:1,femaleHairStyle:19,hairColor:1,vestStyle:9,glasses:0,headwear:0,lipColor:2});
const artist=make({...cast[1],hairSet:2,femaleHairStyle:16,hairColor:1,headwear:0,glasses:0});

// Office is 1920x1080; scale it to fill the height and frame the desk and the gold records.
const S=1.9,OX=-1080*S+60;
function inRoom(zoom,shake,fn){c.save();c.translate(W/2+shake[0],H*.6+shake[1]);c.scale(zoom,zoom);c.translate(-W/2,-H*.6);fn();c.restore();}
function backdrop(){c.save();c.translate(OX,0);c.scale(S,S);c.drawImage(wall,0,0,1920,760);c.drawImage(floor,0,760,1920,320);c.drawImage(chair,1520,550,296,365);c.restore();}
function deskLayer(){c.save();c.translate(OX,0);c.scale(S,S);c.drawImage(desk,1170,650,700,319);c.restore();}
const SIZE=1.62,BOX=792*SIZE;
function place(actor,cx,feet,opts){actor.draw(c,{x:cx-BOX/2,y:feet-.70*1238*SIZE,size:SIZE,dt:1/FPS,...opts});}
// The exec leans over her desk; our artist stands in front of it.
const EXECX=800,ARTISTX=270,EXECFEET=1640,ARTISTFEET=1850;

function caption(t){const shown=words.filter(w=>w.start<=t);if(!shown.length)return;const cur=shown.at(-1),who=cur.speaker;
 let i=words.indexOf(cur);while(i>0&&words[i-1].speaker===who&&words[i].start-words[i-1].end<.6&&!/[.!?]$/.test(words[i-1].text))i--;
 const phrase=words.slice(i,words.indexOf(cur)+1);if(t-cur.end>1.2)return;
 const lines=[];let row=[];c.font='96px Bebas';for(const w of phrase.slice(-10)){if(c.measureText([...row,w].map(x=>x.text).join(' ')).width>W-140&&row.length){lines.push(row);row=[];}row.push(w);}lines.push(row);
 const y0=1590-Math.min(lines.length,3)*100;lines.slice(-3).forEach((r,li)=>{const s=r.map(x=>x.text).join(' ').toUpperCase(),w=c.measureText(s).width;let x=(W-w)/2;for(const word of r){const txt=word.text.toUpperCase()+' ';c.lineWidth=14;c.strokeStyle='#000';c.lineJoin='round';c.strokeText(txt,x,y0+li*100);c.fillStyle=word===cur?(who==='exec'?'#ffd84a':'#ff8fd0'):'#fff';c.fillText(txt,x,y0+li*100);x+=c.measureText(txt).width;}});}
function banner(){c.fillStyle='#0d0716cc';c.beginPath();c.roundRect(60,90,W-120,92,46);c.fill();c.font='58px Bebas';c.textAlign='center';c.fillStyle='#ffe3a1';c.fillText('REENACTED IN ESSENTIAL POPSTAR 2',W/2,155);c.textAlign='left';}
// Opening context: the single that started all this.
function flopCard(t){const k=clamp(t/.3)*clamp((3.2-t)/.4);if(k<=0)return;c.save();c.globalAlpha=k;c.translate(W/2,300);c.rotate(-.03);c.fillStyle='#fff';c.beginPath();c.roundRect(-330,-70,660,150,26);c.fill();c.fillStyle='#120a1e';c.font='46px Bebas';c.textAlign='center';c.fillText('YOUR NEW SINGLE DEBUTED AT',0,-12);c.fillStyle='#e0245e';c.font='72px Bebas';c.fillText('#187 ON THE CHART',0,58);c.restore();c.textAlign='left';}
function endCard(t){const u=t-CLIP;c.fillStyle=`rgba(14,6,22,${clamp(u/.4)*.92})`;c.fillRect(0,0,W,H);if(u<.3)return;const k=ease((u-.3)/.5),s=1+Math.sin(u*4)*.02;c.save();c.globalAlpha=k;c.translate(W/2,760);c.scale(s,s);c.save();c.beginPath();c.roundRect(-210,-210,420,420,90);c.clip();c.drawImage(icon,-210,-210,420,420);c.restore();c.restore();
 c.globalAlpha=k;c.textAlign='center';c.font='140px Bebas';c.fillStyle='#ffe3a1';c.fillText('ESSENTIAL POPSTAR 2',W/2,1150);c.font='84px Bebas';c.fillStyle='#fff';c.fillText('DON’T LET THE LABEL DOWN',W/2,1270);c.fillStyle='#ff8fd0';c.font='76px Bebas';c.fillText('PLAY FREE NOW',W/2,1390);c.textAlign='left';c.globalAlpha=1;}

function render(t){
 c.resetTransform();c.fillStyle='#120a1e';c.fillRect(0,0,W,H);
 const lv=t<CLIP?level(t):0,firstWord=words[0]?.start??0;
 // Slow push-in across the rant, with a punch and a shake on the loudest lines.
 const zoom=1+.1*ease((t-firstWord)/Math.max(1,CLIP-firstWord))+.06*lv**2;
 const sh=lv>.8?(lv-.8)*60:0,shake=[Math.sin(t*71)*sh,Math.cos(t*53)*sh];
 const beat=execBeats.find(b=>t>=b.start-.15&&t<=b.end+.3);
 const execOpts={flip:true,talking:talking('exec',t),eyebrows:3,action:beat?beat.action:1};
 const loudNow=lv>.8&&talking('exec',t);
 const artistOpts={talking:talking('artist',t),eyebrows:2,action:talking('artist',t)?21:loudNow?20:t>CLIP*.6?13:12};
 inRoom(zoom,shake,()=>{backdrop();place(exec,EXECX,EXECFEET,execOpts);deskLayer();place(artist,ARTISTX,ARTISTFEET,artistOpts);});
 if(t<CLIP){flopCard(t);caption(t);banner();}
 if(t>=CLIP)endCard(t);
}
if(preview){const shots=(process.env.SHOTS||'').split(',').filter(Boolean).map(Number);const want=shots.length?shots:[1,CLIP*.25,CLIP*.5,CLIP*.75,CLIP-.5,CLIP+1.5];for(let f=0;f<=Math.ceil(Math.max(...want)*FPS);f++){const t=f/FPS;render(t);const hit=want.find(s=>Math.round(s*FPS)===f);if(hit!==undefined)fs.writeFileSync(path.join(path.dirname(outPath),`preview-${hit.toFixed(1)}.png`),cv.toBuffer('image/png'));}process.exit(0);}
const proc=spawn(ff,['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',`${W}x${H}`,'-r',`${FPS}`,'-i','pipe:0','-i',audioPath,'-t',`${T}`,'-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-filter_complex',`[1:a]atrim=0:${CLIP},afade=t=out:st=${(CLIP-.4).toFixed(2)}:d=0.4,apad=whole_dur=${T}[a]`,'-map','0:v','-map','[a]','-movflags','+faststart',outPath],{stdio:['pipe','inherit','inherit']});
const done=new Promise((r,j)=>proc.on('close',n=>n?j(Error('ffmpeg '+n)):r()));
for(let f=0;f<T*FPS;f++){render(f/FPS);if(!proc.stdin.write(Buffer.from(c.getImageData(0,0,W,H).data)))await new Promise(r=>proc.stdin.once('drain',r));}
proc.stdin.end();await done;console.log('DONE',outPath);
