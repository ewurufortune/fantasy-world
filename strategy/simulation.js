import {shiftAudience} from './audience.js';
import * as campaign from './campaign-systems.js';
import {ANNUAL_BALANCE} from './balance.js';
import {awardTrainingCompetencies,trainingLabel} from './rules.js';
// Documented AFMP concepts; equations, scenario assignments and event timing are reconstructed.
export const STYLES=['Autocratic','Oligarchic','Majority Rule','Compromise','Consensus'];
export const POLICIES=[['expression','Freedom of Expression'],['elections','Elections'],['corruption','Corruption'],['strikeRights','Strike Rights'],['dueProcess','Due Process'],['privacy','Right to Privacy'],['judicial','Judicial Independence'],['borders','Border Controls and Immigration'],['social','Social Programs'],['trade','Trade']];
const clamp=(n,lo=0,hi=100)=>Math.max(lo,Math.min(hi,n));
const group=(s,id)=>s.groups.find(g=>g.id===id),person=(s,id)=>s.characters.find(c=>c.id===id);
import {overallSupport as overall} from './rules.js';
const change=(e,k,v)=>e[k]=clamp(e[k]+v);
export function note(s,type,title,detail,extra={}){s.log.push({id:s.nextId++,day:s.day,type,title,detail,...extra});}
const category=id=>({students:'Academic/Professional',web:'Media, Independent',court:'Judicial',council:'Bureaucracy',police:'Police',radio:'Media, State-Controlled',retail:'Business',factory:'Labor',public:'Public'}[id]);
const preferences=side=>Object.fromEntries(POLICIES.map(([id])=>[id,side==='movement'?8:side==='regime'?3:6]));
export function initializeSystems(s){
 if(s.annual)return campaign.initialize(s);
 const first=!s.systemsVersion;
 s.alliances??={movement:{leader:'nikoleta',style:'Majority Rule',manifesto:preferences('movement'),security:Math.round(s.security/10),efficiency:3,violenceUnwillingness:9},regime:{leader:'mayor',style:'Oligarchic',manifesto:preferences('regime'),security:5,efficiency:5,violenceUnwillingness:5}};
 s.statusQuo??=preferences('regime');s.importantPolicies??=['corruption','expression'];
 s.regimeFunds??=180;s.regimeActions??=[];s.intelligence??={};s.elections??=[];s.policyRequests??=[];s.lastRegimePlan??=-7;s.casualties??=0;s.checkpointsUntil??=0;s.censorshipUntil??=0;
 s.facilities??=s.groups.filter(g=>g.id!=='public').map(g=>({id:g.id,name:g.name+' headquarters',group:g.id,district:g.district,condition:100,disruptedUntil:0,protectedUntil:0}));
 s.foreign??=[{id:'international',name:s.scenario==='lovelace'?'Overseas distributors':'International civic organizations',support:35,aid:0,sanctions:false}];
 for(const g of s.groups){g.category??=category(g.id);g.preferences??=preferences(g.side);g.keyPolicies??=['corruption'];g.wellbeing??=s.districts.find(d=>d.id===g.district).wellbeing;g.wealth??=g.income*4;g.violenceUnwillingness??=g.side==='movement'?9:6;g.tags??=[g.id==='retail'||g.id==='council'?'management':g.id==='factory'?'crew':'creative'];g.attitudes??={creative:1,crew:1,management:0};}
 for(const [i,c]of s.characters.entries()){
  const g=group(s,c.group);c.category??=g.category;c.will??=4+(i*3%6);c.ambition??=3+(i*5%7);c.civicDuty??=3+(i*2%7);c.domesticSensitivity??=c.category==='Police'&&c.side==='regime'?3:4+(i%6);c.foreignSensitivity??=3+(i%7);c.violenceUnwillingness??=c.side==='movement'?9:c.category==='Police'&&c.side==='regime'?4:c.side==='regime'?5:8;c.violenceIntolerance??=7;c.wealth??=50;c.preferences??=preferences(c.side);c.keyPolicies??=[POLICIES[i%POLICIES.length][0]];c.tags??=[...g.tags];c.attitudes??={creative:1,crew:1,management:0};
  c.movement??={ideology:0,legitimacy:c.side==='movement'?78:c.side==='neutral'?42:20,financial:c.side==='movement'?55:20};c.regime??={ideology:0,legitimacy:c.side==='regime'?78:c.side==='neutral'?42:20,financial:c.side==='regime'?70:20};
 }
 if(first){s.systemsVersion=1;updateIdeology(s);}
 return s;
}
export function policyAlignment(e,manifesto){let weighted=0,total=0;for(const [id]of POLICIES){const w=e.keyPolicies.includes(id)?3:1;weighted+=Math.abs(e.preferences[id]-manifesto[id])*w;total+=w;}return clamp(Math.round(80-weighted/total*15));}
export function updateIdeology(s){if(s.annual)return;for(const e of [...s.groups,...s.characters]){if(e.id==='public')continue;e.movement.ideology=policyAlignment(e,s.alliances.movement.manifesto);e.regime.ideology=policyAlignment(e,s.statusQuo);}}
export function setManifesto(s,id,value){if(s.annual)return 'Policies have been removed from this campaign.';if(s.day!==0||s.actions.length)return 'The manifesto can only change before the campaign starts.';if(!POLICIES.some(p=>p[0]===id)||!Number.isInteger(value)||value<0||value>10)return 'Choose a policy value from 0 to 10.';s.alliances.movement.manifesto[id]=value;updateIdeology(s);return null;}
export function setImportantPolicy(s,id){if(s.annual)return;if(!POLICIES.some(p=>p[0]===id))return;s.importantPolicies=[id,...s.importantPolicies.filter(x=>x!==id)].slice(0,3);}
export function persuasionDays(s,c){const a=s.alliances.movement,leader=person(s,a.leader),style=STYLES.indexOf(a.style);const gifts=(leader?.skills.includes('Negotiation')?1:0)+(leader?.qualities.includes('Charisma')?1:0)+(leader?.qualities.includes('Vision')?2:0)+(leader?.qualities.includes('Empathy')?1:0);return Math.max(0,1+style-Math.floor((s.annual?6:leader?.will||0)/4)-gifts);}
export function legalRisk(s,id){if(s.annual)return false;return (['protest','concert','dramatize','symbol','wear','press','newspaper','literature','picket','funeral'].includes(id)&&s.statusQuo.expression<4)||(['strike','blockade','occupy'].includes(id)&&s.statusQuo.strikeRights<4);}
export function extraForecast(s,c,g,t,r){if(s.annual)return campaign.forecast(s,c,g,t,r);const d=s.districts.find(d=>d.id===g.district),f=[];if(s.annual&&IDEOLOGY_TACTICS.includes(t.id)){const target=person(s,r.target)||g;if(target.id!=='public')f.push(['Ideological agreement',Math.round((policyAlignment(target,s.alliances.movement.manifesto)-40)/5)]);}f.push(['Enthusiasm',Math.round((c.enthusiasm-50)/12)]);f.push(['Cultural reception',Math.round(c.tags.reduce((n,tag)=>n+(g.attitudes[tag]||0),0)*2)]);if(['community','charity'].includes(t.id))f.push(['Civic duty',c.civicDuty]);if(['petition','literature','letter','newspaper'].includes(t.id))f.push(['Literacy',Math.round((d.literacy-75)/5)]);if(t.people>=20)f.push(['Community health',Math.round((d.health-60)/8)]);if(['press','newspaper','website','literature'].includes(t.id)&&s.censorshipUntil>s.day)f.push(['Censorship',-15]);if(t.id==='hunger')f.push(['Will',c.will]);if(t.id==='infiltrate')f.push(['Inside ally',s.characters.some(x=>x.group===g.id&&x.side==='movement')?18:-10]);if(t.id==='changeLeader'){const old=person(s,s.alliances.movement.leader);f.push(['Leadership credibility',Math.round((c.will-old.will)*2+(c.influence-old.influence)/5)]);}const own=s.facilities.find(f=>f.group===c.group);if(own?.condition<50)f.push(['Home facility damage',-12]);if(r.scale==='large')f.push(['Additional people and resources',8]);return f;}
export function dispatchEffects(s,c,t){const a=s.alliances.movement,loss=[6,4,2,1,0][STYLES.indexOf(a.style)];change(c,'enthusiasm',-loss);if(!s.annual&&c.ambition>7&&t.risk===0)change(c,'enthusiasm',-1);if(!s.annual&&c.keyPolicies.filter(id=>Math.abs(c.preferences[id]-a.manifesto[id])>3).length>1)change(c,'enthusiasm',-1);}
export function recruitPerson(s,c){shiftPolicy(s,c,s.annual?null:c.keyPolicies[0],2);change(c.movement,'legitimacy',28);change(c.regime,'legitimacy',-12);const desired=overall(c,'movement');if(c.fear>=c.enthusiasm)return `${c.name} is more sympathetic, but fear prevents joining.`;if(desired>=60&&desired>overall(c,'regime')){c.side='movement';if(c.status==='available'||c.status==='sidelined')c.status='available';return `${c.name} joins personally. Their institution keeps its own allegiance.`;}return `${c.name} is more sympathetic but still has stronger ties elsewhere. Examine their support and policy preferences.`;}
export function shiftPolicy(s,e,id,amount=2){if(s.annual)return campaign.shiftBeliefs(s,e,amount);const wanted=s.alliances.movement.manifesto[id],old=e.preferences[id];e.preferences[id]=clamp(old+Math.sign(wanted-old)*Math.min(amount,Math.abs(wanted-old)),0,10);updateIdeology(s);}
export function electionEstimate(s){if(s.annual)return [];return s.districts.map(d=>{const local=s.groups.filter(g=>g.district===d.id),avg=(key)=>local.reduce((n,g)=>n+g[key],0)/local.length;const ms=local.reduce((n,g)=>n+overall(g,'movement'),0)/local.length,rs=local.reduce((n,g)=>n+overall(g,'regime'),0)/local.length;const leader=person(s,s.alliances.movement.leader);const culture=leader.tags.reduce((n,t)=>n+(local[0]?.attitudes[t]||0),0);return {district:d.id,name:d.name,population:d.population,turnout:clamp(45+avg('enthusiasm')*.4-avg('fear')*.3-d.unemployment*.2-s.inflation+s.statusQuo.elections,10,95),share:clamp(50+(ms-rs)*.5+culture*2,5,95)};});}
export function resolveElection(s,random){if(s.annual)return;const rows=electionEstimate(s),votes=rows.reduce((n,r)=>n+r.population*r.turnout/100,0),fair=s.statusQuo.elections>=7;const share=rows.reduce((n,r)=>n+r.population*r.turnout/100*r.share,0)/votes;const fraud=fair?0:Math.round(random()*(10-s.statusQuo.elections)*2),official=clamp(share-fraud);const result={day:s.day,rows,share,official,fraud,winner:official>50?'movement':'regime'};s.elections.push(result);if(result.winner==='movement'){for(const id of ['council','court']){change(group(s,id).movement,'legitimacy',20);change(group(s,id).regime,'legitimacy',-15);}change(group(s,'public').movement,'legitimacy',12);}else change(group(s,'public').regime,'legitimacy',fair?12:3);if(fraud){change(group(s,'public').regime,'legitimacy',-fraud);note(s,'regime','Election irregularities',`Reported vote differs from estimated support by ${fraud} points.`);}note(s,'election',s.scenario==='lovelace'?'Industry council election':'Election result',`${result.winner} wins. Official movement share ${official.toFixed(1)}%; turnout ${Math.round(votes/s.districts.reduce((n,d)=>n+d.population,0)*100)}%. District results are recorded.`,{election:result});}
export function violenceRisk(s,c,t){if(s.annual)return Math.max(0,10-(c.skills.includes('Crisis Management')?12:0)-(c.skills.includes('Organization')?7:0));const home=group(s,c.group);const level=home.leader===c.id?(home.training['Nonviolent Intervention']||0):0;return clamp(35-level*9-(c.violenceUnwillingness+home.violenceUnwillingness+s.alliances.movement.violenceUnwillingness)*.7-(c.skills.includes('Crisis Management')?12:0)-(c.skills.includes('Organization')?7:0)+Math.max(0,c.will-7)*2,0,65);}
export function resolveViolence(s,c,g,t,success,random){if(!['protest','concert','strike','occupy','overload','picket','blockade','funeral'].includes(t.id)||success)return '';if(random()*100>=violenceRisk(s,c,t))return '';const home=group(s,c.group),f=s.facilities?.find(x=>x.group===g.id);if(f)f.condition=clamp(f.condition-18);change(home,'enthusiasm',-10);change(home,'fear',8);shiftAudience(s,'movement',-Math.round((s.annual?7:c.violenceIntolerance)*1.5));if(!s.annual)s.foreign[0].support=clamp(s.foreign[0].support-8);note(s,'violence','Nonviolent discipline breaks down',`${c.name}'s failed action causes property damage and costs public trust. No violent tactic was ordered by the movement.`);return s.annual?' Loss of nonviolent discipline damaged public trust.':' Loss of nonviolent discipline damaged a facility and public trust.';}
export function leadershipDynamics(s,random){if(s.annual)return campaign.leadership(s,random);
 for(const g of s.groups){if(!g.leader)continue;const leader=person(s,g.leader);if(!leader)continue;
  if(leader.side!==g.side&&leader.side!=='neutral'&&g.side!=='neutral'&&!['Police','Bureaucracy','Judicial','Legislative'].includes(g.category)){
   const replacement=s.characters.filter(c=>c.group===g.id&&c.side===g.side&&c.category===g.category&&!c.tags.some(tag=>(g.attitudes[tag]||0)<=-2)&&c.status!=='removed').sort((a,b)=>b.ambition+b.will-a.ambition-a.will)[0];
   const disagreement=leader.keyPolicies.reduce((n,id)=>n+Math.abs(leader.preferences[id]-g.preferences[id]),0);
   if(replacement&&random()<clamp((11-leader.will+disagreement+replacement.ambition)/100,0,.65)){g.leader=replacement.id;note(s,'leadership',`${g.name} replaces its leader`,`${replacement.name} replaces ${leader.name}. Policy disagreement and weak leadership overcame the incumbent’s hold.`);}
  }
  for(const c of s.characters.filter(c=>c.group===g.id&&c.id!==g.leader)){if(random()<(11-c.will+c.ambition)/80){const id=g.keyPolicies[0];c.preferences[id]+=Math.sign(g.preferences[id]-c.preferences[id]);}}
 }
 updateIdeology(s);
 for(const c of s.characters){if(['removed','imprisoned','sidelined'].includes(c.status)||c.id===s.alliances.regime.leader)continue;const ms=overall(c,'movement'),rs=overall(c,'regime');if(c.fear>=c.enthusiasm)continue;const old=c.side;if(ms>=60&&ms>rs)c.side='movement';else if(rs>=50&&rs>=ms)c.side='regime';else if(ms<50&&rs<50)c.side='neutral';if(old!==c.side)note(s,'alliance',`${c.name} changes personal allegiance`,`${old} → ${c.side}. Their employer remains independently aligned.`);}
}
export function economicWeek(s){if(s.annual)return campaign.economy(s);
 for(const d of s.districts){const facilities=s.facilities.filter(f=>f.district===d.id),damage=facilities.reduce((n,f)=>n+(100-f.condition)/100+(f.disruptedUntil>s.day?.5:0),0);d.unemployment=clamp(d.unemployment+damage*.5-(damage?0:.15),0,60);d.wellbeing=clamp(d.wellbeing-damage+(damage?0:.3));d.health=clamp(d.health+(s.statusQuo.social-5)*.03-damage*.2);}
 for(const g of s.groups){const d=s.districts.find(d=>d.id===g.district),old=g.wellbeing;g.wellbeing=clamp(g.wellbeing+(d.wellbeing-g.wellbeing)*.1);const delta=g.wellbeing-old;g.wealth=Math.max(0,g.wealth+g.income*(g.disruption?.5:1)-s.inflation*.5);if(delta<0)change(g.regime,'financial',delta*.8);for(const c of s.characters.filter(c=>c.group===g.id)){c.wealth=Math.max(0,c.wealth+delta);if(delta<0)change(c.regime,'financial',delta*.6);}}
 if(s.inflation>5)for(const g of s.groups)change(g.regime,'legitimacy',-(s.inflation-5)*.1);
 s.regimeFunds+=Math.round(s.groups.filter(g=>g.side==='regime').reduce((n,g)=>n+g.income*(g.disruption?.5:1),0)*(s.foreign[0].sanctions?.7:1));
 if(s.foreign[0].support>=65){s.funds+=12;s.foreign[0].aid+=12;}
}
export const REGIME_ACTIONS={
 propaganda:{name:'Publish Newspaper',days:6,cost:24,people:8,page:155},intimidate:{name:'Intimidate',days:5,cost:22,people:12,page:107},detain:{name:'Detain',days:4,cost:25,people:10,page:102},contracts:{name:'Change Policy',days:9,cost:35,people:8,page:99},assembly:{name:'Regime Assembly',days:7,cost:30,people:20,page:116},repair:{name:'Repair',days:8,cost:35,people:15,page:118},protect:{name:'Protect Building',days:6,cost:25,people:12,page:113},restrict:{name:'Restrict Movement',days:7,cost:30,people:20,page:119},houseArrest:{name:'House Arrest',days:6,cost:35,people:15,page:105},election:{name:'Election preparation (scenario event)',days:28,cost:70,people:25,page:74},release:{name:'Release Prisoner',days:4,cost:10,people:4,page:117},infiltrate:{name:'Infiltrate',days:12,cost:30,people:8,page:139},trainRegime:{name:'Train-Regime',days:8,cost:30,people:12,page:120},raid:{name:'Raid Building',days:7,cost:40,people:20,page:115}};
export function planRegime(s,random){if(s.annual)return campaign.plan(s,random,REGIME_ACTIONS);
 if(s.day-s.lastRegimePlan<7)return;s.lastRegimePlan=s.day;
 const allies=s.groups.filter(g=>g.side==='regime'),available=allies.reduce((n,g)=>n+g.people,0)-s.regimeActions.reduce((n,a)=>n+a.people,0),pub=overall(group(s,'public'),'movement');
 const candidates=s.characters.filter(c=>c.side==='regime'&&c.status==='available'&&(overall(c,'regime')>=60||['Police','Bureaucracy'].includes(c.category)));
 const target=s.groups.filter(g=>g.id!=='public'&&g.side==='movement').sort((a,b)=>b.base-a.base)[0]||group(s,'students'),threat=s.characters.filter(c=>c.side==='movement'&&['available','busy'].includes(c.status)).sort((a,b)=>b.profile-a.profile)[0];
 const reserved=s.regimeActions.reduce((n,a)=>n+a.people,0);
 const budget=s.annual?Math.max(0,Math.floor((available+reserved)*ANNUAL_BALANCE.regimePersonnelShare)-reserved):available;
 let committed=0;
 for(const c of candidates.slice(0,s.annual?ANNUAL_BALANCE.regimeMaxAssignments:2)){
  const security=['Police'].includes(c.category);let id='propaganda',targetId=target.id;
  const damaged=s.facilities.find(f=>f.condition<85&&allies.some(g=>g.id===f.group));const request=s.policyRequests.find(p=>!p.resolved);const prisoner=s.characters.find(c=>c.side==='movement'&&['detained','imprisoned','house_arrest','sidelined'].includes(c.status));
  if(damaged){id='repair';targetId=damaged.group;}
  else if(request&&(pub>45||allies.reduce((n,g)=>n+g.base,0)<65)){id='contracts';targetId=request.policy;}
  else if(prisoner&&pub>55&&c.domesticSensitivity>=5){id='release';targetId=prisoner.id;}
  else if(security&&s.regimeIntelUntil>s.day&&s.actions.some(a=>a.target===target.id)){id='raid';targetId=target.id;}
  else if(security&&threat&&pub>35){const restricted=s.actions.find(a=>a.coordinator===threat.id&&a.illegal);id=s.statusQuo.dueProcess<4||restricted?'detain':'houseArrest';targetId=threat.id;}
  else if(security){id=random()<.5?'protect':'restrict';targetId=(allies[0]||target).id;}
  else if(pub>65&&!s.elections.length&&!s.regimeActions.some(a=>a.tactic==='election'))id='election';
  else {const options=['propaganda','intimidate','assembly','infiltrate','trainRegime'];id=options[Math.floor(random()*options.length)];if(id==='trainRegime')targetId=c.group;}
  const t=REGIME_ACTIONS[id],cost=Math.ceil(t.cost*(s.annual?ANNUAL_BALANCE.costMultiplier:1));if(s.regimeFunds<cost||Math.min(available,budget)-committed<t.people||s.regimeActions.some(a=>a.tactic===id&&a.target===targetId))continue;
  const a={id:s.nextId++,tactic:id,coordinator:c.id,target:targetId,start:s.day,end:s.day+t.days,cost,people:t.people,chance:clamp(60+c.will+(c.skills.includes('Organization')?8:0)+(security?(group(s,c.group).repressionTraining||0)*4:0)+(s.regimeIntelUntil>s.day?7:0),20,95)};s.regimeFunds-=cost;committed+=t.people;c.status='busy';c.until=a.end;s.regimeActions.push(a);
  if(s.intelligence[c.group]>s.day||id==='election'){note(s,'intelligence',`Opponent plan: ${t.name}`,`${c.name}; completes day ${a.end}. ${cost} funds and ${t.people} crew committed.`);}
 }
}
export function resolveRegime(s,a,random){if(s.annual)return campaign.resolve(s,a,random,REGIME_ACTIONS);
 const c=person(s,a.coordinator),t=REGIME_ACTIONS[a.tactic];if(!c||c.side!=='regime'||c.status!=='busy'){if(c?.status==='busy')c.status='available';note(s,'regime',`Canceled: ${t.name}`,'The assigned coordinator is no longer available to the regime.');return;}
 c.status='available';c.until=0;const success=random()*100<a.chance,g=group(s,a.target),target=person(s,a.target),pub=group(s,'public');let detail='The operation fails after spending its assigned resources.';
 if(success)switch(a.tactic){
 case'propaganda':change((g||pub).regime,'legitimacy',7);change(pub.movement,'legitimacy',-2);s.censorshipUntil=s.day+(s.statusQuo.expression<4?10:0);detail='Coverage restores legitimacy; restrictive expression policy also enables temporary censorship.';break;
 case'intimidate':if(g){const resilience=s.characters.filter(c=>c.group===g.id).reduce((n,c)=>n+c.civicDuty,0)/Math.max(1,s.characters.filter(c=>c.group===g.id).length);change(g,'fear',Math.max(2,10-resilience));change(g,'enthusiasm',-3);}detail='Threats increase fear; civic duty reduces their effect.';break;
 case'detain':case'houseArrest':if(target&&['busy','available'].includes(target.status)){const dodge=s.alliances.movement.security*5+(target.qualities.includes('Street Smarts')?20:0);if(random()*100>dodge){s.actions=s.actions.filter(x=>x.coordinator!==target.id);target.status=a.tactic==='houseArrest'?'house_arrest':'detained';target.until=s.day+Math.max(4,18-s.statusQuo.dueProcess);change(target,'fear',12);detail=`${target.name} is restricted until day ${target.until}; unfinished work is interrupted.`;if(c.domesticSensitivity<5&&c.violenceUnwillingness<5){s.casualties++;change(pub.regime,'legitimacy',-Math.round(overall(pub,'movement')/10));s.foreign[0].support=clamp(s.foreign[0].support+Math.round(c.foreignSensitivity));if(s.foreign[0].support>=80)s.foreign[0].sanctions=true;}}else detail=`${target.name} avoids the operation through security precautions.`;}break;
 case'contracts':{const id=a.target,request=s.policyRequests.find(r=>r.policy===id&&!r.resolved);if(request){const old=s.statusQuo[id];s.statusQuo[id]+=Math.sign(request.value-old)*Math.min(2,Math.abs(request.value-old));request.resolved=s.statusQuo[id]===request.value;updateIdeology(s);detail=`${POLICIES.find(p=>p[0]===id)[1]} changes from ${old} to ${s.statusQuo[id]}. This may alienate the regime’s old supporters.`;}break;}
 case'assembly':change(pub.regime,'legitimacy',6);detail='The regime mobilizes its own supporters.';break;
 case'repair':{const f=s.facilities.find(f=>f.group===a.target);if(f){f.condition=clamp(f.condition+35);f.disruptedUntil=s.day;}detail='The damaged facility is repaired; economic recovery can resume.';break;}
 case'protect':{const f=s.facilities.find(f=>f.group===a.target);if(f)f.protectedUntil=s.day+28;detail='Guards protect the facility for 28 days.';break;}
 case'restrict':s.checkpointsUntil=s.day+21;detail='Movement restrictions add travel delays for 21 days.';break;
 case'election':resolveElection(s,random);detail='District turnout and support determine the election; restrictive election policy permits fraud.';break;
 case'release':if(target){target.status='available';target.until=0;change(pub.regime,'legitimacy',3);}detail=`${target?.name||'Prisoner'} is released as a concession.`;break;
 case'infiltrate':s.regimeIntelUntil=s.day+42;detail='The regime acquires movement intelligence for 42 days.';break;
 case'trainRegime':if(g){g.repressionTraining=Math.min(3,(g.repressionTraining||0)+1);}detail=`Group repression readiness: ${trainingLabel(g?.repressionTraining)}.`;break;
 case'raid':if(g){s.funds=Math.max(0,s.funds-25);change(g,'fear',8);}detail='A raid confiscates movement funds and intimidates members.';break;
 }
 if(a.tactic==='trainRegime'&&g){const gains=awardTrainingCompetencies(s,g.id,true,random);detail+=' '+(gains.length?gains.map(x=>x.name+' learned '+x.competency).join('; '):'No new competencies this session.');}
 note(s,'regime',`${success?'Completed':'Setback'}: ${t.name}`,`${c.name}: ${detail}`,{opponentAction:a,success});
}
export function tickSystems(s,random){
 for(const c of s.characters){if(['house_arrest','hiding'].includes(c.status)&&c.until<=s.day){c.status='available';note(s,'movement',`${c.name} returns`,'The restriction or period in hiding has ended.');}}
 const due=s.regimeActions.filter(a=>a.end<=s.day);s.regimeActions=s.regimeActions.filter(a=>a.end>s.day);for(const a of due)resolveRegime(s,a,random);
 for(const f of s.facilities||[]){if(f.disruptedUntil>s.day){const g=group(s,f.group);g.disruption=Math.max(g.disruption,f.disruptedUntil-s.day);}}
 if(s.day%28===0)leadershipDynamics(s,random);
}

export const IDEOLOGY_TACTICS=['meet','fraternize','literature','letter','picket','recruit'];
export function automaticPolicy(s,target,petition=false){if(s.annual)return undefined;
 const preferences=petition?s.statusQuo:target?.preferences;
 if(!preferences)return POLICIES[0][0];
 return POLICIES.map(([id],index)=>({id,index,score:Math.abs(preferences[id]-s.alliances.movement.manifesto[id])*(target?.keyPolicies?.includes(id)?3:1)})).sort((a,b)=>b.score-a.score||a.index-b.index)[0].id;
}
export function preparePolicyRequest(s,r){
 if(s.annual){const {policy,...request}=r;return request;}
 if(!s.annual||![...IDEOLOGY_TACTICS,'petition'].includes(r.tactic))return r;
 const target=person(s,r.target)||group(s,r.target);
 return {...r,policy:automaticPolicy(s,target,r.tactic==='petition')};
}
