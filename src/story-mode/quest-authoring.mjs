export const TACTICS=new Set(['Arrest','Assassinate','Attack Insurgents','Change Policy','Confiscate Property','Destroy Property','Detain','Ethnic Cleansing','Execute','House Arrest','Interrogate','Intimidate','Kidnap','Lift House Arrest','Mass Arrest','Mass Execution','Mass Release','Protect Building','Purge','Raid Building','Regime Assembly','Release Prisoner','Repair','Restrict Movement','Train-Regime','Waste Money','Blockade City','Dramatize','Harass Official','Mass Protest','Occupy Building','Overload Facilities','Canvass','Change Alliance Leader','Charity','Community Work','Craft Message','Fraternize','Fundraise','Infiltrate','Organize Concert','Organize Social Event','Poll','Recruit Character','Reorganize Alliance','Train (Movement)','Upgrade Communications','Display Symbol','Distribute Literature','Funeral','Hunger Strike','Meet With','Petition','Press Conference','Publish Newspaper','Publish Website','Send Letter','Wear Symbol','Accuse Infiltrator','Hide','Leave Country','Travel','Boycott','Lockout','Noncooperation Campaign','Picket','Strike']);
export const l=(speaker,text,emotion='neutral',action=1)=>({speaker,text,emotion,action});
export const p=(text,emotion,action)=>l('player',text,emotion,action);
export const m=(text,emotion,action)=>l('mentor',text,emotion,action);
export const h=(text,emotion,action)=>l('helper',text,emotion,action);
export const team={id:'team',label:'Your team',groupId:'playerTeam',specialty:null};
export const support=(specialty,label)=>({id:'helper',label,specialty});
const seatedRooms=new Set(['office','cafe','podcast','talkshow','livingroom','rooftop','recording','street','hotel']);
export function scene(location,cast,lines,extra={}){
 return {type:'scene',location,cast,lines,seated:seatedRooms.has(location),setup:location==='rooftop'?'rooftop-meeting':seatedRooms.has(location)?undefined:'quest-standing',...extra};
}
export function mission({id,title,brief,slots=[team],cast={},briefing,meeting,routes,coins=250,xp=70,repeatable=true,rewardOnce=true}){
 if(routes.length!==2)throw Error(`${id}: expected two tactical approaches`);
 const blocks=[scene('office',['mentor'],briefing),scene(meeting.location,meeting.cast,meeting.lines,{...meeting.scene,choices:routes.map((r,n)=>({id:r.id,label:r.label,next:2+n*2,tactics:r.tactics,approach:r.approach,bonus:r.bonus,careerDelta:r.careerDelta}))})];
 for(const r of routes){for(const tactic of r.tactics)if(!TACTICS.has(tactic))throw Error(`Unknown tactic ${tactic}`);
  blocks.push(scene(r.location||meeting.location,r.cast||meeting.cast,r.lines,{next:blocks.length+1,outcome:r.outcome,bonus:r.bonus,...((r.location||meeting.location)===meeting.location?meeting.scene:{}),...r.scene}));
  blocks.push(scene(r.afterLocation||'office',r.afterCast||['mentor'],r.after,{end:true,...((r.afterLocation||'office')===meeting.location?meeting.scene:{}),...r.afterScene}));
 }
 return {id,title,brief,slots,cast,requires:[],revision:5,repeatable,rewardOnce,coins,xp,approaches:routes.map(r=>({name:r.approach,tactics:r.tactics})),blocks};
}
