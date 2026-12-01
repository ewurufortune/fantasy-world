// Classic mode spotlight visuals: the data behind the radio map, ticket queue, release-day counter,
// listener map, festival poster and year-end Wrapped. Every function reads the save and never changes it,
// so a screen can be opened any number of times.
// Numbers come from the sales engine's contract (p.sales / s.sales, see docs/classic-sales.md) when a save has it,
// and are worked out from the older weekly totals when it doesn't, so every career can open these screens.
import {US_MARKETS,WORLD_CITIES,US_MAP_ASPECT,WORLD_MAP_ASPECT} from './classic-data/spotlight-maps.js';
import {RADIO_FORMATS as FORMAT_IDS,RADIO_FORMAT_NAMES,RADIO_FORMAT_STATIONS,GENRE_FORMATS,LISTENERS_PER_SPIN} from './classic-sales.js';
import {FESTIVALS} from './classic-career.js';
import {weekLabel} from './classic-dates.js';
export {US_MARKETS,WORLD_CITIES,US_MAP_ASPECT,WORLD_MAP_ASPECT};

// ---- small helpers ----
// A seeded generator from a string, so the same song always gets the same stations and cities.
function seeded(key){let h=1779033703^key.length;for(let i=0;i<key.length;i++){h=Math.imul(h^key.charCodeAt(i),3432918353);h=h<<13|h>>>19;}
 return ()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return (h>>>0)/4294967296;};}
const sum=a=>a.reduce((t,x)=>t+(Number(x)||0),0);
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const songs=s=>s.packages.released.filter(p=>p.type==='Studio Recording');
const weekDate=(s,week)=>{const d=new Date(s.date);d.setDate(d.getDate()-(s.week-week)*7);return d;};
const shortDate=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
const yearOf=(s,week)=>weekDate(s,week).getUTCFullYear();
export const artistLine=(s,p)=>{const feat=(p.collaborators||[]).filter(c=>c.role==='Artiste').map(c=>c.name);return feat.length?`${s.player.name} ft. ${feat.slice(0,2).join(' & ')}`:s.player.name;};
const songInfo=(s,p)=>({id:p.id,name:p.name,artist:artistLine(s,p),genre:p.genre||s.genre?.last||'Pop',kind:p.type==='Album'?'album':'track'});
const hasSales=p=>!!p?.sales?.weeks?.length;
/** Weekly streams for a release as [{week, streams}], from the engine's rows or the older weekly totals. */
export function weeklyStreams(p){
 if(hasSales(p))return p.sales.weeks.map(w=>({week:w.week,streams:w.streams?.total??w.views??0}));
 const start=p.releaseWeek??0;return (p.weeklySales||[]).map((n,i)=>({week:start+i+1,streams:Number(n)||0}));
}
// Who is paying attention: the engine's audience, or Reach on older saves.
const audienceOf=s=>s.sales?.audience||s.player.reach||0;
const fanBaseOf=s=>s.sales?.fameFloor||s.player.fans||0;

// ---- 1. Radio map ----
const FORMAT_COLORS={pop:'#ff5fa2',rhythmic:'#a66bff',rnbHipHop:'#ffb340',adultContemporary:'#3fd0ff',country:'#7ee07a',latin:'#ff7b54',rock:'#d6dbe6',alternative:'#fff06a'};
export const RADIO_FORMATS=FORMAT_IDS.map(id=>({id,name:RADIO_FORMAT_NAMES[id],color:FORMAT_COLORS[id]}));
const DIAL={pop:['Hits','Z','KISS','Power','Mix'],rhythmic:['Hot','Wild','Jamz','The Beat','Movin'],rnbHipHop:['Power','The Box','Real','V','Jams'],adultContemporary:['Mix','Star','Lite','Sunny','Magic'],country:['Country','Big','Kix','Wolf','Thunder'],latin:['La Mega','Amor','Latino','La Raza','Mega'],rock:['Rock','The Fox','The Bone','The Hawk','The Blaze'],alternative:['Alt','The End','Live','X','The Edge']};
const LATIN_STATES=['TX','CA','FL','AZ','NM','NV','NY','IL'];
// Every format's stations spread across the markets, more in the big ones (RADIO_FORMAT_STATIONS in total).
export function radioStations(){
 const r=seeded('stations-v2'),out=[];
 for(const format of FORMAT_IDS){
  const markets=US_MARKETS.map((m,i)=>({m,i,w:Math.pow(m.size,1.5)*(format==='latin'?(LATIN_STATES.includes(m.state)?3:.25):format==='country'?(['NY','CA','MA'].includes(m.state)?.5:1.6):1)*(.6+r()*.8)}));
  const total=sum(markets.map(x=>x.w)),want=RADIO_FORMAT_STATIONS[format]||60;
  let made=0;
  for(const {m,i,w} of markets.sort((a,b)=>b.w-a.w)){
   const n=Math.min(want-made,Math.max(made<want?1:0,Math.round(want*w/total)));
   for(let k=0;k<n;k++){
    const freq=(88.1+Math.floor(r()*99)*.2).toFixed(1),name=DIAL[format][Math.floor(r()*DIAL[format].length)];
    const a=r()*Math.PI*2,d=k?.006+r()*.012:r()*.004;
    out.push({id:`${i}-${format}-${k}`,name:`${name} ${freq}`,city:m.city,state:m.state,format,size:m.size,x:m.x+Math.cos(a)*d,y:m.y+Math.sin(a)*d*1.7});
   }
   made+=n;if(made>=want)break;
  }
 }
 return out;
}
let stationCache=null;
const allStations=()=>stationCache||(stationCache=radioStations());
// Older saves: estimate how many of a format's stations would play a song selling this much.
const FIT_FALLBACK=[1,.7,.45];
function estimatedRadio(p){
 const formats=GENRE_FORMATS[p.genre]||GENRE_FORMATS.Pop,weekly=weeklyStreams(p).map(w=>w.streams),hype=Math.min(1,(p.hype||0)/600);let best={};
 return weekly.map((units,w)=>{
  const lagged=Math.max(units,weekly[w-1]||0,(weekly[w-2]||0)*.85),byFormat={};
  formats.forEach((f,i)=>{
   const share=clamp(Math.log10(Math.max(1,lagged)/8000)/3.2,0,1)*(FIT_FALLBACK[i]??.3)*clamp((w+1)/4+hype*.3,0,1);
   best[f]=Math.max(best[f]||0,Math.round((RADIO_FORMAT_STATIONS[f]||60)*share));
   const spins=Math.round(best[f]*(18+clamp(Math.log10(Math.max(1,lagged))-4,0,4)*9));
   byFormat[f]={stations:best[f],spins,audience:spins*LISTENERS_PER_SPIN};
  });
  return {byFormat};
 });
}
export function radioRun(s,id){
 const p=s.packages.released.find(x=>x.id===id&&x.type==='Studio Recording')||songs(s).sort((a,b)=>(weeklyStreams(b).at(-1)?.streams||0)-(weeklyStreams(a).at(-1)?.streams||0))[0];
 if(!p)return null;
 const engine=hasSales(p)&&p.sales.weeks.some(w=>w.radio);
 const rows=engine?p.sales.weeks.map(w=>({week:w.week,byFormat:w.radio?.byFormat||{}})):estimatedRadio(p).map((x,i)=>({...x,week:(p.releaseWeek??s.week)+i+1}));
 const r=seeded(`radio-${p.id}`),stations=allStations();
 // Each station has a fixed place in this song's queue: big markets first, with a little luck.
 const byFormat={};
 for(const x of stations.map(st=>({st,score:(.5+st.size/10)*(.5+r())})).sort((a,b)=>b.score-a.score))(byFormat[x.st.format]||(byFormat[x.st.format]=[])).push(x.st);
 const added=new Map(),reached={},weeks=[];
 rows.forEach((row,w)=>{
  const adds=[];let spins=0,audience=0;
  for(const f of FORMAT_IDS){
   const cell=row.byFormat[f];if(!cell)continue;spins+=cell.spins||0;audience+=cell.audience||0;
   const list=byFormat[f]||[],want=Math.min(list.length,cell.stations||0),have=reached[f]||0;
   for(let i=have;i<want;i++){added.set(list[i].id,w);adds.push(list[i].id);}
   reached[f]=Math.max(have,want);
  }
  weeks.push({week:w+1,label:weekLabel(s,row.week),date:shortDate(weekDate(s,row.week)),stations:added.size,spins,audience,adds});
 });
 // Once the station count has held for three weeks the climb is over; later weeks would only replay a still map.
 let end=weeks.length;for(let i=3;i<weeks.length;i++){if(weeks[i].stations===weeks[i-3].stations&&weeks[i].stations>0){end=i+1;break;}}
 const peak=weeks.reduce((b,x)=>x.spins>b.spins?x:b,{spins:0,audience:0}),totalSpins=sum(weeks.map(w=>w.spins));
 weeks.splice(end);
 const out=stations.filter(st=>added.has(st.id)).map(st=>({...st,addedWeek:added.get(st.id)+1}));
 const worked=engine&&p.sales.radio?.formats?.length?p.sales.radio.formats:GENRE_FORMATS[p.genre]||GENRE_FORMATS.Pop;
 const formats=RADIO_FORMATS.filter(f=>worked.includes(f.id)||out.some(x=>x.format===f.id)).map(f=>({...f,total:(byFormat[f.id]||[]).length}));
 return {song:songInfo(s,p),stations:out,weeks,formats,status:engine?p.sales.radio?.status:null,totalSpins,peakSpins:peak.spins,audience:engine&&p.sales.radio?.peakAudience||peak.audience};
}

// ---- 2. Ticket queue drop ----
const LAYOUT={club:'club',theater:'theatre',hall:'theatre',arena:'arena',stadium:'stadium'};
const VENUE_REACH={club:{min:100000,optimal:500000},theater:{min:500000,optimal:2000000},hall:{min:2000000,optimal:10000000},arena:{min:10000000,optimal:25000000},stadium:{min:25000000,optimal:50000000}};
// Demand: how many people would try for a ticket, as a multiple of the room.
function demand(audience,type){const t=VENUE_REACH[type]||VENUE_REACH.arena;return audience>=t.optimal?1.4+Math.log10(audience/t.optimal+1)*6:audience<t.min?.25*audience/t.min:.25+(audience-t.min)/(t.optimal-t.min)*1.15;}
export function ticketDrop(s,tourId,showIndex){
 const tours=s.packages.released.concat(s.packages.unreleased).filter(p=>p.type==='Promotional Tours'&&(p.venues?.length||p.sales?.shows?.length));
 const tour=tours.find(t=>t.id===tourId)||tours[tours.length-1];
 if(!tour)return null;
 const engine=!!tour.sales?.shows?.length,list=engine?tour.sales.shows:tour.venues;
 const i=clamp(showIndex??Math.max(0,list.findIndex(v=>engine?v.status!=='played':!v.hasHappened)),0,list.length-1),v=list[i];
 const r=seeded(`queue-${tour.id}-${i}`),capacity=v.capacity,type=v.type||'arena';
 let sold,price,gross,fills,want;
 if(engine){
  sold=v.sold;price=v.price;gross=v.gross||sold*price;
  const h=v.history?.length?v.history:[{week:v.week,sold}];
  fills=h.slice(-4).map(x=>clamp(x.sold/capacity,0,1));
  // Shows that went on sale less than four weeks out still get four steps, rising to the first real one.
  while(fills.length<4)fills.unshift(fills[0]*.6);
  // A show that sold out in its first week had a crowd several times the room.
  want=h[0].sold>=capacity*.985?2+r()*2:Math.max(.4,h[0].sold/capacity*1.6);
 }else{
  want=demand(audienceOf(s),type);price=tour.ticketPrice;
  sold=v.hasHappened?v.attendance:Math.floor(capacity*clamp(want*(.9+r()*.1),.03,1));
  gross=v.hasHappened&&v.gross?v.gross:sold*Math.min(price,(v.maximumTicketPrice||price)*3);
  fills=[.38,.62,.84,1].map((f,k)=>clamp((sold/capacity)*Math.pow(f,.7)*(k===3?1:.98),0,1));
 }
 const soldOut=sold>=capacity*.985,queue=Math.round(capacity*Math.max(.4,want)*(1.6+r()*.8)/10)*10;
 return {tour:{id:tour.id,name:tour.name},venue:v.venue||v.name,region:v.city||v.region,type,layout:LAYOUT[type]||'arena',capacity,price,
  stop:i+1,stops:list.length,queue,yourPlace:Math.round(queue*(.35+r()*.4)),sold,soldOut,soldPct:sold/capacity,minutes:soldOut?Math.max(2,Math.round(70/Math.max(1,want))):null,gross,
  presale:fills.map((f,k)=>{const out=fills.length-1-k;return {label:out?`${out} wk${out>1?'s':''} out`:'Show week',fill:f};}),artist:s.player.name};
}

// ---- 3. Release-day streams ----
// Share of a release day's streams by hour: the midnight drop, a morning dip, the after-school and evening peak.
const HOUR_SHAPE=[9,7.5,5,3.2,2.4,2.2,2.6,3.4,3.9,4.1,4.2,4.3,4.4,4.5,4.6,4.8,5.1,5.4,5.6,5.6,5.4,5.0,4.3,3.6];
const MILESTONES=[1e5,5e5,1e6,2.5e6,5e6,1e7,2.5e7,5e7,1e8];
const fmt=n=>n>=1e9?`${+(n/1e9).toFixed(1)}B`:n>=1e6?`${+(n/1e6).toFixed(1)}M`:n>=1e3?`${Math.round(n/1e3)}K`:`${Math.round(n)}`;
// Day one of a release: the engine's Friday, or about a quarter of the first week.
function dayOne(s,p,r){
 const first=hasSales(p)?p.sales.weeks[0]:null;
 if(first?.days?.[0]?.streams)return first.days[0].streams;
 const week=weeklyStreams(p)[0]?.streams||0;
 return Math.round((week||Math.max(2000,(p.hype||0)*900+fanBaseOf(s)*.02))*(.22+r()*.06));
}
export function releaseDay(s,id){
 const p=s.packages.released.find(x=>x.id===id&&(x.type==='Studio Recording'||x.type==='Album'))||songs(s).sort((a,b)=>(b.releaseWeek??0)-(a.releaseWeek??0))[0];
 if(!p)return null;
 const r=seeded(`day-${p.id}`),day=dayOne(s,p,r);
 const total=sum(HOUR_SHAPE),hourly=HOUR_SHAPE.map(h=>Math.round(day*h/total*(.9+r()*.2)));
 const dayTotal=sum(hourly),cumulative=[];let run=0;for(const h of hourly){run+=h;cumulative.push(run);}
 // Only what came out before this release counts as your past.
 const start=p.releaseWeek??s.week,others=songs(s).filter(x=>x.id!==p.id&&(x.releaseWeek??0)<start);
 const careerBefore=sum(others.flatMap(x=>weeklyStreams(x).filter(w=>w.week<=start).map(w=>w.streams)));
 const bestDebut=Math.max(0,...others.map(x=>dayOne(s,x,seeded(`day-${x.id}`))));
 const at=v=>{const k=cumulative.findIndex(c=>c>=v);if(k<0)return null;const before=k?cumulative[k-1]:0;return k+(v-before)/Math.max(1,hourly[k]);};
 const milestones=[];
 for(const m of MILESTONES){const t=at(m);if(t!=null)milestones.push({at:t/24,big:fmt(m),short:fmt(m),title:`${fmt(m)} streams`,detail:m>=1e6?'Faster than most debuts this year':'And counting',kind:'streams'});}
 if(dayTotal>bestDebut&&bestDebut>0){const t=at(bestDebut+1);if(t!=null)milestones.push({at:t/24,big:'#1',short:'Best debut',title:'Your biggest debut',detail:`Passed your best release day (${fmt(bestDebut)})`,kind:'record'});}
 for(const m of [1e8,1e9,1e10]){if(careerBefore<m&&careerBefore+dayTotal>=m){const t=at(m-careerBefore);if(t!=null)milestones.push({at:t/24,big:fmt(m),short:`${fmt(m)} career`,title:`${fmt(m)} career streams`,detail:`Across everything ${s.player.name} has released`,kind:'career'});}}
 milestones.sort((a,b)=>a.at-b.at);
 const peak=hasSales(p)?p.sales.chart?.peak:p.peakPosition,limit=p.type==='Album'?200:100;
 return {song:songInfo(s,p),date:shortDate(new Date(p.releaseDate||s.date)),hourly,total:dayTotal,careerBefore,milestones:milestones.slice(-6),debut:peak&&peak<=limit?peak:null,chart:p.type==='Album'?'Billboard 200':'Hot 100'};
}

// ---- 4. Where people listen ----
const REGION_FIT={
 Pop:{na:1,latam:.55,eu:.85,asia:.55,oceania:.75,africa:.35,me:.35},
 Rap:{na:1,latam:.4,eu:.7,asia:.3,oceania:.55,africa:.6,me:.25},
 'R&B':{na:1,latam:.35,eu:.6,asia:.35,oceania:.5,africa:.75,me:.3},
 Country:{na:1,latam:.08,eu:.25,asia:.05,oceania:.5,africa:.05,me:.05},
 Latin:{na:.6,latam:1.25,eu:.55,asia:.12,oceania:.15,africa:.08,me:.1},
 'K-Pop':{na:.65,latam:.6,eu:.5,asia:1.2,oceania:.5,africa:.2,me:.3},
 Rock:{na:1,latam:.5,eu:.9,asia:.35,oceania:.75,africa:.12,me:.15},
 Alternative:{na:1,latam:.4,eu:.85,asia:.35,oceania:.8,africa:.1,me:.15},
};
const cityIndex=new Map(WORLD_CITIES.map((c,i)=>[c.city,i]));
export function listenerMap(s,weeksBack=8){
 const genre=s.genre?.last||s.player.genre||'Pop',L=s.sales?.listeners;
 if(L?.byCity?.length){
  // Engine saves: this week's cities, with earlier weeks scaled by the monthly history and leaning closer to home.
  const hist=(L.history?.length?L.history:[{week:s.week,monthly:L.monthly}]).slice(-weeksBack),now=L.monthly||1;
  const known=L.byCity.filter(c=>cityIndex.has(c.city));
  return {genre,weeks:hist.map((h,i)=>{
   const spread=hist.length>1?.45+.55*i/(hist.length-1):1;
   const raw=known.map(c=>({i:cityIndex.get(c.city),v:c.listeners*(c.country==='US'?1:spread)})),scale=sum(known.map(c=>c.listeners))/Math.max(1,sum(raw.map(x=>x.v)))*(h.monthly/now);
   return {week:h.week,label:shortDate(weekDate(s,h.week)),monthly:h.monthly,cities:raw.map(x=>({i:x.i,listeners:Math.round(x.v*scale)})).filter(x=>x.listeners>0)};
  })};
 }
 const fit=REGION_FIT[genre]||REGION_FIT.Pop,r=seeded(`cities-${s.player.name}-${genre}`);
 const weekly=[],span=Math.min(Math.max(1,s.week),weeksBack);
 for(let k=span-1;k>=0;k--){const w=s.week-k;let units=0;for(const p of songs(s))units+=weeklyStreams(p).find(x=>x.week===w)?.streams||0;weekly.push({week:w,units});}
 const noise=WORLD_CITIES.map(()=>.7+r()*.6),home=WORLD_CITIES.map(c=>c.country==='US'?1.25:1),fans=Math.max(fanBaseOf(s),1);
 return {genre,weeks:weekly.map((wk,i)=>{
  // Listeners start at home and spread abroad as the audience grows.
  const growth=clamp(Math.log10(Math.max(10,wk.units+fans*.3))/8,.2,1),spread=clamp(growth*(.55+i/span*.45),.15,1);
  const monthly=Math.round(Math.max(wk.units*2.6,fans*.55));
  const weights=WORLD_CITIES.map((c,j)=>Math.pow(c.size/10,1.4)*(fit[c.region]||.2)*noise[j]*Math.pow(home[j],1-spread)*(c.region==='na'?1:.5+.5*spread));
  const total=sum(weights);
  return {week:wk.week,label:shortDate(weekDate(s,wk.week)),monthly,cities:WORLD_CITIES.map((c,j)=>({i:j,listeners:Math.round(monthly*.46*weights[j]/total)})).filter(x=>x.listeners>0)};
 })};
}
export const topCities=(week,n=5)=>[...week.cities].sort((a,b)=>b.listeners-a.listeners).slice(0,n).map(x=>({...WORLD_CITIES[x.i],listeners:x.listeners}));

// ---- 5. Festival poster ----
export const BILLING=[{id:'headliner',label:'Headliner',size:1},{id:'main-stage',label:'Main stage',size:.62},{id:'side-stage',label:'Side stage',size:.42},{id:'opening',label:'Opening',size:.3}];
const SLOTS={headliner:2,'main-stage':4,'side-stage':6,opening:8};
export function festivalPoster(s,invitationId){
 // Festival bookings come as opportunities now, so an older save's invitation is used only when asked for by id.
 const inv=invitationId?(s.festival?.invitations||[]).find(x=>x.id===invitationId):null;
 let festival,position,lineup,year;
 if(inv){festival=FESTIVALS.find(f=>f.id===inv.festivalId);position=inv.billing||inv.position;lineup=inv.npcLineup||[];year=new Date(inv.eventDate).getUTCFullYear();}
 else{
  // No booking yet: the poster you'd be on today, at the best spot your audience earns.
  const reach=audienceOf(s);festival=[...FESTIVALS].sort((a,b)=>b.reputation-a.reputation).find(f=>reach>=f.requiredReach.opening)||FESTIVALS[FESTIVALS.length-1];
  position=BILLING.map(b=>b.id).find(p=>reach>=festival.requiredReach[p])||'opening';
  const pool=s.npcs.filter(n=>n.role==='Artiste').sort((a,b)=>b.fans-a.fans);let k=0;lineup=[];
  for(const b of BILLING)for(let j=0;j<SLOTS[b.id]&&k<pool.length;j++,k++)lineup.push({npcName:pool[k].name,position:b.id,fans:pool[k].fans});
  const d=new Date(s.date);year=d.getUTCFullYear()+(d.getUTCMonth()>=festival.festivalMonthRange.month-1?1:0);
 }
 if(!festival)return null;
 const tiers=BILLING.map(b=>{
  const names=lineup.filter(x=>x.position===b.id).sort((a,c)=>(c.fans||0)-(a.fans||0)).map(x=>({name:x.npcName.replace(' (Replacement)',''),you:false}));
  if(b.id===position)names.splice(b.id==='headliner'?0:Math.min(1,names.length),0,{name:s.player.name,you:true});
  return {...b,names:names.slice(0,b.id==='headliner'?3:b.id==='main-stage'?5:b.id==='side-stage'?7:9)};
 });
 const last=(s.festival?.performances||[]).find(x=>x.festivalName===festival.name);
 const m=festival.festivalMonthRange,month=new Date(Date.UTC(2000,m.month-1,1)).toLocaleDateString('en-US',{month:'long',timeZone:'UTC'});
 return {festival:{id:festival.id,name:festival.name,location:festival.location,branding:festival.branding,tier:festival.tier},year,dates:`${month} ${m.startDay}–${Math.min(m.endDay,m.startDay+2)}`,
  you:s.player.name,position,previous:last?.position||null,tiers,status:inv?inv.status:'preview'};
}

// ---- 6. Year-end Wrapped ----
// Wrapped opens from December 1 to January 14; in January it looks back at the year just ended.
export function wrappedReady(s){const d=new Date(s.date);return (d.getUTCMonth()===11)||(d.getUTCMonth()===0&&d.getUTCDate()<=14);}
export function wrappedYear(s){const d=new Date(s.date);return d.getUTCMonth()===0&&d.getUTCDate()<=14?d.getUTCFullYear()-1:d.getUTCFullYear();}
export function wrapped(s,year=wrappedYear(s)){
 const perSong=songs(s).map(p=>({p,streams:sum(weeklyStreams(p).filter(w=>yearOf(s,w.week)===year).map(w=>w.streams))})).filter(x=>x.streams>0).sort((a,b)=>b.streams-a.streams);
 const total=s.sales?.weekly?.length?sum(s.sales.weekly.filter(w=>yearOf(s,w.week)===year).map(w=>w.streams?.total||0))||sum(perSong.map(x=>x.streams)):sum(perSong.map(x=>x.streams));
 const albums=s.packages.released.filter(p=>p.type==='Album'&&yearOf(s,(p.releaseWeek??0)+1)===year);
 const peakOf=p=>hasSales(p)?p.sales.chart?.peak??999:p.peakPosition??999;
 const chartPeaks=s.packages.released.filter(p=>(p.type==='Studio Recording'||p.type==='Album')&&peakOf(p)<=(p.type==='Album'?200:100)).sort((a,b)=>peakOf(a)-peakOf(b));
 const tours=s.packages.released.filter(p=>p.type==='Promotional Tours');
 const shows=tours.flatMap(t=>t.sales?.shows?.length?t.sales.shows.filter(x=>x.status==='played').map(x=>({sold:x.sold,capacity:x.capacity})):t.venues.filter(v=>v.hasHappened).map(v=>({sold:v.attendance||0,capacity:v.capacity})));
 const fests=(s.festival?.performances||[]).filter(f=>new Date(f.eventDate).getUTCFullYear()===year);
 const map=listenerMap(s,52),lastWeek=map.weeks[map.weeks.length-1];
 const countries=lastWeek?new Set(lastWeek.cities.filter(c=>c.listeners>1000).map(c=>WORLD_CITIES[c.i].country)).size:0;
 const persona=total>5e8?'The Main Character':total>5e7?'The Takeover':total>5e6?'The Breakout':total>5e5?'The Rising Star':'The One to Watch';
 const top=chartPeaks[0];
 return {year,artist:s.player.name,genre:s.genre?.last||'Pop',persona,totalStreams:total,minutes:Math.round(total*3.3),listeners:s.sales?.listeners?.monthly||lastWeek?.monthly||0,countries,
  topSongs:perSong.slice(0,5).map(x=>({...songInfo(s,x.p),streams:x.streams})),
  topCities:(lastWeek?topCities(lastWeek,5):[]).map(c=>({city:c.city,country:c.country,listeners:c.listeners})),
  peak:top?{name:top.name,rank:peakOf(top),chart:top.type==='Album'?'Billboard 200':'Hot 100',weeks:(hasSales(top)?top.sales.chart.weeksAtPeak:top.weeksAtPeak)||1}:null,
  numberOnes:chartPeaks.filter(p=>peakOf(p)===1).length,releases:perSong.length+albums.length,
  tickets:sum(shows.map(v=>v.sold)),shows:shows.length,soldOuts:shows.filter(v=>v.sold>=v.capacity*.985).length,festivals:fests.map(f=>({name:f.festivalName,position:f.position})),fans:fanBaseOf(s)};
}

// ---- the Next Week queue ----
/** Keeps the moments that haven't played yet and have something to show, in the order given, and marks them seen in
 * the save, so every moment plays once even when several land in the same week (they then play back to back).
 * `moments` are {key, view}; `hasData(view)` says whether its screen has anything to show. */
export function takeUnseen(s,moments,hasData=()=>true){
 const seen=s.spotlightSeen=s.spotlightSeen||{},out=[],keys=new Set();
 for(const m of moments){
  if(m.key in seen||keys.has(m.key))continue;
  let ok=false;try{ok=!!hasData(m.view);}catch{ok=false;}
  if(!ok)continue;
  seen[m.key]=s.week;keys.add(m.key);out.push(m.view);
 }
 return out;
}
