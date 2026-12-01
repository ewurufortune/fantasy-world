import type {Beat} from './timing';
import type {FramePlan} from './plans';
import type {Backdrop,Extra} from './Stage';
import {sceneFor} from '../star-scenes';
import * as Star from '../../../strategy/classic-star.js';
import {fmt,STREAM_EVENTS} from '../../../strategy/classic-stream.js';
import {VICE_MOVES} from '../../../strategy/classic-data/vice-city.js';
import {CITIES} from '../../../strategy/classic-cities.js';
import {homeRoomOf} from '../../../strategy/classic-vice.js';

// Streamer Life's weekly showcase (strategy/classic-stream-showcase.js picks the moments): each moment as a scene,
// played in the frames the place actions use (FramePlayer), with a title card before it and the numbers after it.
// Every scene names who, where and what: your guest and sponsor on the night, the venue, the outlet posting it.
const ST:any=Star;
export type ShowcaseCard={kicker:string;title:string;sub:string;colors:[string,string,string];accent:string;big:boolean};
export type ShowcaseStat={label:string;value:string};
/** A scene that ends on a decision instead of Continue: two answers that pull opposite ways (WeeklyShowcase ChoicePanel).
 * `how` is passed to the answer's strategy call (classic-stream-rivals.js answerRival). */
export type ShowcaseChoice={ask:string;call:'rival'|'switch';options:{label:string;how:string;tone:'hot'|'cool'}[]};
export type ShowcaseScene={card:ShowcaseCard;plan:FramePlan;result:any;stats:ShowcaseStat[];note?:string;choice?:ShowcaseChoice};

// ---- helpers ----
function hash(s:string){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rand(seed:string){let x=hash(seed)||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
const pick=<T,>(list:T[],r:()=>number)=>list[Math.floor(r()*list.length)%list.length];
const sil=(who:string,across:number,d:number,flip?:boolean):Extra=>[who,across,d,flip];
const talk=(seconds=3):Beat=>({action:1,talking:true,seconds});
const num=(n:number)=>Math.round(n||0).toLocaleString('en-US');
const handleOf=(name:string)=>name.toLowerCase().replace(/[^a-z0-9_]/g,'');
// Crowds behind you: phones up at a venue, a packed arena, fans on a lawn.
const PHONES:Extra[]=[sil('film-0',-.84,6.4),sil('film-1',.84,6.8,true),sil('cheer-0',-.48,8.2),sil('stand-2',.5,8.6,true),sil('clap-1',.1,9.2)];
const ARENA:Extra[]=[sil('cheer-0',-.86,6.2),sil('cheer-1',.86,6.5,true),sil('clap-0',-.5,7.8),sil('film-0',.52,8,true),sil('cheer-1',-.15,9),sil('stand-3',.24,9.3)];
const LAWN:Extra[]=[sil('cheer-1',-.82,6.8),sil('film-0',.8,7.2,true),sil('stand-1',-.4,8.8),sil('cheer-0',.44,9,true)];
const PLATFORM_NAME:Record<string,string>={twitch:'Twitch',youtube:'YouTube',kick:'Kick'};
const NEWS='WSVN 7News';

function plan(p:Partial<FramePlan>&Pick<FramePlan,'kind'|'beats'|'backdrop'>):FramePlan{
 return {caption:'',comments:[],photo:p.kind==='x'||p.kind==='news',heat:1,title:'',sub:'',lines:[],from:'',...p};
}
// Going Live's own rooms: every stream from home is at your setup (a streamer city's own home room abroad), and the
// events have their venues: TwitchCon's show floor, the Misfits ring, the charity match pitch, the Arsht Center stage.
// Your own fight card and festival use the places' own rooms instead: the ring and the stage carry Misfits' and the
// Streamer Awards' signs.
const VENUE_ROOMS:Record<string,Backdrop>={knightcenter:'gl-convention',loandepot:'gl-ring',crandon:'gl-pitch',events:'gl-awards'};
/** The room for a place: your stream setup at home, the event's venue, or the place's own room. */
function roomFor(game:any,place:string,kit='hype'):Backdrop{
 if(place==='home')return (homeRoomOf(game?.star?.city) as Backdrop)||'gl-setup';
 if(VENUE_ROOMS[place])return VENUE_ROOMS[place];
 try{return sceneFor(place,kit,ST.homeOf(game).id,undefined,game?.star?.city).location;}catch{return 'street';}
}
const placeName=(id:string)=>{if(id==='home')return 'home';try{return ST.place(id)?.name||id;}catch{return id;}};
const cityLabel=(game:any)=>{try{return ST.cityOf(game)?.name||'Miami';}catch{return 'Miami';}};
const homeName=(game:any)=>{try{return ST.homeOf(game)?.name||'your place';}catch{return 'your place';}};

/** What a follower milestone opens on the map: the actions that carry its number and the event it starts. */
export function openedAt(at:number):string[]{
 const unique=(CITIES as any[]).find(c=>c.id==='vicecity')?.unique||[];
 const moves=[...(VICE_MOVES as any[]),...unique.flatMap((p:any)=>(p.moves||[]).map((m:any)=>({...m,place:p.id})))];
 const out=moves.filter(m=>m.followers===at&&!m.ev).slice(0,3).map(m=>`${m.name.replace(/\{with\}/g,'a friend')} at ${placeName(m.place)}`);
 const e=STREAM_EVENTS.find((x:any)=>x.at===at);
 if(e)out.push(e.awards?`An invitation to ${e.name} every December`:`${e.name} at ${placeName(e.place)}`);
 return out;
}

// ---- the Big Stream night ----
const PREMIERES:[string,string][]=[['I Lived On The Metromover For 24 Hours','the Metromover'],['Eating Every Cuban Sandwich At Versailles','Versailles'],
 ['I Got Trained By A Real Boxer At Overtown Boxing Club','the boxing club'],['Racing Strangers At Homestead-Miami Speedway','the speedway'],
 ['Surviving A Night At Jungle Island','Jungle Island'],['I Bowled 300 At Bird Bowl (Almost)','Bird Bowl'],['Swimming At Venetian Pool Before It Opens','Venetian Pool'],
 ['Sneaking Into Miami Worldcenter At 3 AM','Worldcenter']];
const IRL_STOPS=['versailles','metromover','bayfront','designdistrict','crandon'];
function bigScene(game:any,c:any,name:string):ShowcaseScene{
 const n=c.night,r=rand(`big|${n.week}|${n.format}`),guest=n.guest as string|null,sponsor=n.sponsor as string|null;
 const platform=String(n.platform||'Twitch').toLowerCase().includes('you')?'youtube':'twitch';
 const city=cityLabel(game);
 const extra:string[]=[];
 if(guest)extra.push(`${guest.toUpperCase()} IS HERE??`,`${guest} x ${name} was not on my bingo card`);
 if(sponsor==='G Fuel')extra.push('G Fuel ad read #4 💀','what flavour is that','code in bio for G Fuel fr');
 if(sponsor==='Secretlab')extra.push('the Secretlab chair is actually clean','chair reveal W');
 if(sponsor==='RAID: Shadow Legends')extra.push('a RAID ad?? in 2026?? 🤨','skipping the RAID read','bro took the RAID money');
 let room:Backdrop=roomFor(game,'home','sitdown'),crowd:Extra[]|undefined,where=`${homeName(game)}, ${city}`,caption='',chat:string[]=[],beats:Beat[]=[];
 const seated=false,kind:FramePlan['kind']='live';
 switch(n.format){
  case 'premiere':{const [t,spot]=pick(PREMIERES,r);caption=`🔴 PREMIERE: ${t}`;
   chat=['10','9','8','3','2','1','🎬 IT’S LIVE','THE INTRO','the editing went crazy','who edited this??','chat we are in the video 😭','premiere gang',`the part at ${spot} 💀`,'REPLAY THAT'];
   beats=[talk(2.4),{action:7},{action:16},{action:10},{action:42}];break;}
  case 'irl24':{const stop=pick(IRL_STOPS,r);room=roomFor(game,stop,'hype');crowd=PHONES;where=placeName(stop);
   caption=`24 HOURS IN ${city.toUpperCase()} · HOUR ${17+Math.floor(r()*6)} · ${where}`;
   chat=['HOUR 17 AND STILL GOING','the camera guy needs a raise','someone get them a cafecito','who is that behind you lol','IRL KING','sleep is for the weak','Miami is undefeated','the crowd is growing 😭'];
   beats=[{action:29,seconds:1.3},{action:14},talk(2.4),{action:7},{action:42}];break;}
  case 'charity':{caption='12 HOURS FOR ST. JUDE 💛 every tip goes to the kids';
   chat=['$50 for St. Jude','the donation bar 😭','we hit the goal??','I’m crying at work','new goal NEW GOAL','this is why I watch','proud of this community fr','another $100 from me'];
   beats=[talk(2.6),{action:12},{action:16},{action:42}];break;}
  case 'subathon':{const day=2+Math.floor(r()*9);caption=`SUBATHON DAY ${day} · timer ${10+Math.floor(r()*60)}:${String(Math.floor(r()*60)).padStart(2,'0')}:${String(Math.floor(r()*60)).padStart(2,'0')}`;
   chat=['+1 sub +30s','THE TIMER IS GOING UP','we are never letting this end','day '+day+' and still sane??','gifted 20 🎁','ADD MORE TIME','the timer said no','sleep stream when'];
   beats=[talk(2.4),{action:16},{action:10},{action:42}];break;}
  case 'fightcard':{room='sl-loandepot';crowd=ARENA;where=placeName('loandepot');
   caption=`${name.toUpperCase()} FIGHT NIGHT · LIVE FROM ${where.toUpperCase()}`;
   chat=['WALKOUT MUSIC GOES HARD','the main event 🔥','KNOCKOUT','did you see that??','ref stop it 😭','PPV quality for free','loanDepot is PACKED','best card of the year'];
   beats=[{action:29,seconds:1.3},{action:43},{action:16},{action:42}];break;}
  case 'festival':{room='sl-arsht';crowd=ARENA;where=placeName('events');
   caption=`${name.toUpperCase()}FEST · LIVE FROM THE ${where.toUpperCase()}`;
   chat=['THE STAGE IS INSANE','EVERY STREAMER IN MIAMI IS HERE','the Arsht has never been this loud','I’M IN THE CROWD WAVE AT ME','this is history','main stage next 🔥','the production budget 😭','best night in streaming'];
   beats=[{action:29,seconds:1.3},{action:14},{action:43},{action:42}];break;}
 }
 const p=plan({kind,beats,backdrop:room,crowd,seated,caption,heat:3,
  comments:[...chat.slice(0,3),...extra.slice(0,2),...chat.slice(3)],variant:'stream',
  views:Math.round((n.viewers||0)/.004),source:{platform,at:'0:00:00'},
  cast:guest?{who:'with',actions:[16,10,42,16]}:undefined});
 const rank=n.rank&&n.rank<=10?`#${n.rank} in ${city}`:'Not top 10';
 const stats:ShowcaseStat[]=[{label:'Peak viewers',value:num(n.viewers)},{label:'New followers',value:`+${num(n.followers)}`},{label:'From clips',value:`+${num(n.clips)}`},{label:'Most-watched this week',value:rank}];
 if(n.raised)stats.push({label:'Raised for St. Jude',value:`$${num(n.raised)}`});
 const withLine=[guest?`with ${guest}`:'',sponsor?`presented by ${sponsor}`:''].filter(Boolean).join(' · ');
 return {plan:p,result:{id:`big-${n.week}`,with:guest,stream:{viewers:n.viewers}},stats,
  note:n.heat?`The ${sponsor} sponsorship has chat angry with you.`:undefined,
  card:{kicker:`Saturday night · ${where}`,title:`Your ${String(n.name).toLowerCase()}`,sub:withLine||`Live on ${PLATFORM_NAME[platform]}`,colors:['#3b0f4f','#1a0830','#07020f'],accent:platform==='youtube'?'#ff4d4d':'#b48cff',big:true}};
}

// ---- passing your rival ----
function rivalWinScene(game:any,c:any,name:string):ShowcaseScene{
 const pf=PLATFORM_NAME[c.platform]||'Twitch';
 const p=plan({kind:'x',beats:[{action:43},{action:10},{action:42}],backdrop:roomFor(game,'home','sitdown'),heat:4,
  poster:{name:'Dexerto',handle:'@Dexerto'},
  caption:`${name} has officially passed ${c.name} on the ${pf} board. After weeks of back and forth, chat is calling it: ${name} won.`,
  comments:[`${c.name} is never living this down`,`from beef to passing them in a month is crazy`,`${name} stayed quiet and let the numbers talk`,'the ratio is real'],
  commenters:['jakeslucky','streamerbans','miami.clips']});
 return {plan:p,result:{id:`rival-${c.id}`},stats:[{label:`Passed on ${pf}`,value:c.name},{label:'Bonus followers',value:`+${num(c.bonus)}`}],
  card:{kicker:`The ${pf} board`,title:`You passed ${c.name}`,sub:'The beef is over. You won it.',colors:['#4a2a06','#221203','#0b0601'],accent:'#ffd24d',big:true}};
}

// ---- a follower milestone ----
function milestoneScene(game:any,c:any,name:string):ShowcaseScene{
 const at=c.at as number,label=at>=1e6?`${fmt(at)}`:num(at);
 const opened=openedAt(at);
 const home=roomFor(game,'home','sitdown');
 const beats:Beat[]=[{action:42},{action:10},{action:16}];
 let p:FramePlan;
 if(at>=1e6)p=plan({kind:'news',beats:[{action:14},{action:43},{action:42}],backdrop:home,heat:5,from:NEWS,
  title:`${cityLabel(game)} Streamer Hits ${fmt(at)} Followers`,sub:`${name} joins the city's biggest names on ${PLATFORM_NAME[game?.stream?.platform]||'Twitch'}`,
  lines:[`${NEWS} · Live`,`${name} is now invited to the Streamer Awards at the Arsht Center`,'Fans gathered outside to celebrate']});
 else if(at>=1e5)p=plan({kind:'x',beats,backdrop:home,heat:4,poster:{name:'Dexerto',handle:'@Dexerto'},
  caption:`${name} just passed ${label} followers, one of the fastest-growing streamers in ${cityLabel(game)} right now.`,
  comments:['deserved fr','watched them at 200 viewers, so proud',`${name} to a million by summer`,'the grind paid off'],commenters:['kaicenatclips','miami.clips','streamerbans']});
 else p=plan({kind:'igStory',beats,backdrop:home,heat:2,caption:`${label} followers?? chat I’m actually crying 😭 thank you`,tag:homeName(game),
  comments:['you deserve it!!','been here since day 1','next stop 10K 🚀']});
 return {plan:p,result:{id:`milestone-${at}`},stats:[{label:'Followers',value:num(c.total||at)}],note:opened.length?`New on the map: ${opened.join(' · ')}`:undefined,
  card:{kicker:'Milestone',title:`${label} followers`,sub:at>=1e5?'The big accounts are posting about you now.':'Chat went off.',colors:['#0c3d3a','#07222a','#030e12'],accent:'#4fe3c1',big:at>=1e4}};
}

// ---- an event opens in the city ----
const EVENT_NEWS:Record<string,[string,string,string]>={
 nightmarket:['Ultra Takes Over Bayfront Park','Three stages on Biscayne Bay all weekend','Biscayne Blvd closed from NE 1st to NE 6th St'],
 twitchcon:['TwitchCon Fills The Knight Center','Booths, panels and fans from across the country downtown','Expect crowds on the Metromover all week'],
 fightnight:['Misfits Boxing Brings A Creator Card To loanDepot park','Weigh-ins Friday, fights Saturday in Little Havana','Tickets nearly gone for the main event'],
 charitymatch:['Sidemen Charity Match Lands On Crandon Park Beach','YouTubers vs streamers on Key Biscayne, every dollar to charity','Rickenbacker Causeway traffic heavy all weekend'],
 carshow:['Cleetus And Cars Roars Into Homestead-Miami Speedway','Drag passes and burnout pits all weekend in Homestead','Earplugs recommended, says the speedway'],
};
function eventScene(game:any,c:any,name:string):ShowcaseScene{
 const at=placeName(c.place),back=c.edition>1;
 let p:FramePlan;
 if(c.id==='worldtour')p=plan({kind:'igStory',beats:[{action:29,seconds:1.3},{action:14},{action:46,seconds:1.4}],backdrop:roomFor(game,'mia','entrance'),crowd:LAWN.slice(0,3),heat:3,
  caption:'London → Lagos → Tokyo → Rio. The World IRL Tour starts now ✈️',tag:at,comments:['TAKE ME WITH YOU','London better be ready','the vlogs are going to be insane']});
 else{const [head,sub,ticker]=EVENT_NEWS[c.id]||[`${c.name} Opens At ${at}`,`Creators expected all ${c.weeks===3?'three':'two'} weeks`,`Crowds expected around ${at}`];
  p=plan({kind:'news',beats:[{action:29,seconds:1.3},{action:23},{action:14},{action:7}],backdrop:roomFor(game,c.place,'hype'),crowd:c.id==='twitchcon'||c.id==='fightnight'?PHONES:LAWN,heat:3,from:NEWS,
   title:back?`${c.name} Is Back, Bigger Than Last Year`:head,sub:back?`Year ${c.edition} at ${at}`:sub,
   lines:[`${NEWS} · Live from ${at}`,ticker,`Streamers already on site: ${name} spotted near the entrance`]});}
 return {plan:p,result:{id:`event-${c.id}`},stats:[{label:'Where',value:at},{label:'Runs for',value:`${c.weeks} weeks`}],
  note:`Go to ${at} on the map while it’s on: it has actions you can only stream during ${c.name}.`,
  card:{kicker:back?`Back for year ${c.edition}`:'This week in Miami',title:back?`${c.name} is back`:`${c.name} is on`,sub:`At ${at} for ${c.weeks} weeks`,colors:['#0b2a5c','#071634','#020814'],accent:'#8fd0ff',big:false}};
}

// ---- a rival calls you out ----
function calloutPost(said:string,you:string){
 if(/clip farmer/.test(said))return `${you} is a clip farmer with no personality. I said what I said.`;
 if(/laughed/.test(said))return `watched ${you}'s last stream for ten minutes and couldn't stop laughing 💀`;
 if(/copied/.test(said))return `funny how ${you}'s whole format looks exactly like mine 🤔`;
 if(/bots/.test(said))return `${you}'s viewers are bots. check the chat, it's the same four accounts`;
 if(/last a week/.test(said))return `${you} wouldn't last a week doing what I do. not one week.`;
 return `somebody tell ${you} to stop using my name for views`;
}
function calloutScene(game:any,c:any,name:string):ShowcaseScene{
 // Answered right here, at the end of the scene: clap back or make up. Only while that call-out is still open.
 const open=game?.stream?.rival?.id===c.id&&game.stream.rival.status==='callout';
 const p=plan({kind:'x',beats:[{action:41},{action:11,talking:true},{action:8}],backdrop:roomFor(game,'home','sitdown'),heat:4,
  poster:{name:c.name,handle:'@'+handleOf(c.name)},caption:calloutPost(String(c.said||''),name),
  comments:['oh it’s on',`${name} better respond tonight`,'grab the popcorn 🍿'],commenters:['streamerbans','dramaalert','miami.clips']});
 return {plan:p,result:{id:`callout-${c.id}`},stats:[{label:'Called out by',value:c.name}],
  choice:open?{ask:`The whole timeline is waiting for your answer to ${c.name}.`,call:'rival',options:[{label:'Clap back, live',how:'clapback',tone:'hot'},{label:`Offer ${c.name} a make-up collab`,how:'makeup',tone:'cool'}]}:undefined,
  card:{kicker:'Beef',title:`${c.name} called you out`,sub:'The whole timeline saw it.',colors:['#5a0f17','#2a070b','#0e0204'],accent:'#ff6b6b',big:false}};
}

// ---- the other platform wants you ----
const money=(n:number)=>n>=1e6?`$${fmt(n)}`:`$${num(n)}`;
function switchScene(game:any,c:any,name:string):ShowcaseScene{
 const to=PLATFORM_NAME[c.to]||'Kick',from=PLATFORM_NAME[c.leave]||'Twitch',big=c.tier>=2;
 const offer=game?.stream?.switchOffer,open=!!offer&&offer.tier===c.tier&&offer.from===c.to;
 const headline=`${to} Offers ${name} ${money(c.bonus)} To Leave ${from}`;
 const p=big?plan({kind:'news',beats:[{action:14},talk(2.4),{action:43}],backdrop:roomFor(game,'home','sitdown'),heat:5,from:c.outlet,
   title:headline,sub:`${c.who} (${c.role}) made the offer in person`,
   lines:[`${c.outlet} · Breaking`,`${Math.round(c.share*100)}% of ${name}’s audience expected to follow`,`${from} has not commented`]})
  :plan({kind:'x',beats:[{action:41},talk(2.2),{action:8}],backdrop:roomFor(game,'home','sitdown'),heat:4,poster:{name:c.outlet,handle:'@'+handleOf(c.outlet)},
   caption:`REPORT: ${to} has offered ${name} ${money(c.bonus)} and a ${c.weeks}-week exclusive to leave ${from}.`,
   comments:[`${name} on ${to} would be crazy`,`don’t leave ${from} 😭`,'take the bag. TAKE THE BAG',`${to} chat is already spamming the emote`],commenters:['streamerbans','miami.clips','kickclips']});
 return {plan:p,result:{id:`switch-${c.to}-${c.tier}`},
  stats:[{label:'Signing bonus',value:money(c.bonus)},{label:'Exclusive for',value:`${c.weeks} weeks`},{label:'Followers who’d come',value:`${Math.round(c.share*100)}%`},{label:`Your ${from} followers`,value:fmt(c.followers||0)}],
  note:c.pitch,
  choice:open?{ask:`${c.who} wants an answer tonight.`,call:'switch',options:[{label:`Sign with ${to}`,how:'accept',tone:'hot'},{label:`Stay on ${from}`,how:'decline',tone:'cool'}]}:undefined,
  card:{kicker:big?`${c.outlet} · Breaking`:'An offer',title:`${to} wants you`,sub:`${money(c.bonus)} to stream on ${to}, and only ${to}`,colors:c.to==='kick'?['#123d06','#0a2004','#030a01']:['#2c1260','#170a33','#07030f'],accent:c.to==='kick'?'#53FC18':'#b48cff',big}};
}

// ---- an ally's raid ----
function raidScene(game:any,c:any,name:string):ShowcaseScene{
 const p=plan({kind:'live',beats:[talk(2.2),{action:23},{action:16},{action:10}],backdrop:roomFor(game,'home','sitdown'),heat:2,variant:'stream',
  caption:'just chatting · late night',views:Math.round(c.viewers/.004),source:{platform:(game?.stream?.platform==='youtube'?'youtube':'twitch'),at:'2:41:10'},
  comments:[`RAID FROM ${c.name.toUpperCase()} 🔥`,`${c.name} sent us`,`hi from ${c.name}'s chat 👋`,'who is this streamer','ok this stream is actually good','followed 🫡','the raid is HUGE','welcome raiders']});
 return {plan:p,result:{id:`raid-${c.id}`},stats:[{label:'Raided by',value:c.name},{label:'New followers',value:`+${num(c.gained)}`}],
  card:{kicker:'End of their stream',title:`${c.name} raided you`,sub:`Their whole chat came through the door.`,colors:['#2a1460','#150a33','#06030f'],accent:'#b48cff',big:false}};
}

// ---- getting your channel back, the controversy blowing over ----
function comebackScene(game:any,c:any,name:string):ShowcaseScene{
 const pf=PLATFORM_NAME[c.platform||game?.stream?.platform]||'Twitch';
 if(c.type==='unbanned'){
  const p=plan({kind:'live',beats:[{action:43},talk(2.2),{action:42}],backdrop:roomFor(game,'home','sitdown'),heat:3,variant:'stream',
   caption:`WE'RE BACK ON ${pf.toUpperCase()}`,views:Math.round(Math.max(60,(game?.stream?.followers?.[c.platform]||1000)*.03)/.004),source:{platform:c.platform==='youtube'?'youtube':'twitch',at:'0:00:12'},
   comments:['THEY’RE BACK','the unban arc','we waited 😭','behave this time lol','ban speedrun any%?','welcome back']});
  return {plan:p,result:{id:`unban-${c.week}`},stats:[],card:{kicker:'Suspension over',title:`${pf} gave your channel back`,sub:'First stream back.',colors:['#123a1c','#0a2010','#030c05'],accent:'#6cf08f',big:false}};
 }
 const p=plan({kind:'igStory',beats:[talk(2),{action:2},{action:14}],backdrop:roomFor(game,'home','sitdown'),heat:1,
  caption:'thank you to everyone who stuck around. back to normal tonight 🤍',tag:homeName(game),comments:['we never left','the comeback','see you tonight']});
 return {plan:p,result:{id:`heat-${c.week}`},stats:[],card:{kicker:'Old news',title:'The controversy blew over',sub:'Chat moved on.',colors:['#1d2b3a','#101a24','#05090d'],accent:'#9fc3e6',big:false}};
}

/** One showcase moment as a scene, or null if it can't be shown. */
export function showcaseScene(game:any,c:any,name:string):ShowcaseScene|null{
 try{
  switch(c?.type){
   case 'big':return bigScene(game,c,name);
   case 'rival-win':return rivalWinScene(game,c,name);
   case 'milestone':return milestoneScene(game,c,name);
   case 'event':return eventScene(game,c,name);
   case 'callout':return calloutScene(game,c,name);
   case 'switch-offer':return switchScene(game,c,name);
   case 'raid':return raidScene(game,c,name);
   case 'unbanned':case 'heat-cleared':return comebackScene(game,c,name);
  }
 }catch(e){console.warn('showcase',e);}
 return null;
}
