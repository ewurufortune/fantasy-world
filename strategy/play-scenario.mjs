import fs from 'node:fs/promises';import {SCENARIO,OBJECTIVES,INDUSTRY,CHARACTERS} from './data.js';import {createGame,metrics,group,support,queueAction,advance,exportReport} from './engine.js';
export function play(seed=418){return playIndustry(seed);}
export function playIndustry(seed=418){
 const s=createGame(seed);
 for(let day=0;day<SCENARIO.days&&s.status==='active';day++){
  const o=OBJECTIVES.find(o=>!s.objectives[o.id]);
  for(const c of s.characters.filter(c=>c.side==='movement'&&c.status==='available')){
   let t='press',target='public';const planned=(t,target)=>s.actions.some(a=>a.tactic===t&&(!target||a.target===target));
   const weak=s.groups.filter(g=>g.id!=='public'&&g.enthusiasm<g.fear+15).sort((a,b)=>b.fear-a.fear)[0];
   const ally=o.groups.map(id=>group(s,id)).find(g=>g.side!=='movement');
   const insider=s.characters.find(x=>x.side!=='movement'&&x.id!=='mayor'&&!planned('recruit',x.id));
   const recruited=s.characters.filter(c=>c.side==='movement'&&CHARACTERS.find(x=>x.id===c.id)?.side!=='movement').length;
   if(s.funds<180&&!planned('fundraise')){t='fundraise';target='students';}
   else if(s.security<75&&!planned('communications')){t='communications';target='web';}
   else if(s.message<3&&!planned('message')){t='message';target='public';}
   else if(weak&&!planned('community',weak.id)){t='community';target=weak.id;}
   else if(insider&&recruited<o.recruits&&!s.actions.some(a=>a.tactic==='recruit')){t='recruit';target=insider.id;}
   else if(ally&&support(ally,'movement')>=85&&support(ally,'regime')>=support(ally,'movement')&&!planned('noncooperation',ally.id)){t='noncooperation';target=ally.id;}
   else if(ally&&!planned('fraternize',ally.id)){t='fraternize';target=ally.id;}
   else if(['resign','future'].includes(o.id)&&metrics(s).base>=(INDUSTRY?30:55)){const g=s.groups.find(g=>g.id!=='public'&&g.side==='regime'&&!planned('fraternize',g.id));if(g){t='fraternize';target=g.id;}}
   else if(metrics(s).public>=o.public){t='community';target=ally?.id||'public';}
   queueAction(s,{coordinator:c.id,tactic:t,target,objective:o.id,trainingType:'Support & Logistics',policy:'corruption',communication:'security'});
  }
  advance(s,1);
 }
 return s;
}
if(process.argv[1]?.endsWith('play-scenario.mjs')){const s=play();await fs.writeFile(new URL(SCENARIO.id==='lovelace'?'./docs/reference-lovelace.json':'./docs/reference-campaign.json',import.meta.url),JSON.stringify(s,null,2));await fs.writeFile(new URL(SCENARIO.id==='lovelace'?'./docs/played-lovelace.md':'./docs/played-report.md',import.meta.url),exportReport(s));console.log(JSON.stringify({day:s.day,status:s.status,objectives:s.objectives,metrics:metrics(s),actions:s.log.filter(e=>e.action&&e.type==='movement').length,regime:s.log.filter(e=>e.type==='regime').length,alliances:s.log.filter(e=>e.type==='alliance').map(e=>({day:e.day,title:e.title,detail:e.detail}))},null,2));}
