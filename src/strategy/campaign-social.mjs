import {celebrityRank} from '../reach.mjs';
import {favorContext} from './tactic-encounters.mjs';
import {socialCopy,socialReplies,memeCaptions} from './social-copy.mjs';
import {quoteSetting} from './quotes.mjs';
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const handle=name=>'@'+String(name).toLowerCase().replace(/[^a-z0-9]/g,'');
const live=c=>c&&!['dead','removed'].includes(c.status);
const FEED_SIZE=5,FEED_GAP=3;
// Reactions queue up and appear together as an occasional feed, so each visit shows several things happening.
export function addCampaignSocial(s,cards,events,report){
 if(!s.annual||s.scenario!=='lovelace')return cards;
 const memory=s.socialFeed??={seen:[],pending:[],lastDay:-10,copy:{}};
 memory.copy??={};const player=s.characters.find(c=>c.id==='ivan');if(!player)return cards;
 const enqueue=p=>{if(memory.seen.includes(p.key)||memory.pending.some(x=>x.key===p.key))return;memory.pending.push({...p,day:s.day});};
 const member=id=>s.characters.find(c=>c.group===id&&live(c));
 const targetOf=e=>s.characters.find(c=>c.id===e.action?.target)||member(e.action?.target);
 const nameOf=e=>targetOf(e)?.name||s.groups.find(g=>g.id===e.action?.target)?.name||null;
 for(const e of events){
  const target=targetOf(e);
  if(e.promotion?.success){const r=s.musicCatalog?.find(r=>r.id===e.promotion.recordId),a=member(e.promotion.groupId);if(r&&a)enqueue({key:`promotion:${e.id}`,kind:'promotion',author:a,record:r,sourceId:e.id});}
  else if(e.action&&typeof e.success==='boolean'&&['fundraise','press','protest','petition'].includes(e.action.tactic)){enqueue({key:`tactic:${e.id}`,kind:!e.success?'declined':e.action.tactic==='fundraise'?'fundraiser':e.action.tactic,author:player,tactic:e.action.tactic,targetName:nameOf(e),sourceId:e.id});}
  else if(e.action&&typeof e.success==='boolean'&&['community','fraternize'].includes(e.action.tactic)&&target){enqueue({key:`tactic:${e.id}`,kind:e.success?(e.action.tactic==='community'?'thanks':'hangout'):'declined',author:e.success?target:player,tactic:e.action.tactic,targetName:target.name,favor:e.action.tactic==='community'?favorContext(e):null,sourceId:e.id});}
  else if(e.type==='alliance'&&/→\s*regime\b/.test(e.detail||'')){
   const name=e.title.replace(/ changes (personal allegiance|sides).*$/,''),g=s.groups.find(g=>g.name===name);
   const a=s.characters.find(c=>c.name===name)||s.characters.find(c=>c.group===g?.id&&c.side==='regime'&&live(c));
   if(a)enqueue({key:`alliance:${e.id}`,kind:'establishment',author:a,sourceId:e.id});
  }else if(e.type==='objective'&&/^Awarded:/.test(e.title))enqueue({key:`honor:${e.id}`,kind:'milestone',honor:e.title.replace(/^Awarded:\s*/,''),author:null,sourceId:e.id});
  // Rivals post about the player without naming them; the replies make it obvious.
  else if(e.type==='rivalry'&&e.rivalry){const kind={challenge:'rivalChallenge',pressure:'rivalPressure',won:'rivalWon',missed:'rivalMissed'}[e.rivalry.phase],rival=s.characters.find(c=>c.id===e.rivalry.rival);if(kind&&live(rival))enqueue({key:`rival:${e.id}`,kind,author:rival,sourceId:e.id});}
 }
 for(const r of s.musicCatalog||[])if(r.releasedDay!==null&&s.day>r.releasedDay&&s.day-r.releasedDay<=7&&r.projectBacking){const a=member(r.projectBacking.group);if(a)enqueue({key:`backing:${r.id}`,kind:'promotion',author:a,record:r});}
 for(const r of s.musicCatalog||[])if(r.releasedDay!==null&&s.day>r.releasedDay&&s.day-r.releasedDay<=7&&Number.isFinite(r.reviewScore))enqueue({key:`review:${r.id}`,kind:r.reviewScore>=7?'reviewGood':r.reviewScore>=4?'reviewMixed':'reviewLow',record:r,author:null});
 if(report)for(const r of (report.music?.entries||[]).filter(r=>r.rank&&(!r.last||r.rank<r.last)).slice(0,1))enqueue({key:`chart:${report.day}:${r.id}`,kind:'chart',record:(s.musicCatalog||[]).find(x=>x.id===r.id)||r,rank:r.rank,author:null});
 for(const q of (s.quotes||[]).filter(q=>!q.posted)){q.posted=true;enqueue({key:`quote:${q.id}`,kind:'quote',quote:q.text,where:quoteSetting(q,player.name),author:null});}
 // Some reactions also inspire fan art or a meme.
 for(const p of [...memory.pending]){if(memory.seen.includes(p.key)||p.extra)continue;const roll=hash(`${s.seed}:extra:${p.key}`)%3;
  if(roll===0&&['chart','promotion','reviewGood'].includes(p.kind)&&p.record)enqueue({key:`fanart:${p.key}`,kind:'fanart',record:p.record,author:null,extra:true});
  const trigger=p.kind==='reviewLow'?'reviewLow':p.kind==='declined'?'declined':p.kind==='burnerExposed'?'burnerExposed':null;
  if(trigger&&(roll===0||trigger==='burnerExposed'))enqueue({key:`meme:${p.key}`,kind:'meme',trigger,record:p.record,targetName:p.targetName,author:null,extra:true});}
 memory.pending=memory.pending.filter(p=>s.day-p.day<=10).slice(-24);
 const due=memory.pending.length>=3||memory.pending.some(p=>s.day-p.day>=4);
 if(s.day-memory.lastDay<FEED_GAP||!memory.pending.length||!due)return cards;
 const boss=s.characters.find(c=>c.id===s.alliances?.regime?.leader)?.name||'Lucian Grange';
 const posts=memory.pending.splice(0,FEED_SIZE).map(p=>post(s,memory,p,player,boss));
 memory.lastDay=s.day;memory.seen=[...memory.seen,...posts.map(p=>p.key)].slice(-240);
 const id=`social:feed:${s.day}:${posts[0].key}`;
 return [...cards,{id,day:s.day,category:'On your feed',social:{campaign:true,feed:true,platform:'twitter',id,day:s.day,player,posts},sourceId:posts[0].sourceId}];
}
function post(s,memory,p,player,boss){
 const seed=hash(`${s.seed}:${p.key}`);
 const pool=p.kind==='declined'?socialCopy.declined[p.tactic]||socialCopy.declined.default:p.kind==='thanks'&&socialCopy.favor[p.favor]?socialCopy.favor[p.favor]:p.kind==='burnerExposed'?socialCopy.burnerExposed[p.targetName?'target':'self']:socialCopy[p.kind];
 const copyKey=p.kind==='declined'?`declined:${p.tactic}`:p.kind;
 let variant=seed%pool.length;if(pool.length>1&&memory.copy[copyKey]===variant)variant=(variant+1)%pool.length;memory.copy[copyKey]=variant;
 const review=p.kind.startsWith('review');
 const fan=['Mika','Tee','Nessa','Rae','Jules','Dee','Liv','Kiki','Lou','Kai','Mina','Ash'][(seed>>>13)%12];
 const anonymous=['truthteller_88','justsaying.xo','notabot4real','quiet_observer'][(seed>>>7)%4];
 const name=p.author?.name||(review?['After Hours Reviews','The Listening Room','Stereo Notes'][seed%3]:['burnerShade','burnerDefend'].includes(p.kind)?anonymous:['fanart','meme','quote','burnerExposed'].includes(p.kind)?fan:'Chart Watch');
 const values={player:player.name,target:p.targetName||'them',song:p.song?`“${p.song}”`:`“${p.record?.name||''}”`,rank:p.rank,honor:p.honor,boss,author:name,quote:p.quote,where:p.where};
 const fill=text=>text.replace(/\{(\w+)\}/g,(_,k)=>values[k]??'');
 const replies=socialReplies[p.kind]||[],fans=['Mika','Tee','Nessa','Rae','Jules','Dee','Liv','Kiki','Lou','Kai','Mina','Ash'];
 const collab=['collabYes','collabNo'].includes(p.kind);
 const tier=celebrityRank(p.author),baseViews=({S:650000,A:350000,B:180000,C:80000,D:30000,E:10000})[tier]||10000;
 const views=Math.round(baseViews*(.8+(seed%401)/1000));
 const reach=1+Math.min(40,player.profile||0)/4;
 const media=p.kind==='fanart'?{type:'fanart',record:p.record}:p.kind==='meme'?{type:'meme',top:fill(memeCaptions[p.trigger][0]).toUpperCase(),bottom:fill(memeCaptions[p.trigger][1]).toUpperCase()}:null;
 return {key:p.key,kind:p.kind,media,sourceId:p.sourceId??null,name,handle:handle(name),author:p.author,record:p.record||null,score:review?p.record.reviewScore:null,text:fill(pool[variant]),sourceDay:p.day,
  reply:replies.length?{name:fans[seed%fans.length],text:fill(replies[(seed>>>3)%replies.length])}:null,
  ...(collab?{views}:{}),replies:collab?Math.round(views*(.001+(seed%20)/10000)):1+Math.round((seed%9)*reach),reposts:collab?Math.round(views*(.004+((seed>>>5)%40)/10000)):Math.round(((seed>>>5)%14)*reach),likes:collab?Math.round(views*(.04+((seed>>>9)%60)/1000)):3+Math.round(((seed>>>9)%60)*reach)};
}
