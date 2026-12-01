// Built only from recorded state: current sides and support, yearly rivalries, and the event log.
const live=c=>c&&!['dead','removed'].includes(c.status);
const crew=id=>id==='ivan'||String(id).startsWith('playerCrew');
const support=c=>Math.round(Math.max(...Object.values(c.movement||{legitimacy:0})));
const RANK={betrayal:6,rival:5,boss:4,refused:3,helped:2,ally:1};
const HELP={community:'You helped them out',fraternize:'You spent time with them',meet:'You met with them'};
const ASK={community:'They refused your help',fraternize:'They turned down your invitation',meet:'They refused to meet you',fundraise:'They refused to fund you',press:'They brushed off your public statement',petition:'They refused to sign your petition',protest:'They would not stand beside you'};
export function relationshipWeb(s,limit=24){
 const nodes=new Map();
 const put=(c,kind,reason,day=null)=>{if(!live(c)||crew(c.id))return;const old=nodes.get(c.id);const note={kind,reason,day};
  if(!old)nodes.set(c.id,{id:c.id,name:c.name,character:c,kind,support:support(c),side:c.side,notes:[note]});
  else{old.notes.push(note);if(RANK[kind]>RANK[old.kind])old.kind=kind;}};
 for(const e of s.log||[]){
  if(e.type==='alliance'&&/^movement → regime/.test(e.detail||'')){const c=s.characters.find(c=>c.name===e.title.replace(/ changes (personal allegiance|sides).*$/,''));if(c)put(c,'betrayal',`Backed you, then switched to the establishment on day ${e.day}`,e.day);}
  if(e.action&&typeof e.success==='boolean'){const c=s.characters.find(c=>c.id===e.action.target);if(!c)continue;
   if(e.success&&HELP[e.action.tactic])put(c,'helped',`${HELP[e.action.tactic]} on day ${e.day}`,e.day);
   if(!e.success&&ASK[e.action.tactic])put(c,'refused',`${ASK[e.action.tactic]} on day ${e.day}`,e.day);}
 }
 for(const r of Object.values(s.rivalry?.entries||{})){const c=s.characters.find(c=>c.id===r.rival);if(c)put(c,'rival',`Competing with you to ${r.phrase} (year ${r.year})`);}
 const boss=s.characters.find(c=>c.id===s.alliances?.regime?.leader);if(boss)put(boss,'boss','Runs the establishment and backs your rivals');
 for(const c of s.characters.filter(c=>c.side==='movement'&&!crew(c.id)).sort((a,b)=>support(b)-support(a)).slice(0,10))put(c,'ally',`Backing you now, with ${support(c)} support`);
 for(const n of nodes.values()){if(n.side==='movement'&&n.kind!=='ally'&&!n.notes.some(x=>x.kind==='ally'))n.notes.push({kind:'ally',reason:`Backing you now, with ${n.support} support`});}
 return [...nodes.values()].sort((a,b)=>RANK[b.kind]-RANK[a.kind]||(b.notes.at(-1)?.day??0)-(a.notes.at(-1)?.day??0)||b.support-a.support).slice(0,limit)
  .map(n=>({...n,ring:['ally','helped'].includes(n.kind)?0:n.kind==='refused'?1:2,recentBetrayal:n.kind==='betrayal'&&n.notes.some(x=>x.kind==='betrayal'&&s.day-x.day<=30)}));
}
