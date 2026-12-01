/** Compile authored conversational interruptions into the same persisted graph
 * as tactical decisions. Keep original block indices stable for authored routes. */
export function withDialogueChoices(quest){
 const blocks=quest.blocks.map(b=>({...b}));
 const ids=new Set(quest.blocks.flatMap(b=>(b.choices||[]).map(c=>c.id)));
 quest.blocks.forEach((original,index)=>{
  const {lines,next,end,choices,outcome,bonus,...setting}=original;
  const finish={...(end?{end:true}:{next:next??index+1}),...(choices?{choices}:{}),...(outcome?{outcome}:{}),...(bonus?{bonus}:{})};
  function segment(at,start){
   const stop=lines.findIndex((line,i)=>i>=start&&line.reply);
   if(stop<0){blocks[at]={...setting,lines:lines.slice(start),...finish};return;}
   const reply=lines[stop].reply;
   if(reply.options?.length!==2)throw Error(`${quest.id}/${reply.id}: two responses required`);
   if(stop===lines.length-1&&choices)throw Error(`${quest.id}/${reply.id}: response overlaps tactical choice`);
   const more=stop+1<lines.length;
   const continuation=more?blocks.push(null)-1:null;
   const options=reply.options.map(option=>{
    if(!option.id||ids.has(option.id))throw Error(`${quest.id}: duplicate response ${option.id}`);
    ids.add(option.id);
    if(!option.lines?.length||option.lines.some(l=>l.reply))throw Error(`${quest.id}/${option.id}: responses need plain dialogue`);
    const response=blocks.push({...setting,lines:option.lines,...(more?{next:continuation}:finish)})-1;
    return {id:option.id,label:option.label,next:response,kind:'response',...(option.romance?{romance:option.romance}:{}),...(option.careerDelta?{careerDelta:option.careerDelta}:{})};
   });
   blocks[at]={...setting,lines:lines.slice(start,stop+1).map(({reply,...line})=>line),choices:options,decisionId:reply.id};
   if(more)segment(continuation,stop+1);
  }
  segment(index,0);
 });
 return {...quest,blocks,revision:quest.revision??7};
}
