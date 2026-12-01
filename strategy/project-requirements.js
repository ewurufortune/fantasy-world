const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const released=(s,r)=>Number.isFinite(r.releasedDay)&&r.releasedDay>=0&&r.releasedDay<=s.day;
const quality=r=>Number.isFinite(r.quality)?r.quality:1;
// Stable simulated reviews. Never consume the campaign RNG or reroll on reload.
export function recordReview(s,r){
 if(Number.isFinite(r.reviewScore))return r.reviewScore;
 let q=quality(r);
 if(r.kind==='album'){
  const tracks=(r.trackIds||[]).map(id=>(s.musicCatalog||[]).find(t=>t.id===id)).filter(Boolean);
  if(tracks.length)q=q*.3+tracks.reduce((n,t)=>n+quality(t),0)/tracks.length*.7;
 }
 let hash=0;for(const c of `${s.seed}:${r.id}`)hash=(Math.imul(hash,31)+c.charCodeAt(0))>>>0;
 return Math.round(clamp(7+(q-1)*8+(r.reviewBonus||0)+((hash%7)-3)/10,1,10)*10)/10;
}
export function showReview(r){return Number.isFinite(r.rating)?r.rating:Math.round(clamp(7+(quality(r)-1)*8,1,10)*10)/10;}
export function projectRequirements(s,o){
 const checks=[],catalog=(s.musicCatalog||[]).filter(r=>released(s,r)),start=Math.floor(Math.max(0,s.day-1)/365)*365;
 const inYear=day=>start===0?day>=0:day>start;
 for(const rule of o.projects||[]){
  let matches=[],label='';
  // Repeatable awards need live work from the current year; career honors can use any past show or tour.
  const live=rule.thisYear??!o.once;
  if(rule.type==='record'){
   matches=catalog.filter(r=>r.kind===rule.kind&&(!rule.solo||!(r.featuredArtists||[]).length)&&(!rule.featured||(r.featuredArtists||[]).length>0)&&(!rule.thisYear||(start===0?r.releasedDay>=0:r.releasedDay>start))&&recordReview(s,r)>=(rule.rating||0)&&(s.music?.stats?.[r.id]?.total?.streams||0)>=(rule.streams||0));
   label=`${rule.kind==='album'?'Released albums':'Released tracks'}${rule.solo?' without featured artists':rule.featured?' with a featured artist':''}${rule.thisYear?' this year':''}${rule.rating?` rated ${rule.rating}/10+`:''}${rule.streams?` with ${rule.streams.toLocaleString('en-US')}+ streams each`:''}`;
   matches=matches.sort((a,b)=>recordReview(s,b)-recordReview(s,a)||String(a.id).localeCompare(String(b.id))).map(r=>({id:r.id,name:r.name,kind:r.kind,rating:recordReview(s,r)}));
  }else if(rule.type==='show'){
   matches=(s.performances||[]).flatMap(t=>(t.results||[]).filter(r=>r.day<=s.day&&(!live||inYear(r.day))&&r.capacity>0&&r.capacity>=(rule.capacity||0)&&r.attendance/r.capacity>=(rule.occupancy||0)&&showReview(r)>=(rule.rating||0)).map(r=>({id:`${t.id}:${r.venue}:${r.day}`,name:`${t.name} — ${r.name}`,kind:'show',rating:showReview(r)})));
   label=`Completed shows${live?' this year':''}${rule.rating?` rated ${rule.rating}/10+`:''}${rule.capacity?` at ${rule.capacity.toLocaleString('en-US')}+ capacity venues`:''}${rule.occupancy?` with ${Math.round(rule.occupancy*100)}%+ attendance`:''}`;
  }else if(rule.type==='tour'){
   matches=(s.performances||[]).filter(t=>t.status==='completed'&&t.results?.length>=(rule.stops||3)&&t.results.every(r=>r.day<=s.day&&r.capacity>=(rule.capacity||0))&&t.results.length===t.venues?.length&&(!live||inYear(t.results.at(-1).day))&&t.results.reduce((n,r)=>n+showReview(r),0)/t.results.length>=(rule.rating||0)&&t.results.reduce((n,r)=>n+r.attendance,0)/Math.max(1,t.results.reduce((n,r)=>n+r.capacity,0))>=(rule.occupancy||0)).map(t=>({id:t.id,name:t.name,kind:'tour'}));
   label=`Completed tours${live?' this year':''} (${rule.stops||3}+ shows${rule.capacity?`, each at ${rule.capacity.toLocaleString('en-US')}+ capacity venues`:''}${rule.rating?`, average ${rule.rating}/10+`:''}${rule.occupancy?`, ${Math.round(rule.occupancy*100)}%+ attendance`:''})`;
  }
  checks.push({label:`${label}: ${matches.length} / ${rule.count||1}${matches.length?` · “${matches[0].name}”`:''}`,met:matches.length>=(rule.count||1),project:true,works:matches.slice(0,rule.count||1),rule});
 }
 return checks;
}
