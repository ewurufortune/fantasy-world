// Small, persistent career encounters. No RNG consumption or hidden stat bonuses.
const present=c=>c&&!['dead','removed','imprisoned','detained','house_arrest','sidelined'].includes(c.status);
export function careerPresence(s){
 const wins=(s.annualResults||[]).filter(x=>x.awarded).length;
 const tracks=(s.musicCatalog||[]).filter(x=>x.kind==='track'&&Number.isFinite(x.releasedDay)&&x.releasedDay<=s.day);
 const shows=(s.performances||[]).flatMap(t=>t.results||[]);
 const profile=s.characters.find(c=>c.id==='ivan')?.profile||0;
 return {level:profile>=75?3:profile>=40?2:profile>=20?1:0,tracks,shows,wins};
}
export function tickAtmosphere(s){
 if(!s.annual||!present(s.characters.find(c=>c.id==='ivan')))return;
 const m=s.atmosphere??={seen:{},lastDay:-100,fanVisits:0};m.seen??={};
 const p=careerPresence(s),manager=s.characters.find(c=>c.id==='playerCrew0'&&present(c));if(!manager)return;
 const fans=s.characters.filter(c=>present(c)&&s.groups.some(g=>g.id===c.group&&g.audience));
 const fan=fans.find(c=>c.id===m.fan)||fans.find(c=>c.group==='coreFans')||fans[0];if(fan)m.fan=fan.id;
 const record=p.tracks.at(-1)||null;
 const candidates=[];
 const add=(key,kind,extra={},priority=0)=>{if(!m.seen[key])candidates.push({key,kind,level:p.level,speaker:manager.id,...extra,priority});};
 // Show aftermath is attached to the actual performance, never a fabricated sellout.
 for(const t of s.performances||[])for(const [i,result]of (t.results||[]).entries())if(s.day-result.day<=7&&result.day<=s.day){
  const ratio=result.attendance/Math.max(1,result.capacity);
  add(`show:${t.id}:${i}`,'aftermath',{result,tourName:t.name,merch:t.merch,record:s.musicCatalog?.find(x=>t.setlist?.includes(x.id))||null,mood:ratio>=.85?'full':ratio<.35?'quiet':'warm'},100);
 }
 if(s.day>=3)add(`recognition:${p.level}`,'recognition',{speaker:p.level&&fan?fan.id:manager.id,record},30);
 if(s.day>=10)add(`access:${p.level>=2?'in':'out'}`,'access',{},25);
 if(fan&&record&&s.day>=14){const visit=m.fanVisits||0;if(visit<3&&s.day-(m.lastFanDay??-100)>=28)add(`fan:${visit}`,'fan',{speaker:fan.id,record,visit},20);}
 if(record&&s.day-record.releasedDay>=3){
  const pool=fans.filter(c=>c.group===fan?.group);
  const visit=m.worldVisits||0;let listener=pool[visit%pool.length]||fan;
  if(pool.length>1&&listener.id===m.lastWorldFan)listener=pool[(visit+1)%pool.length];
  add(`world:${record.id}`,'world',{speaker:listener?.id||manager.id,record,variant:visit%6},15);
 }
 if(p.level>=1&&s.day>=21)add(`private:${Math.min(p.level,3)}`,'private',{speaker:p.level>=2&&fan?fan.id:manager.id,record},15);
 if(p.level>=2)add(`pleasure:${p.level}`,'pleasure',{honor:(s.annualResults||[]).filter(x=>x.awarded).at(-1)?.title||null},25);
 // A remembered favor or confrontation must come from a recorded successful action.
 for(const e of [...s.log].reverse()){
  if(e.type!=='movement'||!e.success||!e.action||s.day-e.day<7||s.day-e.day>60)continue;
  const positive=['community','charity'].includes(e.action.tactic),negative=['harass','boycott','noncooperation'].includes(e.action.tactic);if(!positive&&!negative)continue;
  const target=s.characters.find(c=>c.id===e.action.target&&present(c))||s.characters.find(c=>c.group===e.action.target&&c.id!=='ivan'&&present(c));
  if(target)add(`memory:${target.id}:${positive?'favor':'snub'}`,'memory',{speaker:target.id,positive,source:e.id,sourceDay:e.day,tactic:e.action.tactic},20);
 }
 // One optional moment per week, or a recent show's aftermath after a two-day gap.
 const candidate=candidates.sort((a,b)=>b.priority-a.priority)[0];if(!candidate)return;
 if(s.day-m.lastDay<(candidate.kind==='aftermath'?2:7))return;
 // Do not bury a threat or an award under an unrelated lifestyle interruption.
 if(s.log.some(e=>e.day===s.day&&['rivalry','objective','milestone-ready'].includes(e.type)))return;
 const {priority,...moment}=candidate;m.seen[moment.key]=s.day;m.lastDay=s.day;
 if(moment.kind==='world'){m.worldVisits=(m.worldVisits||0)+1;m.lastWorldFan=moment.speaker;}
 if(moment.kind==='fan'){m.fanVisits++;m.lastFanDay=s.day;}
 s.log.push({id:s.nextId++,day:s.day,type:'atmosphere',title:{recognition:'Being recognized',access:'At the door',fan:'A familiar face',aftermath:'After the show',world:'Your song, out in the world',private:'Off the clock',pleasure:'Enjoy this moment',memory:'They remember'}[moment.kind],detail:moment.record?`“${moment.record.name}”`:moment.result?.name||'',atmosphere:moment});
}
