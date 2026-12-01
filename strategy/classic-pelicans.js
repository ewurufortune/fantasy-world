// The Streamer Awards: Streamer Life's night of the year, the top of the ladder. Held at the Arsht Center in mid-December.
// (The module keeps its old Vice City name, "pelicans", so saves and the ceremony screen keep working.)
// Nominations go out four weeks before: the five strongest in each category, read off the year's streaming numbers
// (classic-stream.js): followers gained this year, each platform's growth and the year's biggest single stream.
// On the night the winner is drawn from the nominees, strongly favouring the strongest.
// Once you're past a million followers you're invited, and the night has its own stream actions at the Arsht Center
// (classic-data/vice-city.js, ev:'awards'). Watch it from the map's button that week, or skip it and Next Week settles
// it quietly, with the results by mail.
import {internals as I} from './classic.js';
import {mail} from './classic-career.js';
import * as Stream from './classic-stream.js';

export const PELICANS={id:'pelicans',name:'Streamer Awards',short:'Streamer Awards',month:11,day:12};
const DAY=864e5,NOMINATE_DAYS=28,NIGHT_DAYS=7;
const CATEGORIES=[
 {key:'streamer',title:'Streamer of the Year'},
 {key:'twitch',title:'Twitch Streamer of the Year'},
 {key:'youtube',title:'YouTube Creator of the Year'},
 {key:'breakout',title:'Breakout Streamer'},
 {key:'moment',title:'Stream of the Year'},
];
// The year's other big streams, for Stream of the Year: who, and what it was.
const MOMENTS=[
 ['vc_kai-cenat','A month-long subathon'],['vc_ishowspeed','Running through an airport on three continents'],['vc_mrbeast','The 100-person hide and seek'],
 ['vc_pokimane','A 48-hour charity stream'],['vc_shroud','The tournament comeback'],['vc_jake-paul','Knocking out a streamer live'],
 ['vc_xqc','Eating every item on the diner menu'],['vc_ludwig','A world-record speedrun live'],['vc_duke-dennis','The Grove House move-in day'],
];

const date=s=>new Date(s.date);
const nightOf=year=>new Date(Date.UTC(year,PELICANS.month,PELICANS.day,12));
export function ensurePelicans(s){return s.pelicans=s.pelicans||{year:0,generated:false,viewed:false,categories:[],host:null};}

function draw(s,list){
 const w=list.map(n=>Math.pow(Math.max(1,n.strength),3)),total=w.reduce((a,b)=>a+b,0);
 let at=I.rng(s)*total;for(const [i,x] of w.entries()){if(at<x)return i;at-=x;}return 0;
}
const top5=list=>list.sort((a,b)=>b.strength-a.strength).slice(0,5);

/** Who's up in each category, from the year so far. */
function nominate(s,year){
 const st=Stream.ensureStream(s),yr=st.years[year]||{gained:0,best:null,byPlatform:{twitch:0,youtube:0}},w=s.week,name=s.player?.name||'You';
 const people=Stream.roster().filter(p=>!p.handle),growth=p=>Math.max(1,Stream.npcFollowers(p,w)-Stream.npcFollowers(p,Math.max(0,w-52)));
 const npc=(p,strength,artist='Streamer')=>({id:p.id,name:p.name,artist,isPlayer:false,strength});
 const you=(strength,extra={})=>strength>0?[{id:'player',name,artist:'You',isPlayer:true,strength,...extra}]:[];
 const firstYear=Object.keys(st.years).length<=1;
 const streamer=top5([...people.map(p=>npc(p,growth(p))),...you(yr.gained)]);
 const twitch=top5([...people.filter(p=>p.platform==='twitch').map(p=>npc(p,growth(p))),...you(yr.byPlatform?.twitch||0)]);
 const youtube=top5([...people.filter(p=>p.platform==='youtube').map(p=>npc(p,growth(p))),...you(yr.byPlatform?.youtube||0)]);
 const breakout=top5([...people.filter(p=>p.grade==='D'||p.grade==='C').map(p=>npc(p,growth(p))),...(firstYear?you(yr.gained):[])]);
 const moment=top5([...MOMENTS.map(([id,what],i)=>{const p=people.find(x=>x.id===id);return p?{id:`${id}:${i}`,name:what,artist:p.name,isPlayer:false,strength:Math.round(Stream.npcFollowers(p,w+i)*.02*(1+((i*7+year)%5)))}:null;}).filter(Boolean),
  ...(yr.best?[{id:'player',name:yr.best.what,artist:'You',isPlayer:true,strength:yr.best.viewers}]:[])]);
 const by={streamer,twitch,youtube,breakout,moment};
 return CATEGORIES.map(c=>{const nominees=by[c.key];return {key:c.key,title:c.title,nominees,winner:nominees.length?draw(s,nominees):-1};}).filter(c=>c.nominees.length);
}

/** Next Week: nominations a month out, and a night you skipped is settled once its week is over. */
export function pelicansWeek(s){
 const p=ensurePelicans(s),d=date(s),year=d.getUTCFullYear(),night=nightOf(year);
 if(p.generated&&!p.viewed&&d>=new Date(+nightOf(p.year)+NIGHT_DAYS*DAY))finishPelicans(s,{missed:true});
 if(year>p.year)Object.assign(p,{year,generated:false,viewed:false,categories:[],host:null});
 if(p.year===year&&!p.generated&&d>=new Date(night-NOMINATE_DAYS*DAY)&&d<new Date(+night+NIGHT_DAYS*DAY)){
  p.categories=nominate(s,year);p.generated=true;
  p.host=I.pick(s,['QTCinderella','Ludwig','Valkyrae','Vera Quinn']);
  const mine=p.categories.filter(c=>c.nominees.some(n=>n.isPlayer));
  if(mine.length)mail(s,'The Streamer Awards',`You're up for ${mine.length>1?'Streamer Awards':'a Streamer Award'}`,`You're nominated for ${mine.length} Streamer Award${mine.length>1?'s':''}: ${mine.map(c=>c.title).join(', ')}. The night is ${night.toLocaleDateString('en-US',{month:'long',day:'numeric',timeZone:'UTC'})} at The Fillmore Miami Beach.`);
 }
}
/** Is the night on this week? */
export function pelicansReady(s){
 const p=ensurePelicans(s);if(!p.generated||p.viewed)return false;
 const d=date(s),night=nightOf(p.year);
 return d>=new Date(night-NIGHT_DAYS*DAY)&&d<new Date(+night+NIGHT_DAYS*DAY);
}
/** The night as the ceremony screen shows it (the same shape as every other ceremony). */
export function pelicansView(s){
 const p=ensurePelicans(s);
 const t=new Map();
 for(const c of p.categories){for(const n of c.nominees){const k=n.isPlayer?'player':n.artist==='Streamer'?n.id:n.name;const x=t.get(k)||{id:k,name:n.isPlayer?s.player?.name||'You':n.artist==='Streamer'?n.name:n.artist,wins:0,nominations:0};x.nominations++;t.set(k,x);}
  const w=c.nominees[c.winner];if(w){const k=w.isPlayer?'player':w.artist==='Streamer'?w.id:w.name;t.get(k).wins++;}}
 return {id:'pelicans',name:PELICANS.name,short:PELICANS.short,year:p.year,host:p.host,
  categories:p.categories.map(c=>({title:c.title,kind:c.key,nominees:c.nominees.map(n=>({id:n.id,name:n.name,artist:n.artist,isPlayer:n.isPlayer,type:null})),winner:c.winner})),
  summary:[...t.values()].sort((a,b)=>b.wins-a.wins||b.nominations-a.nominations).slice(0,10)};
}
/** Hands out the night's Pelicans. Returns the ones you won. */
export function finishPelicans(s,{missed=false}={}){
 const p=ensurePelicans(s);if(!p.generated||p.viewed)I.fail('There is no ceremony to watch.');
 const won=p.categories.filter(c=>c.nominees[c.winner]?.isPlayer).map(c=>`${c.title} - Streamer Awards ${p.year}`);
 s.player.awards.push(...won);p.viewed=true;
 if(missed){const up=p.categories.filter(c=>c.nominees.some(n=>n.isPlayer)).length;
  if(up)mail(s,'The Streamer Awards',won.length?'You won at the Streamer Awards':'The Streamer Awards results',won.length?`You missed the night, but you won: ${won.map(x=>x.split(' - ')[0]).join(', ')}.`:`You missed the night. You were up for ${up}, and didn't win this year.`);}
 return won;
}
