export function rememberTarget(state,id){if(id)state.recentTacticTargets=[id,...(state.recentTacticTargets||[]).filter(value=>value!==id)].slice(0,2);}
export function recentTargetsFirst(state,targets){const recent=(state.recentTacticTargets||[]).slice(0,2);return [...recent.map(id=>targets.find(target=>target.id===id)).filter(Boolean),...targets.filter(target=>!recent.includes(target.id))];}

/** Actual dispatched/resolved tactics, not merely selecting a target in a picker.
 * Log order breaks ties between actions on the same day and survives save/load.
 */
export function tacticActivityFirst(state,items){
 const rank=new Map(),people=new Map((state.characters||[]).map(person=>[person.id,person]));
 const events=(state.log||[]).filter(event=>['planned','movement','regime'].includes(event.type)).map(event=>event.action||event.opponentAction).filter(action=>action?.tactic&&action?.target);
 for(let i=events.length-1;i>=0;i--){
  const id=events[i].target;
  if(!rank.has(id))rank.set(id,i);
  const person=people.get(id);
  for(const group of person?[person.group,...(person.groups||[])]:[]){if(group&&!rank.has(group))rank.set(group,i);}
 }
 return items.map((item,index)=>({item,index})).sort((a,b)=>(rank.get(b.item.id)??-1)-(rank.get(a.item.id)??-1)||a.index-b.index).map(({item})=>item);
}
