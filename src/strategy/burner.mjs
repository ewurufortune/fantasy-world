// Anonymous posts: a small, quick boost with a real chance of being traced back to the player.
// The roll is derived from the save (seed, day and use count), so reloading cannot re-roll it.
export const BURNER={cooldown:7,baseRisk:15,repeatRisk:10,repeatWindow:30,techSaving:5,shade:8,defend:4,exposure:6,targetAnger:10};
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const clamp=v=>Math.max(0,Math.min(100,v));
const live=c=>c&&!['dead','removed'].includes(c.status);
const crew=id=>id==='ivan'||String(id).startsWith('playerCrew');
export function burnerTargets(s){
 const out=new Map(),add=(c,reason)=>{if(live(c)&&!crew(c.id)&&c.side!=='movement'&&!out.has(c.id))out.set(c.id,{id:c.id,name:c.name,reason});};
 for(const r of Object.values(s.rivalry?.entries||{}))add(s.characters.find(c=>c.id===r.rival),`Competing with you to ${r.phrase}`);
 for(const e of s.log||[]){
  if(e.type==='alliance'&&/→ regime/.test(e.detail||''))add(s.characters.find(c=>c.name===e.title.replace(/ changes (personal allegiance|sides).*$/,'')),'Switched to the establishment');
  if(e.action&&e.success===false&&s.day-e.day<=90)add(s.characters.find(c=>c.id===e.action.target),'Turned you down');
 }
 const boss=s.characters.find(c=>c.id===s.alliances?.regime?.leader);if(boss)add(boss,'Runs the establishment');
 return [...out.values()].slice(0,12);
}
export function burnerStatus(s){
 const posts=s.burner?.posts||[],last=posts.at(-1),recent=posts.filter(p=>s.day-p.day<BURNER.repeatWindow).length;
 const tech=s.characters.find(c=>c.id==='playerCrew2');
 const risk=Math.max(5,Math.min(80,BURNER.baseRisk+recent*BURNER.repeatRisk-(tech?.status==='available'?BURNER.techSaving:0)));
 const nextDay=last?last.day+BURNER.cooldown:0;
 return {ready:s.day>=nextDay,nextDay,risk,techHelps:tech?.status==='available',exposures:posts.filter(p=>p.exposed).length};
}
/** @param {any} s @param {{move:string,targetId?:string|null}} request */
export function burnerPost(s,{move,targetId=null}){
 if(!s.annual)throw Error('The burner is only available in your career.');
 const status=burnerStatus(s);if(!status.ready)throw Error(`You can post again on day ${status.nextDay}.`);
 if(!['shade','defend'].includes(move))throw Error('Choose what to post.');
 const target=move==='shade'?burnerTargets(s).find(t=>t.id===targetId)&&s.characters.find(c=>c.id===targetId):null;
 if(move==='shade'&&!target)throw Error('Choose who to post about.');
 s.burner??={posts:[]};
 const exposed=hash(`${s.seed}:burner:${s.day}:${s.burner.posts.length}`)%100<status.risk;
 const group=id=>s.groups.find(g=>g.id===id);
 if(move==='shade'){target.regime.legitimacy=clamp(target.regime.legitimacy-BURNER.shade);target.enthusiasm=clamp(target.enthusiasm-5);}
 else{const fans=group('coreFans');if(fans){fans.movement.legitimacy=clamp(fans.movement.legitimacy+BURNER.defend);fans.enthusiasm=clamp(fans.enthusiasm+BURNER.defend);}}
 if(exposed){
  for(const id of ['trendFollowers','enthusiasts']){const g=group(id);if(g)g.movement.legitimacy=clamp(g.movement.legitimacy-BURNER.exposure);}
  if(target)for(const key of ['ideology','legitimacy','financial'])target.movement[key]=clamp(target.movement[key]-BURNER.targetAnger);
 }
 const post={day:s.day,move,target:target?.id||null,targetName:target?.name||null,exposed,risk:status.risk};
 s.burner.posts=[...s.burner.posts,post].slice(-60);
 const player=s.characters.find(c=>c.id==='ivan')?.name||'You';
 s.log.push({id:s.nextId++,day:s.day,type:'burner',title:exposed?'Your burner account was traced to you':'Your anonymous post is out',detail:exposed?(target?`People found out you were the anonymous account attacking ${target.name}. Critics and the Youth Audience trust you less, and ${target.name} is furious.`:`People found out you were the anonymous account defending yourself. Critics and the Youth Audience trust you less.`):(target?`Nobody knows it was you. ${target.name}'s standing with the establishment took a hit.`:`Nobody knows it was you. Your Stans are a little more fired up.`),burner:{...post,player}});
 // The feed picks these up on its next visit.
 const feed=s.socialFeed??={seen:[],pending:[],lastDay:-10,copy:{}};
 const key=`burner:${s.day}:${s.burner.posts.length}`;
 feed.pending.push({key,kind:move==='shade'?'burnerShade':'burnerDefend',author:null,targetName:target?.name||null,day:s.day});
 if(exposed)feed.pending.push({key:`${key}:exposed`,kind:'burnerExposed',author:target||null,targetName:target?.name||null,day:s.day});
 return post;
}
