import {brandPeople,backingForecast,backingActive,reserveBacking} from './project-backing.js';
import {featuredArtistOptions} from './featured-artists.js';
import {tourPeople} from './performances.js';
import {crewPeople} from './premium.js';
export const PRODUCTION_BUDGETS={lean:{name:'Lean',cost:12,days:7,albumDays:30,people:2,quality:.85},standard:{name:'Standard',cost:24,days:5,albumDays:23,people:4,quality:1},premium:{name:'Premium',cost:40,days:3,albumDays:16,people:6,quality:1.15}};
export function productionForecast(s,id,coordinator,budget='standard',features=[],backing=null){
 const r=(s.musicCatalog||[]).find(r=>r.id===id),c=s.characters.find(c=>c.id===coordinator),tier=PRODUCTION_BUDGETS[budget],support=backingForecast(s,backing,'music');
 const options=featuredArtistOptions(s),guests=Array.isArray(features)?features.map(id=>options.find(c=>c.id===id)):[],featureError=!Array.isArray(features)||features.length>2||new Set(features).size!==features.length?'Choose up to two different featured artists':features.length&&r?.kind!=='track'?'Features are added to tracks only':guests.some(c=>!c||c.reason)?'Choose available artists from allied groups':null;
 const featureCost=guests.reduce((n,c)=>n+(c?.fee||0),0),cost=(tier?.cost||0)+featureCost+support.cost;
 const skills=(c?.skills||[]).filter(x=>['Writing','Organization','Technology'].includes(x)).length;
 const days=tier?Math.max(r?.kind==='album'?14:2,(r?.kind==='album'?tier.albumDays:tier.days)-Math.min(2,skills)):0;
 const people=-brandPeople(s)-tourPeople(s)+crewPeople(s)-s.actions.reduce((n,a)=>n+a.people,0)-(s.music?.pending||[]).reduce((n,a)=>n+a.people,0)-(s.music?.productions||[]).reduce((n,a)=>n+a.people,0);
 const error=s.status!=='active'?'Campaign is not active':!r?'Choose a record':r.releasedDay!==null?'Already released':r.productionState==='ready'?'Already produced':s.music?.productions?.some(a=>a.recordId===id)?'Already in production':!tier?'Choose a budget':!c||c.side!=='movement'||c.status!=='available'?'Choose an available producer':r.kind==='album'&&r.trackIds.some(id=>{const t=s.musicCatalog.find(t=>t.id===id);return !t||(t.releasedDay===null&&t.productionState!=='ready');})?'Finish producing every album track first':featureError?featureError:support.error?support.error:s.funds<cost?'Not enough funds':people<tier.people+support.people?'Not enough available people':null;
 return {...tier,people:(tier?.people||0)+support.people,backing:support.backing,cost,featureCost,guests,days,error};
}
export function startProduction(s,id,coordinator,budget,features=[],backing=null){
 const f=productionForecast(s,id,coordinator,budget,features,backing);if(f.error)throw Error(f.error);
 const c=s.characters.find(c=>c.id===coordinator),r=s.musicCatalog.find(r=>r.id===id),a={id:s.nextId++,recordId:id,coordinator,end:s.day+f.days,people:f.people,cost:f.cost,quality:f.quality,backing:f.backing,features:f.guests.map(c=>({id:c.id,name:c.name,fee:c.fee})),reserved:[...new Set([coordinator,...features])]};
 reserveBacking(s,a.backing,a.end);s.music.productions??=[];s.music.productions.push(a);s.funds-=f.cost;for(const id of a.reserved){const guest=s.characters.find(c=>c.id===id);guest.status='busy';guest.until=a.end;}r.productionState='producing';
 s.log.push({id:s.nextId++,day:s.day,type:'music',title:'Production started',detail:`${r.name} · ${c.name} · ${f.days} days · ${f.cost} funds.`});
}
export function cancelProduction(s,id){const a=s.music?.productions?.find(a=>a.id===id);if(!a)return;const c=s.characters.find(c=>c.id===a.coordinator),r=s.musicCatalog.find(r=>r.id===a.recordId);for(const id of a.reserved||[a.coordinator]){const guest=s.characters.find(c=>c.id===id);if(guest?.status==='busy'&&guest.until===a.end){guest.status='available';guest.until=0;}}if(r)r.productionState='draft';s.music.productions=s.music.productions.filter(x=>x.id!==id);}
export function finishProductions(s){
 for(const a of (s.music.productions||[]).filter(a=>a.end<=s.day)){
  const c=s.characters.find(c=>c.id===a.coordinator),r=s.musicCatalog.find(r=>r.id===a.recordId),ok=c?.side==='movement'&&c.status==='busy'&&c.until===a.end&&(a.features||[]).every(f=>{const guest=s.characters.find(c=>c.id===f.id);return guest&&guest.side!=='regime'&&guest.status==='busy'&&guest.until===a.end;});
  for(const id of a.reserved||[a.coordinator]){const guest=s.characters.find(c=>c.id===id);if(guest?.status==='busy'&&guest.until===a.end){guest.status='available';guest.until=0;}}
  if(r){r.productionState=ok?'ready':'draft';if(ok){r.quality=a.quality;r.producedDay=s.day;r.featuredArtists=a.features||[];r.projectBacking=backingActive(s,a.backing)?a.backing:null;r.reviewBonus=r.projectBacking?.effect==='reviews'?r.projectBacking.bonus:0;}}
  if(ok&&a.backing&&!r?.projectBacking)s.log.push({id:s.nextId++,day:s.day,type:'music',title:'Backing withdrawn',detail:`${a.backing.groupName} could not support “${r?.name}”. The record is complete without its ${a.backing.effect} bonus.`});
  s.log.push({id:s.nextId++,day:s.day,type:'music',title:ok?'Production complete':'Production interrupted',detail:`${r?.name||'Record'}${ok?' is ready to release.':' needs a new producer.'}`});
 }
 s.music.productions=(s.music.productions||[]).filter(a=>a.end>s.day);
}
