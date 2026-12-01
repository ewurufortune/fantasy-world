import {t,getLanguage} from '../localization/index.mjs';
import {prepareRomance,awardRomance,romanceCandidates,romanticLine} from './romance.mjs';
import {missingChapters} from './career/threads.mjs';
import {prepareCareer,completeCareerChapter,careerChoice,careerStage} from './career/progression.mjs';
import {prepareStoryCast} from './story-cast.mjs';
export {prepareStoryCast};
import {groupFitsSlot,specialtyName} from './specialties.mjs';
import {STORY_QUESTS,STORY_EDITION} from './quests.mjs';
export {STORY_QUESTS};
export function createStory(name,appearance,world,teamSpecialty='music'){
 const roster=world.characters.map(c=>({...c,id:c.id==='ivan'?'player':c.id,...(c.id==='ivan'?{name,appearance:structuredClone(appearance)}:{}),xp:0}));
 return prepareStoryCast({version:2,storyEdition:STORY_EDITION,teamSpecialty,coins:500,gems:0,xp:0,roster,groups:world.groups.filter(g=>g.id==='playerTeam'||g.audience!==true).map(g=>({id:g.id,name:g.name,leader:g.leader==='ivan'?'player':g.leader})),mentorId:roster.find(c=>c.group==='playerTeam'&&c.id!=='player').id,progress:{}});
}
export const questById=id=>STORY_QUESTS.find(q=>q.id===id);
export const questUnlocked=(s,q)=>s.progress[q.id]?.status==='active'||s.progress[q.id]?.status==='completed'||s.progress[q.id]?.completions>0||missingChapters(s,q).length===0;
export const storyLevel=xp=>1+Math.floor(xp/150);
export const groupMembers=(s,id)=>s.roster.filter(c=>(c.groups||[c.group]).includes(id));
export function busyGroups(s){return new Set(Object.values(s.progress).filter(p=>p.status==='active').flatMap(p=>Object.values(p.groupCast)));}
// Story participants come from the world's groups without purchases or assignments.
export function storyGroups(s,id){
 const used=new Set();return Object.fromEntries((questById(id)?.slots||[]).map(slot=>{
  const group=s.groups.find(g=>!used.has(g.id)&&groupFitsSlot(s,g.id,slot)&&groupMembers(s,g.id).some(c=>c.id!=='player'));
  if(group)used.add(group.id);return [slot.id,group?.id];
 }));
}
export function castingError(s,id,cast=storyGroups(s,id),developmentJump=false){
 const q=questById(id);if(!q)return 'Quest not found.';if(!developmentJump&&!questUnlocked(s,q))return 'Finish the earlier quests first.';
 if(s.progress[id]?.status==='active'||(s.progress[id]&&!q.repeatable))return 'This quest has already started.';
 if(q.romance&&!romanceCandidates(s).some(c=>c.id===s.romance?.selectedId))return 'Choose someone in Romance first.';
 const ids=q.slots.map(slot=>cast[slot.id]);if(ids.some(id=>!id))return 'Choose a group for every role.';
 if(new Set(ids).size!==ids.length)return 'Choose a different group for each role.';
 for(const slot of q.slots){const id=cast[slot.id];if(!s.groups.some(g=>g.id===id))return 'Group not found.';if(slot.groupId&&id!==slot.groupId)return 'Use your own team for this quest.';if(!groupFitsSlot(s,id,slot))return `Choose a ${specialtyName(slot.specialty)} group for ${slot.label.toLowerCase()}.`;}
 return null;
}
export function startQuest(s,id,groups=storyGroups(s,id),developmentJump=false){const error=castingError(s,id,groups,developmentJump);if(error)throw Error(error);const q=questById(id),cast={player:'player',...q.cast},used=new Set(['player']);for(const slot of q.slots){const group=s.groups.find(g=>g.id===groups[slot.id]),c=groupMembers(s,group.id).filter(c=>!used.has(c.id)).sort((a,b)=>(Number(b.role===slot.memberRole)*2+Number(b.id===group.leader))-(Number(a.role===slot.memberRole)*2+Number(a.id===group.leader)))[0];if(!c)throw Error('These groups need different representatives for this quest.');cast[slot.id]=c.id;used.add(c.id);}
 // Validate and resolve the new cast before discarding the unfinished attempt.
 for(const [activeId,progress] of Object.entries(s.progress)){if(progress.status!=='active')continue;if(progress.completions>0)s.progress[activeId]=progress.previousCompletion||{status:'completed',completions:progress.completions};else delete s.progress[activeId];}
 if(q.romance)cast.interest=s.romance.selectedId;
 const previous=s.progress[id];
 s.progress[id]={status:'active',revision:q.revision,block:0,line:0,cast,groupCast:Object.fromEntries(q.slots.map(slot=>[slot.id,groups[slot.id]])),completions:previous?.completions||0,...(previous?.completions>0?{previousCompletion:previous}:{})};}
export function advanceStory(s,id,now=Date.now(),choiceId){
 const q=questById(id),p=s.progress[id];if(!q||p?.status!=='active')throw Error('This quest is not active.');const b=q.blocks[p.block];
 delete p.lastRomanceGain;
 if(b.type==='wait'&&(!Number.isFinite(p.waitUntil)||now<p.waitUntil))throw Error('The task is still in progress.');
 if(b.type==='scene'&&p.line+1<b.lines.length){if(choiceId)throw Error('Finish the briefing first.');p.line++;return;}
 if(b.choices){const choice=b.choices.find(c=>c.id===choiceId);if(!choice)throw Error(b.choices.every(c=>c.kind==='response')?'Choose a response.':'Choose an approach.');awardRomance(s,q,p,b,choice);p.decisions??=[];p.decisions.push({block:p.block,id:choice.id,label:choice.label});if(choice.careerDelta){p.careerDelta??={};for(const [key,value] of Object.entries(choice.careerDelta))p.careerDelta[key]=(p.careerDelta[key]||0)+value;}p.block=choice.next;}else{p.block=b.end?q.blocks.length:(b.next??p.block+1);}p.line=0;delete p.waitUntil;
 if(b.outcome)p.outcome=b.outcome;
 if(b.bonus){p.bonus??={coins:0,xp:0,reasons:[]};p.bonus.coins+=b.bonus.coins||0;p.bonus.xp+=b.bonus.xp||0;p.bonus.reasons.push(b.bonus.reason);}
 if(p.block===q.blocks.length){p.status='completed';delete p.previousCompletion;const reward=!q.rewardOnce||p.completions===0;p.completions++;p.reward={coins:reward?q.coins+(p.bonus?.coins||0):0,xp:reward?q.xp+(p.bonus?.xp||0):0,bonus:reward?p.bonus:null};if(reward)completeCareerChapter(s,q,p);s.coins+=p.reward.coins;s.xp+=p.reward.xp;for(const id of new Set(Object.values(p.cast))){const c=s.roster.find(c=>c.id===id);c.xp+=p.reward.xp;c.memories??=[];if(reward)c.memories.push(q.title);c.memories=c.memories.slice(-20);}return;}
 if(q.blocks[p.block].type==='wait')p.waitUntil=now+q.blocks[p.block].seconds*1000;
}
export function resolveStoryCharacter(s,p,key){return s.roster.find(c=>c.id===(key==='mentor'?s.mentorId:p.cast[key]||key));}
// Resolve from the chosen identity, never from the avatar's appearance.
export function playerPronouns(s){
 const locale=getLanguage();
 const localized=locale==='pt-BR'?(s.playerGender==='Woman'?['ela','ela','dela','dela','ela mesma','Ela']:s.playerGender==='Man'?['ele','ele','dele','dele','ele mesmo','Ele']:['elu','elu','delu','delu','elu mesme','Elu']):locale==='fr'?(s.playerGender==='Woman'?['elle','elle','son','le sien','elle-même','Elle']:s.playerGender==='Man'?['il','lui','son','le sien','lui-même','Il']:['iel','iel','son','le sien','iel-même','Iel']):null;
 const forms=localized??(s.playerGender==='Woman'?['she','her','her','hers','herself','She’s']:s.playerGender==='Man'?['he','him','his','his','himself','He’s']:['they','them','their','theirs','themself','They’ve']);
 return Object.fromEntries(['playerSubject','playerObject','playerPossessive','playerPossessivePronoun','playerReflexive','PlayerHave'].map((key,i)=>[key,forms[i]]));
}
export function storyLine(s,id){const q=questById(id),p=s.progress[id],b=q.blocks[p.block],line=b.lines[p.line],who=key=>resolveStoryCharacter(s,p,key);return {...line,character:who(line.speaker),text:t(line.condition?((line.condition.quest===id?p.decisions?.some(d=>d.id===line.condition.choice):careerChoice(s,line.condition.quest,line.condition.choice))?line.condition.yes:line.condition.no):line.text).replace(/\{(\w+)\}/g,(_,key)=>playerPronouns(s)[key]??(key.startsWith('interest')&&key!=='interest'?(t(romanticLine(s,p,key))||key):key==='relative'?t(s.playerGender==='Woman'?'niece':s.playerGender==='Man'?'nephew':'relative'):who(key)?.name||key))};}

// Old in-flight drafts cannot resume by numeric block after a structural rewrite.
export function prepareStoryProgress(s){
 if(s.storyEdition!==STORY_EDITION){s.progress={};delete s.career;s.storyEdition=STORY_EDITION;}
 for(const id of Object.keys(s.progress))if(!questById(id))delete s.progress[id];
 prepareRomance(s);delete s.recruitedGroups;delete s.recruitment;prepareCareer(s);const player=s.roster.find(c=>c.id==='player');if(player)player.celebrityTier=['E','E','D','C','B','A','S'][careerStage(s,'fame')];for(const q of STORY_QUESTS){const p=s.progress[q.id];if(p?.status==='active'&&q.revision&&p.revision!==q.revision){p.block=0;p.line=0;p.decisions=[];p.cast={...p.cast,...q.cast};p.groupCast??={};for(const slot of q.slots){if(!p.groupCast[slot.id]){const g=slot.groupId||s.groups.find(g=>groupFitsSlot(s,g.id,slot))?.id;if(g){p.groupCast[slot.id]=g;p.cast[slot.id]=groupMembers(s,g).find(c=>c.id!=='player')?.id;}}}delete p.bonus;delete p.careerDelta;delete p.outcome;delete p.waitUntil;p.revision=q.revision;}}return s;}
