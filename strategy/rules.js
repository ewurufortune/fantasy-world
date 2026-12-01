import {supportBalance} from './play-mode.js';
import {memberOf} from './membership.js';
import {isAudience} from './audience.js';
// Categories and competency names: Resistopedia PDF pp. 45–47, 81, 145.
// Numerical modifiers and training scale are reconstruction choices, not recovered AFMP formulas.
export const TRAINING_TYPES=['Support & Logistics','Nonviolent Intervention','Political'];
export const QUALITIES=['Charisma','Empathy','Intelligence','Vision','Creativity','Street Smarts'];
export const SKILLS=['Construction','Crisis Management','Finance Security','Fundraising','Interrogation','Negotiation','Organization','Public Speaking','Technology','Training','Weapons','Writing'];
export function normalizeCharacter(c){
 const aliases={Logistics:'Organization',Political:'Public Speaking',Repression:'Crisis Management'};
 const all=[...(c.skills||[]),...(c.qualities||[])].map(x=>aliases[x]||x);
 c.skills=[...new Set(all.filter(x=>SKILLS.includes(x)))];c.qualities=[...new Set(all.filter(x=>QUALITIES.includes(x)))];delete c.training;return c;
}
export function normalizeGroup(g){if(!g.training||typeof g.training!=='object')g.training=Object.fromEntries(TRAINING_TYPES.map(t=>[t,0]));return g;}
export const tacticCompetencies={meet:['Negotiation','Charisma','Vision'],fundraise:['Fundraising','Charisma'],train:['Training'],community:['Construction','Organization','Empathy'],message:['Writing','Creativity'],petition:['Writing','Intelligence'],press:['Public Speaking','Charisma'],recruit:['Empathy','Charisma','Vision'],boycott:['Organization','Finance Security'],strike:['Organization','Crisis Management'],protest:['Organization','Public Speaking','Creativity'],noncooperation:['Organization','Vision'],communications:['Technology'],rest:[]};
export const tacticTraining={meet:'Political',fundraise:'Support & Logistics',train:'Support & Logistics',community:'Support & Logistics',message:'Political',petition:'Political',press:'Political',recruit:'Political',boycott:'Support & Logistics',strike:'Nonviolent Intervention',protest:'Nonviolent Intervention',noncooperation:'Nonviolent Intervention',communications:'Support & Logistics'};
export function trainingContribution(s,c,id,area){const g=s.groups.find(g=>g.leader===c.id);return g?.training?.[area||tacticTraining[id]]||0;}

// Players’ Guide printed p. 74 / PDF p. 76: independent 10% roll per target-group member.
export const MOVEMENT_TRAINING_COMPETENCIES=['Writing','Organization','Public Speaking','Training','Fundraising','Vision'];
export const REPRESSION_TRAINING_COMPETENCIES=['Interrogation','Weapons','Crisis Management'];
export const trainingLabel=value=>['Untrained','Basic','Practiced','Well trained'][Math.max(0,Math.min(3,Math.floor(value||0)))];
export function awardTrainingCompetencies(s,groupId,repression,random,learningChance=.10){
 const pool=repression?REPRESSION_TRAINING_COMPETENCIES:s.annual?[...MOVEMENT_TRAINING_COMPETENCIES,'Negotiation']:MOVEMENT_TRAINING_COMPETENCIES,gains=[];
 for(const c of s.characters.filter(c=>memberOf(c,groupId))){
  const roll=random();if(roll>=(repression?.10:learningChance))continue;
  const unlearned=pool.filter(skill=>!c.skills.includes(skill)&&!c.qualities.includes(skill));if(!unlearned.length)continue;
  const competency=unlearned[Math.min(unlearned.length-1,Math.floor(random()*unlearned.length))];
  (QUALITIES.includes(competency)?c.qualities:c.skills).push(competency);
  (c.learnedCompetencies??=[]).push({competency,day:s.day});gains.push({character:c.id,name:c.name,competency});
  s.log.push({id:s.nextId++,day:s.day,type:'training',title:`${c.name} learned ${competency}`,detail:`Gained during ${repression?'Repression':'movement'} training. This competency now contributes to relevant tactic forecasts.`,character:c.id,competency});
 }
 return gains;
}

// Public opinion uses legitimacy only (Resistopedia pp. 58, 61).
export const overallSupport=(entity,side)=>isAudience(entity)?entity[side].legitimacy:entity.supportMode==='simple'?(side==='movement'?supportBalance(entity):100-supportBalance(entity)):Math.max(...Object.values(entity[side]));
