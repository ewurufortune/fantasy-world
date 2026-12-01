import {industryGroups,industryCharacters,industryScenario} from './industry-roster.js';
import {REMOVED_TACTICS} from './campaign-systems.js';
import {ANNUAL_BALANCE,startingSkills} from './balance.js';
import {annualMilestones} from './annual.js';
import {EXTRA_TACTICS} from './tactics-extra.js';
import {normalizeCharacter,normalizeGroup,tacticCompetencies} from './rules.js';
import * as base from './grbac.js';import {leaders,roles,additions} from './cast.js';import {entertainment as music} from './entertainment.js';
const requested=typeof location!=='undefined'?(window.CIVIC_SCENARIO||new URLSearchParams(location.search).get('scenario')):typeof process!=='undefined'?process.env.CIVIC_SCENARIO:null;
export const INDUSTRY=requested==='lovelace';
export const ANNUAL=typeof window!=='undefined'?!!window.CIVIC_ANNUAL:typeof process!=='undefined'&&process.env.CIVIC_ANNUAL==='1';
const originalScenario=INDUSTRY?music.scenario:{...base.SCENARIO,id:'grbac',victory:'The mayor has resigned.',briefing:'Slobodan is in prison. Start with conversations, fundraising and training. Build an independent base before challenging the mayor.'};
export const SCENARIO=ANNUAL?{...originalScenario,...(INDUSTRY?industryScenario:{}),annual:true,days:Number.MAX_SAFE_INTEGER,title:INDUSTRY?industryScenario.title:'Open campaign',summary:'Choose your tactics, build alliances, and meet independent annual deadlines. The world continues whether you earn a milestone or miss it.',briefing:INDUSTRY?industryScenario.briefing:'Plan assignments, advance time and meet each independent annual deadline.'}:originalScenario;
export const GROUPS=ANNUAL&&INDUSTRY?structuredClone(industryGroups):base.GROUPS.map(g=>({...g,leader:leaders[g.id]||null,...(INDUSTRY?{name:music.groups[g.id][0],short:music.groups[g.id][1],description:music.groups[g.id][2]}:{})}));
GROUPS.forEach(normalizeGroup);
if(ANNUAL)GROUPS.forEach(g=>{g.people=Math.round(g.people*ANNUAL_BALANCE.personnelMultiplier);});
export const CHARACTERS=ANNUAL&&INDUSTRY?structuredClone(industryCharacters):[...base.CHARACTERS,...additions].map(c=>({...c,role:c.role||roles[c.id],...(INDUSTRY?{name:music.people[c.id][0],role:music.people[c.id][1],bio:music.people[c.id][2],status:c.id==='slobodan'?(ANNUAL?'available':'sidelined'):c.status}:{})}));
CHARACTERS.forEach(normalizeCharacter);
// Scenario-assigned competencies; Train never grants these personal attributes.
CHARACTERS.find(c=>c.id==='nikoleta')?.skills.push('Training');
CHARACTERS.find(c=>c.id==='aleks')?.skills.push('Fundraising');
CHARACTERS.find(c=>c.id==='lara')?.skills.push('Technology');
if(ANNUAL)CHARACTERS.forEach((c,i)=>{c.skills=startingSkills(c,i);});
export const DISTRICTS=base.DISTRICTS.map((d,i)=>({...d,...(INDUSTRY?{name:music.districts[i]}:{})}));
export const TACTICS=base.TACTICS.filter(t=>!ANNUAL||!REMOVED_TACTICS.includes(t.id)).map(t=>({...t,...(INDUSTRY?{name:music.tactics[t.id][0],desc:music.tactics[t.id][1],page:t.id==='protest'?140:t.page}:{})}));
TACTICS.push(...EXTRA_TACTICS.filter(t=>!ANNUAL||!REMOVED_TACTICS.includes(t.id)).map(t=>({...t})));const protest=TACTICS.find(t=>t.id==='protest');protest.name='Mass Protest';protest.page=127;protest.desc='Mobilize a nonviolent public demonstration. Preparation, group training and local support matter.';
TACTICS.find(t=>t.id==='meet').targets='people';TACTICS.find(t=>t.id==='meet').desc='Meet a specific character to discuss a policy and change personal support. A leader may influence the group they lead.';TACTICS.find(t=>t.id==='meet').effect='Moves a selected policy preference and personal legitimacy; group allegiance remains separate.';
if(ANNUAL){
 const descriptions={recruit:'Persuade a character to join the movement. Their institution keeps its own allegiance; joining depends on personal support and fear.',train:'Train group members. Each member has a 10% chance to learn a new competency per completed session.',hide:'Hide for 14 days to lower public profile, at a small enthusiasm cost.',changeLeader:'Challenge the movement leader. Influence and relevant competencies help.',meet:'Talk to a character: build legitimacy and ideological support for the movement.',fraternize:'Build group legitimacy and ideological support through dialogue.',petition:'Gather support for the movement: +10 target legitimacy on success.',community:'Build trust and reduce fear through practical help.',charity:'Help the group: +10 movement legitimacy and −6 fear on success.',picket:'Build ideological support and legitimacy through visible nonviolent advocacy.',hunger:'Draw attention to confinement: +10 audience legitimacy on success.',leave:'Relocate abroad. Exiled coordinators can fundraise or return with Travel.',travel:'Move a coordinator to a group. Movement restrictions can delay travel.',boycott:'Reduce regime financial support by 20, at a cost of 5 movement legitimacy on success.',strike:'Reduce regime financial support by 26, at a cost of 5 movement legitimacy on success.',noncooperation:'Reduce regime financial and ideological support by 19, at a cost of 5 movement legitimacy on success.'};
 // Player help describes the simplified campaign, not the original game's removed systems.
 Object.assign(descriptions,{
  concert:'Spread awareness to build audience legitimacy, improve the target group’s trust in your circle and raise the coordinator’s public profile.',
  protest:'Take a public stand to build audience legitimacy and reduce the target group’s trust in the establishment. Also raises the coordinator’s public profile.',
  press:'Speak publicly to build audience legitimacy and the target group’s trust in your circle. Also raises the coordinator’s public profile.',
  fundraise:'Ask supporters for money. A successful action raises up to $66K; repeated fundraising from the same group brings in less.',
  socialEvent:'Bring people together at a group in your circle or the coordinator’s own group. Success raises the group’s enthusiasm and legitimacy toward your circle.',
  dramatize:'Use satire or a performance to reduce audience fear, raise audience enthusiasm and build the target group’s legitimacy toward your circle.',
  harass:'Call out a celebrity in public. Success weakens their trust in the establishment and makes their circle less afraid to speak up.',
  symbol:'Display a symbol of your circle. Success reduces the target group’s fear and increases its legitimacy toward your circle.',
  wear:'Wear a symbol of your circle. Success reduces the target group’s fear and increases its legitimacy toward your circle.',
  funeral:'Hold a memorial after a campaign casualty. Success builds audience legitimacy toward your circle and reduces it toward the establishment.'
 });
 for(const t of TACTICS)if(t.id==='hunger')t.competencies=[];
 for(const t of TACTICS)if(descriptions[t.id])t.desc=t.effect=descriptions[t.id];
}
TACTICS.forEach(t=>{t.skill=(t.competencies||tacticCompetencies[t.id]||[]).join(' / ')||'None required';});
export const OBJECTIVES=ANNUAL?annualMilestones:INDUSTRY?music.objectives:base.OBJECTIVES;
export const REGIME_TACTICS=base.REGIME_TACTICS;
const replacements=[['Government broadcasts its case','The empire controls the story'],['WBRK defends the mayor.','M-TeeVee & Snitchify defends Lovelace.'],['Police intimidate organizers','Promoters threaten bookings'],['is detained','is locked out of bookings'],['Held for 10 days.','Blocked from bookings for 10 days.'],['Released from temporary detention and available again.','The temporary booking block ends; the organizer is available again.'],['Organizers evade detention','The team avoids a booking block'],['The police fail to isolate a movement coordinator.','Direct channels keep the organizer working outside the exclusive circuit.'],['City hall offers contracts','The empire offers exclusive deals'],['The mayor holds a rally','Lovelace stages a showcase'],['Slobodan is released','The coalition survives the blacklist'],['The court releases the imprisoned student. He can now coordinate movement actions.','Stagehands Guild backs the coalition. Billie Eyelash can now coordinate actions.'],['The mayor resigns','Lovelace loses control'],['The government still has supporters of its own.','The empire still has supporters of its own.'],['reduce this risk.','reduce this risk.']];
export function wording(text){if(!INDUSTRY||ANNUAL)return text;for(const [a,b]of replacements)text=text.replaceAll(a,b);return text;}
export const statusLabel=status=>INDUSTRY&&status==='detained'?'booking block':status;

// Entertainment labels only; tactic IDs and all effects stay unchanged.
if(INDUSTRY){const names={concert:"Spread Awareness",fraternize:"Hang Out",meet:"Talk Privately",recruit:"Recruit",community:"Do a Favor",fundraise:"Raise Money",noncooperation:"Cut Ties",protest:"Take a Stand",train:"Practice",rest:"Rest"};for(const t of TACTICS)if(names[t.id])t.name=names[t.id];}
