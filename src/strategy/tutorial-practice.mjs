// A deterministic, isolated lesson. No production campaign resources or RNG are changed.
export const TUTORIAL_VERSION=2;
export const tutorialSteps=['team','teamMembers','establishment','rival','rivalMembers','audience','audienceExplain','action','tactic','pickTactic','coordinator','pickCoordinator','target','pickTarget','dispatch','assignments','assignmentDetail','week','result','milestones','goal','calendar','music','finish'];
export function createTutorialPractice(E,game){
 const state=JSON.parse(JSON.stringify(game));
 const team=state.groups.find(g=>g.playerTeam||g.id==='playerTeam')||state.groups.find(g=>g.side==='movement');
 const members=state.characters.filter(c=>c.group===team?.id||c.groups?.includes(team?.id));
 const crew=members.filter(c=>c.id!=='ivan').slice(0,3);
 const coordinator=crew[0]||members[0];
 const goal=E.OBJECTIVES.find(o=>o.id===state.guidance?.goalId)||E.OBJECTIVES[0];
 const target=(goal.groups||[]).map(id=>state.groups.find(g=>g.id===id)).find(g=>g&&g.id!==team?.id)||state.groups.find(g=>g.side==='neutral'&&!E.isAudience(g))||state.groups.find(g=>g.id!==team?.id);
 const rival=state.groups.find(g=>g.side==='regime'&&!E.isAudience(g));
 const audience=state.groups.find(g=>Object.hasOwn(goal.audiences||{},g.id))||state.groups.find(g=>E.isAudience(g));
 return {state,team,crew:crew.length?crew:members.slice(0,3),coordinator,target,rival,audience,goal,startDay:state.day,funds:Math.max(80,state.funds),people:Math.max(16,E.metrics(state).people-E.metrics(state).committed),day:state.day,queued:false,completed:false,cost:16,assigned:8,trustBefore:target.movement.legitimacy,trustAfter:target.movement.legitimacy};
}
export function dispatchTutorial(p){if(p.queued||p.completed)return p;return {...p,queued:true,funds:p.funds-p.cost,people:p.people-p.assigned};}
export function advanceTutorialWeek(p){if(!p.queued||p.completed)return p;return {...p,day:p.startDay+7,queued:false,completed:true,people:p.people+p.assigned,trustAfter:Math.min(100,p.trustBefore+12)};}
export function nextTutorialStep(current,clicked){return current===clicked?Math.min(current+1,tutorialSteps.length-1):current;}
