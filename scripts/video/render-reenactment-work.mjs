// Reenacts Kim Kardashian's "get up and work" advice over its original audio: the manager
// lectures a broke popstar in a rundown apartment, then it cuts to the popstar grinding gigs.
// Usage: node scripts/video/render-reenactment-work.mjs <timing.json> <audio> [out.mp4] [--preview]
// timing.json: {"duration":13.2,"words":[{"text":"Get","start":3.1,"end":3.3,"speaker":"manager"},...]}
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import {spawn} from 'node:child_process';
import {createCanvas,loadImage,GlobalFonts} from '@napi-rs/canvas';
import {characterFactory} from './rive-offline.mjs';
process.chdir(path.resolve(import.meta.dirname,'../..'));
const args=process.argv.slice(2).filter(a=>!a.startsWith('--')),preview=process.argv.includes('--preview');
const [timingPath,audioPath,outPath='output/reenactment/work.mp4']=args;
fs.mkdirSync(path.dirname(outPath),{recursive:true});
GlobalFonts.registerFromPath('assets/fonts/branding/BebasNeue-Regular.ttf','Bebas');
const timing=JSON.parse(fs.readFileSync(timingPath)),words=timing.words;
const W=1080,H=1920,FPS=30,END=3,CLIP=timing.duration,T=CLIP+END;
const cv=createCanvas(W,H),c=cv.getContext('2d');
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x<.5?2*x*x:1-(-2*x+2)**2/2;};
const norm=s=>s.toLowerCase().replace(/[^a-z]/g,'');
const at=(text,fallback)=>words.find(w=>norm(w.text)===text)??{start:fallback,end:fallback+.3};

const spans={manager:[],star:[]};
for(const w of words){const sp=spans[w.speaker],last=sp.at(-1);if(last&&w.start-last.end<.45)last.end=w.end;else sp.push({start:w.start,end:w.end});}
const talking=(who,t)=>spans[who].some(s=>t>=s.start&&t<=s.end);
// Beats of the original: the advice, the punchline, "nobody wants to work these days",
// the popstar agreeing, then "surround yourself with people".
const punch=at('get',CLIP*.3).start,upWord=at('up',punch+1.2),workWord=words.find(w=>norm(w.text)==='work'&&w.start>punch)??{start:punch+1.5,end:punch+1.9};
const grind=workWord.end-.08;
const reply=spans.star[0]??{start:CLIP*.73,end:CLIP*.8};
const team=Math.max(reply.end+.12,(words.find(w=>w.speaker==='manager'&&w.start>reply.end)?.start??reply.end+.2)-.1);
const load=async file=>import('data:text/javascript;base64,'+Buffer.from(ts.transpileModule(fs.readFileSync(file,'utf8').replace(/require\("\.\.\/(.*?)"\)/g,(_,p)=>JSON.stringify(p)),{compilerOptions:{module:ts.ModuleKind.ESNext}}).outputText).toString('base64'));
const {locationAssets}=await load('src/location-assets.ts');
const images=new Map();
async function room(id,names){const assets=locationAssets[id];for(const n of names){const a=assets.find(a=>a.name===n);if(!a)throw Error(`${id}: no ${n}`);if(!images.has(a.source))images.set(a.source,await loadImage(a.source));}return names.map(n=>assets.find(a=>a.name===n));}
const icon=await loadImage('assets/branding/essential-popstar-2-icon.png');
const make=await characterFactory();
const looks=JSON.parse(fs.readFileSync('scripts/video/trailer-looks.json')),drama=JSON.parse(fs.readFileSync('scripts/video/drama-looks.json'));
const star=make(looks.you);
// Manager: sleek black hair, black leather, nude lip.
const manager=make({...drama[4],femaleHairStyle:14,hairColor:1,femaleShirtStyle:10,femaleShirtVariant:6,lipColor:4,earrings:2,necklace:2,jewelryColor:0,headwear:0,glasses:0});

// Scenes are authored in the game's 1920x1080 room space; "@star"/"@manager" mark actor depth.
const scenes={
 apartment:{layers:await room('livingroom',['Rundown wall','Rundown floor','Rundown sofa','Rundown table']),order:['Rundown wall','Rundown floor','Rundown sofa','@star','@manager','Rundown table']},
 club:{layers:await room('club',['Wall','Floor','Small stage','Stage trim','Drum kit','Bar counter','Stage microphone']),order:['Wall','Floor','Bar counter','Small stage','Stage trim','Drum kit','@star']},
 studio:{layers:await room('recording',['Independent wall','Independent floor','Booth microphone','Booth partition — transparent square opening']),order:['Independent wall','Independent floor','@star','Booth microphone','Booth partition — transparent square opening']},
 street:{layers:await room('street',['Wall','Floor','Bench']),order:['Wall','Floor','Bench','@star']},
 musicvideo:{layers:await room('musicvideo',['Wall','Floor','Wardrobe rail','Camera','Road cases']),order:['Wall','Floor','Wardrobe rail','@dancer','@manager','@star','Camera','Road cases']},
};
function drawLayer(a){const im=images.get(a.source);c.drawImage(im,a.x,a.y,a.width,a.height);
 // Stretch the room's top and bottom edges past the 1080 frame so a tall crop never shows a gap.
 if(a.y===0&&a.width===1920)c.drawImage(im,0,0,im.width,2,0,-900,1920,900);
 if(a.y+a.height===1080&&a.width===1920)c.drawImage(im,0,im.height-2,im.width,2,0,1080,1920,900);}
function scene(id,cam,actors){const s=scenes[id];c.save();c.translate(W/2,H*.5);c.scale(cam.zoom,cam.zoom);c.translate(-cam.x,-cam.y);
 for(const name of s.order){if(name.startsWith('@')){const a=actors[name.slice(1)];if(a)a.actor.draw(c,{dt:1/FPS,...a});}else drawLayer(s.layers.find(l=>l.name===name));}
 c.restore();}

// The grind: each gig gets one shot, the cash ticks up between them.
const gigs=[
 {id:'club',label:'OPEN MIC',pay:40,cam:{x:500,y:540,zoom:1.95},star:{x:150,y:55,size:.85,musicMode:1,talking:true,action:1}},
 {id:'studio',label:'STUDIO · 4 AM',pay:0,cam:{x:520,y:470,zoom:1.95},star:{x:150,y:-40,size:1,musicMode:2,talking:true,action:1}},
 {id:'street',label:'BUSKING',pay:23,cam:{x:960,y:560,zoom:1.9},star:{x:610,y:90,size:.85,musicMode:7,action:1}},
];
const gigLen=(reply.start-.05-grind)/gigs.length,teamPay=150;
const startCash=12,cashAt=t=>startCash+gigs.reduce((sum,g,i)=>sum+(t>=grind+i*gigLen+gigLen*.45?g.pay:0),0)+(t>=team+.8?teamPay:0);
const backup=make({...drama[2],hairColor:2,femaleShirtVariant:15});

function apartment(t){
 // Wide on the slump, push in on the manager for the punchline, star bolts up on "up".
 if(t>=grind){
  // Back from the grind: the popstar, on her feet now, agrees.
  scene('apartment',{x:760,y:540,zoom:1.8},{
   star:{actor:star,x:190,y:145,size:.92,talking:talking('star',t),action:2,eyebrows:1},
   manager:{actor:manager,x:560,y:60,size:.98,flip:true,action:1,eyebrows:1},
  });return;
 }
 const push=ease((t-punch+.15)/.5),stood=t>=upWord.start;
 const cam={x:720+push*20,y:560-push*40,zoom:1.62+push*.3};
 const starAct=t<punch?(t<punch*.45?12:24):stood?(t<workWord.end+.3?28:9):17;
 const mgrAct=t<punch?(t<punch*.55?1:6):11;
 scene('apartment',cam,{
  star:{actor:star,x:190,y:145,size:.92,seated:!stood,action:starAct,eyebrows:t>=punch?2:1},
  manager:{actor:manager,x:560,y:60,size:.98,flip:true,talking:talking('manager',t),action:mgrAct,eyebrows:t>=punch?3:1},
 });
}
function tag(label,pay,u){c.font='76px Bebas';const w=c.measureText(label).width;c.fillStyle='#ff8fd0';c.beginPath();c.roundRect(60,320,w+60,96,18);c.fill();c.fillStyle='#14081f';c.fillText(label,90,395);
 if(pay&&u>.45){const k=clamp((u-.45)/.25);c.globalAlpha=k;c.font='92px Bebas';c.fillStyle='#7dff9a';c.strokeStyle='#000';c.lineWidth=12;c.lineJoin='round';c.strokeText(`+$${pay}`,W-300,460-k*30);c.fillText(`+$${pay}`,W-300,460-k*30);c.globalAlpha=1;}}
function flash(since){if(since<.1){c.fillStyle=`rgba(255,255,255,${.55-since*5.5})`;c.fillRect(0,0,W,H);}}
function gig(t){const i=Math.min(gigs.length-1,Math.floor((t-grind)/gigLen)),g=gigs[i],u=(t-grind-i*gigLen)/gigLen;
 scene(g.id,{...g.cam,zoom:g.cam.zoom*(1+.05*u)},{star:{actor:star,eyebrows:1,...g.star}});
 tag(g.label,g.pay,u);flash(u*gigLen);
}
// "Surround yourself with people": the manager runs the music video set, a dancer backs the popstar.
function crew(t){const u=(t-team)/(CLIP-team);
 scene('musicvideo',{x:930,y:520,zoom:1.3*(1+.05*u)},{
  manager:{actor:manager,x:220,y:110,size:.88,talking:talking('manager',t),action:t<team+.9?6:7,eyebrows:1},
  dancer:{actor:backup,x:860,y:70,size:.82,flip:true,action:31},
  star:{actor:star,x:560,y:40,size:1,flip:true,action:33},
 });
 tag('MUSIC VIDEO',teamPay,(t-team)/1.6);flash(t-team);
}
function cash(t){const s=`$${cashAt(t)}`;c.font='64px Bebas';const w=c.measureText(s).width;c.fillStyle='#0d0716cc';c.beginPath();c.roundRect(W-w-195,215,w+145,80,40);c.fill();c.fillStyle=cashAt(t)>startCash?'#7dff9a':'#ff6b6b';c.fillText(s,W-w-90,277);c.fillStyle='#ffe3a1';c.font='40px Bebas';c.fillText('CASH',W-w-170,270);}
function caption(t){const shown=words.filter(w=>w.start<=t);if(!shown.length)return;const cur=shown.at(-1);
 let i=words.indexOf(cur);while(i>0&&!/^[A-Z]/.test(words[i].text)&&words[i-1].speaker===cur.speaker&&words[i].start-words[i-1].end<.6&&words.indexOf(cur)-i<6)i--;
 const phrase=words.slice(i,words.indexOf(cur)+1);if(t-cur.end>1.2)return;
 const show=w=>w.text.replace(/fuck/i,'f*ck').toUpperCase();
 const lines=[];let row=[];c.font='104px Bebas';for(const w of phrase){if(c.measureText([...row,w].map(show).join(' ')).width>W-140&&row.length){lines.push(row);row=[];}row.push(w);}lines.push(row);
 const y0=1640-Math.min(lines.length,3)*110;lines.slice(-3).forEach((r,li)=>{const s=r.map(show).join(' '),w=c.measureText(s).width;let x=(W-w)/2;for(const word of r){const txt=show(word)+' ';c.lineWidth=16;c.strokeStyle='#000';c.lineJoin='round';c.strokeText(txt,x,y0+li*110);c.fillStyle=word===cur?(word.speaker==='star'?'#ff8fd0':'#ffd84a'):'#fff';c.fillText(txt,x,y0+li*110);x+=c.measureText(txt).width;}});}
function banner(){c.fillStyle='#0d0716cc';c.beginPath();c.roundRect(60,90,W-120,92,46);c.fill();c.font='58px Bebas';c.textAlign='center';c.fillStyle='#ffe3a1';c.fillText('REENACTED IN ESSENTIAL POPSTAR 2',W/2,155);c.textAlign='left';}
function vignette(){const g=c.createLinearGradient(0,H-560,0,H);g.addColorStop(0,'rgba(10,4,18,0)');g.addColorStop(1,'rgba(10,4,18,.75)');c.fillStyle=g;c.fillRect(0,H-560,W,560);}
function endCard(t){const u=t-CLIP;c.fillStyle=`rgba(14,6,22,${clamp(u/.4)*.92})`;c.fillRect(0,0,W,H);if(u<.3)return;const k=ease((u-.3)/.5),s=1+Math.sin(u*4)*.02;c.save();c.globalAlpha=k;c.translate(W/2,760);c.scale(s,s);c.save();c.beginPath();c.roundRect(-210,-210,420,420,90);c.clip();c.drawImage(icon,-210,-210,420,420);c.restore();c.restore();
 c.globalAlpha=k;c.textAlign='center';c.font='140px Bebas';c.fillStyle='#ffe3a1';c.fillText('ESSENTIAL POPSTAR 2',W/2,1150);c.font='84px Bebas';c.fillStyle='#fff';c.fillText('THE GRIND IS REAL',W/2,1270);c.fillStyle='#ff8fd0';c.font='76px Bebas';c.fillText('PLAY FREE NOW',W/2,1390);c.textAlign='left';c.globalAlpha=1;}
function render(t){
 c.resetTransform();c.fillStyle='#120a1e';c.fillRect(0,0,W,H);
 if(t>=team)crew(t);else if(t>=grind&&t<reply.start-.05)gig(t);else apartment(t);
 if(t>=reply.start-.05&&t<team)flash(t-reply.start+.05);
 vignette();
 if(t<CLIP){caption(t);banner();cash(t);}
 if(t>=CLIP)endCard(t);
}
if(preview){const shots=[.8,punch-.3,upWord.start+.3,...gigs.map((_,i)=>grind+(i+.6)*gigLen),reply.start+.4,team+.4,CLIP-.3,CLIP+1.5].filter(s=>s<T);for(let f=0;f<=Math.ceil(Math.max(...shots)*FPS);f++){const t=f/FPS;render(t);const hit=shots.find(s=>Math.round(s*FPS)===f);if(hit!==undefined)fs.writeFileSync(path.join(path.dirname(outPath),`preview-${hit.toFixed(1)}.png`),cv.toBuffer('image/png'));}process.exit(0);}
const ff=process.env.FFMPEG||'ffmpeg';
const proc=spawn(ff,['-y','-loglevel','error','-f','rawvideo','-pix_fmt','rgba','-s',`${W}x${H}`,'-r',`${FPS}`,'-i','pipe:0','-i',audioPath,'-t',`${T}`,'-c:v','libx264','-preset','medium','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-filter_complex',`[1:a]atrim=0:${CLIP},afade=t=out:st=${(CLIP-.4).toFixed(2)}:d=0.4,apad=whole_dur=${T}[a]`,'-map','0:v','-map','[a]','-movflags','+faststart',outPath],{stdio:['pipe','inherit','inherit']});
const done=new Promise((r,j)=>proc.on('close',n=>n?j(Error('ffmpeg '+n)):r()));
for(let f=0;f<T*FPS;f++){render(f/FPS);if(!proc.stdin.write(Buffer.from(c.getImageData(0,0,W,H).data)))await new Promise(r=>proc.stdin.once('drain',r));}
proc.stdin.end();await done;console.log('DONE',outPath);
