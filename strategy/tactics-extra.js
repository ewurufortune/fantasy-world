import {audienceGroups,shiftAudience} from './audience.js';
import {overallSupport} from './rules.js';
import {note,shiftPolicy,recruitPerson,electionEstimate,STYLES,POLICIES} from './simulation.js';
const spec=(id,name,page,family,targets,days,cost,people,desc,competencies,training='Political',risk=1)=>({id,name,page,family,targets,days,cost,people,desc,effect:desc,competencies,training,skill:competencies.join(' / '),risk});
export const EXTRA_TACTICS=[
 spec('fraternize','Fraternize',137,'Build strength','groups',8,14,8,'Discuss differences with an opposing group, building legitimacy and moving a selected policy toward your manifesto.',['Empathy','Public Speaking']),
 spec('infiltrate','Infiltrate',139,'Build strength','opposition',12,30,8,'Gain 42 days of advance notice when members of the target institution receive regime assignments. An insider helps.',['Street Smarts','Intelligence'],'Support & Logistics'),
 spec('poll','Poll',142,'Build strength','groups',5,14,6,'Record estimated district vote shares. This measures support; it does not create it.',['Organization'],'Political',0),
 spec('canvass','Canvass',132,'Build strength','groups',5,12,10,'Record district voter turnout estimates without changing support.',['Organization'],'Political',0),
 spec('reorganize','Reorganize Alliance',144,'Build strength','allies',10,30,12,'Change the movement’s decision-making style. Hierarchy is quicker but costs more enthusiasm; consensus takes longer.',['Organization','Vision'],'Support & Logistics',0),
 spec('changeLeader','Change Alliance Leader',133,'Build strength','allies',10,25,10,'The coordinator contests movement leadership. Will, enthusiasm, influence and profile matter; the loser is disappointed.',['Vision','Charisma'],'Political'),
 spec('charity','Charity',134,'Build strength','groups',9,35,20,'Improve local health and well-being, reduce fear and earn trust. Civic duty helps.',['Organization','Empathy'],'Support & Logistics',0),
 spec('socialEvent','Organize Social Event',141,'Build strength','connected',7,24,15,'Bring supporters together at an allied group or the coordinator’s own institution. Raises enthusiasm and legitimacy.',['Charisma','Organization'],'Support & Logistics',0),
 spec('concert','Organize Concert',140,'Demonstrate','groups',12,45,45,'Use performers and speakers to draw an audience and build public support. This gathering can lose nonviolent discipline.',['Creativity','Public Speaking'],'Nonviolent Intervention',3),
 spec('dramatize','Dramatize',125,'Demonstrate','groups',8,18,12,'Use satire and performance to reduce fear and raise public enthusiasm.',['Creativity','Charisma','Public Speaking']),
 spec('harass','Harass Celebrity',126,'Demonstrate','people',6,12,8,'Call out a celebrity in public and challenge their loyalty to the establishment. A successful confrontation makes them less trusting of its influence.',['Public Speaking','Charisma']),
 spec('occupy','Occupy Building',129,'Attack','facilities',16,48,45,'Occupy an institution’s facility, interrupting income and operations. Inside support and preparation matter; guards and loss of discipline create risk.',['Organization','Vision','Intelligence','Street Smarts'],'Nonviolent Intervention',3),
 spec('overload','Overload Facilities',130,'Attack','facilities',12,38,35,'Overwhelm an institution’s services with nonviolent participation, disrupting its facility.',['Organization'],'Support & Logistics',3),
 spec('blockade','Blockade City',124,'Attack','groups',21,80,80,'Coordinate city-wide noncooperation. Requires at least 60 public support. Disrupts regime facilities but can harm livelihoods.',['Organization','Crisis Management'],'Nonviolent Intervention',3),
 spec('symbol','Display Symbol',148,'Communicate','groups',5,12,8,'Display a movement symbol to reduce fear and strengthen recognition.',['Creativity'],'Political'),
 spec('literature','Distribute Literature',149,'Communicate','groups',6,16,12,'Explain a selected policy. Success moves the target’s preference toward the manifesto; literacy and expression rights matter.',['Writing'],'Political'),
 spec('newspaper','Publish Newspaper',155,'Communicate','groups',12,30,15,'Publish independent coverage to build public legitimacy. Literacy and censorship affect success.',['Writing','Organization'],'Political'),
 spec('website','Publish Website',156,'Communicate','groups',10,25,8,'Build direct public communications and reach overseas supporters. Technology and writing help.',['Technology','Writing','Creativity'],'Political'),
 spec('letter','Send Letter',157,'Communicate','people',4,6,2,'Write to a specific character about an important policy, changing views and raising the sender’s profile.',['Writing','Intelligence'],'Political'),
 spec('wear','Wear Symbol',158,'Communicate','groups',5,8,10,'Make supporters visible and build recognition, at a small enthusiasm cost.',['Creativity'],'Political'),
 spec('funeral','Funeral',150,'Communicate','groups',7,20,20,'After campaign casualties, hold a memorial that raises awareness and sympathy. It carries gathering risks.',['Public Speaking','Charisma'],'Nonviolent Intervention',3),
 spec('hunger','Hunger Strike',151,'Communicate','groups',10,0,0,'An imprisoned or detained coordinator draws attention to confinement, at a cost to personal well-being.',['Will'],'Nonviolent Intervention',2),
 spec('accuse','Accuse Infiltrator',160,'Defend','allies',7,18,6,'Attempt to disrupt enemy intelligence. Unsupported accusations damage your own legitimacy.',['Intelligence','Street Smarts'],'Support & Logistics'),
 spec('hide','Hide',161,'Defend','allies',4,8,0,'The coordinator goes into hiding for 14 days, lowering visibility but losing enthusiasm.',['Street Smarts'],'Support & Logistics',0),
 spec('leave','Leave Country',162,'Defend','allies',8,22,0,'Relocate abroad. Exiled coordinators can fundraise, publish websites, send letters, or return with Travel. Border restrictions hinder departure.',['Street Smarts'],'Support & Logistics'),
 spec('travel','Travel',163,'Defend','groups',3,5,0,'Relocate a coordinator, including bringing an exiled character home. Facility disruption and checkpoints delay travel.',['Organization'],'Support & Logistics',0),
 spec('lockout','Lockout',166,'Deny','facilities',12,35,35,'A Business-group coordinator closes a workplace, stopping work and income. Employers initiate this action, not workers.',['Organization'],'Support & Logistics',2),
 spec('picket','Picket',169,'Deny','groups',10,22,25,'Maintain a visible nonviolent presence and advocate a selected policy. Initially costs enthusiasm and can provoke repression.',['Organization','Public Speaking'],'Nonviolent Intervention',3)
];
const clamp=(n,min=0,max=100)=>Math.max(min,Math.min(max,n));const add=(e,k,n)=>e[k]=clamp(e[k]+n);
export function extraValidation(s,r,t,c,g){
 if(t.id==='reorganize'&&!STYLES.includes(r.style))return 'Choose a decision-making style.';
 if(!s.annual&&['meet','fraternize','literature','letter','picket','petition'].includes(t.id)&&!POLICIES.some(p=>p[0]===r.policy))return 'Choose the policy you want to address.';
 if(t.id==='blockade'&&overallSupport(s.groups.find(g=>g.id==='public'),'movement')<60)return 'A city blockade needs at least 60 public support.';
 if(t.id==='funeral'&&!s.casualties)return 'No campaign casualties have occurred.';
 if(t.id==='lockout'&&c.category!=='Business')return 'Lockouts must be coordinated by an employer in the Business category.';
 if(t.id==='changeLeader'&&s.alliances.movement.leader===c.id)return 'Choose a challenger, not the current leader.';
 if(t.id==='socialEvent'&&g.side!=='movement'&&c.group!==g.id)return 'Use an allied institution or the coordinator’s own group.';
 return null;
}
export function completeExtra(s,a,c,g,target){
 const pub=s.groups.find(g=>g.id==='public'),f=s.facilities?.find(f=>f.group===g.id);
 switch(a.tactic){
 case'meet':case'letter':{shiftPolicy(s,target,a.policy,s.annual?2:Math.max(1,3-Math.floor(target.will/5)));add(target.movement,'legitimacy',12);add(target.regime,'legitimacy',-6);if(!s.annual)c.profile=clamp(c.profile+2);if(g.leader===target.id){shiftPolicy(s,g,a.policy,1);add(g.movement,'legitimacy',4);}return `${target.name}'s ideological support and legitimacy changed. Their group does not automatically join.`;}
 case'fraternize':shiftPolicy(s,g,a.policy,1);add(g.movement,'legitimacy',12);add(g.regime,'legitimacy',-5);return 'Group dialogue builds trust and ideological support.';
 case'infiltrate':s.intelligence[g.id]=s.day+42;return `An inside source will report ${g.name} assignments through day ${s.day+42}.`;
 case'poll':case'canvass':{const result=electionEstimate(s);s.lastSurvey={day:s.day,type:a.tactic,rows:result};note(s,'intelligence',a.tactic==='poll'?'Poll results':'Canvass results',result.map(r=>`${r.name}: ${Math.round(a.tactic==='poll'?r.share:r.turnout)}% ${a.tactic==='poll'?'movement vote':'turnout'}`).join('; '));return 'The survey measures current conditions without changing them.';}
 case'reorganize':s.alliances.movement.style=a.style;return `Movement decisions now use ${a.style}.`;
 case'changeLeader':{const old=s.characters.find(x=>x.id===s.alliances.movement.leader);add(old,'enthusiasm',-12);s.alliances.movement.leader=c.id;return `${c.name} replaces ${old.name} as movement leader. Group leadership is unchanged.`;}
 case'charity':{if(!s.annual){const d=s.districts.find(d=>d.id===g.district);add(d,'health',8);add(d,'wellbeing',6);}add(g.movement,'legitimacy',10);add(g,'fear',-6);return 'Practical aid reduces fear and builds trust.';}
 case'socialEvent':add(g,'enthusiasm',15);add(g.movement,'legitimacy',10);return 'Participants gain enthusiasm and trust.';
 case'concert':shiftAudience(s,'movement',9);add(g.movement,'legitimacy',8);if(!s.annual)add(c,'profile',6);return 'A concert brings new audiences to the movement.';
 case'dramatize':for(const audience of audienceGroups(s)){add(audience,'fear',-8);add(audience,'enthusiasm',8);}add(g.movement,'legitimacy',8);return 'Satire makes the regime less frightening.';
 case'harass':add(target.regime,'legitimacy',-10);if(!s.annual)add(c,'profile',5);add(g,'fear',-5);return 'The celebrity loses some trust in the establishment, and their friends feel less afraid to speak up.';
 case'occupy':case'overload':case'lockout':if(f)f.disruptedUntil=s.day+14;g.disruption=Math.max(g.disruption,14);add(g.regime,'financial',-18);return 'The facility is disrupted for 14 days. Income and local livelihoods are affected.';
 case'blockade':for(const f of s.facilities){const owner=s.groups.find(g=>g.id===f.group);if(owner.side==='regime'){f.disruptedUntil=s.day+14;owner.disruption=14;add(owner.regime,'financial',-15);}}return 'Regime facilities across the city lose normal operations for 14 days.';
 case'symbol':case'wear':add(g,'fear',-7);add(g.movement,'legitimacy',7);return 'Visible symbols reduce fear and build recognition.';
 case'literature':case'picket':shiftPolicy(s,g,a.policy,2);add(g.movement,'legitimacy',5);return 'The target gains ideological support and legitimacy toward the movement.';
 case'newspaper':shiftAudience(s,'movement',9);add(g.movement,'legitimacy',8);return 'Independent coverage builds public legitimacy.';
 case'website':shiftAudience(s,'movement',6);s.foreign[0].support=clamp(s.foreign[0].support+12);return 'Direct publication builds support at home and abroad; supportive foreign organizations can provide aid.';
 case'funeral':shiftAudience(s,'regime',-10);shiftAudience(s,'movement',8);return 'A memorial draws public attention to the human cost of repression.';
 case'hunger':shiftAudience(s,'movement',10);if(!s.annual)add(c,'wealth',-10);if(!s.annual)s.foreign[0].support=clamp(s.foreign[0].support+8);c.status=a.priorStatus;c.until=Math.max(c.until||0,s.day+7);return 'The character draws public attention to confinement.';
 case'accuse':if(s.regimeIntelUntil>s.day){s.regimeIntelUntil=s.day;return 'Enemy intelligence access is disrupted.';}shiftAudience(s,'movement',-6);return 'The accusation found no current infiltration and damaged trust.';
 case'hide':c.status='hiding';c.until=s.day+14;if(!s.annual)add(c,'profile',-35);add(c,'enthusiasm',s.annual?-5:-c.ambition);return 'The organizer is unavailable while hiding for 14 days.';
 case'leave':c.status='exiled';c.location='abroad';add(c,'enthusiasm',-10);return 'The coordinator relocates abroad and retains access to remote tactics.';
 case'travel':c.status='available';c.location=g.id;return `The coordinator relocates to ${g.name}.`;
 }
 return null;
}
