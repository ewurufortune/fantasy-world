import type {Beat} from './timing';
import type {FramePlan} from './plans';
import type {Backdrop,Extra} from './Stage';
import {sceneFor} from '../star-scenes';
import * as Star from '../../../strategy/classic-star.js';
import {fmt,STREAM_EVENTS} from '../../../strategy/classic-stream.js';
import {VICE_MOVES} from '../../../strategy/classic-data/vice-city.js';
import {CITIES} from '../../../strategy/classic-cities.js';
import {homeRoomOf} from '../../../strategy/classic-vice.js';

// Fantasy World's weekly showcase (strategy/classic-stream-showcase.js picks the moments): each moment as a scene,
// played in the frames the place deeds use (FramePlayer), with a title card before it and the numbers after it.
// Every scene names who, where and what: your companion and patron house on the night, the place, the herald crying it.
const ST:any=Star;
export type ShowcaseCard={kicker:string;title:string;sub:string;colors:[string,string,string];accent:string;big:boolean};
export type ShowcaseStat={label:string;value:string};
/** A scene that ends on a decision instead of Continue: two answers that pull opposite ways (WeeklyShowcase ChoicePanel).
 * `how` is passed to the answer's strategy call (classic-stream-rivals.js answerRival). */
export type ShowcaseChoice={ask:string;call:'rival'|'switch'|'feat';options:{label:string;how:string;tone:'hot'|'cool'}[]};
export type ShowcaseScene={card:ShowcaseCard;plan:FramePlan;result:any;stats:ShowcaseStat[];note?:string;choice?:ShowcaseChoice};

// ---- helpers ----
function hash(s:string){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function rand(seed:string){let x=hash(seed)||1;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};}
const pick=<T,>(list:T[],r:()=>number)=>list[Math.floor(r()*list.length)%list.length];
const sil=(who:string,across:number,d:number,flip?:boolean):Extra=>[who,across,d,flip];
const talk=(seconds=3):Beat=>({action:1,talking:true,seconds});
const num=(n:number)=>Math.round(n||0).toLocaleString('en-US');
const handleOf=(name:string)=>name.toLowerCase().replace(/[^a-z0-9_]/g,'');
// Crowds behind you: onlookers pressing in, packed stands, admirers on a green.
const PHONES:Extra[]=[sil('film-0',-.84,6.4),sil('film-1',.84,6.8,true),sil('cheer-0',-.48,8.2),sil('stand-2',.5,8.6,true),sil('clap-1',.1,9.2)];
const ARENA:Extra[]=[sil('cheer-0',-.86,6.2),sil('cheer-1',.86,6.5,true),sil('clap-0',-.5,7.8),sil('film-0',.52,8,true),sil('cheer-1',-.15,9),sil('stand-3',.24,9.3)];
const LAWN:Extra[]=[sil('cheer-1',-.82,6.8),sil('film-0',.8,7.2,true),sil('stand-1',-.4,8.8),sil('cheer-0',.44,9,true)];
const PLATFORM_NAME:Record<string,string>={twitch:'Westeros',youtube:'Middle-earth',kick:'The Continent'};
const NEWS='The King’s Heralds';
const BOARD={name:'The Bards’ Board',handle:'@bardsboard'};

function plan(p:Partial<FramePlan>&Pick<FramePlan,'kind'|'beats'|'backdrop'>):FramePlan{
 return {caption:'',comments:[],photo:p.kind==='x'||p.kind==='news',heat:1,title:'',sub:'',lines:[],from:'',...p};
}
// Rooms: every deed from home is in your room at The Prancing Pony (a city's own home room elsewhere), the Tourney
// Grounds have their own room, and every other moment uses its place's own room.
const VENUE_ROOMS:Record<string,Backdrop>={knightcenter:'gl-convention',loandepot:'gl-ring',crandon:'gl-pitch',events:'gl-awards'};
/** The room for a place: your room at home, the event's venue, or the place's own room. */
function roomFor(game:any,place:string,kit='hype'):Backdrop{
 if(place==='home')return (homeRoomOf(game?.star?.city) as Backdrop)||'gl-setup';
 if(VENUE_ROOMS[place])return VENUE_ROOMS[place];
 try{return sceneFor(place,kit,ST.homeOf(game).id,undefined,game?.star?.city).location;}catch{return 'street';}
}
const placeName=(id:string)=>{if(id==='home')return 'home';try{return ST.place(id)?.name||id;}catch{return id;}};
const cityLabel=(game:any)=>{try{return ST.cityOf(game)?.name||'the Realms';}catch{return 'the Realms';}};
const homeName=(game:any)=>{try{return ST.homeOf(game)?.name||'your room at The Prancing Pony';}catch{return 'your room at The Prancing Pony';}};

/** What a bannermen milestone opens on the map: the deeds that carry its number and the great event it starts. */
export function openedAt(at:number):string[]{
 const unique=(CITIES as any[]).find(c=>c.id==='vicecity')?.unique||[];
 const moves=[...(VICE_MOVES as any[]),...unique.flatMap((p:any)=>(p.moves||[]).map((m:any)=>({...m,place:p.id})))];
 const out=moves.filter(m=>m.followers===at&&!m.ev).slice(0,3).map(m=>`${m.name.replace(/\{with\}/g,'a friend')} at ${placeName(m.place)}`);
 const e=STREAM_EVENTS.find((x:any)=>x.at===at);
 if(e)out.push(e.awards?`A summons to ${e.name} every December`:`${e.name} at ${placeName(e.place)}`);
 return out;
}

// ---- the Great Quest night ----
const TOURNEY_EVENTS:[string,string][]=[['The quintain, the joust and the melee in one day','the quintain'],['Twelve passes against Ser Brienne’s squires','the lists'],
 ['The melee from first horn to last','the melee'],['Every challenger on the Street of Steel, one after another','the Street of Steel']];
const ROAD_STOPS=['bree','rivendell','hobbiton','minastirith','kingslanding'];
function bigScene(game:any,c:any,name:string):ShowcaseScene{
 const n=c.night,r=rand(`big|${n.week}|${n.format}`),guest=n.guest as string|null,sponsor=n.sponsor as string|null;
 const realm=String(n.platform||'');
 const platform=realm==='Middle-earth'||realm.toLowerCase().includes('you')?'youtube':'twitch';
 const city=cityLabel(game);
 const extra:string[]=[];
 if(guest)extra.push(`${guest.toUpperCase()} RIDES WITH THEM!`,`${guest} and ${name} on one quest, who saw that coming`);
 if(/Honeydukes/.test(sponsor||''))extra.push('another Chocolate Frog for the crowd','they handed me a Honeydukes toffee','a sweetshop patron, on a quest?');
 if(/Wheezes/.test(sponsor||''))extra.push('a Puking Pastille fell out of the saddlebag','the Weasleys’ banner is on the horse');
 if(/Bronn/.test(sponsor||''))extra.push('another toast to Bronn’s wine?','not the Highgarden toast again','Bronn paid for every word of that');
 let room:Backdrop=roomFor(game,'home','sitdown'),crowd:Extra[]|undefined,where=`${homeName(game)}, ${city}`,caption='',chat:string[]=[],beats:Beat[]=[];
 const seated=false,kind:FramePlan['kind']='live';
 switch(n.format){
  case 'premiere':{const [t,spot]=pick(TOURNEY_EVENTS,r);room=roomFor(game,'events','entrance');crowd=ARENA;where=placeName('events');caption=`⚔️ THE TOURNEY RUN: ${t}`;
   chat=['the horns!','here they come','first pass, clean','did you see that lance break','HUZZAH','the stands are on their feet','again, again',`the bit at ${spot}!`,'tell it again'];
   beats=[talk(2.4),{action:7},{action:16},{action:10},{action:42}];break;}
  case 'irl24':{const stop=pick(ROAD_STOPS,r);room=roomFor(game,stop,'hype');crowd=PHONES;where=placeName(stop);
   caption=`THE EAST ROAD · DAY ${2+Math.floor(r()*4)} · ${where}`;
   chat=['still riding','the horse needs a rest','someone give them bread','who is that following you','Weathertop by nightfall','no inn tonight','the Last Bridge next','the crowd at the roadside is growing'];
   beats=[{action:29,seconds:1.3},{action:14},talk(2.4),{action:7},{action:42}];break;}
  case 'charity':{room=roomFor(game,'minastirith','hype');crowd=LAWN;where=placeName('minastirith');caption='THE RELIEF RIDE 💛 every coin of tribute goes to the Houses of Healing';
   chat=['ten gold for the Houses of Healing','the carts keep coming','they did it!','I’m weeping in the market','another cart, ANOTHER','this is why I follow them','proud of every one of us','ten more from me'];
   beats=[talk(2.6),{action:12},{action:16},{action:42}];break;}
  case 'subathon':{const hour=1+Math.floor(r()*11);room=roomFor(game,'castleblack','hype');where=placeName('castleblack');caption=`THE VIGIL ON THE WALL · HOUR ${hour} · the torches still burn`;
   chat=['another rider at the gate','keep the torches lit','nobody sleeps tonight','hour '+hour+' and still standing','twenty new bannermen!','MORE WOOD ON THE FIRE','the wind at the top','dawn soon'];
   beats=[talk(2.4),{action:16},{action:10},{action:42}];break;}
  case 'fightcard':{room=roomFor(game,'novigrad','hype');crowd=ARENA;where=placeName('novigrad');
   caption=`THE GRIFFIN OF WHITE ORCHARD · ${name.toUpperCase()} TAKES THE CONTRACT`;
   chat=['it’s circling','watch the wings','THE STRIKE','did you see that?','down it goes','Geralt would be proud','Novigrad is packed to hear it','best hunt of the year'];
   beats=[{action:29,seconds:1.3},{action:43},{action:16},{action:42}];break;}
  case 'festival':{room=roomFor(game,'kingslanding','hype');crowd=ARENA;where=placeName('kingslanding');
   caption=`THE DRAGON HUNT · ${name.toUpperCase()} OVER THE NARROW SEA`;
   chat=['THE DRAGON','look at the size of it','every hero in the realms is watching','I’M ON THE WALLS, WAVE','this will be sung for a hundred years','back to the Dragonmont!','not a scratch on it','greatest night in the realms'];
   beats=[{action:29,seconds:1.3},{action:14},{action:43},{action:42}];break;}
 }
 const p=plan({kind,beats,backdrop:room,crowd,seated,caption,heat:3,
  comments:[...chat.slice(0,3),...extra.slice(0,2),...chat.slice(3)],variant:'stream',
  views:Math.round((n.viewers||0)/.004),source:{platform,at:'0:00:00'},
  cast:guest?{who:'with',actions:[16,10,42,16]}:undefined});
 const rank=n.rank&&n.rank<=10?`#${n.rank} in ${city}`:'Not in the top 10';
 const stats:ShowcaseStat[]=[{label:'Most onlookers',value:num(n.viewers)},{label:'New bannermen',value:`+${num(n.followers)}`},{label:'From tales',value:`+${num(n.clips)}`},{label:'Most sung-about this week',value:rank}];
 if(n.raised)stats.push({label:'Raised for the Houses of Healing',value:`${num(n.raised)} gold`});
 const withLine=[guest?`with ${guest}`:'',sponsor?`under the patronage of ${sponsor}`:''].filter(Boolean).join(' · ');
 return {plan:p,result:{id:`big-${n.week}`,with:guest,stream:{viewers:n.viewers}},stats,
  note:n.heat?`Your bannermen are angry about ${sponsor}’s patronage.`:undefined,
  card:{kicker:`The Great Quest · ${where}`,title:String(n.name),sub:withLine||`Sung across ${PLATFORM_NAME[platform]}`,colors:['#3b0f4f','#1a0830','#07020f'],accent:platform==='youtube'?'#7fc46b':'#e07a5f',big:true}};
}

// ---- passing your rival ----
function rivalWinScene(game:any,c:any,name:string):ShowcaseScene{
 const pf=PLATFORM_NAME[c.platform]||'Westeros';
 const p=plan({kind:'x',beats:[{action:43},{action:10},{action:42}],backdrop:roomFor(game,'home','sitdown'),heat:4,
  poster:BOARD,
  caption:`${name} has passed ${c.name} in ${pf}. After weeks of back and forth, every tavern says it: ${name} won.`,
  comments:[`${c.name} will never live this down`,`from feud to passing them in a month`,`${name} kept quiet and let the deeds speak`,'the bards have chosen'],
  commenters:['Wren of The Prancing Pony','Hal of the Street of Steel','Maera of Novigrad']});
 return {plan:p,result:{id:`rival-${c.id}`},stats:[{label:`Passed in ${pf}`,value:c.name},{label:'Extra bannermen',value:`+${num(c.bonus)}`}],
  card:{kicker:`The feud · ${pf}`,title:`You passed ${c.name}`,sub:'The feud is over. You won it.',colors:['#4a2a06','#221203','#0b0601'],accent:'#ffd24d',big:true}};
}

// ---- a bannermen milestone ----
function milestoneScene(game:any,c:any,name:string):ShowcaseScene{
 const at=c.at as number,label=at>=1e6?`${fmt(at)}`:num(at);
 const opened=openedAt(at);
 const home=roomFor(game,'home','sitdown');
 const beats:Beat[]=[{action:42},{action:10},{action:16}];
 let p:FramePlan;
 if(at>=1e6)p=plan({kind:'news',beats:[{action:14},{action:43},{action:42}],backdrop:home,heat:5,from:NEWS,
  title:`${name} Passes ${fmt(at)} Bannermen`,sub:`${name} rides among the greatest names of ${PLATFORM_NAME[game?.stream?.platform]||'Westeros'}`,
  lines:[`${NEWS} · Hear ye`,`${name} is summoned to the Tourney of the Hand at King’s Landing`,'Crowds gathered in the square at Bree to celebrate']});
 else if(at>=1e5)p=plan({kind:'x',beats,backdrop:home,heat:4,poster:BOARD,
  caption:`${name} has passed ${label} bannermen, one of the fastest-rising heroes in ${cityLabel(game)} this season.`,
  comments:['well earned','I saw them when two hundred stood watching, so proud',`${name} to a million by midsummer`,'the long road paid off'],commenters:['Corin of the Gondor gate','Wren of The Prancing Pony','Hal of the Street of Steel']});
 else p=plan({kind:'igStory',beats,backdrop:home,heat:2,caption:`${label} bannermen. I can hardly believe it. Thank you, all of you`,tag:homeName(game),
  comments:['you deserve it!','with you since the first day','ten thousand next']});
 return {plan:p,result:{id:`milestone-${at}`},stats:[{label:'Bannermen',value:num(c.total||at)}],note:opened.length?`New on the map: ${opened.join(' · ')}`:undefined,
  card:{kicker:'Milestone',title:`${label} bannermen`,sub:at>=1e5?'The great bards are singing about you now.':'The common room roared.',colors:['#0c3d3a','#07222a','#030e12'],accent:'#4fe3c1',big:at>=1e4}};
}

// ---- a great event opens in the Realms ----
const EVENT_NEWS:Record<string,[string,string,string]>={
 nightmarket:['Bilbo Baggins Throws A Birthday Party In Hobbiton','A pavilion on the Party Field, and fireworks from Gandalf himself','The Bywater Road is full of carts all week'],
 twitchcon:['The Quidditch Final Comes To Hogwarts','The Holyhead Harpies against the Chudley Cannons, Lee Jordan on commentary','The Hogsmeade carriages are full by dawn'],
 fightnight:['Elrond Calls A Council In Rivendell','Elves, Dwarves and Men gather on the Council terrace','The Ford of Bruinen is watched day and night'],
 charitymatch:['Priscilla Sings At The Chameleon','Dandelion opens the cabaret for two weeks of The Wolven Storm','Every bench in Novigrad’s cabaret is spoken for'],
 carshow:['The Beacons Of Gondor Are Lit','The fires run from Amon Dîn to the borders of Rohan','The gates of Minas Tirith stay open all night'],
};
function eventScene(game:any,c:any,name:string):ShowcaseScene{
 const at=placeName(c.place),back=c.edition>1;
 let p:FramePlan;
 if(c.id==='worldtour')p=plan({kind:'igStory',beats:[{action:29,seconds:1.3},{action:14},{action:46,seconds:1.4}],backdrop:roomFor(game,'cairparavel','entrance'),crowd:LAWN.slice(0,3),heat:3,
  caption:'The four thrones are ready. The Coronation at Cair Paravel begins',tag:at,comments:['the fauns are dancing already','save me a place on the lawn','long live the kings and queens']});
 else{const [head,sub,ticker]=EVENT_NEWS[c.id]||[`${c.name} Opens At ${at}`,`Heroes expected all ${c.weeks===3?'three':'two'} weeks`,`Crowds expected around ${at}`];
  p=plan({kind:'news',beats:[{action:29,seconds:1.3},{action:23},{action:14},{action:7}],backdrop:roomFor(game,c.place,'hype'),crowd:c.id==='twitchcon'||c.id==='fightnight'?PHONES:LAWN,heat:3,from:NEWS,
   title:back?`${c.name} Is Back, Bigger Than Last Year`:head,sub:back?`Year ${c.edition} at ${at}`:sub,
   lines:[`${NEWS} · Hear ye, from ${at}`,ticker,`Heroes already arrived: ${name} seen at the gate`]});}
 return {plan:p,result:{id:`event-${c.id}`},stats:[{label:'Where',value:at},{label:'Runs for',value:`${c.weeks} weeks`}],
  note:`Ride to ${at} on the map while it’s on: it has deeds you can only do during ${c.name}.`,
  card:{kicker:back?`Back for year ${c.edition}`:'This week in the Realms',title:back?`${c.name} is back`:`${c.name} is on`,sub:`At ${at} for ${c.weeks} weeks`,colors:['#0b2a5c','#071634','#020814'],accent:'#8fd0ff',big:false}};
}

// ---- a rival calls you out ----
function calloutPost(said:string,you:string){
 if(/sword arm/.test(said))return `${you} is a sellsword who chases songs and has no sword arm. I said what I said.`;
 if(/laughed/.test(said))return `heard the tale of ${you}'s last deed in a Novigrad tavern and couldn't stop laughing`;
 if(/stole/.test(said))return `strange how ${you} fights exactly the way I do, move for move`;
 if(/paid men/.test(said))return `${you}'s bannermen are paid men. they'd run at the first arrow`;
 if(/last a week/.test(said))return `${you} wouldn't last a week on the road I ride. not one week.`;
 if(/broke your word/.test(said))return `${you} broke their word on a hunt, and every inn in Bree should know it`;
 return `somebody tell ${you} to stop using my name to fill the benches`;
}
function calloutScene(game:any,c:any,name:string):ShowcaseScene{
 // Answered right here, at the end of the scene: clap back or make up. Only while that call-out is still open.
 const open=game?.stream?.rival?.id===c.id&&game.stream.rival.status==='callout';
 const p=plan({kind:'x',beats:[{action:41},{action:11,talking:true},{action:8}],backdrop:roomFor(game,'home','sitdown'),heat:4,
  poster:{name:c.name,handle:'@'+handleOf(c.name)},caption:calloutPost(String(c.said||''),name),
  comments:['oh, it’s on',`${name} had better answer tonight`,'pull up a bench'],commenters:['Wren of The Prancing Pony','Maera of Novigrad','Hal of the Street of Steel']});
 return {plan:p,result:{id:`callout-${c.id}`},stats:[{label:'Called out by',value:c.name}],
  choice:open?{ask:`Every tavern in the Realms is waiting for your answer to ${c.name}.`,call:'rival',options:[{label:'Answer them before the crowd',how:'clapback',tone:'hot'},{label:`Offer ${c.name} a ride together`,how:'makeup',tone:'cool'}]}:undefined,
  card:{kicker:'Feud',title:`${c.name} called you out`,sub:'Every tavern heard it.',colors:['#5a0f17','#2a070b','#0e0204'],accent:'#ff6b6b',big:false}};
}

// ---- another realm’s crown wants your oath ----
const money=(n:number)=>n>=1e6?`${fmt(n)} gold`:`${num(n)} gold`;
function switchScene(game:any,c:any,name:string):ShowcaseScene{
 const to=PLATFORM_NAME[c.to]||'The Continent',from=PLATFORM_NAME[c.leave]||'Westeros',big=c.tier>=2;
 const offer=game?.stream?.switchOffer,open=!!offer&&offer.tier===c.tier&&offer.from===c.to;
 const headline=`${to} Offers ${name} ${money(c.bonus)} To Leave ${from}’s Banner`;
 const p=big?plan({kind:'news',beats:[{action:14},talk(2.4),{action:43}],backdrop:roomFor(game,'home','sitdown'),heat:5,from:c.outlet,
   title:headline,sub:`${c.who} (${c.role}) made the offer in person`,
   lines:[`${c.outlet} · Urgent`,`${Math.round(c.share*100)}% of ${name}’s bannermen expected to follow`,`The crown of ${from} has sent no word`]})
  :plan({kind:'x',beats:[{action:41},talk(2.2),{action:8}],backdrop:roomFor(game,'home','sitdown'),heat:4,poster:{name:c.outlet,handle:'@'+handleOf(c.outlet)},
   caption:`WORD FROM THE ROAD: ${to} has offered ${name} ${money(c.bonus)} and a ${c.weeks}-week oath to leave ${from}.`,
   comments:[`${name} under ${to}’s banner, imagine it`,`don’t leave ${from}!`,'take the gold. TAKE THE GOLD',`${to}’s taverns are already singing their name`],commenters:['Maera of Novigrad','Corin of the Gondor gate','Wren of The Prancing Pony']});
 return {plan:p,result:{id:`switch-${c.to}-${c.tier}`},
  stats:[{label:'Gold for your oath',value:money(c.bonus)},{label:'Sworn for',value:`${c.weeks} weeks`},{label:'Bannermen who’d follow',value:`${Math.round(c.share*100)}%`},{label:`Your bannermen in ${from}`,value:fmt(c.followers||0)}],
  note:c.pitch,
  choice:open?{ask:`${c.who} wants an answer tonight.`,call:'switch',options:[{label:`Swear to ${to}`,how:'accept',tone:'hot'},{label:`Stay under ${from}’s banner`,how:'decline',tone:'cool'}]}:undefined,
  card:{kicker:big?`${c.outlet} · Urgent`:'An offer',title:`${to} wants your oath`,sub:`${money(c.bonus)} to ride under ${to}’s banner, and only ${to}’s`,colors:c.to==='kick'?['#123d06','#0a2004','#030a01']:['#2c1260','#170a33','#07030f'],accent:c.to==='kick'?'#53FC18':'#b48cff',big}};
}

// ---- an ally sends their crowd to you ----
function raidScene(game:any,c:any,name:string):ShowcaseScene{
 const p=plan({kind:'live',beats:[talk(2.2),{action:23},{action:16},{action:10}],backdrop:roomFor(game,'home','sitdown'),heat:2,variant:'stream',
  caption:'tales by the fire · late night',views:Math.round(c.viewers/.004),source:{platform:(game?.stream?.platform==='youtube'?'youtube':'twitch'),at:'2:41:10'},
  comments:[`${c.name.toUpperCase()}’S CROWD IS HERE`,`${c.name} sent us`,`greetings from ${c.name}'s fire`,'who is this hero','this tale is actually good','I’ll ride with you','the whole crowd came','welcome, friends']});
 return {plan:p,result:{id:`raid-${c.id}`},stats:[{label:'Sent by',value:c.name},{label:'New bannermen',value:`+${num(c.gained)}`}],
  card:{kicker:'At the end of their feast',title:`${c.name} sent their crowd to you`,sub:`Everyone at their fire came through your door.`,colors:['#2a1460','#150a33','#06030f'],accent:'#b48cff',big:false}};
}

// ---- banishment lifted, the scandal dying down ----
function comebackScene(game:any,c:any,name:string):ShowcaseScene{
 const pf=PLATFORM_NAME[c.platform||game?.stream?.platform]||'Westeros';
 if(c.type==='unbanned'){
  const p=plan({kind:'live',beats:[{action:43},talk(2.2),{action:42}],backdrop:roomFor(game,'home','sitdown'),heat:3,variant:'stream',
   caption:`HOME TO ${pf.toUpperCase()}`,views:Math.round(Math.max(60,(game?.stream?.followers?.[c.platform]||1000)*.03)/.004),source:{platform:c.platform==='youtube'?'youtube':'twitch',at:'0:00:12'},
   comments:['THEY’RE BACK','the exile is over','we waited for you','behave this time','not the Sept roof again','welcome home']});
  return {plan:p,result:{id:`unban-${c.week}`},stats:[],card:{kicker:'Banishment lifted',title:`${pf} lifted your banishment`,sub:'Your first deed back.',colors:['#123a1c','#0a2010','#030c05'],accent:'#6cf08f',big:false}};
 }
 const p=plan({kind:'igStory',beats:[talk(2),{action:2},{action:14}],backdrop:roomFor(game,'home','sitdown'),heat:1,
  caption:'Thank you to everyone who stood by me. Back on the road tonight',tag:homeName(game),comments:['we never left','the return','see you on the road']});
 return {plan:p,result:{id:`heat-${c.week}`},stats:[],card:{kicker:'Old news',title:'The scandal died down',sub:'The taverns have moved on.',colors:['#1d2b3a','#101a24','#05090d'],accent:'#9fc3e6',big:false}};
}

/** One showcase moment as a scene, or null if it can't be shown. */
// ---- a feat: the tourney day (classic-feats.js) ----
const STARS=(r:number)=>r<1?'½':`${Math.floor(r)}${r%1?'½':''}`;
const STAT_WORD:Record<string,string>={fame:'Renown',celebrity:'Patronage',starQuality:'Gracefulness'};
/** A pilgrimage stop: the shrine, the crowd that came, its offerings and blessing; the last one brings you home. */
function stopScene(game:any,c:any,name:string):ShowcaseScene{
 const who=c.heraldId||null,home=!!c.home;
 const p=plan({kind:'news',beats:[{action:29,seconds:1.3},{action:home?43:14},{action:16},{action:42}],backdrop:roomFor(game,c.place,'hype'),crowd:LAWN,heat:home?4:3,from:NEWS,
  title:home?`${name} Comes Home From ${c.name}`:`${name} Kneels At ${c.stopName}`,
  sub:[c.where,c.patron?`Sent by ${c.patron}`:''].filter(Boolean).join(' · '),
  lines:[`${NEWS} · Word from ${c.where}`,home?`${c.stops} shrines walked`:`Stop ${c.stop+1} of ${c.stops}`,home&&c.rating!=null?`Rated ${STARS(c.rating)} of 10 stars`:'Pilgrims crowd the steps to see you'],
  cast:who?{who:'with',actions:[16,10,42,16]}:undefined});
 const stats:ShowcaseStat[]=[{label:home?'Home again':'Stop',value:`${c.stop+1} of ${c.stops}`},{label:'Offerings',value:c.won?`${num(c.won)} gold`:'None'},
  home&&c.rating!=null?{label:'Rating',value:`${STARS(c.rating)} ★`}:{label:`${STAT_WORD[c.stat]||'Blessing'} XP`,value:`+${c.xp}`},
  home?{label:'Talk this week',value:num(c.talk||0)}:{label:'Next stop',value:c.nextWhere||'Home'}];
 const choice:ShowcaseChoice|undefined=c.choice?{ask:c.choice.ask,call:'feat',options:c.choice.options.map((o:any,i:number)=>({label:o.label,how:o.how,tone:i?'cool':'hot'}))}:undefined;
 return {plan:p,result:{id:`feat-${c.key}-${c.stop}`,with:who},stats,choice,note:c.title?`You are now ${c.title}.`:undefined,
  card:{kicker:`Go on a Pilgrimage · ${c.where}`,title:home?`Home from ${c.name}`:c.stopName,sub:home?(c.title||`${c.stops} shrines`):`Stop ${c.stop+1} of ${c.stops}`,colors:['#2a2340','#16122a','#07050f'],accent:'#d9c27a',big:home}};
}
/** The feast night: your hall full (or not), who came, and the seat at your right hand. */
function feastScene(game:any,c:any,name:string):ShowcaseScene{
 const who=c.heraldId||null,n=(c.came||[]).length,full=n>=Math.max(1,c.invited-1);
 const p=plan({kind:'news',beats:[{action:29,seconds:1.3},{action:16},{action:42},{action:43}],backdrop:roomFor(game,c.place,'party'),crowd:n?ARENA:undefined,heat:full?5:n?3:1,from:NEWS,
  title:n?`${name} Hosts ${c.name}`:`An Empty Hall For ${name}`,
  sub:`${c.hall}, ${c.where}`,
  lines:[`${NEWS} · Word from ${c.where}`,n?`${n} of ${c.invited} guests came`:'The ravens came back unanswered',`Rated ${STARS(c.rating)} of 10 stars`],
  cast:who?{who:'with',actions:[42,16,10,42]}:undefined});
 const honour=c.honour?(()=>{try{return (Star as any).celebrity(c.honour)?.name?.replace(/\s*\(.*\)$/,'')||'';}catch{return '';}})():'';
 const stats:ShowcaseStat[]=[{label:'Guests came',value:`${n} of ${c.invited}`},{label:'Patronage XP',value:`+${num(c.patronage||0)}`},{label:'Rating',value:`${STARS(c.rating)} ★`},{label:'Talk this week',value:num(c.talk||0)}];
 const choice:ShowcaseChoice|undefined=c.choice?{ask:c.choice.ask,call:'feat',options:c.choice.options.map((o:any,i:number)=>({label:o.label,how:o.how,tone:i?'cool':'hot'}))}:undefined;
 return {plan:p,result:{id:`feat-${c.key}`,with:who},stats,choice,note:undefined,
  card:{kicker:`Host a Grand Feast · ${c.where}`,title:c.name,sub:honour?`Guest of honour: ${honour}`:`${c.hall}`,colors:['#3a1f0c','#1e1006','#0a0502'],accent:'#e8b04a',big:full}};
}
function featScene(game:any,c:any,name:string):ShowcaseScene{
 if(c.kind==='pilgrimage')return stopScene(game,c,name);
 if(c.kind==='feast')return feastScene(game,c,name);
 const won=c.placing==='champion',herald=c.herald||null;
 const head=won?`${name} Wins ${c.name}`:c.placing==='final'?`${name} Rides In The Final At ${c.name}`:c.placing==='four'?`${name} Reaches The Last Four At ${c.name}`:`${name} Falls Early At ${c.name}`;
 const p=plan({kind:'news',beats:[{action:29,seconds:1.3},{action:14},{action:won?43:16},{action:42}],backdrop:roomFor(game,'kingslanding','entrance'),crowd:ARENA,heat:won?5:3,from:NEWS,
  title:head,sub:[c.patron?`In the colours of ${c.patron}`:'',herald?`${herald} cried them in`:''].filter(Boolean).join(' · ')||'The lists outside the Mud Gate',
  lines:[`${NEWS} · Hear ye, from the Tourney Grounds`,won?'The stands are on their feet':'The stands rise for the last tilt',`Rated ${STARS(c.rating)} of 10 stars`],
  cast:herald?{who:'with',actions:[16,10,42,16]}:undefined});
 const stats:ShowcaseStat[]=[{label:'Placing',value:c.placingName},{label:'Purse',value:c.won?`${num(c.won)} gold`:'None'},{label:'Rating',value:`${STARS(c.rating)} ★`},{label:'Talk this week',value:num(c.talk||0)}];
 const choice:ShowcaseChoice|undefined=c.choice?{ask:c.choice.ask,call:'feat',options:c.choice.options.map((o:any,i:number)=>({label:o.label,how:o.how,tone:i?'hot':'cool'}))}:undefined;
 return {plan:p,result:{id:`feat-${c.key}`,with:herald},stats,choice,note:undefined,
  card:{kicker:`Enter a Tournament · King’s Landing`,title:won?`Champion of ${c.name}`:`${c.placingName} at ${c.name}`,sub:c.patron?`In the colours of ${c.patron}`:'Under your own banner',colors:['#4a1a0a','#221008','#0b0502'],accent:'#e0a442',big:won}};
}

export function showcaseScene(game:any,c:any,name:string):ShowcaseScene|null{
 try{
  switch(c?.type){
   case 'feat':return featScene(game,c,name);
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
