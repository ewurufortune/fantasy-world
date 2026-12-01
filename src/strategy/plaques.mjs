// Stream plaques, calibrated to this game's streaming (a strong single reaches about 7M streams in six months).
export const PLAQUES=[{id:'gold',name:'Gold',streams:1000000},{id:'platinum',name:'Platinum',streams:5000000},{id:'diamond',name:'Diamond',streams:20000000}];
export const plaqueLevel=streams=>[...PLAQUES].reverse().find(p=>streams>=p.streams)||null;
export function newPlaques(s){
 const earned=s.plaques??={},out=[];
 for(const r of s.musicCatalog||[]){
  if(r.releasedDay===null||r.releasedDay===undefined)continue;
  const streams=s.music?.stats?.[r.id]?.total?.streams||0,level=plaqueLevel(streams);if(!level)continue;
  const before=PLAQUES.findIndex(p=>p.id===earned[r.id]),now=PLAQUES.findIndex(p=>p.id===level.id);
  if(now>before){earned[r.id]=level.id;out.push({recordId:r.id,name:r.name,kind:r.kind,level:level.id,levelName:level.name,threshold:level.streams,streams,record:r});}
 }
 return out;
}
export function plaqueWall(s){return Object.entries(s.plaques||{}).map(([id,level])=>({record:(s.musicCatalog||[]).find(r=>r.id===id),level,streams:s.music?.stats?.[id]?.total?.streams||0})).filter(p=>p.record).sort((a,b)=>b.streams-a.streams);}
