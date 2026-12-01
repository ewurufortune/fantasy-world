import {crewPeople} from './premium.js';
import {awardChart} from './chart-awards.js';
import {closeArtistWeek} from './artist-chart.js';
import {brandPeople,backingBusy,backingActive} from './project-backing.js';
import {GROUP_OFFERINGS,groupOffers} from './group-offerings.js';
import {trackCredit} from './featured-artists.js';
import {tourPeople} from './performances.js';
import {finishProductions} from './production.js';
import {releaseIdentity,songTitle,refreshReleases} from './music-releases.js';
// Music-industry simulation. Game balance, not Billboard's proprietary formula.
import {audienceSupport,isAudience} from './audience.js';
import {isClassic,classicAudience} from './classic-audience.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const hash=text=>{let n=2166136261;for(const c of String(text)){n^=c.charCodeAt(0);n=Math.imul(n,16777619);}return (n>>>0)/4294967296;};
const blank=()=>({streams:0,sales:0,revenue:0});
export const MUSIC_RULES={promotionCost:12,promotionDays:7,cooldownDays:14,maxBoost:1.5,streamFunds:1/100000,saleFunds:1/500};
export const rivalCredit=releaseIdentity;
function rival(i,week=0){const key=`rival-${week}-${i}`;return {id:key,name:songTitle(key),...rivalCredit(key),releasedWeek:week,base:150000+hash(key)*8500000};}
const promotionYear=day=>Math.floor(Math.max(0,day-1)/365)+1;
export const PROMOTION_RESOURCES={lean:{name:'Lean',people:6,cost:12,days:8},standard:{name:'Standard',people:12,cost:24,days:5},intensive:{name:'Intensive',people:20,cost:36,days:3}};
function resetPromotionYear(s){const m=s.music,year=promotionYear(s.day);if(m.promotionYear!==year){m.promotionYear=year;m.cooldowns={};m.groupUses={};m.uses={};}}
export function initializeMusic(s){
 if(!s.annual||s.scenario!=='lovelace')return;
 if(!s.music){s.music={lastDay:s.day,startedDay:s.day,weekStart:s.day+1,week:blank(),totals:blank(),reports:[],promotions:[],cooldowns:{},uses:{},stats:{},chartHistory:{},chart:[],chartDay:null,rivals:Array.from({length:120},(_,i)=>rival(i))};}
 s.music.productions??=[];s.music.pending??=[];s.music.groupUses??={};
 s.music.artistChart??=[];s.music.artistChartHistory??={};s.music.artistChartDay??=null;
 s.music.albumChart??=[];s.music.albumChartHistory??={};s.music.albumChartDay??=null;
 if(!s.music.albumRivals){const used=new Set();s.music.albumRivals=Array.from({length:240},(_,i)=>{const id=`album-0-${i}`,name=songTitle(id,used);used.add(name);const credit=rivalCredit(id);return {id,name,artist:credit.leadArtist,leadArtist:credit.leadArtist,releasedWeek:Math.floor(s.day/7),base:250+hash(id)*35000};});}
 resetPromotionYear(s);
 refreshReleases(s.music);
}
function event(s,title,detail,extra={}){s.log.push({id:s.nextId++,day:s.day,type:'music',title,detail,...extra});}
export function promotionType(g){
 if(!g||isAudience(g))return null;
 const offer=groupOffers(g.id,'music').find(o=>o.effect==='sales');
 return offer?{name:offer.name,description:offer.description,audience:GROUP_OFFERINGS[g.id].audience,boost:offer.bonus*2}:null;
}
export function promotionOptions(s,recordId){
 const record=(s.musicCatalog||[]).find(r=>r.id===recordId);
 const teamRemaining=Math.max(0,(s.music?.teamPostUntil?.[recordId]||0)-s.day);
 const team={group:'player-team',groupName:'Your team',name:'Social media posts',description:'Your team shares your release on social media.',boost:.08,cost:0,people:0,days:0,cooldown:7,remaining:teamRemaining,reason:!record||record.releasedDay===null?'Release this music first':teamRemaining?`Ready in ${teamRemaining} days`:null};
 return [team,...s.groups.filter(g=>promotionType(g)).map(g=>{
  const sameYear=s.music?.promotionYear===promotionYear(s.day);
  const type=promotionType(g),remaining=Math.max(0,(sameYear?s.music?.cooldowns[g.id]||0:0)-s.day),cooldown=MUSIC_RULES.cooldownDays*2**Math.min(20,sameYear?s.music?.groupUses?.[g.id]||0:0);
  const trust=clamp(s.groups.find(a=>a.name===type.audience)?.movement.legitimacy||0,0,100);
  const uses=sameYear?s.music?.uses[`${recordId}:${g.id}`]||0:0,boost=type.boost*(.75+trust/200)/Math.pow(1.5,uses);
  const pending=backingBusy(s,g.id);
  const reason=pending?'Promotion already being prepared':!record||record.releasedDay===null?'Release this music first':g.side!=='movement'?'Bring this group into your circle':g.disruption>0?'Group is disrupted':remaining?`Ready in ${remaining} days`:s.funds<MUSIC_RULES.promotionCost?'Not enough funds':null;
  return {group:g.id,groupName:g.name,...type,boost,cost:MUSIC_RULES.promotionCost,remaining,cooldown,reason};
 })];
}
export function promotionForecast(s,recordId,groupId,coordinator,resources='standard'){
 const option=promotionOptions(s,recordId).find(p=>p.group===groupId),tier=PROMOTION_RESOURCES[resources],c=s.characters.find(c=>c.id===coordinator);
 if(groupId==='player-team')return {...option,error:s.status!=='active'?'Campaign is not active':option.reason};
 const skills=(c?.skills||[]).filter(x=>['Organization','Negotiation','Public Speaking'].includes(x)).length;
 const days=tier?Math.max(2,tier.days-Math.min(2,skills)):0;
 const available=-brandPeople(s)-tourPeople(s)+crewPeople(s)-s.actions.reduce((n,a)=>n+a.people,0)-(s.music?.pending||[]).reduce((n,p)=>n+p.people,0)-(s.music?.productions||[]).reduce((n,p)=>n+p.people,0);
 const error=s.status!=='active'?'Campaign is not active':option?.reason||(!option?'Choose a group':!tier?'Choose resources':!c||c.side!=='movement'||c.status!=='available'?'Choose an available coordinator':s.funds<tier.cost?'Not enough funds':available<tier.people?'Not enough available crew':null);
 return {...option,...tier,name:option?.name,days,skills,error};
}
export function promoteMusic(s,recordId,groupId,coordinator,resources='standard'){
 initializeMusic(s);if(!s.music)throw Error('Promotion is only available in the music campaign.');
 const f=promotionForecast(s,recordId,groupId,coordinator,resources);if(f.error)throw Error(f.error);
 if(groupId==='player-team'){
  const a={id:s.nextId++,recordId,groupId,people:0,cost:0,name:f.name,description:f.description,boost:f.boost,start:s.day,end:s.day+MUSIC_RULES.promotionDays-1};
  s.music.promotions.push(a);s.music.teamPostUntil??={};s.music.teamPostUntil[recordId]=s.day+7;
  event(s,'Promotion launched','Your team shared your release on social media.',{promotion:{recordId,groupId,success:true}});return a;
 }
 const c=s.characters.find(c=>c.id===coordinator),id=s.nextId++;
 s.music.uses[`${recordId}:${groupId}`]=(s.music.uses[`${recordId}:${groupId}`]||0)+1;
 s.music.groupUses[groupId]=(s.music.groupUses[groupId]||0)+1;
 s.music.cooldowns[groupId]=s.day+f.days+f.cooldown;s.funds-=f.cost;
 const a={id,recordId,groupId,coordinator,people:f.people,cost:f.cost,name:f.name,description:f.description,end:s.day+f.days,boost:f.boost};
 s.music.pending.push(a);c.status='busy';c.until=a.end;
 event(s,'Promotion assigned',`${c.name}: ${a.name}. ${f.days} days · ${f.people} crew · ${f.cost} funds. Group cooldown after completion: ${f.cooldown} days.`);
 return a;
}
export function cancelPromotion(s,id){const a=s.music?.pending.find(p=>p.id===id);if(!a)return;const c=s.characters.find(c=>c.id===a.coordinator);if(c?.status==='busy'&&c.until===a.end){c.status='available';c.until=0;}s.music.pending=s.music.pending.filter(p=>p.id!==id);event(s,'Promotion recalled','Coordinator and people return. Spent funds and this year’s usage are not refunded.');}
function finishPromotions(s){
 for(const a of s.music.pending.filter(p=>p.end<=s.day)){
  const c=s.characters.find(c=>c.id===a.coordinator),g=s.groups.find(g=>g.id===a.groupId);
  const success=c?.side==='movement'&&c.status==='busy'&&c.until===a.end&&g?.side==='movement'&&!g.disruption;
  if(c?.status==='busy'&&c.until===a.end){c.status='available';c.until=0;}
  if(success){s.music.promotions.push({...a,start:s.day,end:s.day+MUSIC_RULES.promotionDays-1});event(s,'Promotion launched',`${a.name} is live for seven days. Your coordinator and crew are available again.`,{promotion:{recordId:a.recordId,groupId:a.groupId,success:true}});}
  else event(s,'Promotion interrupted',`${a.name} could not launch because the coordinator or group is no longer available. Crew are released; spent funds are not refunded.`);
 }
 s.music.pending=s.music.pending.filter(p=>p.end>s.day);
}
export function promotionBoost(s,record,day=s.day){
 const active=(s.music?.promotions||[]).filter(p=>p.start<=day&&p.end>=day&&(p.groupId==='player-team'||s.groups.some(g=>g.id===p.groupId&&g.side==='movement'&&!g.disruption))&&
 (p.recordId===record.id||(s.musicCatalog||[]).some(a=>a.id===p.recordId&&a.kind==='album'&&a.trackIds.includes(record.id))));
 const launch=(s.musicCatalog||[]).filter(r=>r.id===record.id||(r.kind==='album'&&r.trackIds.includes(record.id))).reduce((n,r)=>n+(r.releasedDay!==null&&day>=r.releasedDay&&day<r.releasedDay+7&&r.projectBacking?.effect==='sales'&&backingActive(s,r.projectBacking)?r.projectBacking.bonus:0),0);
 return Math.min(MUSIC_RULES.maxBoost,launch+active.reduce((n,p)=>n+p.boost,0));
}
export const chartPoints=(streams,sales)=>streams/1000+sales*.8;
export function rankMusic(m,candidates,limit=100,score=chartPoints){
 const previousRows=m.chart,previousHistory={...m.chartHistory};
 const previous=new Map(m.chart.map(r=>[r.id,r.rank]));
 const artistCounts=new Map();
 const rows=candidates.filter(r=>r.streams>0||r.sales>0).sort((a,b)=>score(b.streams,b.sales)-score(a.streams,a.sales)||a.id.localeCompare(b.id)).filter(r=>{if(r.owned||!r.leadArtist)return true;const count=artistCounts.get(r.leadArtist)||0;if(count>=2)return false;artistCounts.set(r.leadArtist,count+1);return true;}).slice(0,limit);
 m.chart=rows.map((r,i)=>{const old=m.chartHistory[r.id],last=previous.get(r.id)||null,rank=i+1;const entry={...r,rank,last,peak:Math.min(old?.peak||limit+1,rank),weeks:(old?.weeks||0)+1,weeksAtOne:(old?.weeksAtOne??(last===1?1:0))+(rank===1?1:0),weeksAtOneIncomplete:old?.weeksAtOneIncomplete===true||(old?.weeksAtOne===undefined&&old?.peak===1),movement:last?(last===rank?'same':last>rank?'up':'down'):(old?'reentry':'new')};m.chartHistory[r.id]={peak:entry.peak,weeks:entry.weeks,weeksAtOne:entry.weeksAtOne,weeksAtOneIncomplete:entry.weeksAtOneIncomplete};return entry;});
 m.chart=awardChart(m.chart,previousRows,previousHistory,score===albumUnits);
 return m.chart;
}
export const albumUnits=(streams,sales)=>sales+streams/1500;
function closeAlbumWeek(s){
 const m=s.music,week=Math.floor(s.day/7),used=new Set(m.albumRivals.map(r=>r.name));
 if(week>1)for(let i=0;i<3;i++){const id=`album-${week}-${week*3+i}`,credit=rivalCredit(id),name=songTitle(id,used);used.add(name);m.albumRivals.push({id,name,artist:credit.leadArtist,leadArtist:credit.leadArtist,releasedWeek:week,base:250+hash(id)*35000});}
 m.albumRivals=m.albumRivals.filter(r=>week-r.releasedWeek<104);
 // Retain enough distinct artists to fill a 200-position chart after artist caps.
 for(let i=0;m.albumRivals.length<240;i++){const id=`album-${week}-${10000+i}`;if(m.albumRivals.some(r=>r.id===id))continue;const credit=rivalCredit(id),name=songTitle(id,used);used.add(name);m.albumRivals.push({id,name,artist:credit.leadArtist,leadArtist:credit.leadArtist,releasedWeek:week,base:250+hash(id)*35000});}
 const candidates=m.albumRivals.map(r=>{const units=r.base*Math.max(.06,Math.exp(-(week-r.releasedWeek)/28))*(.85+hash(`${s.seed}:${r.id}:${week}`)*.3),sales=Math.round(units*.25),streams=Math.round(units*.75*1500);return {...r,owned:false,sales,streams,units:albumUnits(streams,sales)};});
 for(const a of (s.musicCatalog||[]).filter(r=>r.kind==='album'&&r.releasedDay!==null)){const v=m.stats[a.id]?.week||blank();candidates.push({id:a.id,name:a.name,artist:s.characters.find(c=>c.id==='ivan')?.name||'You',owned:true,streams:v.streams,sales:v.sales,units:albumUnits(v.streams,v.sales)});}
 const state={chart:m.albumChart,chartHistory:m.albumChartHistory};rankMusic(state,candidates,200,albumUnits);m.albumChart=state.chart;m.albumChartHistory=state.chartHistory;m.albumChartDay=s.day;
}
function closeWeek(s){
 const m=s.music,week=Math.floor(s.day/7),items=s.musicCatalog||[];
 if(week>1)m.rivals.push(...Array.from({length:3},(_,i)=>rival(i+week*3,week)));
 m.rivals=m.rivals.filter(r=>week-r.releasedWeek<52);
 // Keep an active field even in very long campaigns.
 for(let i=0;m.rivals.length<120;i++){const next=rival(10000+i,week);if(!m.rivals.some(r=>r.id===next.id))m.rivals.push(next);}
 refreshReleases(m);
 const candidates=m.rivals.map(r=>{const age=Math.max(0,week-r.releasedWeek),wave=.8+hash(`${s.seed}:${r.id}:${week}`)*.4,streams=Math.round(r.base*Math.max(.08,Math.exp(-age/18))*wave);return {id:r.id,name:r.name,...rivalCredit(r.id),owned:false,streams,sales:Math.round(streams/1100)};});
 const tracks=items.filter(r=>r.kind==='track'&&r.releasedDay!==null);
 for(const t of tracks){const v=m.stats[t.id]?.week||blank();candidates.push({id:t.id,name:t.name,artist:trackCredit(s,t),owned:true,streams:v.streams,sales:v.sales});}
 rankMusic(m,candidates);m.chartDay=s.day;closeAlbumWeek(s);closeArtistWeek(s);
 const entries=items.filter(r=>r.releasedDay!==null).map(r=>({id:r.id,name:r.name,kind:r.kind,...(m.stats[r.id]?.week||blank()),rank:(r.kind==='album'?m.albumChart:m.chart).find(c=>c.id===r.id)?.rank||null,last:(r.kind==='album'?m.albumChart:m.chart).find(c=>c.id===r.id)?.last||null}));
 const earned=m.week.revenue+(m.carry||0),payout=Math.floor(earned);m.carry=earned-payout;s.funds+=payout;
 m.reports.push({day:s.day,start:m.weekStart,...m.week,payout,entries});m.reports=m.reports.slice(-52);
 event(s,'Weekly music report',`${m.week.streams.toLocaleString('en-US')} streams · ${m.week.sales.toLocaleString('en-US')} sales · +${payout} funds. Hot 100, Billboard 200 and Artist 100 updated.`);
 m.week=blank();m.weekStart=s.day+1;for(const v of Object.values(m.stats))v.week=blank();
}
export function tickMusic(s){
 const m=s.music;if(!m||s.day<=m.lastDay)return;resetPromotionYear(s);finishPromotions(s);finishProductions(s);
 const items=s.musicCatalog||[],tracks=items.filter(r=>r.kind==='track'&&r.releasedDay!==null&&r.releasedDay<s.day),albums=items.filter(r=>r.kind==='album'&&r.releasedDay!==null&&r.releasedDay<s.day);
 // Classic mode has no industry groups: its own fans and buzz fill both roles.
 const classic=isClassic(s),support=clamp(classic?classicAudience(s):audienceSupport(s),0,100),fans=clamp(classic?classicAudience(s):s.groups.find(g=>g.id==='coreFans')?.movement.legitimacy||0,0,100);
 // Finite attention pool: releasing many tracks divides listeners, not unlimited free income.
 const pool=20000+support*support*90,attention=tracks.reduce((n,t)=>n+Math.max(.03,Math.exp(-(s.day-t.releasedDay)/80)),0);
 function add(r,streams,sales,revenue){const v=m.stats[r.id]??={total:blank(),week:blank(),today:blank()};v.today={streams,sales,revenue};for(const key of ['streams','sales','revenue']){v.total[key]+=v.today[key];v.week[key]+=v.today[key];}}
 let streamsToday=0,salesToday=0,revenueToday=0;
 for(const t of tracks){const weight=Math.max(.03,Math.exp(-(s.day-t.releasedDay)/80)),age=s.day-t.releasedDay,launch=age<=7?1.3:1;
  const streams=Math.round(pool*weight/Math.max(1,attention)*(t.quality||1)*launch*(1+promotionBoost(s,t))*(.92+hash(`${s.seed}:${t.id}:${s.day}`)*.16));
  const sales=Math.round(streams*(.00012+fans*.000003));const revenue=streams*MUSIC_RULES.streamFunds+sales*MUSIC_RULES.saleFunds;
  add(t,streams,sales,revenue);streamsToday+=streams;salesToday+=sales;revenueToday+=revenue;
 }
 for(const a of albums){const albumStreams=a.trackIds.reduce((n,id)=>n+(m.stats[id]?.today.streams||0)/Math.max(1,albums.filter(other=>other.trackIds.includes(id)).length),0),sales=Math.round((5+fans*1.5)*Math.exp(-(s.day-a.releasedDay)/100)*(1+promotionBoost(s,a))/Math.max(1,albums.length)),revenue=sales*.02;
  add(a,Math.floor(albumStreams),sales,revenue);salesToday+=sales;revenueToday+=revenue; // Album streams are a roll-up, never paid or totalled twice.
 }
 const daily={streams:streamsToday,sales:salesToday,revenue:revenueToday};for(const key of Object.keys(daily)){m.totals[key]+=daily[key];m.week[key]+=daily[key];}
 m.lastDay=s.day;m.promotions=m.promotions.filter(p=>p.end>=s.day);
 if(s.day%7===0)closeWeek(s);
}
