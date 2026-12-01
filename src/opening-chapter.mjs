import chapter from './opening-chapter.json' with {type:'json'};
export {chapter};
export function openingProgress(career){
 const p=career.opening?.version===chapter.version?career.opening:{mission:0,beat:0,version:chapter.version};
 const m=chapter.missions[p.mission];
 return {...p,beat:m?(p.beat>=m.beats.length?0:p.beat):0};
}
/** Resolve the current stage: briefing, destination, or return to the contact. */
export function openingMission(career){
 const p=openingProgress(career),m=chapter.missions[p.mission];if(!m)return undefined;
 const b=m.beats[p.beat];
 return {...m,location:b.location??m.location,npc:b.npc??m.npc,seated:b.seated??m.seated};
}
export function availableStoryMissions(career){
 const completed=new Set(career.storyCompleted??[]);
 return chapter.missions.map((mission,index)=>({...mission,index})).filter(m=>!completed.has(m.id)&&m.requires.every(id=>completed.has(id)));
}
export function openingAccess(career){
 const mission=openingMission(career);
 const locations=(career.storyCompleted??[]).includes('finale')?chapter.missions.flatMap(m=>[m.location,...m.beats.map(b=>b.location??m.location)]):availableStoryMissions(career).map(m=>m.location);
 return Object.fromEntries(['livingroom',...(mission?[mission.location]:[]),...locations,...(career.bookingPasses?.length?['concert']:[])].map(id=>[id,true]));
}
export function advanceOpening(career,expected,actionComplete=false){
 const current=openingProgress(career);if(current.mission!==expected.mission||current.beat!==expected.beat||expected.version!==chapter.version)return career;
 const mission=chapter.missions[current.mission],beat=mission?.beats[current.beat];if(!beat)return career;
 if(beat.options&&!career.dialogueChoices?.[mission.id+':'+beat.choiceId])return career;
 if(beat.kind==='action'&&(!actionComplete||career.energy<beat.energy))return career;
 const finished=current.beat===mission.beats.length-1;
 const next=finished?{mission:chapter.missions.length,beat:0}:{mission:current.mission,beat:current.beat+1};
 const passId='imani-first-booking';
 const earnedPass=mission.id==='the-show'&&finished&&!career.bookingPasses?.some(p=>p.id===passId);
 return {...career,
  ...(finished?{storyCompleted:[...new Set([...(career.storyCompleted??[]),mission.id])]}:{}),
  ...(earnedPass?{bookingPasses:[...(career.bookingPasses??[]),{id:passId,venueId:'first-stage',reason:'Ravyn Lenae · replacement show',used:false}]}:{}),
  energy:career.energy-(beat.kind==='action'?beat.energy:0),opening:{...next,version:chapter.version}};
}

export function chooseOpening(career,expected,optionId){
 const current=openingProgress(career);
 if(current.mission!==expected.mission||current.beat!==expected.beat||expected.version!==chapter.version)return career;
 const mission=chapter.missions[current.mission],beat=mission?.beats[current.beat];
 const option=beat?.options?.find(o=>o.id===optionId);
 if(!option)return career;
 const key=mission.id+':'+beat.choiceId;
 if(career.dialogueChoices?.[key])return career;
 const reward=option.reward,id='choice-'+key;
 let next={...career,dialogueChoices:{...career.dialogueChoices,[key]:option.id}};
 if(!reward)return next;
 if(reward.kind==='relationship')next.relationships={...career.relationships,[reward.characterId]:Math.min(100,(career.relationships?.[reward.characterId]??0)+reward.amount)};
 if(reward.kind==='song'&&!career.writtenSongs?.some(w=>w.id===reward.id))next.writtenSongs=[...(career.writtenSongs??[]),{id:reward.id,title:reward.title}];
 if(reward.kind==='reach')next.boosts=[...(career.boosts??[]),{id,reason:reward.reason,people:reward.amount,uses:reward.uses}];
 if(reward.kind==='booking')next.bookingPasses=[...(career.bookingPasses??[]),{id,venueId:reward.venueId,reason:reward.reason,used:false}];
 return next;
}

/** Jump without inventing earlier rewards or erasing the player's career. */
export function startStoryChapter(career,index){
 if(!Number.isInteger(index)||!chapter.missions[index])return career;
 const id=chapter.missions[index].id;
 return {...career,opening:{mission:index,beat:0,version:chapter.version},storyIntros:career.storyIntros?.filter(seen=>seen!==id)};
}

export function startAvailableStoryMission(career,index){
 return availableStoryMissions(career).some(m=>m.index===index)?startStoryChapter(career,index):career;
}
