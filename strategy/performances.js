import {crewPeople} from './premium.js';
import {brandPeople,backingForecast,backingActive,reserveBacking} from './project-backing.js';
import {TOUR_VENUES} from './performance-venues.js';
import {audienceSupport} from './audience.js';
export {TOUR_VENUES};
export const TOUR_PRODUCTION={basic:{name:'Basic',cost:4,people:3,quality:.9},polished:{name:'Polished',cost:10,people:5,quality:1},spectacular:{name:'Spectacular',cost:22,people:8,quality:1.12}};
// Costs follow the actual stage pieces; colours and costumes are cosmetic.
export function stageProduction(design={}){
 const costs={platforms:[0,3,4],sides:[0,1,2,2,3,3],centers:[0,1,1,2,2,3,3],rigs:[0,1,2],setIndex:[0,2,2,2,3,4]};
 const names={platforms:'Stage',sides:'Wings',centers:'Screen',rigs:'Lighting',setIndex:'Scenery'};
 const extras=Object.entries(costs).map(([key,prices])=>({name:names[key],cost:prices[Number.isInteger(design[key])&&design[key]>=0&&design[key]<prices.length?design[key]:0]}));
 extras.push({name:'Dancers',cost:Number(design.dancers)>0?2:0});
 const cost=4+extras.reduce((n,x)=>n+x.cost,0);
 return {name:'Custom stage',cost,people:3+Math.ceil((cost-4)/4),quality:Math.min(1.12,.9+(cost-4)*.0123),breakdown:[{name:'Base setup',cost:4},...extras.filter(x=>x.cost>0)]};
}
const productionFor=r=>r.productionSetup||(r.stageDesign?stageProduction(r.stageDesign):TOUR_PRODUCTION[r.production]);
export const TOUR_PRICES={accessible:{name:'Accessible',price:35,demand:1.2},standard:{name:'Standard',price:65,demand:1},premium:{name:'Premium',price:110,demand:.65}};
export const TOUR_MERCH={none:{name:'No merch',cost:0,price:0,unitCost:0,rate:0},essentials:{name:'Tees & posters',cost:3,price:25,unitCost:10,rate:.14},deluxe:{name:'Hoodies & bundles',cost:7,price:55,unitCost:27,rate:.09}};
export const activeTours=s=>(s.performances||[]).filter(t=>t.status==='scheduled'||t.status==='active');
export const tourPeople=s=>activeTours(s).reduce((n,t)=>n+t.people,0);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const venue=id=>TOUR_VENUES.find(v=>v.id===id);
const dayLabel=d=>`Y${Math.floor(Math.max(0,d-1)/365)+1} · Day ${(d-1)%365+1}`;
export {dayLabel as performanceDate};
function estimate(s,r,v,variation=1){
 const lead=s.characters.find(c=>c.id==='ivan'),c=s.characters.find(c=>c.id===r.coordinator),p=productionFor(r),ticket=TOUR_PRICES[r.pricing],merch=TOUR_MERCH[r.merch];
 const support=audienceSupport(s),fans=s.groups.find(g=>g.id==='coreFans')?.movement.legitimacy||0;
 const repeats=(s.performances||[]).flatMap(t=>t.results||[]).filter(x=>x.venue===v.id&&s.day-x.day<60).length;
 const tracks=(s.musicCatalog||[]).filter(t=>r.setlist.includes(t.id));
 const quality=tracks.reduce((n,t)=>n+(t.quality||1),0)/Math.max(1,tracks.length);
 const skill=(c?.skills||[]).filter(x=>['Organization','Public Speaking','Technology'].includes(x)).length;
 const demand=(300+support*support*5+(lead?.profile||0)*40)*ticket.demand*p.quality*(.8+quality*.2)*(1+Math.min(3,tracks.length)*.05)*(1+skill*.04)/(1+repeats*.45);
 const backing=backingActive(s,r.backing)?r.backing:null;
 const attendance=Math.round(clamp(demand*variation*(backing?.effect==='sales'?1+backing.bonus:1),0,v.capacity));
 const tickets=Math.round(attendance*ticket.price/5000);
 const units=Math.round(attendance*merch.rate*(.5+fans/100));
 const merchGross=Math.round(units*merch.price/5000),merchCost=Math.round(units*merch.unitCost/5000);
 const backingCost=r.backing?(r.backing.cost??12):0,stopCount=Math.max(1,r.venues.length);
 const cost=v.cost+p.cost+merch.cost+Math.floor(backingCost/stopCount)+(r.venues.indexOf(v.id)<backingCost%stopCount?1:0);
 return {backingApplied:!!backing,attendance,capacity:v.capacity,tickets,merchUnits:units,merchGross,merchCost,cost,profit:tickets+merchGross-merchCost-cost,quality:p.quality,rating:Math.round(clamp(7+(backing?.effect==='reviews'?backing.bonus:0)+(p.quality-1)*6+(quality-1)*4+skill*.2+(variation-1)*2,1,10)*10)/10};
}
export function tourBookingBlocker(s){
 if(activeTours(s).length)return 'Finish or cancel your current tour before booking another.';
 const lead=s.characters.find(c=>c.id==='ivan');
 if(!lead||lead.side!=='movement')return 'Your artist is not available to perform.';
 if(lead.status!=='available'){
  const days=Math.max(0,(lead.until||0)-s.day);
  return lead.status==='busy'?`Your artist is busy${days?` for ${days} more day${days===1?'':'s'}`:''}. Finish the current assignment before planning a show or tour.`:'Your artist is unavailable. They must be available before you can plan a show or tour.';
 }
 return null;
}
export function tourForecast(s,r){
 const stops=Array.isArray(r.venues)?r.venues.map(venue).filter(Boolean):[],p=productionFor(r),c=s.characters.find(c=>c.id===r.coordinator),lead=s.characters.find(c=>c.id==='ivan');
 const support=backingForecast(s,r.backing,'live');
 const validPackage=p&&TOUR_PRICES[r.pricing]&&TOUR_MERCH[r.merch];
 const validSet=Array.isArray(r.setlist)&&r.setlist.length>0&&r.setlist.length<=12&&new Set(r.setlist).size===r.setlist.length&&r.setlist.every(id=>(s.musicCatalog||[]).some(t=>t.id===id&&t.kind==='track'&&t.releasedDay!==null));
 const previews=validPackage&&validSet?stops.map(v=>({...estimate(s,{...r,backing:support.backing},v),venue:v.id,name:v.name})):[];
 const cost=previews.reduce((n,v)=>n+v.cost,0),profit=previews.reduce((n,v)=>n+v.profit,0);
 const end=r.startDay+(stops.length-1)*r.spacing;
 const available=-brandPeople(s)+crewPeople(s)-(s.actions||[]).reduce((n,a)=>n+a.people,0)-(s.music?.pending||[]).reduce((n,a)=>n+a.people,0)-(s.music?.productions||[]).reduce((n,a)=>n+a.people,0)-tourPeople(s);
 const error=!s.annual?'Tours require an industry campaign.':s.status!=='active'?'Campaign is not active.':!r.name?.trim()?'Name your show or tour.':activeTours(s).length?'Finish or cancel your current tour first.':!stops.length||stops.length>8||stops.length!==r.venues.length||new Set(r.venues).size!==r.venues.length?'Choose 1–8 different venues.':!Number.isInteger(r.startDay)||r.startDay<s.day+7||r.startDay>s.day+56?'Start 7–56 days from today.':![3,7].includes(r.spacing)?'Choose a tour pace.':!validSet?'Choose 1–12 released tracks.':!validPackage?'Choose your stage, tickets and merch.':!c||c.side!=='movement'||c.status!=='available'?'Choose an available coordinator.':!lead||lead.side!=='movement'||lead.status!=='available'?'Your artist is busy. Finish their current assignment first.':support.error?support.error:s.funds<cost?'Not enough funds.':available<p.people+support.people?'Not enough available crew.':null;
 return {error,cost,profit,people:(p?.people||0)+support.people,backing:support.backing,end,stops:previews};
}
function note(s,title,detail,show){s.log.push({id:s.nextId++,day:s.day,type:'performance',title,detail,...(show?{show}: {})});}
export function bookTour(s,r){
 const f=tourForecast(s,r);if(f.error)throw Error(f.error);
 const t={...r,...(r.stageDesign?{stageDesign:{...r.stageDesign}}:{}),productionSetup:{...productionFor(r)},backing:f.backing,name:r.name.trim().slice(0,60),venues:[...r.venues],setlist:[...r.setlist],id:s.nextId++,status:'scheduled',createdDay:s.day,end:f.end,people:f.people,cost:f.cost,results:[],reserved:[...new Set(['ivan',r.coordinator])]};
 reserveBacking(s,t.backing,t.end);s.performances??=[];s.performances.push(t);s.funds-=f.cost;
 for(const id of t.reserved){const c=s.characters.find(c=>c.id===id);c.status='busy';c.until=t.end;}
 note(s,'Tour booked',`${t.name} · ${t.venues.length} show(s) · ${f.cost} funds prepaid.`);return t;
}
function release(s,t){for(const id of t.reserved){const c=s.characters.find(c=>c.id===id);if(c?.status==='busy'&&c.until===t.end){c.status='available';c.until=0;}}}
export function cancelTour(s,id){const t=activeTours(s).find(t=>t.id===id);if(!t)return;t.status='cancelled';release(s,t);note(s,'Tour cancelled',`${t.name}: remaining shows cancelled. Prepaid costs are not refunded.`);}
export function tickPerformances(s){
 for(const t of activeTours(s)){
  if(t.reserved.some(id=>{const c=s.characters.find(c=>c.id===id);return !c||c.side!=='movement'||c.status!=='busy'||c.until!==t.end;})){cancelTour(s,t.id);continue;}
  for(let i=t.results.length;i<t.venues.length;i++){
   const due=t.startDay+i*t.spacing;if(due>s.day)break;
   const v=venue(t.venues[i]);
   // Stable small variation: reloading never rerolls the same show.
   const variation=.9+((s.seed+t.id*17+i*31)%21)/100;
   const result={...estimate(s,t,v,variation),day:due,venue:v.id,name:v.name};
   t.results.push(result);t.status='active';s.funds+=result.tickets+result.merchGross-result.merchCost;
   note(s,'Show complete',`${t.name} at ${v.name}: ${result.attendance.toLocaleString()}/${v.capacity.toLocaleString()} · tickets +${result.tickets} · merch +${result.merchGross-result.merchCost} net · show profit ${result.profit}.`,{tourId:t.id,index:i,venue:v.name,name:t.name,stageDesign:t.stageDesign||null,attendance:result.attendance,capacity:v.capacity});
  }
  if(t.results.length===t.venues.length){t.status='completed';release(s,t);note(s,'Tour complete',`${t.name}: ${t.results.reduce((n,r)=>n+r.profit,0)} funds total profit.`);}
 }
}
