export type ReachBoost={id:string;reason:string;people:number;uses:number;writtenSongId?:string};
export type WrittenSong={id:string;title:string;recordedId?:string};
export type Release={writtenId?:string;id:string;title:string;kind:'song'|'album';quality:number;tracks:string[];released:boolean;streams:number;audience:number;boosts:string[]};
export type BookingPass={id:string;venueId:string;reason:string;used:boolean};
export type ConcertBooking={id:string;venueId:string;attendance:number;played:string[];status:'scheduled'|'finished';active?:{writtenId:string;startedAt:number};earnedCash:number;paidCash?:number;earnedReach:number};
export const concertVenues=[{id:'first-stage',name:'Sunset Room · Opening slot',capacity:80,maxSongs:3},{id:'club-stage',name:'Westside Live',capacity:300,maxSongs:4},{id:'headline-stage',name:'Grand Pavilion',capacity:1200,maxSongs:5}];
export const performanceDurationMs=15000;
export type Career={storyCompleted?:string[];concertTutorialSeen?:boolean;storyIntros?:string[];relationships?:Record<string,number>;dialogueChoices?:Record<string,string>;bookingPasses?:BookingPass[];concerts?:ConcertBooking[];opening?:{mission:number;beat:number;version?:number};questVisits?:string[];cash:number;mental:number;energy:number;baseReach:number;boosts:ReachBoost[];writtenSongs:WrittenSong[];music:Release[];posts:{id:string;author:string;text:string}[];nextId:number;notice:string};
export function initialCareer():Career{return {cash:2500,mental:75,energy:100,baseReach:10,boosts:[{id:'radio-starter',reason:'Local radio introduction',people:1500,uses:2},{id:'buzz-starter',reason:'Early social buzz',people:750,uses:1}],writtenSongs:[{id:'written-1',title:'First Light'},{id:'written-2',title:'After Midnight'},{id:'written-3',title:'My Own Way'}],music:[],posts:[{id:'welcome',author:'Nightwave Radio',text:'New voices, new music. Who should we be listening to?'}],nextId:1,notice:''};}
export const careerActions=[
 {id:'unwind',label:'Take a break',energy:5,cash:25,description:'Restore 20 mental.'},
 {id:'work',label:'Work a shift',energy:20,cash:0,description:'Earn $150; lose 5 mental.'},
 {id:'radio',label:'Radio interview',energy:15,cash:0,description:'+1,500 reach, available for 2 releases.'},
 {id:'show',label:'Play a local set',energy:25,cash:0,description:'Earn $200; +800 reach for 2 releases.'},
] as const;
const clamp=(n:number)=>Math.max(0,Math.min(100,n));
export const qualityFromMental=(mental:number)=>Math.round((1+clamp(mental)/25)*10)/10;
export const availableReach=(s:Career)=>s.baseReach+s.boosts.filter(b=>b.uses>0).reduce((n,b)=>n+b.people,0);
export function boostApplies(s:Career,m:Release,b:ReachBoost){
 if(!b.writtenSongId)return true;
 return m.kind==='song'?m.writtenId===b.writtenSongId:m.tracks.some(id=>s.music.some(t=>t.id===id&&t.writtenId===b.writtenSongId));
}
export function releasePreview(s:Career,m:Release,boostIds:string[]){
 const chosen=s.boosts.filter(b=>b.uses>0&&boostIds.includes(b.id)&&boostApplies(s,m,b));
 const general=s.baseReach+chosen.filter(b=>!b.writtenSongId).reduce((n,b)=>n+b.people,0);
 const specific=chosen.filter(b=>b.writtenSongId).reduce((n,b)=>n+b.people,0);
 const audience=general+specific;
 const streams=Math.round((general*(m.kind==='album'?m.tracks.length:1)+specific)*(.4+m.quality*.32));
 return {audience,streams,chosen};
}
export type CareerAction={type:'schedule-concert';passId:string}|{type:'start-performance';concertId:string;writtenId:string}|{type:'complete-performance';concertId:string}|{type:'finish-concert';concertId:string}|{type:'activity';id:string}|{type:'record';writtenId:string}|{type:'album';title:string;tracks:string[]}|{type:'release';id:string;boostIds:string[]}|{type:'post';text:string};
function requireResources(s:Career,energy:number,cash:number){if(s.energy<energy)throw new Error(`You need ${energy} energy.`);if(s.cash<cash)throw new Error(`You need $${cash}.`);}
function titleOf(title:string){const text=title.trim();if(!text)throw new Error('Give your music a title first.');return text.slice(0,60);}
export function applyCareer(s:Career,a:CareerAction,now=Date.now()):Career{
 if(!s.writtenSongs)s={...s,writtenSongs:initialCareer().writtenSongs};
 const id=String(s.nextId),next={...s,nextId:s.nextId+1,notice:''};
 if(a.type==='schedule-concert'){
  if(s.concerts?.some(c=>c.status==='scheduled'))throw new Error('Finish your booked show first.');
  const pass=s.bookingPasses?.find(p=>p.id===a.passId&&!p.used);
  const venue=concertVenues.find(v=>v.id===pass?.venueId);
  if(!pass||!venue)throw new Error('Choose an unused booking pass.');
  if(!s.writtenSongs.length)throw new Error('You need a written song to perform.');
  const attendance=Math.min(venue.capacity,Math.max(Math.round(venue.capacity*.25),Math.round(s.baseReach*.25)));
  return {...next,bookingPasses:s.bookingPasses!.map(p=>p.id===pass.id?{...p,used:true}:p),concerts:[...(s.concerts??[]),{id,venueId:venue.id,attendance,played:[],status:'scheduled',earnedCash:0,paidCash:0,earnedReach:0}],notice:'Your next available venue slot is booked. Choose your first song.'};
 }
 if(a.type==='start-performance'||a.type==='complete-performance'||a.type==='finish-concert'){
  const concert=s.concerts?.find(c=>c.id===a.concertId&&c.status==='scheduled');
  const venue=concertVenues.find(v=>v.id===concert?.venueId);
  if(!concert||!venue)throw new Error('No active booking.');
  const update=(c:ConcertBooking)=>s.concerts!.map(old=>old.id===c.id?c:old);
  if(a.type==='start-performance'){
   if(concert.active)throw new Error('A song is already playing.');
   if(concert.played.length>=venue.maxSongs)throw new Error('Your set is complete.');
   if(!s.writtenSongs.some(w=>w.id===a.writtenId)||concert.played.includes(a.writtenId))throw new Error('Choose a song you have not played in this set.');
   requireResources(s,5,0);
   return {...next,energy:s.energy-5,concerts:update({...concert,active:{writtenId:a.writtenId,startedAt:now}}),notice:''};
  }
  if(a.type==='finish-concert'){
   if(concert.active||!concert.played.length)throw new Error('Complete at least one song first.');
   return {...next,cash:s.cash+concert.earnedCash-(concert.paidCash??concert.earnedCash),concerts:update({...concert,status:'finished',paidCash:concert.earnedCash}),notice:`Show complete! $${concert.earnedCash} earned and ${concert.earnedReach} song-specific reach.`};
  }
  if(!concert.active||now-concert.active.startedAt<performanceDurationMs)throw new Error('The song has not finished yet.');
  const song=s.writtenSongs.find(w=>w.id===concert.active!.writtenId)!;
  const cash=Math.round(50+concert.attendance*.65),people=Math.round(concert.attendance*1.5);
  const played=[...concert.played,song.id];
  const total=concert.earnedCash+cash,finished=played.length>=venue.maxSongs;
  return {...next,cash:s.cash+(finished?total-(concert.paidCash??concert.earnedCash):0),boosts:[...s.boosts,{id:'live-'+id,reason:`${song.title} · ${venue.name}`,people,uses:1,writtenSongId:song.id}],concerts:update({...concert,active:undefined,played,earnedCash:total,paidCash:finished?total:(concert.paidCash??concert.earnedCash),earnedReach:concert.earnedReach+people,status:played.length>=venue.maxSongs?'finished':'scheduled'}),notice:''};
 }
 if(a.type==='activity'){
  const activity=careerActions.find(x=>x.id===a.id);if(!activity)throw new Error('Unknown action.');requireResources(s,activity.energy,activity.cash);
  next.energy=s.energy-activity.energy;next.cash=s.cash-activity.cash;
  if(a.id==='unwind')next.mental=clamp(s.mental+20);
  if(a.id==='work'){next.cash+=150;next.mental=clamp(s.mental-5);}
  if(a.id==='show')next.cash+=200;
  if(a.id==='radio'||a.id==='show')next.boosts=[...s.boosts,{id,reason:a.id==='radio'?'Radio interview':'Local live set',people:a.id==='radio'?1500:800,uses:2}];
  return {...next,notice:activity.label+' completed.'};
 }
 if(a.type==='record'){
  const written=s.writtenSongs.find(song=>song.id===a.writtenId);
  if(!written||written.recordedId)throw new Error('Choose an unrecorded written song.');
  const title=written.title;requireResources(s,15,100);
  return {...next,cash:s.cash-100,energy:s.energy-15,writtenSongs:s.writtenSongs.map(song=>song.id===written.id?{...song,recordedId:id}:song),music:[...s.music,{id,writtenId:written.id,title,kind:'song',quality:qualityFromMental(s.mental),tracks:[],released:false,streams:0,audience:0,boosts:[]}],notice:`“${title}” recorded. Choose your reach boosts when you release it.`};
 }
 if(a.type==='album'){
  const title=titleOf(a.title);const tracks=[...new Set(a.tracks)];const songs=tracks.map(t=>s.music.find(m=>m.id===t&&m.kind==='song'));
  if(songs.length<2||songs.some(m=>!m))throw new Error('Select at least two recorded songs.');requireResources(s,20,200);
  const quality=Math.round(songs.reduce((n,m)=>n+m!.quality,0)/songs.length*10)/10;
  return {...next,cash:s.cash-200,energy:s.energy-20,music:[...s.music,{id,title,kind:'album',quality,tracks,released:false,streams:0,audience:0,boosts:[]}],notice:`“${title}” assembled and ready to release.`};
 }
 if(a.type==='release'){
  const music=s.music.find(m=>m.id===a.id);if(!music||music.released)throw new Error('That project is already released or unavailable.');
  const preview=releasePreview(s,music,a.boostIds);
  return {...next,boosts:s.boosts.map(b=>preview.chosen.some(c=>c.id===b.id)?{...b,uses:b.uses-1}:b),music:s.music.map(m=>m.id===a.id?{...m,released:true,streams:preview.streams,audience:preview.audience,boosts:preview.chosen.map(b=>b.reason)}:m),posts:[{id,author:'Music feed',text:`Out now: ${music.title}. ${preview.streams.toLocaleString()} launch streams!`},...s.posts],notice:`“${music.title}” released — ${preview.streams.toLocaleString()} streams.`};
 }
 const text=a.text.trim();if(!text)throw new Error('Write a post first.');requireResources(s,5,0);
 return {...next,energy:s.energy-5,boosts:[...s.boosts,{id,reason:'Post on X buzz',people:250,uses:1}],posts:[{id,author:'You',text:text.slice(0,280)},...s.posts],notice:'Posted. +250 reach for one release.'};
}
export function careerChart(s:Career,kind:'song'|'album',artist:string){
 const limit=kind==='song'?100:200;
 const names=['Taylor Swift','Beyoncé','The Weeknd','Drake','Billie Eilish','Dua Lipa'];
 const examples=Array.from({length:limit},(_,i)=>({id:'sample-'+i,title:['After Midnight','City Lights','Gold Rush','Blue Horizon','All Night','First Light'][i%6]+(i>=6?' '+(Math.floor(i/6)+1):''),artist:names[i%6],streams:Math.round((kind==='song'?80000:300000)/Math.pow(i+1,.95)),player:false}));
 return [...examples,...s.music.filter(m=>m.released&&m.kind===kind).map(m=>({id:m.id,title:m.title,artist,streams:m.streams,player:true}))].sort((a,b)=>b.streams-a.streams).slice(0,limit);
}
