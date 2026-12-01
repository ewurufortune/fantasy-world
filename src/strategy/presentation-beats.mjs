// Short beats placed in front of the update they introduce. Presentation only; answers are recorded separately.
import {dressingRoomGreeting} from './scene-variety.mjs';
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const live=c=>c&&!['dead','removed'].includes(c.status);
function voiceNote(s,e,manager){
 if(!manager||!e)return null;
 const boss=s.characters.find(c=>c.id===s.alliances?.regime?.leader)?.name||'the establishment';
 if(e.type==='violence')return `It’s ${manager.name}. Please call me the second you get this. Something happened tonight, and I need to know you’re safe.`;
 if(e.type==='regime'&&e.opponentAction&&/restricted|detained|arrested/.test(e.detail||'')){const who=(e.detail||'').split(':')[0]||'one of our people';return `Call me back as soon as you hear this. ${who} has been stopped, and I don’t know for how long.`;}
 if(e.type==='alliance'&&/^movement → regime/.test(e.detail||'')){const who=e.title.replace(/ changes (personal allegiance|sides).*$/,'');return `Hey, it’s ${manager.name}. ${who} just went over to ${boss}’s side. Call me before you see it online.`;}
 if(e.type==='milestone-ready')return `Pick up, pick up! You’re booked. I’m not saying the rest on a voice note. I want to hear you scream.`;
 if(e.type==='burner'&&e.burner?.exposed)return `It’s ${manager.name}. Tell me the burner account wasn’t you. Actually, don’t. Just call me.`;
 return null;
}
function nominees(s,e,honor){
 const year=Math.floor(Math.max(0,e.day-1)/365)+1,rivalry=Object.values(s.rivalry?.entries||{}).find(r=>r.title===honor&&r.year===year);
 const rival=rivalry&&s.characters.find(c=>c.id===rivalry.rival);
 const pool=s.characters.filter(c=>c.recordingArtist&&live(c)&&c.id!==rival?.id).sort((a,b)=>hash(`${e.id}:${a.id}`)-hash(`${e.id}:${b.id}`));
 const others=[...(rival?[rival]:[]),...pool].slice(0,3);
 const player=s.characters.find(c=>c.id==='ivan');
 return [player,...others].filter(Boolean).sort((a,b)=>hash(`${e.id}:n:${a.id}`)-hash(`${e.id}:n:${b.id}`)).map(c=>({id:c.id,name:c.name,character:c}));
}
function merch(s,e){
 const m=(e.detail||'').match(/^(.*?): “(.*?)” sold (\d+)\/(\d+)\. Profit: (-?[\d.]+)/);if(!m)return null;
 const brand=(s.brands||[]).find(b=>b.name===m[1]),collection=brand?.collections.find(c=>c.name===m[2]);if(!brand||!collection)return null;
 const days=Math.max(1,(collection.lastDay??e.day)-(collection.launchedDay??collection.end??e.day)+1);
 return {brand:brand.name,type:brand.type,name:collection.name,design:collection.design||null,sold:Number(m[3]),stock:Number(m[4]),profit:Number(m[5]),soldOut:collection.status==='sold out',days};
}
export function presentationBeats(s,cards,events){
 const manager=s.characters.find(c=>c.id==='playerCrew0'&&live(c)),publicist=s.characters.find(c=>c.id==='playerCrew1'&&live(c))||manager;
 const out=[],seen=new Set();
 for(const card of cards){
  const e=events.find(e=>e.id===card.id);
  if(e&&!seen.has(e.id)){
   seen.add(e.id);
   // Only the focused goal's miss reaches the recap, so its note is always relevant.
   const missedFocus=e.type==='objective'&&/^Missed:/.test(e.title)&&manager?`Call me when you’re ready. We didn’t get “${e.title.replace(/^Missed:\s*/,'')}” this year, and I want to talk about it properly.`:null;
   const note=missedFocus||voiceNote(s,e,manager);
   if(note)out.push({id:`voice-${e.id}`,day:e.day,category:'Voice note',voiceNote:{from:manager.name,fromId:manager.id,text:note,seconds:8+hash(e.id)%14}});
   // Only real awards get a nominee reveal; performances and magazine spreads have their own scenes.
   if(e.type==='objective'&&/^Awarded:/.test(e.title)&&card.achievement?.kind==='award'){const honor=e.title.replace(/^Awarded:\s*/,'');out.push({id:`ceremony-${e.id}`,day:e.day,category:'Award night',ceremony:{eventId:e.id,honor,nominees:nominees(s,e,honor),winner:'ivan'}});}
   if(e.type==='performance'&&e.show&&publicist)out.push({id:`dressing-${e.id}`,day:e.day,category:'Backstage',dressingRoom:{eventId:e.id,venue:e.show.venue,speaker:publicist.name,speakerId:publicist.id,...dressingRoomGreeting(s,e)}});
   if(e.type==='brand'&&/^Collection (sold out|finished)$/.test(e.title)){const drop=merch(s,e);if(drop)out.push({id:`merch-${e.id}`,day:e.day,category:'Merch drop',merchDrop:drop});}
  }
  out.push(card);
 }
 return out;
}
