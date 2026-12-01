// Verified AFMP v1.0.0.5 total-preparation caps. Other tactics retain their
// existing allowance until their individual rules have been verified.
const VERIFIED_CAPS={recruit:0,fraternize:10};
export function preparationRules(t){
 const base=t.id==='recruit'?0:Math.max(1,Math.ceil(t.days*.25));
 const maxTotal=VERIFIED_CAPS[t.id]??base+30;
 return {base:Math.min(base,maxTotal),maxTotal,maxExtra:Math.max(0,maxTotal-base)};
}
export function recruitmentRepeatPenalty(s,target,day=s.day,includePending=false){
 const completed=(s.log||[]).filter(e=>e.type==='movement'&&e.action?.tactic==='recruit'&&e.action.target===target&&typeof e.success==='boolean'&&!/^Canceled:/.test(e.title||''));
 const dates=completed.map(e=>e.day);
 if(includePending)dates.push(...(s.actions||[]).filter(a=>a.tactic==='recruit'&&a.target===target&&s.characters.find(c=>c.id===a.coordinator)?.side==='movement').map(a=>a.end));
 const last=Math.max(-Infinity,...dates.filter(d=>d<=day));
 // Original: +2 difficulty per missing day on a d20 => -10 percentage points.
 return Math.max(0,7-(day-last))*10;
}
