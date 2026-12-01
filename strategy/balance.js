// Modest tuning for the annual Popstar campaign only; not original AFMP formulas.
export const ANNUAL_BALANCE={baseChance:35,competencyBonus:15,costMultiplier:1.1,personnelMultiplier:.85,regimePersonnelShare:.25,regimeMaxAssignments:3};
export function startingSkills(c,index){
 const specialists={nikoleta:['Negotiation','Training'],lara:['Technology'],aleks:['Fundraising'],mirna:['Public Speaking'],petrov:['Crisis Management','Organization']};
 return specialists[c.id]||c.skills.slice(index%Math.max(1,c.skills.length),index%Math.max(1,c.skills.length)+1);
}
export function applyAnnualBalance(s,groups,characters){
 if(!s.annual)return;
 if(!s.annualSkillBalance){
  for(const c of s.characters){const initial=characters.find(x=>x.id===c.id);if(!initial)continue;
   const learned=[...(c.learnedCompetencies||[]).map(x=>x.competency),...s.log.filter(e=>e.type==='training'&&e.character===c.id).map(e=>e.competency)];
   c.skills=[...new Set([...initial.skills,...c.skills.filter(skill=>learned.includes(skill))])];
  }
  s.annualSkillBalance=1;
 }
 if(!s.annualPersonnelBalance){
  const total=side=>s.groups.filter(g=>g.side===side).reduce((n,g)=>n+(groups.find(x=>x.id===g.id)?.people??g.people),0);
  // Let existing reservations finish before shrinking their shared pool.
  if(s.actions.reduce((n,a)=>n+a.people,0)>total('movement')||(s.regimeActions||[]).reduce((n,a)=>n+a.people,0)>total('regime'))return;
  for(const g of s.groups){const initial=groups.find(x=>x.id===g.id);if(initial)g.people=initial.people;}
  s.annualPersonnelBalance=1;
 }
}
