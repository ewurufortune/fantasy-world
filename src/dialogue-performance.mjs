/**
 * @template {{cast:string,x:number,size:number,flip?:boolean}} T
 * @param {T[]} seats
 * @returns {T[]}
 */
export function dialogueFacing(seats,speaker,target='maya'){
 const who=seats.find(s=>s.cast===speaker);if(!who)return seats;
 const center=s=>s.x+396*s.size;
 return seats.map(s=>{const other=s.cast===speaker?seats.find(a=>a.cast===target&&a.cast!==speaker)??seats.find(a=>a.cast!==speaker):who;
 return other?{...s,flip:center(other)<center(s)}:s;});
}
const softEmotions=new Set(['kind','soft','pleading','shy','hurt','sad','worried','relieved']);
const angryEmotions=new Set(['angry','disgusted','resentful','accusing']);
/** Authored emotion takes priority over a gesture: a pointing gesture need not mean anger. */
export function dialogueExpression(emotion,action=1){
 if(softEmotions.has(emotion))return 2;
 if(angryEmotions.has(emotion))return 3;
 if(emotion)return 1;
 if([9,12,13,18,21].includes(action))return 2;
 if([8,11].includes(action))return 3;
 return 1;
}
export function dialogueEyebrows(defaultValue,speaking,expression,action=1,emotion){
 if(!speaking)return defaultValue;
 return expression??dialogueExpression(emotion,action);
}

/** A quiet listener keeps one continuous idle instead of replaying it on every line. */
export function scriptedActorAction(id,selected,scripted){
 // A deed scene (src/classic/deed-cinema) asks each actor for their own move.
 const cue=scripted.cues?.[id];
 if(cue)return cue;
 const reaction=scripted.reactions?.[id];
 if(reaction!==undefined)return {id:reaction,sequence:scripted.sequence};
 if(id===selected&&scripted.talking)return {id:scripted.action,sequence:scripted.sequence};
 return {id:1,sequence:0};
}
