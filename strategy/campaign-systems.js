import {simpleMode,simpleAllegiance} from './play-mode.js';
import {pressureVariant} from './pressure-story.js';
import {rivalryPressure} from './rivalry.js';
import {memberOf} from './membership.js';
import {isAudience,audienceSupport,shiftAudience} from './audience.js';
import {ANNUAL_BALANCE} from './balance.js';
import {overallSupport,awardTrainingCompetencies} from './rules.js';
export const REMOVED_TACTICS=['poll','canvass','literature','newspaper','website','letter','overload','blockade','occupy','lockout','message','communications','reorganize','infiltrate','accuse'];
const removedRegime=['propaganda','contracts','repair','protect','raid','election','infiltrate'];
const clamp=(v)=>Math.max(0,Math.min(100,v)),add=(o,k,v)=>o[k]=clamp(o[k]+v);
const group=(s,id)=>s.groups.find(g=>g.id===id),person=(s,id)=>s.characters.find(c=>c.id===id);
const note=(s,type,title,detail,extra={})=>s.log.push({id:s.nextId++,day:s.day,type,title,detail,...extra});
export function initialize(s){
 s.alliances??={movement:{leader:'nikoleta',style:'Majority Rule',security:Math.round(s.security/10),efficiency:3,violenceUnwillingness:9},regime:{leader:'mayor',style:'Oligarchic',security:5,efficiency:5,violenceUnwillingness:5}};
 s.message=0;s.security=30;s.intelligence={};delete s.regimeIntelUntil;
 for(const [side,a]of Object.entries(s.alliances)){a.style=side==='movement'?'Majority Rule':'Oligarchic';a.security=side==='movement'?3:5;a.efficiency=side==='movement'?3:5;delete a.violenceUnwillingness;}
 s.regimeFunds??=180;s.regimeActions??=[];s.intelligence??={};s.lastRegimePlan??=-7;s.casualties??=0;s.checkpointsUntil??=0;
 for(const g of s.groups){if(!s.systemsVersion&&!isAudience(g)){g.movement.ideology=g.side==='movement'?80:g.side==='neutral'?50:5;g.regime.ideology=g.side==='regime'?80:g.side==='neutral'?35:5;}g.category??=({students:'Academic/Professional',web:'Media, Independent',court:'Judicial',council:'Bureaucracy',police:'Police',radio:'Media, State-Controlled',retail:'Business',factory:'Labor',public:'Public'})[g.id];g.disruption=0;g.training={'Support & Logistics':0,'Nonviolent Intervention':0,Political:0};g.repressionTraining=0;}
 for(const [i,c]of s.characters.entries()){const g=group(s,c.group);c.category??=g.category;c.movement??={ideology:c.side==='movement'?80:c.side==='neutral'?50:5,legitimacy:c.side==='movement'?78:c.side==='neutral'?42:20,financial:c.side==='movement'?55:20};c.regime??={ideology:c.side==='regime'?80:c.side==='neutral'?35:5,legitimacy:c.side==='regime'?78:c.side==='neutral'?42:20,financial:c.side==='regime'?70:20};}
 for(const [key,removed]of [['actions',REMOVED_TACTICS],['regimeActions',removedRegime]]){const canceled=s[key].filter(a=>removed.includes(a.tactic));for(const a of canceled){const c=person(s,a.coordinator);if(c?.status==='busy'){c.status=a.priorStatus||'available';c.until=a.priorUntil||0;}if(key==='actions')s.funds+=a.cost||0;else s.regimeFunds+=a.cost||0;}s[key]=s[key].filter(a=>!removed.includes(a.tactic));if(canceled.length)note(s,'briefing','Removed assignments canceled',`${canceled.length} assignments used removed mechanics. Their costs were refunded.`);}
 for(const key of ['facilities','foreign','statusQuo','importantPolicies','policyRequests','elections','lastSurvey','censorshipUntil','inflation'])delete s[key];
 for(const side of Object.values(s.alliances))delete side.manifesto;
 for(const e of [...s.groups,...s.characters,...s.districts])for(const key of ['preferences','keyPolicies','unemployment','wellbeing','health','foreignSensitivity','literacy','will','ambition','civicDuty','domesticSensitivity','tags','attitudes','violenceUnwillingness','violenceIntolerance','wealth'])delete e[key];
 for(const a of [...s.actions,...s.regimeActions]){delete a.policy;delete a.illegal;}
 for(const snapshot of s.history||[])for(const key of ['unemployment','inflation','security'])delete snapshot[key];
 s.systemsVersion=1;s.simplifiedCampaign=1;return s;
}
export function shiftBeliefs(s,e,amount){if(isAudience(e))return;add(e.movement,'ideology',amount);add(e.regime,'ideology',-amount);}
export function forecast(s,c,g,t,r){const f=[['Enthusiasm',Math.round((c.enthusiasm-50)/12)]];
 if(['meet','fraternize','picket','recruit'].includes(t.id)){const target=person(s,r.target)||g;if(!isAudience(target))f.push([simpleMode(s)?'Support':'Ideological agreement',Math.round(((simpleMode(s)?overallSupport(target,'movement'):target.movement.ideology)-40)/5)]);}
 if(t.id==='changeLeader'){const old=person(s,s.alliances.movement.leader);f.push(['Leadership credibility',Math.round((c.influence-old.influence)/5)]);}if(r.scale==='large')f.push(['Additional people and resources',8]);return f;
}
export function leadership(s,random){for(const g of s.groups){const leader=person(s,g.leader);if(isAudience(g)||!leader)continue;
 if(leader.side!==g.side&&leader.side!=='neutral'&&g.side!=='neutral'&&!['Police','Bureaucracy','Judicial','Legislative'].includes(g.category)){const next=s.characters.filter(c=>memberOf(c,g.id)&&c.side===g.side&&c.category===g.category&&!['removed','dead'].includes(c.status)).sort((a,b)=>b.influence-a.influence)[0];if(next&&random()<Math.max(.05,Math.min(.65,.12+(next.influence-leader.influence)/200))){g.leader=next.id;note(s,'leadership',`${g.name} replaces its leader`,`${next.name} replaces ${leader.name}.`);}}
 }
 for(const c of s.characters){if(['removed','dead','imprisoned','sidelined'].includes(c.status)||c.id===s.alliances.regime.leader||c.fear>=c.enthusiasm)continue;const ms=overallSupport(c,'movement'),rs=overallSupport(c,'regime'),old=c.side;if(simpleMode(s))c.side=simpleAllegiance(c,ms);else if(ms>=60&&ms>rs)c.side='movement';else if(rs>=50&&rs>=ms)c.side='regime';else if(ms<50&&rs<50)c.side='neutral';if(old!==c.side)note(s,'alliance',`${c.name} changes personal allegiance`,`${old} → ${c.side}. Their group has its own allegiance.`);}
}
export function economy(s){s.regimeFunds+=Math.round(s.groups.filter(g=>g.side==='regime').reduce((n,g)=>n+g.income*(g.disruption?.5:1),0));}
export function plan(s,random,tactics){if(s.day-s.lastRegimePlan<7)return;s.lastRegimePlan=s.day;
 const total=s.groups.filter(g=>g.side==='regime').reduce((n,g)=>n+g.people,0),reserved=s.regimeActions.reduce((n,a)=>n+a.people,0),budget=Math.max(0,Math.floor(total*ANNUAL_BALANCE.regimePersonnelShare)-reserved);
 const pressure=rivalryPressure(s);let pressureUsed=false;
 const lastUsed=id=>Math.max(-100,...(s.log||[]).filter(e=>e.opponentAction?.coordinator===id).map(e=>e.day),...(s.regimeActions||[]).filter(a=>a.coordinator===id).map(a=>a.start));
 const candidates=s.characters.filter(c=>c.side==='regime'&&c.status==='available'&&(overallSupport(c,'regime')>=60||c.id===pressure?.entry.rival||['Police','Bureaucracy'].includes(c.category)))
  .map(c=>({c,tie:random()})).sort((a,b)=>Number(b.c.id===pressure?.entry.rival)-Number(a.c.id===pressure?.entry.rival)||lastUsed(a.c.id)-lastUsed(b.c.id)||a.tie-b.tie).map(x=>x.c);
 const target=s.groups.filter(g=>!isAudience(g)&&g.side==='movement').sort((a,b)=>b.base-a.base)[0]||group(s,'students'),pub=audienceSupport(s),threat=s.characters.filter(c=>c.side==='movement'&&['available','busy'].includes(c.status)).sort((a,b)=>b.profile-a.profile)[0];let used=0;
 let assigned=0;
 for(const c of candidates){if(assigned>=ANNUAL_BALANCE.regimeMaxAssignments)break;const security=c.category==='Police',prisoner=s.characters.find(c=>c.side==='movement'&&['detained','imprisoned','house_arrest','sidelined'].includes(c.status));let id,targetId=target.id;
 if(prisoner&&pub>55){id='release';targetId=prisoner.id;}else if(security&&threat&&pub>35){id='houseArrest';targetId=threat.id;}else if(security){id='restrict';targetId=c.group;}else{const options=['intimidate','assembly','trainRegime'];id=options[Math.floor(random()*options.length)];if(id==='trainRegime')targetId=c.group;}
 const targeted=!!pressure&&!pressureUsed&&!security&&id!=='release';if(targeted){id='intimidate';targetId=pressure.target.id;}
 const t=tactics[id],cost=Math.ceil(t.cost*ANNUAL_BALANCE.costMultiplier);if(s.regimeFunds<cost||budget-used<t.people||s.regimeActions.some(a=>a.tactic===id&&a.target===targetId))continue;
 const a={id:s.nextId++,tactic:id,coordinator:c.id,target:targetId,start:s.day,end:s.day+t.days,cost,people:t.people,chance:Math.max(20,Math.min(95,66+(c.skills.includes('Organization')?8:0)))};if(id==='intimidate')a.pressureVariant=pressureVariant(s,a,random);if(targeted){a.rivalry={...pressure.entry,phase:'operation'};pressure.entry.lastAttack=s.day;pressureUsed=true;note(s,'rivalry','Pressure on your supporters',pressure.entry.title,{rivalry:{...a.rivalry,coordinator:c.id,target:targetId,end:a.end,pressureVariant:a.pressureVariant,phase:'threat'}});}s.regimeFunds-=cost;used+=t.people;c.status='busy';c.until=a.end;s.regimeActions.push(a);assigned++;if(s.intelligence[c.group]>s.day)note(s,'intelligence',`Opponent plan: ${t.name}`,`${c.name}; completes day ${a.end}. ${cost} funds and ${t.people} crew committed.`);
 }
}
export function resolve(s,a,random,tactics){const c=person(s,a.coordinator),t=tactics[a.tactic];if(!t||removedRegime.includes(a.tactic))return;if(!c||c.side!=='regime'||c.status!=='busy'){if(c?.status==='busy')c.status='available';return;}
 c.status='available';c.until=0;const success=random()*100<a.chance,g=group(s,a.target),target=person(s,a.target),pub=group(s,'public');let detail='The operation fails after spending its resources.';
 if(success)switch(a.tactic){case'propaganda':add((g||pub).regime,'legitimacy',7);shiftAudience(s,'movement',-2);detail='Coverage builds regime legitimacy and reduces audience trust in the movement.';break;
 case'intimidate':if(g){add(g,'fear',5);add(g,'enthusiasm',-3);}detail='Threats increase fear and reduce enthusiasm.';break;
 case'detain':case'houseArrest':if(target&&['available','busy'].includes(target.status)){const dodge=s.alliances.movement.security*5+(target.qualities.includes('Street Smarts')?20:0);if(random()*100>dodge){s.actions=s.actions.filter(x=>x.coordinator!==target.id);target.status=a.tactic==='houseArrest'?'house_arrest':'detained';target.until=s.day+15;add(target,'fear',12);detail=`${target.name} is restricted for 15 days; their assignment is interrupted.`;}else detail=`${target.name} avoids the restriction.`;}break;
 case'assembly':shiftAudience(s,'regime',6);detail='The regime mobilizes its supporters.';break;case'restrict':s.checkpointsUntil=s.day+21;detail='Movement restrictions add travel delays for 21 days.';break;
 case'release':if(target){target.status='available';target.until=0;shiftAudience(s,'regime',3);}detail=`${target?.name||'Character'} is released.`;break;
 case'infiltrate':s.regimeIntelUntil=s.day+42;detail='The regime gains intelligence for 42 days.';break;
 case'trainRegime':detail='Regime skill training completes.';break;}
 if(a.tactic==='trainRegime'&&g){const gains=awardTrainingCompetencies(s,g.id,true,random);detail+=' '+(gains.length?gains.map(x=>x.name+' learned '+x.competency).join('; '):'No new competencies this session.');}note(s,'regime',`${success?'Completed':'Setback'}: ${t.name}`,`${c.name}: ${detail}`,{opponentAction:a,success});
}
