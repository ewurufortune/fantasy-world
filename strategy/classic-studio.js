// Classic mode's recording studio: booking a song, an album or a music video the way Popstar 2's campaign books a tour.
// Each is a short plan with a forecast, then one call that pays, spends energy and creates the project with
// classic.js's own functions, so the rest of the game (collaborators, release, charts, YouTube) reads it as usual.
// The city studio (CityScreens) and the Career tab open the same screens, which call these.
// Money is in dollars. Quality lands in `metacriticBonus` (songs), `albumBonus` (albums) and `videoQuality` (videos).
import * as C from './classic.js';
import {cityOf} from './classic-cities.js';
import {audience,momentumOf} from './classic-market.js';
import {criticTarget} from './classic-metacritic.js';
import {level} from './classic-star.js';

const fail=m=>{throw new Error(m);};
const songs=s=>[...s.packages.unreleased,...s.packages.released].filter(p=>p.type==='Studio Recording');

// ---------- the studio and the people you hire ----------
/** Rooms at the city's studio. Bigger rooms take longer, cost more, sound better and open up with Renown. */
export const STUDIO_ROOMS={
 demo:{name:'Demo room',cost:2000,weeks:1,bonus:0,fame:1,blurb:'A small booth and a laptop. Quick and cheap.'},
 main:{name:'Main room',cost:20000,weeks:2,bonus:6,fame:2,blurb:'A real console, a live room and an engineer.'},
 legendary:{name:'Legendary room',cost:90000,weeks:3,bonus:12,fame:4,blurb:'The room the hits were cut in. Booked months out.'},
};
/** The sound each city is known for: recording that genre there adds to the score. */
export const CITY_SOUND={vicecity:['Latin','Rap','Pop'],poppywood:['Pop','Country'],seoul:['Pop'],london:['Pop','R&B','Rock'],atlanta:['Rap','R&B'],tokyo:['Pop'],paris:['Pop','R&B'],lagos:['R&B','Rap'],rio:['Latin'],newyork:['Rap','Pop','Alternative']};
export const CITY_SOUND_BONUS=4;
export function studioOf(s){const c=cityOf(s);return {city:c.id,cityName:c.name,name:c.places?.studio?.name||'the studio',sound:CITY_SOUND[c.id]||[]};}
const fameLevel=s=>s.star?.xp?level(s,'fame'):1;
export const roomLocked=(s,id)=>{const r=STUDIO_ROOMS[id];return r&&fameLevel(s)<r.fame?`Needs Renown level ${r.fame}`:null;};

// Royalty each hire takes from the project, as a share of your revenue: a few points, as on real records.
export const HIRE_ROYALTY={producer:4,writer:3,feature:5,director:2,costar:4};
const HIRE_ROLES={producer:['Music Producer'],writer:['Writer'],feature:['Artiste'],director:['Creative and Artistic Director'],costar:['Actor','Artiste']};
/** Whether someone takes your call. Big names want you famous or hot, or already friendly. */
export function willing(s,npc){
 const reach=audience(s)*4*(momentumOf(s)>=1.2?1.5:1);
 return npc.fans<=Math.max(reach,250000)||C.relationshipScore(npc)>=20;
}
/** People you could hire for a slot, with their fee and whether they'd say yes. */
export function hireChoices(s,slot){
 const roles=HIRE_ROLES[slot]||[],type=SLOT_TYPE[slot];
 return s.npcs.filter(n=>roles.includes(n.role)).map(n=>{
  const yes=willing(s,n),fee=C.collaboratorPrice(s,null,n.id,HIRE_ROYALTY[slot]||5,type);
  return {id:n.id,name:n.name,role:n.role,fans:n.fans,genre:n.genre,company:n.company,fee:fee.isEnergy?0:fee.cost,contract:!!fee.isEnergy,reason:yes?null:'Not taking your calls yet. Grow your Renown or Momentum.'};
 }).sort((a,b)=>(a.reason?1:0)-(b.reason?1:0)||b.fans-a.fans);
}
const SLOT_TYPE={producer:'Studio Recording',writer:'Studio Recording',feature:'Studio Recording',director:'Video Shoots',costar:'Video Shoots'};
function hire(s,slot,id){
 if(id==null||id==='')return null;
 const n=C.findNPC(s,id)||fail('That person is no longer around.');
 if(!(HIRE_ROLES[slot]||[]).includes(n.role))fail(`${n.name} can't do that job.`);
 if(!willing(s,n))fail(`${n.name} isn't taking your calls yet.`);
 const fee=C.collaboratorPrice(s,null,n.id,HIRE_ROYALTY[slot]||5,SLOT_TYPE[slot]);
 return {npc:n,slot,royalty:HIRE_ROYALTY[slot],fee:fee.isEnergy?0:fee.cost,contractEnergy:fee.isEnergy?fee.cost:0};
}
// Hires in a booking cost a few energy each instead of the full collaborator screen's.
export const HIRE_ENERGY=5;
const hires=list=>list.filter(Boolean);
const hireCost=list=>list.reduce((t,h)=>t+h.fee,0);
const hireEnergy=list=>list.reduce((t,h)=>t+HIRE_ENERGY+h.contractEnergy,0);

// ---------- Create Song ----------
function songPlan(s,d){
 const room=STUDIO_ROOMS[d.room],studio=studioOf(s),title=String(d.name||'').trim();
 const people=hires([hire(s,'producer',d.producerId),hire(s,'writer',d.writerId),hire(s,'feature',d.featureId)]);
 const local=studio.sound.includes(d.genre)?CITY_SOUND_BONUS:0;
 const crew=people.filter(h=>h.slot!=='feature').length,sq=s.star?.xp?(level(s,'starQuality')-1)*2:0,bonus=(room?.bonus||0)+local;
 // What critics are likely to give it (classic-metacritic.js), from the recipe's lowest and highest rolls.
 const score=[Math.max(1,Math.round(criticTarget(45+crew*8+bonus+sq))-5),Math.min(99,Math.round(criticTarget(62+crew*15+bonus+sq))+5)];
 const cost=(room?.cost||0)+hireCost(people),energy=C.ENERGY.createTrack+hireEnergy(people);
 const royalties=people.reduce((t,h)=>t+h.royalty,0);
 const error=!title?'Name your song.':!s.genre.unlocked.includes(d.genre)?`${d.genre} is locked.`:!room?'Choose a room.':roomLocked(s,d.room)||(s.player.money<cost?`You need ${'$'+cost.toLocaleString('en-US')}.`:s.energy.current<energy?`Not enough energy. You need ${energy}.`:null);
 return {error,room,studio,people,local,bonus,score,cost,energy,weeks:room?.weeks||1,royalties,keep:100-royalties};
}
export function songForecast(s,d){
 try{const p=songPlan(s,d);return {...p,people:p.people.map(h=>({id:h.npc.id,name:h.npc.name,slot:h.slot,fee:h.fee,royalty:h.royalty}))};}
 catch(e){return {error:String(e?.message||e),people:[],score:[0,0],cost:0,energy:0,weeks:0,local:0,bonus:0,royalties:0,keep:100};}
}
export function recordSong(s,d){
 const plan=songPlan(s,d);if(plan.error)fail(plan.error);
 s.player.money-=plan.room.cost;
 const p=C.createTrack(s,d.name,d.genre);
 if(plan.people.length)C.addCollaborators(s,p.id,plan.people.map(h=>({npcId:h.npc.id,royalty:h.royalty})),{energyEach:HIRE_ENERGY});
 Object.assign(p,{metacriticBonus:(p.metacriticBonus||0)+plan.bonus,readyWeek:s.week+plan.room.weeks,studio:{name:plan.studio.name,city:plan.studio.cityName,room:plan.room.name}});
 return p;
}

// ---------- Create Album ----------
export const ALBUM_ROLLOUTS={
 standard:{name:'Standard release',blurb:'Out on release day with the usual push: +13% release-week sales.'},
 singles:{name:'Singles first',blurb:'Put out singles before the album. Each song already out lifts its release week, up to +31% with four.'},
 surprise:{name:'Surprise drop',blurb:'No warning, no singles: +27% release-week sales.'},
};
export const ALBUM_TRACKS={min:2,max:16,full:8};
export const ROLLOUT_WAIT='None of these songs are out yet. You can make the album now, but it can only come out after you release one of its songs as a single.';
/** A rollout that can't work with these songs at all, shown on the rollout step. A surprise drop can't include songs already out. */
export function rolloutLocked(s,id,tracks){
 return id==='surprise'&&tracks.some(t=>t.isReleased)?'A surprise drop can\'t include songs already out':null;
}
const tracksOf=(s,ids)=>{const all=songs(s);return (ids||[]).map(id=>all.find(t=>t.id===id)).filter(Boolean);};
export const rolloutLockedFor=(s,id,trackIds)=>rolloutLocked(s,id,tracksOf(s,trackIds));
/** Cohesion: one main genre and a shared producer hold an album together. Demo songs with no crew read as filler. */
function albumShape(s,tracks){
 const genres={};for(const t of tracks)genres[t.genre]=(genres[t.genre]||0)+1;
 const top=Math.max(0,...Object.values(genres)),mainGenre=Object.keys(genres).find(g=>genres[g]===top)||null;
 const producers={};for(const t of tracks)for(const c of t.collaborators||[])if(c.role==='Music Producer')producers[c.id]=(producers[c.id]||0)+1;
 const shared=Math.max(0,...Object.values(producers));
 const genreBonus=tracks.length>=3&&top/tracks.length>=.75?5:0,producerBonus=tracks.length>=3&&shared>=tracks.length/2?3:0;
 const filler=tracks.filter(t=>!(t.collaborators||[]).some(c=>c.role!=='Artiste')).length,fillerPenalty=filler>2?-2*(filler-2):0;
 const shortPenalty=tracks.length&&tracks.length<ALBUM_TRACKS.full?-(ALBUM_TRACKS.full-tracks.length):0;
 return {mainGenre,genreBonus,producerBonus,filler,fillerPenalty,shortPenalty,bonus:genreBonus+producerBonus+fillerPenalty+shortPenalty};
}
function albumPlan(s,d){
 const ids=Array.isArray(d.trackIds)?d.trackIds:[],all=songs(s),tracks=ids.map(id=>all.find(t=>t.id===id)).filter(Boolean),title=String(d.name||'').trim();
 const shape=albumShape(s,tracks),rollout=ALBUM_ROLLOUTS[d.rollout];
 const released=tracks.filter(t=>t.isReleased),lead=tracks.find(t=>t.id===d.leadId);
 const hype=rollout?C.albumRolloutHype(s,{rollout:d.rollout,leadSingleId:d.leadId},tracks):0;
 const known=released.map(t=>t.criticScore).filter(x=>x>0),known_avg=known.length?Math.round(known.reduce((a,b)=>a+b,0)/known.length):null;
 const error=!title?'Name your album.':tracks.length<ALBUM_TRACKS.min||tracks.length!==ids.length?`Pick at least ${ALBUM_TRACKS.min} songs.`:tracks.length>ALBUM_TRACKS.max?`An album holds up to ${ALBUM_TRACKS.max} songs.`:new Set(ids).size!==ids.length?'Pick each song once.':!rollout?'Choose a rollout.':rolloutLocked(s,d.rollout,tracks)?rolloutLocked(s,d.rollout,tracks)+'.':d.leadId&&!lead?'Your lead single has to be on the album.':s.energy.current<C.ENERGY.createAlbum?`Not enough energy. You need ${C.ENERGY.createAlbum}.`:null;
 // Singles first with nothing out yet is fine to book: the album page holds the release until a single is out.
 const warning=!error&&d.rollout==='singles'&&!released.length?ROLLOUT_WAIT:null;
 return {error,warning,tracks,shape,hype,released:released.length,knownScore:known_avg,energy:C.ENERGY.createAlbum};
}
export function albumForecast(s,d){const p=albumPlan(s,d);return {...p,tracks:p.tracks.map(t=>({id:t.id,name:t.name,genre:t.genre,isReleased:t.isReleased}))};}
export function makeAlbum(s,d){
 const plan=albumPlan(s,d);if(plan.error)fail(plan.error);
 const a=C.createAlbum(s,d.name,plan.tracks.map(t=>t.id),{allowReleased:true});
 Object.assign(a,{rollout:d.rollout,leadSingleId:d.leadId||null,albumBonus:plan.shape.bonus,genre:plan.shape.mainGenre||a.genre});
 return a;
}

// ---------- Create Music Video ----------
export const VIDEO_CONCEPTS={
 performance:{name:'Performance',blurb:'You and the band, lights and smoke.',fits:['Rap','Country','Pop']},
 story:{name:'Story',blurb:'A short film that plays out the lyrics.',fits:['R&B','Country']},
 dance:{name:'Dance',blurb:'Choreography made to be copied online.',fits:['Pop','Latin'],viral:1.5},
 cinematic:{name:'Cinematic',blurb:'Big sets, big stunts, a world of its own.',fits:['Pop','Rap','R&B']},
};
export const VIDEO_BUDGETS={
 phone:{name:'Phone shoot',cost:1500,weeks:0,quality:.8,viral:.12,blurb:'Shot in an afternoon. Raw, cheap, sometimes the one that blows up.'},
 standard:{name:'Studio shoot',cost:40000,weeks:1,quality:1,viral:.06,blurb:'A crew, a set and a week of editing.'},
 blockbuster:{name:'Blockbuster',cost:250000,weeks:2,quality:1.35,viral:.04,fame:3,blurb:'Film crew, locations and a premiere. Needs Renown level 3.'},
};
export const CONCEPT_FIT=1.1,DIRECTOR_BOOST=1.1;
export const budgetLocked=(s,id)=>{const b=VIDEO_BUDGETS[id];return b?.fame&&fameLevel(s)<b.fame?`Needs Renown level ${b.fame}`:null;};
function videoPlan(s,d){
 const track=songs(s).find(t=>t.id===d.trackId),concept=VIDEO_CONCEPTS[d.concept],budget=VIDEO_BUDGETS[d.budget],studio=studioOf(s);
 const people=track?hires([hire(s,'director',d.directorId),hire(s,'costar',d.costarId)]):[];
 const fits=!!(track&&concept?.fits.includes(track.genre)),director=people.some(h=>h.slot==='director');
 const quality=(budget?.quality||1)*(fits?CONCEPT_FIT:1)*(director?DIRECTOR_BOOST:1);
 const viral=(budget?.viral||0)*(concept?.viral||1);
 const cost=(budget?.cost||0)+hireCost(people),energy=C.ENERGY.createVideo+hireEnergy(people);
 const error=!track?'Choose a song.':C.weeksLeft(s,track)?`“${track.name}” is still in the studio.`:!concept?'Choose a concept.':!budget?'Choose a budget.':budgetLocked(s,d.budget)?budgetLocked(s,d.budget)+'.':s.player.money<cost?`You need ${'$'+cost.toLocaleString('en-US')}.`:s.energy.current<energy?`Not enough energy. You need ${energy}.`:null;
 return {error,track,concept,budget,people,fits,director,quality:Math.round(quality*100)/100,viral:Math.round(viral*1000)/1000,cost,energy,weeks:budget?.weeks||0,location:studio.cityName};
}
export function videoForecast(s,d){
 try{const p=videoPlan(s,d);return {...p,track:p.track?{id:p.track.id,name:p.track.name,genre:p.track.genre}:null,people:p.people.map(h=>({id:h.npc.id,name:h.npc.name,slot:h.slot,fee:h.fee,royalty:h.royalty}))};}
 catch(e){return {error:String(e?.message||e),people:[],quality:1,viral:0,cost:0,energy:0,weeks:0,fits:false,director:false,location:''};}
}
export function shootVideo(s,d){
 const plan=videoPlan(s,d);if(plan.error)fail(plan.error);
 s.player.money-=plan.budget.cost;
 const v=C.createVideo(s,plan.track.id);
 const costar=plan.people.find(h=>h.slot==='costar'),director=plan.people.find(h=>h.slot==='director');
 if(plan.people.length)C.addCollaborators(s,v.id,plan.people.filter(h=>!v.collaborators.some(c=>c.id===h.npc.id)).map(h=>({npcId:h.npc.id,royalty:h.royalty||5})),{energyEach:HIRE_ENERGY});
 Object.assign(v,{concept:d.concept,budget:d.budget,videoQuality:plan.quality,viralChance:plan.viral,readyWeek:s.week+plan.budget.weeks,location:plan.location,director:director?.npc.name||null,costar:costar?.npc.name||null});
 return v;
}
