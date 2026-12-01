// Competition follows real milestone checks; it never awards a slot to an NPC.
const active=c=>c&&c.side==='regime'&&!['dead','removed','imprisoned','detained','house_arrest','sidelined'].includes(c.status);
export function rivalryCast(s){
 const old=s.characters.find(c=>c.id===s.rivalry?.broker);
 const boss=active(old)?old:s.characters.find(c=>c.id===s.alliances?.regime?.leader&&active(c))||s.characters.filter(active).sort((a,b)=>b.influence-a.influence)[0];
 return boss;
}
export function updateRivalry(s,objectives,requirements,log){
 const r=s.rivalry??={entries:{},lastScene:-100};r.entries??={};
 const boss=rivalryCast(s);if(!boss)return;r.broker=boss.id;
 const year=Math.floor(Math.max(0,s.day-1)/365)+1;
 // Resolve prior contests even if the player has since selected another goal.
 for(const entry of Object.values(r.entries)){
  const result=s.annualResults?.find(x=>x.id===entry.goal&&x.year===entry.year);
  if(result&&!entry.resolved){entry.resolved=true;log(s,'rivalry',result.awarded?'You proved them wrong':'Another chance next year',result.title,{rivalry:{...entry,phase:result.awarded?'won':'missed',broker:boss.id}});r.lastScene=s.day;}
 }
 if(s.day-r.lastScene<14)return;
 const ids=[...new Set([s.guidance?.goalId,...(s.starredMilestones||[])].filter(Boolean))];
 for(const id of ids){
  const o=objectives.find(x=>x.id===id);if(!o)continue;
  const due=(year-1)*365+o.deadline;
  if(due<=s.day||s.annualResults?.some(x=>x.id===id&&(x.year===year||(o.once&&x.awarded))))continue;
  const checks=requirements(s,o),progress=checks.length?checks.filter(x=>x.met).length/checks.length:0;
  if(progress<.5)continue;
  const key=`${year}:${id}`;let entry=r.entries[key];
  if(!entry){
   const pool=s.characters.filter(c=>active(c)&&c.id!==boss.id&&(c.recordingArtist||(o.groups||[]).includes(c.group))).sort((a,b)=>Number((o.groups||[]).includes(b.group))-Number((o.groups||[]).includes(a.group))||b.profile-a.profile||a.id.localeCompare(b.id));
   // Prefer an artist connected to the opportunity, retaining that rival for the year.
   let hash=0;for(const letter of id)hash=(Math.imul(hash,31)+letter.charCodeAt(0))>>>0;
   const connected=pool.filter(c=>(o.groups||[]).includes(c.group));
   const shortlist=connected.length?connected:pool.slice(0,5),rival=shortlist[hash%shortlist.length];
   if(!rival)continue;
   entry=r.entries[key]={goal:id,title:o.title,phrase:o.wording?.goalPhrase||`earn “${o.title}”`,year,due,broker:boss.id,rival:rival.id,groups:o.groups||[],introduced:s.day};
   log(s,'rivalry','You have competition',o.title,{rivalry:{...entry,phase:'challenge'}});r.lastScene=s.day;break;
  }
  if(!entry.escalated&&progress>=.75&&s.day-entry.introduced>=14){
   entry.escalated=s.day;log(s,'rivalry','They are taking you seriously',o.title,{rivalry:{...entry,phase:'pressure'}});r.lastScene=s.day;break;
  }
 }
}
export function rivalryPressure(s){
 const entries=Object.values(s.rivalry?.entries||{}).filter(e=>!e.resolved&&e.due>=s.day&&s.day-e.introduced>=7&&s.day-e.introduced<=60&&(!e.lastAttack||s.day-e.lastAttack>=21));
 for(const e of entries){
  if(!active(s.characters.find(c=>c.id===e.broker))||!active(s.characters.find(c=>c.id===e.rival)))continue;
  const target=s.groups.filter(g=>!g.audience&&g.side==='movement'&&e.groups.includes(g.id)).sort((a,b)=>a.enthusiasm-b.enthusiasm)[0];
  if(target)return {entry:e,target};
 }
 return null;
}
