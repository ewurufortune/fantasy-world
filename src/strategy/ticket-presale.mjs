// Presentation only: a weekly look at ticket sales for the next booked show.
// It reads the tour and its forecast and never changes game state.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Strong on-sale week, a quiet middle and a rush before the night.
export function salesCurve(p){p=clamp(p,0,1);return .52*(1-Math.pow(1-p,2.4))+.48*Math.pow(p,2.6);}
export function venueLayout(capacity){return capacity>=40000?'stadium':capacity>=10000?'arena':capacity>=3000?'theatre':'club';}
const SECTIONS={
 club:[{name:'Floor',share:.78,pull:1.25},{name:'Balcony',share:.22,pull:.8}],
 theatre:[{name:'Front stalls',share:.3,pull:1.6},{name:'Stalls',share:.42,pull:1},{name:'Balcony',share:.28,pull:.75}],
 arena:[{name:'Floor',share:.22,pull:1.7},{name:'Lower bowl',share:.43,pull:1},{name:'Upper bowl',share:.35,pull:.7}],
 stadium:[{name:'Pitch',share:.2,pull:1.6},{name:'Lower tier',share:.42,pull:1},{name:'Upper tier',share:.38,pull:.72}]
};
// Front sections fill first: each fills at its pull rate until it sells out.
export function sectionFill(layout,overall){
 const parts=SECTIONS[layout];let lo=0,hi=50;
 for(let i=0;i<40;i++){const k=(lo+hi)/2,total=parts.reduce((n,p)=>n+p.share*Math.min(1,k*p.pull),0);if(total<overall)lo=k;else hi=k;}
 return parts.map(p=>({name:p.name,share:p.share,fill:overall>=1?1:Math.min(1,hi*p.pull)}));
}
// The same stable variation the show itself uses, so the final count lands near the real crowd.
const variation=(s,t,i)=>.9+((s.seed+t.id*17+i*31)%21)/100;
function expected(s,t,i,venue,forecast){
 let attendance=null;
 try{attendance=forecast?.(s,t)?.stops?.[i]?.attendance??null;}catch{}
 if(!Number.isFinite(attendance))attendance=venue.capacity*.6;
 const demand=Math.round(attendance*variation(s,t,i));
 // A forecast that fills the room means demand ran past capacity, so that show sells out early.
 return demand>=venue.capacity?Math.round(venue.capacity*(1.08+((s.seed+t.id*7+i*13)%25)/100)):demand;
}
export function upcomingShow(s,venues){
 const shows=[];
 for(const t of s.performances||[]){
  if(!['scheduled','active'].includes(t.status))continue;
  for(let i=t.results?.length||0;i<t.venues.length;i++){const due=t.startDay+i*t.spacing,venue=venues.find(v=>v.id===t.venues[i]);if(due>s.day&&venue)shows.push({tour:t,index:i,due,venue});}
 }
 return shows.sort((a,b)=>a.due-b.due)[0]||null;
}
export function ticketPresale(s,{venues,forecast,week=7}){
 const next=upcomingShow(s,venues);if(!next)return null;
 const {tour:t,index:i,due,venue}=next;
 const onSale=t.createdDay??s.day-week,span=Math.max(1,due-onSale);
 const final=expected(s,t,i,venue,forecast);
 const soldOn=day=>Math.min(venue.capacity,Math.round(final*salesCurve((day-onSale)/span)));
 const sold=soldOn(s.day),before=soldOn(Math.max(onSale,s.day-week)),layout=venueLayout(venue.capacity);
 return {
  id:`presale-${t.id}-${i}-${s.day}`,tourName:t.name,venue:venue.name,region:venue.region,capacity:venue.capacity,
  day:s.day,due,daysLeft:due-s.day,stop:i+1,stops:t.venues.length,layout,
  sold,before,weekSales:sold-before,from:before/venue.capacity,to:sold/venue.capacity,
  sections:sectionFill(layout,sold/venue.capacity),fromSections:sectionFill(layout,before/venue.capacity)
 };
}
export function presaleHeadline(p){
 const gain=p.to-p.from;
 return p.to>=1?'Sold out':p.to>=.9?'Almost gone':p.from===0?'On sale now':gain>=.15?'Selling fast':p.daysLeft<=7?'Final week':gain>=.07?'Steady sales':'Slow week';
}
