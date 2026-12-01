// Classic chart moments: the data behind the chart reveal, first-week tracker,
// chart run graph and certification plaques.
//
// This is an adapter. It reads the sales engine's contract (src/classic/sales-types.ts,
// docs/classic-sales.md) when a save carries it: p.sales.weeks, p.sales.firstWeek and
// s.sales.certifications. Otherwise it derives the same shapes from the older fields.
// The screens only ever see the shapes below.
//
// State kept here lives in s.chartMoments so it never collides with engine fields:
//   history: {[packageId]: [{week, position|null, units}]}  one entry per tracking week
//   plaques: {[plaqueKey]: weekAwarded}                       plaques already presented
import {nextWeek,findPackage} from './classic.js';
import {certifications} from './classic-career.js';
import {CHART_FLOOR} from './classic-sales.js';
import {weekLabel} from './classic-dates.js';

export const CHART_LIMIT={'Studio Recording':100,Album:200};
export const CHART_NAME={'Studio Recording':'Hot 100',Album:'Billboard 200'};
const CHARTED=new Set(Object.keys(CHART_LIMIT));
const last=a=>a&&a.length?a[a.length-1]:0;

// Small seeded noise so projections and splits stay stable for a given release and week.
function hash(text){let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function noise(seed){let x=hash(seed)||1;return ()=>{x^=x<<13;x>>>=0;x^=x>>17;x^=x<<5;x>>>=0;return x/4294967296;};}

export function ensureMoments(s){
 if(!s.chartMoments||typeof s.chartMoments!=='object')s.chartMoments={v:1,history:{},plaques:{}};
 s.chartMoments.history||={};s.chartMoments.plaques||={};
 return s.chartMoments;
}

// ---------- chart history ----------
// Engine contract: p.sales.weeks[] (SongWeek / AlbumWeek), one row per tracking week.
function engineHistory(p){const w=p.sales?.weeks;return Array.isArray(w)&&w.length?w.map(e=>({week:e.week,position:e.position??null,units:e.units??e.points??0,row:e})):null;}
function historyOf(s,p){
 const own=engineHistory(p);if(own)return own;
 const kept=ensureMoments(s).history[p.id];if(kept?.length)return kept;
 // Older saves: rebuild what we can from weekly sales and the current chart line.
 const sales=p.weeklySales||[],limit=CHART_LIMIT[p.type]||100,start=(p.releaseWeek??(s.week-sales.length));
 return sales.map((units,i)=>({week:start+i+1,position:i===sales.length-1&&p.currentPosition<=limit?p.currentPosition:null,units}));
}

// Call right after Classic's nextWeek. Records the week and works out what to celebrate.
export function recordWeek(s,report){
 const m=ensureMoments(s);
 for(const p of s.packages.released){
  if(!CHARTED.has(p.type)||!p.weeklySales?.length)continue;
  const limit=CHART_LIMIT[p.type],list=m.history[p.id]||(m.history[p.id]=[]);
  if(list.length&&last(list).week===s.week)continue;
  list.push({week:s.week,position:p.currentPosition<=limit?p.currentPosition:null,units:last(p.weeklySales)});
 }
 const moments={reveal:revealFor(s,report),plaques:newPlaques(s)};
 if(report)report.moments=moments;
 return moments;
}

export function chartRun(s,id){
 const p=findPackage(s,id);if(!p||!CHARTED.has(p.type))return null;
 const limit=CHART_LIMIT[p.type],points=historyOf(s,p).map(e=>({...e,when:weekLabel(s,e.week),whenShort:weekLabel(s,e.week,{short:true})}));
 const charted=points.filter(e=>e.position);
 const peak=charted.length?Math.min(...charted.map(e=>e.position)):null;
 return {
  id:p.id,name:p.name,type:p.type,chart:CHART_NAME[p.type],limit,points,peak,
  debut:charted[0]?.position??null,
  weeksOnChart:charted.length,
  weeksAtPeak:peak?charted.filter(e=>e.position===peak).length:0,
  weeksAtOne:charted.filter(e=>e.position===1).length,
  current:p.currentPosition<=limit?p.currentPosition:null,
  totalUnits:p.totalSales||points.reduce((t,e)=>t+(e.units||0),0),
  bestWeek:points.reduce((b,e)=>Math.max(b,e.units||0),0),
 };
}

// ---------- unit splits ----------
// Albums: pure sales / stream-equivalent / track-equivalent units.
// Songs: chart points from streaming / radio / downloads.
export function unitSplit(p,units,week=0){
 const r=noise(`${p.id}:split:${week}`),hype=Math.min(400,p.hype||0)/400;
 if(p.type==='Album'){
  const pure=Math.min(.62,.22+hype*.18+r()*.14+(p.criticScore||60)/1000),track=.04+r()*.04;
  const parts=[{key:'pure',label:'Pure sales',share:pure},{key:'stream',label:'Streams (SEA)',share:1-pure-track},{key:'track',label:'Tracks (TEA)',share:track}];
  return withValues(parts,units);
 }
 const radio=(p.genre==='Country'?.28:.12)+r()*.12+hype*.05,downloads=.03+r()*.04;
 return withValues([{key:'stream',label:'Streaming',share:1-radio-downloads},{key:'radio',label:'Radio',share:radio},{key:'download',label:'Downloads',share:downloads}],units);
}
function withValues(parts,units){let left=units;return parts.map((x,i)=>{const value=i===parts.length-1?left:Math.round(units*x.share);left-=value;return {...x,value};});}
// Splits straight from an engine week row (or a chart row carrying the same fields).
// Songs follow the Hot 100 formula: premium + free × 0.5, radio × 0.35, downloads × 150.
function engineSplit(p,e){
 if(!e)return null;
 let parts;
 if(p.type==='Album'){
  if(e.pure==null&&e.streamUnits==null)return null;
  parts=[{key:'pure',label:'Pure sales',value:e.pure||0},{key:'stream',label:'Streams (SEA)',value:e.streamUnits||0},{key:'track',label:'Tracks (TEA)',value:e.trackUnits||0}];
 }else{
  const st=e.streams,radio=typeof e.radio==='object'?e.radio?.audience:e.radio;
  if(st==null&&radio==null&&e.downloads==null)return null;
  const streaming=typeof st==='object'?(st.premium||0)+(st.free||0)*.5:(st||0);
  parts=[{key:'stream',label:'Streaming',value:Math.round(streaming)},{key:'radio',label:'Radio',value:Math.round((radio||0)*.35)},{key:'download',label:'Downloads',value:Math.round((e.downloads||0)*150)}];
 }
 const total=parts.reduce((a,x)=>a+x.value,0)||1;
 return parts.map(x=>({...x,share:x.value/total}));
}

// ---------- first-week tracker ----------
// A release is "tracking" from release day until its first chart week is published.
export function trackingReleases(s){return s.packages.released.filter(p=>CHARTED.has(p.type)&&!(p.weeklySales||[]).length);}

// Runs next week on a copy to learn where the release will actually land, so the
// projections converge on the real number. Anything the player does before advancing
// (a promo, a campaign) changes the copy too, so the projections move with it.
function simulatedFirstWeek(s,p){
 try{
  const copy=JSON.parse(JSON.stringify(s));copy.chartMoments=undefined;
  const r=nextWeek(copy),q=findPackage(copy,p.id);
  return {units:last(q?.weeklySales)||0,position:q&&q.currentPosition<=CHART_LIMIT[p.type]?q.currentPosition:null,bubbling:q?.sales?.chart?.bubbling||null,report:r};
 }catch{return {units:Math.round((p.possibleWeeklySales||0)*.8),position:null};}
}

export const TRACKER_DAYS=[
 {key:'fri',label:'Fri',title:'Release day',spread:.34},
 {key:'mon',label:'Mon',title:'Monday update',spread:.19},
 {key:'tue',label:'Tue',title:'Tuesday update',spread:.11},
 {key:'wed',label:'Wed',title:'Wednesday update',spread:.06},
 {key:'thu',label:'Thu',title:'Final projection',spread:.025},
];
export function firstWeek(s,id,simulate=simulatedFirstWeek){
 const p=findPackage(s,id);if(!p||!CHARTED.has(p.type))return null;
 // Engine contract: p.sales.firstWeek {metric, projected{low,high}, days[{day,low,high}] cumulative, final, split}.
 const fw=p.sales?.firstWeek,engine=fw&&Array.isArray(fw.days)&&fw.days.length?fw:null;
 const sim=simulate(s,p),truth=engine?(engine.projected.low+engine.projected.high)/2:sim.units;
 const r=noise(`${p.id}:fw:${s.week}`);
 // The midpoint starts off by up to ±18% and walks toward the real figure each day.
 let drift=(r()-.5)*.36;
 const days=engine?engine.days.map((d,i)=>({key:d.day,label:d.day,title:i===engine.days.length-1?'Full week':`${d.day} so far`,low:d.low,high:d.high,mid:round((d.low+d.high)/2),change:null}))
  :TRACKER_DAYS.map((d,i)=>{const mid=truth*(1+drift);drift*=.42+r()*.12;const low=round(mid*(1-d.spread)),high=round(mid*(1+d.spread));return {...d,low,high,mid:round(mid),change:i?0:null};});
 days.forEach((d,i)=>{if(i)d.change=d.mid/days[i-1].mid-1;});
 const final=days[days.length-1];
 const split=(engine?.split&&engineSplit(p,engine.split))||unitSplit(p,final.mid,s.week);
 const position=sim?.position??null;
 return {id:p.id,name:p.name,type:p.type,chart:CHART_NAME[p.type],days,final,split,position,cumulative:!!engine,
  headline:`Projected ${compact(final.low)}–${compact(final.high)} ${p.type==='Album'?'units':'chart points'}`,
  outlook:position?(position===1?`On course to debut at #1 on the ${CHART_NAME[p.type]}`:position<=10?`Tracking for a top 10 debut (around #${position})`:`Tracking for a debut around #${position}`)
   :sim?.bubbling?`Tracking for #${sim.bubbling} on Bubbling Under, just outside the Hot 100`
   :`Tracking well short of the ${CHART_NAME[p.type]}: it takes about ${compact(p.type==='Album'?CHART_FLOOR.billboard200:CHART_FLOOR.bubbling)} ${p.type==='Album'?'units':'chart points'} a week to chart`};
}
// Rounds projections the way trackers post them: 3 significant figures.
function round(n){if(n<1000)return Math.round(n);const m=Math.pow(10,Math.floor(Math.log10(n))-2);return Math.round(n/m)*m;}
export function compact(n){const a=Math.abs(n||0);const f=(v,u)=>`${v>=100?Math.round(v):v>=10?v.toFixed(1).replace(/\.0$/,''):v.toFixed(2).replace(/0$/,'').replace(/\.0$/,'')}${u}`;return a>=1e9?f(n/1e9,'B'):a>=1e6?f(n/1e6,'M'):a>=1e3?f(n/1e3,'K'):String(Math.round(n||0));}

// ---------- chart reveal ----------
// Picks this week's most exciting player entry and the slice of the chart to count down.
function excitement(r){return (r.rank===1?1000:0)+(r.movement==='new'?300:0)+(r.rank<=10?200:0)+(r.peak===r.rank&&r.movement!=='same'?120:0)+(r.last&&r.last>r.rank?(r.last-r.rank)*2:0)+(100-Math.min(100,r.rank));}
export function revealFor(s,report){
 const rows=[...(s.music?.chart||[]).map(r=>({...r,chartType:'Studio Recording'})),...(s.music?.albumChart||[]).map(r=>({...r,chartType:'Album'}))];
 // Worth a reveal: a debut, a re-entry, a #1, a new peak, or breaking into the top 10. Plain drops are not.
 const mine=rows.filter(r=>r.owned&&(r.movement==='new'||r.movement==='reentry'||r.rank===1||(r.peak===r.rank&&r.last&&r.last>r.rank)||(r.rank<=10&&(!r.last||r.last>10))));
 if(!mine.length)return null;
 const focus=mine.sort((a,b)=>excitement(b)-excitement(a))[0];
 const chart=(focus.chartType==='Album'?s.music.albumChart:s.music.chart)||[];
 const from=focus.rank<=10?1:focus.rank-4,to=focus.rank<=10?10:focus.rank+3;
 const slice=chart.filter(r=>r.rank>=from&&r.rank<=to).map(r=>({id:r.id,rank:r.rank,name:r.name,artist:r.artist,last:r.last,peak:r.peak,weeks:r.weeks,movement:r.movement,owned:r.owned,units:r.units||r.points||r.streams||0}));
 const p=findPackage(s,focus.id),units=focus.units||focus.points||focus.streams||0;
 const run=chartRun(s,focus.id),firstOne=focus.rank===1&&(run?.weeksAtOne||1)===1&&!s.packages.released.some(x=>x.id!==focus.id&&x.type===focus.chartType&&x.peakPosition===1);
 const badge=badgeFor(focus,run?.weeksAtOne||0);
 const split=p?(engineSplit(p,focus)||engineSplit(p,last(p.sales?.weeks))||unitSplit(p,units,s.week)):[];
 return {
  chart:CHART_NAME[focus.chartType],chartType:focus.chartType,week:s.week,when:weekLabel(s,s.week),rows:slice,
  focus:{id:focus.id,rank:focus.rank,name:focus.name,artist:focus.artist,last:focus.last,peak:focus.peak,weeks:focus.weeks,movement:focus.movement,units,badge,split,weeksAtOne:run?.weeksAtOne||0,firstNumberOne:firstOne},
  post:postFor(s,focus,badge,units,split,firstOne,run),
  celebrate:focus.rank<=10||focus.movement==='new',
 };
}
export function badgeFor(r,weeksAtOne=0){
 if(r.rank===1&&r.movement==='new')return {kind:'debut1',label:'DEBUTS AT #1'};
 if(r.rank===1&&r.last===1)return {kind:'hold1',label:'STAYS #1'};
 if(r.rank===1&&weeksAtOne>1)return {kind:'back1',label:'BACK TO #1'};
 if(r.rank===1)return {kind:'top',label:r.last?`▲ ${r.last-1} TO #1`:'NEW #1'};
 if(r.movement==='new')return {kind:'new',label:'NEW'};
 if(r.movement==='reentry')return {kind:'re',label:'RE-ENTRY'};
 if(r.last&&r.last>r.rank)return {kind:'up',label:`▲ ${r.last-r.rank}`};
 if(r.last&&r.last<r.rank)return {kind:'down',label:`▼ ${r.rank-r.last}`};
 return {kind:'same',label:'—'};
}
const ordinal=n=>{const v=n%100;return n+(v>=11&&v<=13?'th':({1:'st',2:'nd',3:'rd'}[n%10]||'th'));};
function postFor(s,f,badge,units,split,firstOne,run){
 const chart=f.chartType==='Album'?'Billboard 200':'Hot 100',kind=f.chartType==='Album'?'album':'song',unit=f.chartType==='Album'?'units':'chart points';
 const lead=badge.kind==='debut1'?`debuts at #1 on the ${chart}`:badge.kind==='hold1'?`spends a ${ordinal(run?.weeksAtOne||2)} week at #1 on the ${chart}`:badge.kind==='back1'?`returns to #1 on the ${chart} for a ${ordinal(run?.weeksAtOne||2)} week`:badge.kind==='top'?`climbs to #1 on the ${chart}`:f.movement==='new'?`debuts at #${f.rank} on the ${chart}`:f.movement==='reentry'?`re-enters the ${chart} at #${f.rank}`:f.peak===f.rank&&f.last?`rises to a new peak of #${f.rank} on the ${chart}`:f.last&&f.last>f.rank?`climbs ${f.last-f.rank} spots to #${f.rank} on the ${chart}`:`holds at #${f.rank} on the ${chart}`;
 const lines=[`${f.artist}'s “${f.name}” ${lead}${f.movement==='new'?` with ${compact(units)} ${unit}`:''}.`];
 if(firstOne)lines.push(`It's their first #1 ${kind}.`);
 const top=split.slice().sort((a,b)=>b.value-a.value)[0];
 const facts=split.map(x=>`${x.label}: ${compact(x.value)}`);
 return {account:'Poppywood Chart Data',handle:'@poppychartdata',text:lines.join(' '),facts,highlight:top?`${Math.round(top.share*100)}% from ${top.label.toLowerCase()}`:null,
  likes:Math.round(units/40+1200),reposts:Math.round(units/180+300)};
}

// ---------- certification plaques ----------
// Engine contract: s.sales.certifications=[{id,packageId,name,kind,level,times,units,week,date}], one per new plaque.
const LEVEL_ORDER={Gold:1,Platinum:2,Diamond:3};
export function plaqueList(s){
 const events=s.sales?.certifications;
 const list=Array.isArray(events)?events.map(c=>({key:c.id,packageId:c.packageId,name:c.name,level:c.level,times:c.times||1,week:c.week,units:c.units}))
  :certifications(s).filter(c=>c.level).map(c=>({packageId:c.id,level:c.level,times:c.times||1,units:c.sales}));
 const seen=ensureMoments(s).plaques;
 return list.map(c=>{
  const p=findPackage(s,c.packageId),key=c.key||plaqueKey(c);
  return {key,id:c.packageId,name:p?.name||c.name||'Untitled',type:p?.type||'Studio Recording',kind:p?.type==='Album'?'album':'track',level:c.level,times:c.times,units:c.units,artist:s.player.name,week:c.week??seen[key]??s.week,when:weekLabel(s,c.week??seen[key]??s.week),date:p?.releaseDate};
 }).sort((a,b)=>LEVEL_ORDER[b.level]-LEVEL_ORDER[a.level]||b.times-a.times||String(a.name).localeCompare(String(b.name)));
}
// The wall shows each release once, at its highest level.
export function plaqueWall(s){const best=new Map();for(const c of plaqueList(s)){const b=best.get(c.id);if(!b||LEVEL_ORDER[c.level]>LEVEL_ORDER[b.level]||(c.level===b.level&&c.times>b.times))best.set(c.id,c);}return [...best.values()];}
export const plaqueKey=c=>`${c.packageId??c.id}:${c.level}:${c.times||1}`;
export const plaqueTitle=c=>`${c.times>1?`${c.times}× `:''}${c.level}`;
export function newPlaques(s){const seen=ensureMoments(s).plaques;return plaqueList(s).filter(c=>!(c.key in seen));}
export function markPlaquesSeen(s,keys){const seen=ensureMoments(s).plaques;for(const k of keys)if(!(k in seen))seen[k]=s.week;}
