import {useEffect,useState} from 'react';
import {C,clone} from './ui';
import * as Star from '../../strategy/classic-star.js';
import * as Stream from '../../strategy/classic-stream.js';
import * as Big from '../../strategy/classic-stream-big.js';
import {pickShowcase} from '../../strategy/classic-stream-showcase.js';
import {saveClassic} from './classic-store';
import {generateRandomCharacter} from '../random-character.mjs';

// Development on the web only (App.tsx ?showcase=…): a real Fantasy World career on a save set up so that the next
// Next Week brings one kind of weekly showcase moment. Press Next week and it plays, then the steward's ledger.
//  ?showcase=premiere|irl24|charity|subathon|fightcard|festival   your Great Quest's night (with a companion and a patron house)
//  ?showcase=milestone      passing 1,000 bannermen, which opens Bilbo's Birthday Party in Hobbiton
//  ?showcase=milestone100k  passing 100K bannermen (the great bards sing it)
//  ?showcase=twitchcon      a great event opening on the map
//  ?showcase=callout|raid|rivalwin|heat|unban   feuds, a rival's crowd sent your way, a won feud, a scandal dying down, banishment lifted
//  ?showcase=switch|switchbig|switchback   a crown asking for your sworn oath at 25K and at 150K, and Westeros's offer to a Continent hero
// (The format ids and realm keys twitch/youtube/kick are the template's internal names for the formats and realms.)
const ST:any=Star,SR:any=Stream,BG:any=Big;
const seeded=(seed:number)=>()=>((seed=Math.imul(seed^seed>>>15,2246822507)+1|0)>>>0)/4294967296;
const LOOK=generateRandomCharacter(seeded(11)) as any;
const BIG=['premiere','irl24','charity','subathon','fightcard','festival'];
const AT:Record<string,number>={premiere:2000,irl24:3000,charity:8000,subathon:40000,fightcard:150000,festival:1.2e6};

function base(followers:number){
 const s=(C as any).createClassicGame({name:'Nova',seed:5,startDate:'2026-12-07T12:00:00Z'});
 ST.ensureStar(s);const st=SR.ensureStream(s);
 s.player.money=5e6;st.followers.twitch=followers;st.followers.youtube=Math.round(followers*.2);
 const total=SR.totalFollowers(s);
 st.milestones=SR.MILESTONES.filter((m:number)=>m<=total);
 // Events you're past have already run this year, so they don't open again this week.
 for(const e of SR.STREAM_EVENTS)if(!e.awards&&total>=e.at)st.events[e.id]={from:s.week-30,to:s.week-28,year:2026,edition:1};
 st.showcase={last:{},keys:[]};
 // Platform offers are their own previews (?showcase=switch…): everywhere else they've already been made.
 st.switchTiers=SR.SWITCH_TIERS.map((_:any,i:number)=>i);
 s.playerIdentity={profile:{name:'Nova',created:true},appearance:{...LOOK}};
 return s;
}
/** Tries the save's dice until the next week brings the wanted moment. */
function until(s:any,want:(w:any,sc:any)=>boolean){
 for(let r=1;r<600;r++){const t=(C as any).normalizeClassic(clone(s));t.rng=r;const w=(C as any).nextWeek(t);const sc=pickShowcase(t,w);if(want(w,sc)){s.rng=r;return s;}}
 return s;
}
const has=(type:string)=>(w:any,sc:any)=>sc.scenes.some((x:any)=>x.type===type);
export function showcaseSave(state:string){
 if(BIG.includes(state)){
  const s=base(AT[state]);
  const guest=BG.guestOptions(s).find((g:any)=>g.reach)?.id||null;
  BG.planBigStream(s,{format:state,guest,sponsor:state==='charity'?'none':state==='subathon'?'chair':'drink'});
  s.stream.big.week=s.week;s.stream.big.hype=8;
  return s;
 }
 switch(state){
  case 'milestone':{const s=base(800);s.stream.followers.twitch=850;s.stream.followers.youtube=160;return s;}
  case 'milestone100k':{const s=base(80000);s.stream.followers.twitch=85000;s.stream.followers.youtube=16000;return s;}
  case 'twitchcon':{const s=base(9000);s.stream.followers.twitch=9000;s.stream.followers.youtube=1200;delete s.stream.events.twitchcon;s.stream.milestones=[100,1000,5000];return s;}
  case 'callout':return until(base(20000),has('callout'));
  case 'switch':{const s=base(30000);s.stream.switchTiers=[0];return s;}
  case 'switchbig':{const s=base(200000);s.stream.switchTiers=[0,1];return s;}
  case 'switchback':{const s=base(30000);const st=s.stream;st.platform='kick';st.followers.kick=28000;st.followers.twitch=9000;st.switchTiers=[0];return s;}
  case 'raid':{const s=base(30000);s.stream.allies=['vc_pokimane','vc_valkyrae','vc_shroud','vc_xqc'];s.stream.rivalCool=s.week+6;s.stream.milestones=SR.MILESTONES.filter((m:number)=>m<=1e6);for(const e of SR.STREAM_EVENTS)if(!e.awards)s.stream.events[e.id]={from:s.week-30,to:s.week-28,year:2026,edition:1};return until(s,has('raid'));}
  case 'rivalwin':{const s=base(30000),w=s.week;const p=SR.roster().map((x:any)=>({...x,f:SR.npcFollowers(x,w+1)})).filter((x:any)=>x.platform==='twitch'&&!x.handle&&x.f>40000).sort((a:any,b:any)=>a.f-b.f)[0];
   s.stream.rival={id:p.id,name:p.name,platform:'twitch',status:'beef',since:w-3,beefFrom:w-1,reason:'callout'};s.stream.followers.twitch=Math.ceil(p.f*1.02);
   s.stream.milestones=SR.MILESTONES.filter((m:number)=>m<=SR.totalFollowers(s)*1.05);return s;}
  case 'heat':{const s=base(15000);s.stream.heat=1;return s;}
  case 'unban':{const s=base(15000);s.stream.banUntil=s.week-1;return s;}
 }
 return base(2000);
}
export default function ShowcasePreview({state,render}:{state:string;render:()=>any}){
 const [ready,setReady]=useState(false);
 useEffect(()=>{void saveClassic(4,showcaseSave(state)).then(()=>setReady(true));},[]);
 return ready?render():null;
}
