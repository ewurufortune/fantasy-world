import {groupDialogue,entityDialogue,sentenceStart} from './dialogue-wording.mjs';
const isAudience=x=>x?.audience===true||x?.id==='public';
// Read-only advice: the normal engine still validates, charges and resolves each assignment.
export function recommendMoves(E,s,goalId){
 const goal=E.OBJECTIVES.find(o=>o.id===goalId)||E.OBJECTIVES[0],year=E.campaignYear(s.day);
 const result=s.annualResults?.find(r=>r.id===goal.id&&(r.year===year||(goal.once&&r.awarded)));
 const missingCareer=(goal.careerWins||[]).find(r=>E.careerWinCount(s,r.ids)<r.count);
 if(!result&&missingCareer){
  const next=missingCareer.ids.map(id=>E.OBJECTIVES.find(o=>o.id===id)).filter(Boolean).find(o=>!s.annualResults?.some(r=>r.id===o.id&&r.year===year))||E.OBJECTIVES.find(o=>o.id===missingCareer.ids[0]);
  const prior=recommendMoves(E,s,next.id);
  return {...prior,goal,checks:E.objectiveRequirements(s,goal),ready:false,result:undefined,prerequisite:next.id,message:`First, aim to ${next.wording?.managerGoalPhrase||`earn “${next.title}”`}. Wins carry forward across years. ${prior.message}`,moves:prior.moves.map(m=>({...m,why:`To ${goal.wording?.managerGoalPhrase||`earn “${goal.title}”`}, first aim to ${next.wording?.managerGoalPhrase||`earn “${next.title}”`}. ${m.why}`}))};
 }
 const due=(year-1)*365+goal.deadline,checks=E.objectiveRequirements(s,goal),moves=[];
 const missingProject=checks.find(c=>c.project&&!c.met);
 if(!result&&missingProject)return {goal,checks,result,daysLeft:due-s.day,moves:[],ready:false,message:`We need this first: ${missingProject.label}. Open Music to produce and release records, or its Live section to book shows and tours. Group backing alone won’t earn this milestone.`,needsProject:true};
 function add(tactic,target,why,effects){
  if(s.playMode==='simple'&&!isAudience(E.group(s,target)||E.character(s,target))){effects=E.availableTactics(s).find(t=>t.id===tactic)?.effect||effects;}
  const request={tactic,target,objective:goal.id,extraPreparation:0,startAfter:0,scale:'normal',trainingType:'Support & Logistics',communication:'security',style:s.alliances.movement.style};
  const candidates=s.characters.filter(c=>c.side==='movement').map(c=>{const r={...request,coordinator:c.id},error=E.validateAction(s,r),forecast=E.forecast(s,r);return {request:r,error,forecast,name:c.name};}).filter(c=>!c.error).sort((a,b)=>b.forecast.chance-a.forecast.chance||a.forecast.days-b.forecast.days);
  if(!candidates.length)return;const best=candidates[0];moves.push({...best,tactic,target,why,effects,title:E.tactic(tactic).name});
 }
 if(s.funds<40)add('fundraise',s.groups.find(g=>g.side==='movement')?.id,'We need funds before committing to a bigger push.','+ funds on success; repeated fundraising pays less.');
 const missing=goal.groups.map(id=>E.group(s,id)).filter(g=>g.side!=='movement');
 for(const g of missing){
  const gap=Math.max(60,E.support(g,'regime')+1)-E.support(g,'movement');
  add('community',g.id,`We don’t have the backing of ${groupDialogue(g)} yet. We need about ${Math.max(0,Math.ceil(gap))} more support to compete with its current loyalties.`, `+${Math.min(14,100-g.movement.legitimacy)} group trust · −${Math.min(9,g.fear)} fear on success.`);
  add('fraternize',g.id,`Talk directly with ${groupDialogue(g)}. Build trust and bring its views closer to ours.`,`+${Math.min(12,100-g.movement.legitimacy)} group trust · −${Math.min(5,g.regime.legitimacy)} regime trust; beliefs can shift.`);
 }
 const recruits=s.characters.filter(c=>c.side==='movement'&&E.CHARACTERS.find(x=>x.id===c.id)?.side!=='movement').length;
 if(recruits<goal.recruits){
  const people=s.characters.filter(c=>c.side!=='movement'&&c.id!=='mayor'&&c.fear<c.enthusiasm&&!['dead','removed'].includes(c.status)).sort((a,b)=>Number(goal.groups.includes(b.group))-Number(goal.groups.includes(a.group))||Number(b.side==='neutral')-Number(a.side==='neutral'));
  for(const c of people.slice(0,2))add('recruit',c.id,`We need ${goal.recruits-recruits} more recruit${goal.recruits-recruits===1?'':'s'}. Try ${c.name}${goal.groups.includes(c.group)?' in '+groupDialogue(E.group(s,c.group)):''}.`,`+${Math.min(28,100-c.movement.legitimacy)} personal trust on success. Joining depends on their remaining loyalties and fear.`);
 }
 for(const [id,required] of Object.entries(goal.audiences||{})){const audience=E.group(s,id);if(audience.movement.legitimacy<required)add('press',id,`Trust among ${groupDialogue(audience)} is ${Math.round(audience.movement.legitimacy)}. We need ${required} by the deadline. Reach this audience directly.`,`+${Math.min(17,100-audience.movement.legitimacy)} target trust and up to +7 trust with other audiences on success.`);}
 if(E.metrics(s).public<goal.public){const p=E.group(s,'public');add('press','public',`Audience support is ${Math.round(E.metrics(s).public)}. We need ${goal.public}. Speak directly to them.`,`+${Math.min(17,100-p.movement.legitimacy)} audience trust on success.`);}
 if(goal.maxBase!=null&&E.metrics(s).base>=goal.maxBase){const g=s.groups.filter(g=>g.side==='regime'&&!goal.groups.includes(g.id)).sort((a,b)=>b.base-a.base)[0];if(g)add('community',g.id,`${sentenceStart(groupDialogue(g))} holds ${g.base} regime base points. Winning it could help bring the total below ${goal.maxBase}.`,`+${Math.min(14,100-g.movement.legitimacy)} group trust. Base falls only if the institution changes sides.`);}
 // Show one institution-building option, a recruitment option, and a public-support option when all are needed.
 const prioritized=[moves.find(m=>m.tactic==='fundraise'),moves.find(m=>m.tactic==='community'),moves.find(m=>m.tactic==='recruit'),moves.find(m=>m.tactic==='press'),...moves].filter(Boolean);
 const unique=prioritized.filter((m,i,a)=>a.findIndex(x=>x.tactic===m.tactic&&x.target===m.target)===i);
 return {goal,checks,result,daysLeft:due-s.day,moves:result?[]:unique.slice(0,3),ready:checks.every(c=>c.met),message:result?`${result.awarded?(goal.wording?.achievementLine||`You earned “${goal.title}”.`):(goal.wording?.missedLine||`We missed “${goal.title}”.`)} ${goal.once&&result.awarded?'It is permanently earned.':'It returns next year.'} You can work toward another milestone now.`:checks.every(c=>c.met)?'You have the backing you need. Keep it until the deadline.':unique.length?'Here are the moves I would consider first. You can choose another approach.':'No suitable assignment is available right now. Check your active assignments, available people and funds before advancing.'};
}

// Practical intentions are advice categories, not extra milestones or simulation rules.
export const PRACTICAL_GOALS=[
 {id:'money',title:'Raise money for our movement',tactics:['fundraise']},
 {id:'economy',title:'Weaken the regime’s business ties',tactics:['boycott','strike','noncooperation']},
 {id:'beliefs',title:'Bring someone closer to our beliefs',tactics:['meet','fraternize','picket']},
 {id:'trust',title:'Build trust in our movement',tactics:['community','press','fraternize']},
 {id:'recruit',title:'Recruit someone to our movement',tactics:['recruit']},
 {id:'confidence',title:'Reduce fear and rebuild confidence',tactics:['community','rest']},
 {id:'training',title:'Help our people gain skills',tactics:['train']},
];
export function practicalTargets(E,s,intent){
 const goal=PRACTICAL_GOALS.find(g=>g.id===intent);if(!goal)return [];
 const all=goal.tactics.flatMap(t=>E.targets(s,t));
 return all.filter((x,i)=>all.findIndex(y=>y.id===x.id)===i)
 .filter(x=>intent==='economy'?x.side==='regime':intent==='beliefs'?!isAudience(x):true);
}
export function recommendPractical(E,s,intent,targetId,objective){
 const goal=PRACTICAL_GOALS.find(g=>g.id===intent),target=practicalTargets(E,s,intent).find(x=>x.id===targetId),moves=[];
 if(!goal||!target)return {moves,daysLeft:-1,message:'Choose a person or group first.'};
 const isPerson=!!E.character(s,targetId);
 for(const tactic of goal.tactics){
  if(!E.targets(s,tactic).some(x=>x.id===targetId))continue;
  const base={tactic,target:targetId,objective,extraPreparation:0,startAfter:0,scale:'normal',trainingType:'Support & Logistics',communication:'security',style:s.alliances.movement.style};
  const candidates=s.characters.filter(c=>c.side==='movement').map(c=>{const request={...base,coordinator:c.id};return {request,name:c.name,error:E.validateAction(s,request),forecast:E.forecast(s,request)};}).filter(x=>!x.error).sort((a,b)=>b.forecast.chance-a.forecast.chance||a.forecast.days-b.forecast.days);
  if(!candidates.length)continue;
  let why='',effects='';
  if(intent==='money'){const gain=Math.max(24,66-(s.repeats['fundraise:'+targetId]||0)*8);why=`Ask supporters at ${entityDialogue(s,target)} to contribute. This raises the movement’s shared funds.`;effects=`+${gain} funds on success before the assignment cost. Repeat appeals to this group pay less.`;}
  if(intent==='economy'){const loss=tactic==='strike'?26:tactic==='boycott'?20:19;why=`Withdraw cooperation from ${entityDialogue(s,target)}. This weakens its business ties for the regime through collective action.`;effects=`−${Math.min(loss,target.regime.financial)} regime business ties · −${Math.min(5,target.movement.legitimacy)} trust in us. This changes business ties, not cash balances.`;}
  if(intent==='beliefs'){why=`${isPerson?'Talk with':'Reach'} ${entityDialogue(s,target)} to build agreement with our ideas. Shared interests are separate from general trust.`;effects=`+${tactic==='meet'?2:tactic==='picket'?2:1} movement shared interests and the same reduction in regime shared interests. +${tactic==='picket'?5:12} trust in us on success, within 0–100.`;}
  if(intent==='trust'){why=`We can use “${E.tactic(tactic).name}” to build trust with ${entityDialogue(s,target)}.`;effects=tactic==='press'?`+${Math.min(isAudience(target)?17:10,100-target.movement.legitimacy)} target trust${isAudience(target)?'':' and up to +7 trust with every audience'} on success.`:tactic==='community'?`+${Math.min(14,100-target.movement.legitimacy)} trust · −${Math.min(9,target.fear)} fear on success.`:'+12 trust, capped at 100; beliefs move toward us.';}
  if(intent==='recruit'){why=`Approach ${entityDialogue(s,target)}. They need stronger loyalty to us than to the regime, and enough confidence to join.`;effects=`+${Math.min(28,100-target.movement.legitimacy)} personal legitimacy on success. Joining also depends on support and fear; a successful approach does not guarantee recruitment.`;}
  if(intent==='confidence'){why=`Help the people at ${entityDialogue(s,target)} feel safer and more willing to act.`;effects=tactic==='rest'?'Coordinator: −15 fear, +18 enthusiasm. Group: −8 fear, +11 enthusiasm on success (within 0–100).':`Group: −${Math.min(9,target.fear)} fear, +${Math.min(13,100-target.enthusiasm)} enthusiasm and +${Math.min(14,100-target.movement.legitimacy)} legitimacy on success.`;}
  if(intent==='training'){why=`Train the members of ${entityDialogue(s,target)} to help them learn new skills.`;effects='Each member has a separate 10% chance to learn a new skill per completed session.';}
  if(s.playMode==='simple'&&!isAudience(target)&&!['money','training'].includes(intent)){
   effects=E.availableTactics(s).find(t=>t.id===tactic)?.effect||effects;
   if(['economy','beliefs','trust'].includes(intent))why=effects;
  }
  if(s.playMode==='simple'&&isAudience(target))effects=effects.replace(/legitimacy/g,'audience trust');
  moves.push({...candidates[0],tactic,target:targetId,title:E.tactic(tactic).name,why,effects});
 }
 return {moves,daysLeft:-1,message:moves.length?'Here is how we can work on that.':'No assignment is available for this target right now. Check funds, available people and coordinators, or choose another target.'};
}
