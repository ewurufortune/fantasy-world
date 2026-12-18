// Fantasy World's Feats (Fortune, December 2026; design: the "Tournament, Crusade and Feast" doc): the big things you
// plan weeks ahead. They run on Essential Popstar 2's release engine with its numbers:
//  - Entourage = a song's collaborators: each one adds 8 to 15 Craft (classic.js metacriticScores) and takes a share of
//    the purse, the way a collaborator takes royalties.
//  - Enter 1 to 6 weeks ahead = schedule a release (classic-promo.js SCHEDULE); 3+ weeks ahead starts you on +20
//    Readiness, Popstar's announce bonus.
//  - Preparation deeds = promo moves before release: small 15, medium 30, big 60 Readiness; a repeat counts half, a third
//    time nothing (classic-promo.js PROMO_SIZE, REPEAT). Edge = Popstar's launch multiplier on that Readiness
//    (classic-market.js hypeMult).
//  - The event week plays as a scene at Next Week. Then a 2-week Telling window (classic-promo.js PROMO_WINDOW), where
//    deeds add Talk instead of Edge.
//  - Talk = streams: every week, from your onlookers (Renown floor x Momentum), the showing's quality and a week-one rush,
//    fading x0.7 a week, pouring Renown XP in. A ballad can catch on (Popstar's viral roll, x Patronage luck).
//  - Rating = Pitchfork: once, from the same Craft and Edge, shown in stars: half a star to 10, in half steps.
// State: s.feats = {plan (the one you're preparing, or null), done (every finished feat, newest first), choice (a
// decision waiting in this week's scene, or null)}.
import {internals as I} from './classic.js';
import {mail} from './classic-career.js';
import {audience,hypeMult} from './classic-market.js';
import * as Star from './classic-star.js';
import {guestFacts,guestChance} from './classic-love.js';

export const SCHEDULE={min:1,max:6,announceWeeks:3,announceBonus:20};
export const SIZE={small:15,medium:30,big:60};
const REPEAT=[1,.5,0];
export const WINDOW_WEEKS=2;
const TALK_WEEKS=12;
const ENTRY_ENERGY=20;
const HERALD='The King’s Heralds';

// ---- the feats ----
/** Who can fill each role. `share` is their cut of the purse (percent). */
export const FEATS={
 tourney:{id:'tourney',name:'The Maidenday Tourney',verb:'Enter a Tournament',where:'the Tourney Grounds outside the Mud Gate of King’s Landing',place:'events',
  patronTitle:'Your colours',
  patrons:[{id:'stark',name:'House Stark',who:'vc_sansa',line:'Grey direwolf on white'},{id:'lannister',name:'House Lannister',who:'vc_tyrion',line:'Gold lion on crimson'},{id:'targaryen',name:'House Targaryen',who:'vc_daenerys',line:'Red dragon on black'}],
  patronShare:10,
  roles:[
   {id:'squire',name:'Squire',choices:['vc_podrick','vc_pippin','vc_trumpkin'],share:5,perk:'Preparation deeds cost less energy'},
   {id:'master',name:'Master-at-arms',choices:['vc_brienne','vc_jaime','vc_vesemir'],share:15,perk:'+2 Craft for each Gracefulness deed while you prepare'},
   {id:'armourer',name:'Armourer',choices:['vc_hal','vc_gimli','vc_zoltan'],share:10,perk:'Opens Fergus Graem’s armour fitting in Novigrad'},
   {id:'herald',name:'Herald',choices:['vc_dandelion','vc_priscilla','vc_luna'],share:10,perk:'A bigger first week of Talk'},
  ],
  fee:[100,500,2500,12000,50000],purse:[800,4000,20000,100000,400000]},
 // A pilgrimage is Popstar's tour: you pick the stops, and each stop plays as its own scene, one a week.
 pilgrimage:{id:'pilgrimage',name:'The Road of Shrines',verb:'Go on a Pilgrimage',where:'the shrines of the Realms',place:'events',
  patronTitle:'Who sends you',
  patrons:[{id:'rivendell',name:'Elrond of Rivendell',who:'vc_elrond',line:'Lord of the Last Homely House'},{id:'hogwarts',name:'Minerva McGonagall',who:'vc_mcgonagall',line:'Headmistress of Hogwarts'},{id:'cairparavel',name:'King Caspian',who:'vc_caspian',line:'King of Narnia at Cair Paravel'}],
  patronShare:10,
  roles:[
   {id:'guide',name:'Guide',choices:['vc_aragorn','vc_faramir','vc_ciri'],share:10,perk:'Bigger crowds at every stop'},
   {id:'provisioner',name:'Provisioner',choices:['vc_samwise','vc_hot-pie','vc_rosmerta'],share:5,perk:'The road wearies you half as much'},
   {id:'protector',name:'Protector',choices:['vc_brienne','vc_boromir','vc_lambert'],share:10,perk:'The Old Forest holds no danger for you'},
   {id:'chronicler',name:'Chronicler',choices:['vc_bilbo','vc_samwell','vc_frodo'],share:5,perk:'Half a star more on the Rating'},
  ],
  fee:[60,300,1500,7000,30000],purse:[300,1500,7500,40000,150000]},
 // A feast is Popstar's party: you are the host. You hire the hall and the household; the guests are the prize.
 feast:{id:'feast',name:'Your Grand Feast',verb:'Host a Grand Feast',where:'your hall',place:'events',
  patrons:[],patronShare:0,
  roles:[
   {id:'cook',name:'Cook',choices:['vc_hot-pie','vc_samwise','vc_rosmerta'],share:0,perk:'Cooking deeds count double while you prepare'},
   {id:'steward',name:'Steward',choices:['vc_butterbur','vc_varys','vc_tumnus'],share:0,perk:'+5% on every guest’s odds of coming'},
   {id:'minstrel',name:'Minstrel',choices:['vc_dandelion','vc_priscilla','vc_pippin'],share:0,perk:'A bigger first week of Talk'},
  ],
  // Each of the household is paid a wage instead of a share; the hall's hire is the entry fee.
  wage:[40,200,1000,5000,20000],fee:[150,800,4000,20000,80000],purse:[0,0,0,0,0]},
};
/** The halls you can hire, with the crowd each pulls (+12% on those guests' odds) and its hire against the tier fee. */
export const HALLS=[
 {id:'party-field',name:'The Party Field',where:'Hobbiton',place:'hobbiton',feast:'The Feast on the Party Field',pull:null,all:.04,hire:.6,line:'Lanterns in the party tree, room for everyone'},
 {id:'great-hall',name:'The Great Hall',where:'Winterfell',place:'winterfell',feast:'The Feast in the Great Hall of Winterfell',pull:'westeros',hire:1,line:'Westeros comes to Winterfell'},
 {id:'hall-of-fire',name:'The Hall of Fire',where:'Rivendell',place:'rivendell',feast:'The Feast in the Hall of Fire',pull:'middleearth',hire:1.2,line:'Elves and the folk of Middle-earth'},
 {id:'three-broomsticks',name:'The Three Broomsticks',where:'Hogsmeade',place:'hogsmeade',feast:'The Feast at The Three Broomsticks',pull:'wizarding',hire:.8,line:'Every witch and wizard in Hogsmeade'},
 {id:'chameleon',name:'The Chameleon',where:'Novigrad',place:'club',feast:'The Feast at The Chameleon',pull:'continent',hire:.9,line:'Witchers, mages and bards of the Continent'},
];
export const hallOf=id=>HALLS.find(x=>x.id===id)||null;
export const MAX_GUESTS=8;
const GUEST_WEIGHT={D:.3,C:.5,B:.8,A:1.2,S:1.8};
export const SEATING={ask:'Cersei and Sansa both expect the seat at your right hand',options:[
 {how:'cersei',label:'Seat Cersei Lannister',line:'House Lannister will remember it.'},{how:'sansa',label:'Seat Sansa Stark',line:'The North remembers.'}]};
/** The pilgrimage's shrines, in the order the map shows them. `stat`: the blessing's XP. `tier`: opens at that tier. */
export const STOPS=[
 {id:'heart-tree',name:'The Heart Tree',where:'Winterfell',place:'winterfell',stat:'starQuality',line:'The godswood’s weirwood, its red leaves'},
 {id:'great-sept',name:'The Great Sept of Baelor',where:'King’s Landing',place:'kingslanding',stat:'celebrity',line:'Seven towers on Visenya’s Hill'},
 {id:'white-tree',name:'The White Tree',where:'Minas Tirith',place:'minastirith',stat:'fame',line:'The Court of the Fountain'},
 {id:'narsil',name:'The Shards of Narsil',where:'Rivendell',place:'rivendell',stat:'starQuality',line:'The broken sword of Elendil'},
 {id:'eternal-fire',name:'The Temple of the Eternal Fire',where:'Novigrad',place:'novigrad',stat:'celebrity',line:'Temple Isle, where the flame never sleeps'},
 {id:'stone-table',name:'The Stone Table',where:'The Lantern Waste',place:'lanternwaste',stat:'starQuality',line:'Cracked in two on the hill of Aslan’s How'},
 {id:'sammath-naur',name:'The Sammath Naur',where:'Mount Doom',place:'mountdoom',stat:'fame',line:'The Cracks of Doom, at the end of every road',tier:4,big:true},
];
export const stopOf=id=>STOPS.find(x=>x.id===id)||null;
export const STOP_COUNT={min:2,max:5};
const ROAD_WEARY=20;// energy the road takes each week you're on it (half with a provisioner)
export const ROADS=[{how:'forest',label:'Through the Old Forest',line:'Tom Bombadil’s warning rings in your ears.'},{how:'road',label:'Keep to the East Road',line:'The long way, with everyone else.'}];
export const KINDS=Object.keys(FEATS);

/** Placings, best first: share of the purse and how much Renown and Talk they bring. */
export const PLACINGS=[
 {id:'champion',name:'Champion',share:1,fame:4,talk:1.5},
 {id:'final',name:'Finalist',share:.4,fame:2.5,talk:1.1},
 {id:'four',name:'Last four',share:.15,fame:1.5,talk:.9},
 {id:'early',name:'Out early',share:0,fame:.8,talk:.6},
];

// Deeds on the map that prepare for a feat (before it) or tell of it (in the Telling window). Ids are the map's move ids.
// `only`: a deed that exists just for this, so it only shows while it can do something.
export const PREP={
 'vc.events.tilt':{kinds:['tourney'],size:'medium'},
 'novigrad.armour':{kinds:['tourney'],size:'big',only:true,needs:'armourer'},
 'kingslanding.syrio':{kinds:['tourney'],size:'small'},
 'castleblack.quintain':{kinds:['tourney'],size:'medium',only:true},
 'winterfell.yard':{kinds:['tourney'],size:'small'},
 'minastirith.pelennor':{kinds:['tourney'],size:'medium'},
 'kaermorhen.spar':{kinds:['tourney'],size:'big'},
 'kaermorhen.gauntlet':{kinds:['tourney'],size:'small'},
 'cairparavel.lists':{kinds:['tourney'],size:'medium',only:true},
 'hogsmeade.gladrags':{kinds:['tourney'],size:'small',only:true},
 'kaermorhen.stables':{kinds:['tourney','pilgrimage'],size:'small',only:true},
 'vc.club.entrance-song':{kinds:['tourney'],size:'medium',only:true,big:'vc_dandelion'},
 // The road (the pilgrimage design's preparation list; existing deeds where the place already has one).
 'hobbiton.bag-end':{kinds:['pilgrimage'],size:'medium'},
 'bree.ranger':{kinds:['pilgrimage'],size:'medium'},
 'rivendell.library':{kinds:['pilgrimage'],size:'small'},
 'minastirith.archives':{kinds:['pilgrimage'],size:'small'},
 'lanternwaste.tumnus':{kinds:['pilgrimage'],size:'small'},
 'minastirith.houses-of-healing':{kinds:['pilgrimage'],size:'small'},
 'cairparavel.maps':{kinds:['pilgrimage'],size:'medium',only:true},
 'lanternwaste.provisions':{kinds:['pilgrimage'],size:'medium',only:true,bigRole:'provisioner'},
 // The feast (the design's list, on deeds the map already has).
 'vc.home.cook':{kinds:['feast'],size:'medium',bigRole:'cook'},
 'vc.club.stage':{kinds:['feast'],size:'medium',bigRole:'minstrel'},
 'winterfell.great-hall':{kinds:['feast'],size:'medium'},
 'hobbiton.pumpkin':{kinds:['feast'],size:'small'},
 'novigrad.harbour':{kinds:['feast'],size:'small'},
 'hogsmeade.broomsticks':{kinds:['feast'],size:'small'},
};
export const TELL={
 'vc.club.ballad':{kinds:['tourney','pilgrimage','feast'],size:'big',only:true},
 'rivendell.hall-of-fire':{kinds:['tourney','pilgrimage','feast'],size:'medium'},
 'hogwarts.quibbler':{kinds:['tourney'],size:'medium',only:true},
 'hobbiton.lay-prize':{kinds:['tourney'],size:'big',only:true,champion:true},
 'kingslanding.flea-bottom':{kinds:['tourney','feast'],size:'small'},
 'bree.tell-tale':{kinds:['tourney','pilgrimage','feast'],size:'small',only:true},
 'hogwarts.guest-lecture':{kinds:['pilgrimage'],size:'big'},
 'hobbiton.bag-end':{kinds:['pilgrimage'],size:'medium'},
};
export const isFeatOnly=id=>!!(PREP[id]?.only||TELL[id]?.only);

// ---- state ----
export function ensureFeats(s){
 const f=s.feats||(s.feats={});
 if(f.plan===undefined)f.plan=null;
 f.done=Array.isArray(f.done)?f.done:[];
 if(f.choice===undefined)f.choice=null;
 f.shrines=Array.isArray(f.shrines)?f.shrines:[];
 return f;
}
const tierOf=s=>{try{return Math.max(0,Math.min(4,Star.artistTier(s)));}catch{return 0;}};
const nameOf=id=>{try{return Star.celebrity(id)?.name||'';}catch{return '';}};
/** A person's plain name: the locals carry their job in brackets ("Hal (Smith on the Street of Steel)"). */
export const shortName=id=>nameOf(id).replace(/\s*\(.*\)$/,'');
const sqLevel=s=>{try{return Star.level(s,'starQuality');}catch{return 1;}};
const patronageLevel=s=>{try{return Star.level(s,'celebrity');}catch{return 1;}};
const hash=t=>{let h=2166136261;for(const ch of String(t))h=Math.imul(h^ch.charCodeAt(0),16777619)>>>0;return h;};
const unit=t=>(hash(t)%100000)/100000;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

/** The feat being prepared, the one on the road, and the last finished one still in its Telling window. */
export const planOf=(s,kind)=>{const p=ensureFeats(s).plan;return p&&(!kind||p.kind===kind)?p:null;};
export const lastOf=(s,kind)=>ensureFeats(s).done.find(d=>!kind||d.kind===kind)||null;
export const inWindow=(s,d)=>!!d&&s.week>=d.week&&s.week<=d.week+WINDOW_WEEKS;

// ---- asking people to ride with you ----
/** The odds someone says yes to a role: how well you know them, how far above you they are, and your Patronage
 * (+2.5% a level, as Popstar's guests). Everyone in a role can be asked, so a newcomer still finds a squire. */
export function askOdds(s,id){
 let g;try{g=guestFacts(s,id);}catch{g={step:0,gap:0,tie:null};}
 if(g.tie==='feud')return .03;
 const c=.62+.1*g.step-(g.gap>0?g.gap*(g.step>=2?.06:.13):g.gap*.06)+.025*(patronageLevel(s)-1)+(g.clique==='mate'?.1:0);
 return clamp(c,.05,.97);
}
export const oddsWord=c=>c>=.85?'Sure to say yes':c>=.6?'Likely':c>=.35?'Maybe':c>=.15?'Long shot':'Unlikely';
/** Their answer this week. It stays the same all week, so asking twice doesn't change it. */
export const saysYes=(s,id)=>unit(`ask:${s.week}:${id}:${s.player?.name||''}`)<askOdds(s,id);

// ---- planning ----
/** What each of a feast's household is paid. */
export const wageFor=s=>FEATS.feast.wage[tierOf(s)];
export const feeFor=(s,kind,plan)=>{
 const F=FEATS[kind],t=tierOf(s);if(kind!=='feast')return F.fee[t];
 const hall=hallOf(plan?.hall),staff=Object.values(plan?.team||{}).filter(Boolean).length;
 return Math.round(F.fee[t]*(hall?.hire??1))+staff*F.wage[t];
};
export const purseFor=(s,kind)=>FEATS[kind].purse[tierOf(s)];
const memberCraft=8+7/2;// a member's expected Craft (8 to 15)
const BASE_CRAFT=45+17/2;// the base roll's expected value (45 to 62)
/** Craft before the rolls: what the planner shows. */
function expectedCraft(s,plan){
 const team=Object.values(plan.team||{}).filter(Boolean).length;
 return BASE_CRAFT+team*memberCraft+(sqLevel(s)-1)*2+Math.min(10,plan.drills||0);
}
export const edgeOf=readiness=>hypeMult(readiness);
export const edgePct=readiness=>Math.round((hypeMult(readiness)-1)*100);
const crownOdds=power=>clamp((power-80)/100,.03,.9);
/** The chance of the crown for a plan as it stands (the rolls at their average). */
export const crownChance=(s,plan)=>crownOdds(expectedCraft(s,plan)*edgeOf(plan.readiness||0));
/** The Rating a plan is heading for, before the rolls (the pilgrimage page shows it in place of the crown). */
export function expectedRating(s,plan){
 const n=plan.stops?.length||0;
 return clamp(Math.round(((expectedCraft(s,plan)*edgeOf(plan.readiness||0)-30)/11.5+stopBonus(n)+(plan.team?.chronicler?.5:0))*2)/2,.5,10);
}
/** More stops score higher, the way a Popstar album rates above its singles. */
const stopBonus=n=>n>2?(n-2)*.25:0;
/** A shrine is open unless it waits for a higher tier (the Sammath Naur waits for the top). */
export const stopOpen=(s,id)=>{const st=stopOf(id);return !!st&&tierOf(s)>=(st.tier||0);};
/** A guest's chance of coming to your feast: Popstar's party odds (classic-love.js guestChance), the hall's pull,
 * and +5% with a steward. Rolled on the night, not when you invite. */
export function guestOdds(s,id,{hall=null,team={}}={}){
 let base;try{base=guestChance(guestFacts(s,id),patronageLevel(s),null).chance;}catch{base=.4;}
 const c=Star.celebrity(id),h=hallOf(hall);
 const pull=h?(h.pull&&c?.crowd===h.pull?.12:h.all||0):0;
 return clamp(base+pull+(team?.steward?.05:0),.03,.97);
}
/** Who you can invite: the Realms' heroes, the hall's own crowd and your friends first. */
export function guestPool(s,hall){
 const h=hallOf(hall),circle=new Set(Object.keys(s.star?.circle||{}));
 let all=[];try{all=Star.worldCelebs().filter(c=>c.id.startsWith('vc_')&&c.crowd!=='locals');}catch{}
 const score=c=>(circle.has(c.id)?2:0)+(h?.pull&&c.crowd===h.pull?1:0)+guestOdds(s,c.id,{hall});
 return all.sort((a,b)=>score(b)-score(a)).map(c=>c.id);
}
export const expectedGuests=(s,plan)=>(plan.guests||[]).reduce((t,id)=>t+guestOdds(s,id,plan),0);
/** Every shrine you've knelt at, over all your pilgrimages. */
export const shrinesSeen=s=>ensureFeats(s).shrines;
/** On the road: set out, with stops still ahead. */
export const onRoad=s=>{const p=ensureFeats(s).plan;return !!p&&p.kind==='pilgrimage'&&s.week>=p.week;};
/** Offerings at one stop, before shares: the tier's purse spread over the road, more for a guide or the Sammath Naur. */
export const offeringsAt=(s,plan,id)=>Math.round(purseFor(s,'pilgrimage')/Math.max(2,plan.stops.length)*1.6*(stopOf(id)?.big?3:1)*(plan.team?.guide?1.2:1));

/** What entering would cost and whether you can: {fee, patronPays, youPay, error}. */
export function entryQuote(s,kind,{patron,team={},weeks=1,stops=[],hall=null,guests=[],honour=null}={}){
 const F=FEATS[kind],f=ensureFeats(s);if(!F)return {error:'There’s no such feat.'};
 const fee=feeFor(s,kind,{hall,team}),patronPays=patron?Math.round(fee/2):0,youPay=fee-patronPays;
 let error='';
 if(f.plan)error=`You’re already preparing for ${FEATS[f.plan.kind]?.name||'a feat'}. One at a time.`;
 else if(!(weeks>=SCHEDULE.min&&weeks<=SCHEDULE.max))error=`Pick a week 1 to ${SCHEDULE.max} weeks ahead.`;
 else if(kind==='pilgrimage'&&!(stops.length>=STOP_COUNT.min&&stops.length<=STOP_COUNT.max))error=`Pick ${STOP_COUNT.min} to ${STOP_COUNT.max} stops.`;
 else if(kind==='pilgrimage'&&stops.some(id=>!stopOpen(s,id)))error='That shrine isn’t open to you yet.';
 else if(kind==='feast'&&!hallOf(hall))error='Pick a hall.';
 else if(kind==='feast'&&!guests.length)error='Invite at least one guest.';
 else if(kind==='feast'&&guests.length>MAX_GUESTS)error=`At most ${MAX_GUESTS} guests at the high table.`;
 else if(patron&&!F.patrons.some(p=>p.id===patron))error=kind==='tourney'?'Pick whose colours you ride under.':'Pick who sends you.';
 else if(Object.entries(team).some(([r,id])=>id&&!F.roles.find(x=>x.id===r)?.choices.includes(id)))error='That person can’t fill that role.';
 else if(s.player.money<youPay)error=`You need ${I.money(youPay)}.`;
 else if(s.energy.current<ENTRY_ENERGY)error=`Not enough energy. You need ${ENTRY_ENERGY}.`;
 return {fee,patronPays,youPay,energy:ENTRY_ENERGY,error};
}
/** What stops you starting a feat before you plan anything (Fortune, December 2026: say it on the first page, not after
 *  five steps). Another feat under way, too little energy, or too little gold for even the cheapest way in. '' when clear. */
export function startBlock(s,kind){
 const F=FEATS[kind],f=ensureFeats(s);if(!F)return 'There’s no such feat.';
 if(f.plan&&f.plan.kind!==kind)return `You’re already preparing for ${f.plan.name||FEATS[f.plan.kind]?.name||'a feat'}. One at a time.`;
 if(f.plan)return '';
 const cheapest=kind==='feast'?Math.min(...HALLS.map(h=>feeFor(s,'feast',{hall:h.id}))):Math.round(feeFor(s,kind)/(F.patrons?.length?2:1));
 if(s.player.money<cheapest)return `You need at least ${I.money(cheapest)} to start.`;
 if(s.energy.current<ENTRY_ENERGY)return `Not enough energy. You need ${ENTRY_ENERGY}.`;
 return '';
}
/** Shares of the purse your entourage and patron take (percent). */
export function sharesOf(kind,plan){
 const F=FEATS[kind];
 return F.roles.reduce((t,r)=>t+(plan.team?.[r.id]?r.share:0),0)+(plan.patron?F.patronShare||0:0);
}
/** Enter: pays the fee and starts the preparation. Only people who said yes this week can be on the team. */
export function enter(s,kind,{patron=null,team={},weeks=1,stops=[],hall=null,guests=[],honour=null}={}){
 I.active(s);const q=entryQuote(s,kind,{patron,team,weeks,stops,hall,guests,honour});if(q.error)I.fail(q.error);
 const clean={};for(const [r,id] of Object.entries(team))if(id){if(!saysYes(s,id))I.fail(`${shortName(id)} said no this week.`);clean[r]=id;}
 s.player.money-=q.youPay;s.energy.current-=q.energy;
 const f=ensureFeats(s);
 f.plan={kind,key:`${kind}-${s.week}-${s.nextId++}`,name:FEATS[kind].name,patron,team:clean,week:s.week+weeks,entered:s.week,
  readiness:weeks>=SCHEDULE.announceWeeks?SCHEDULE.announceBonus:0,drills:0,did:{},fee:q.fee,...(kind==='pilgrimage'?{stops:[...stops],at:0,visits:[]}:{}),...(kind==='feast'?{hall,guests:[...new Set(guests)],honour:guests.includes(honour)?honour:null,name:hallOf(hall).feast}:{})};
 return f.plan;
}
/** Withdraw before the day: the fee is not returned. */
export function withdraw(s){const f=ensureFeats(s);if(!f.plan)I.fail('Nothing to withdraw from.');if(onRoad(s))I.fail('You’re already on the road.');const p=f.plan;f.plan=null;return p;}

// ---- deeds that prepare and tell ----
const sizeFor=(entry,plan)=>(entry.big&&Object.values(plan?.team||{}).includes(entry.big))||(entry.bigRole&&plan?.team?.[entry.bigRole])?'big':entry.size;
/** What a map deed would do for your feat right now, in the shape the place screens show (classic-star.js moveInfo
 * `promo`), or null. */
export function prepFor(s,id){
 const f=ensureFeats(s),p=f.plan,pre=PREP[id];
 if(p&&pre&&pre.kinds.includes(p.kind)&&s.week<p.week){
  if(pre.needs&&!p.team?.[pre.needs])return null;
  const done=p.did[id]||0,share=REPEAT[Math.min(done,REPEAT.length-1)],add=Math.round(SIZE[sizeFor(pre,p)]*share);
  const gain=edgePct(p.readiness+add)-edgePct(p.readiness);
  return {kind:'feat',feat:p.kind,name:p.name,size:sizeFor(pre,p),add,spent:!add,
   effect:add?`+${Math.max(1,gain)}% Edge`:`Done twice already for ${p.name}`};
 }
 const tell=TELL[id],d=lastOf(s);
 if(tell&&d&&tell.kinds.includes(d.kind)&&inWindow(s,d)&&(!tell.champion||d.placing==='champion')){
  const done=d.told?.[id]||0,share=REPEAT[Math.min(done,REPEAT.length-1)],add=Math.round(SIZE[tell.size]*share);
  const talk=Math.round(add/60*.5*Math.max(500,audience(s)));
  return {kind:'feat',feat:d.kind,name:d.name,size:tell.size,add,talk,spent:!add,telling:true,
   effect:add?`+${Math.round(talk).toLocaleString('en-US')} Talk`:`Told twice already for ${d.name}`};
 }
 return null;
}
/** Applies a deed to your feat. Returns {line} for the result screen, or null. */
export function applyPrep(s,id,stat){
 const info=prepFor(s,id);if(!info||info.spent)return null;
 const f=ensureFeats(s);
 if(!info.telling){
  const p=f.plan;p.readiness+=info.add;p.did[id]=(p.did[id]||0)+1;
  if(stat==='starQuality'&&p.team?.master)p.drills=(p.drills||0)+2;
  return {...info,line:`${p.name}: ${info.effect}. You’re ${edgePct(p.readiness)}% sharper for the day.`};
 }
 const d=lastOf(s);d.told=d.told||{};d.told[id]=(d.told[id]||0)+1;d.buzz=(d.buzz||0)+info.talk;
 return {...info,line:`People talk about ${d.name} again: ${info.effect}.`};
}
/** Squires carry the kit: preparation deeds cost a fifth less energy. */
export function energyCut(s,id){const p=ensureFeats(s).plan;return p&&p.team?.squire&&PREP[id]&&s.week<p.week?.8:1;}

// ---- the day ----
const roll=(s,a,b)=>a+Math.floor(I.rng(s)*(b-a+1));
function stageCraft(s,plan){
 const team=Object.values(plan.team||{}).filter(Boolean).length;
 let craft=roll(s,45,62);for(let i=0;i<team;i++)craft+=roll(s,8,15);
 return craft+(sqLevel(s)-1)*2+Math.min(10,plan.drills||0);
}
/** The Rating: the same Craft x Edge Popstar's critics hear (classic.js metacriticScores), spread over ten stars in half
 * steps so a lone first-timer lands around 2 stars, a full entourage around 6 and a well-prepared one 8 to 10. Each
 * feat's own critics lean up or down a little (stable for that feat). */
export function ratingFor(key,power){
 const v=(power-30)/11.5+(unit(`${key}:c`)+unit(`${key}:d`)-1)*.8;
 return clamp(Math.round(v*2)/2,.5,10);
}
export const starsLabel=r=>r<1?'½ star':`${Math.floor(r)}${r%1?'½':''} star${r===1?'':'s'}`;
const qualityOf=power=>clamp((power-40)/90,0,1);
const xpUnit=s=>{try{return Star.STAR?.locationXp?.[tierOf(s)]??[15,35,75,140,220][tierOf(s)];}catch{return 15;}};
function addXp(s,gains){try{return Star.starInternals.addXp(s,gains);}catch{for(const [k,v] of Object.entries(gains))s.star.xp[k]=(s.star.xp[k]||0)+v;return {};}}

function runTourney(s,plan,result){
 const F=FEATS.tourney,craft=stageCraft(s,plan),edge=edgeOf(plan.readiness),power=craft*edge,p=crownOdds(power),r=I.rng(s);
 const placing=PLACINGS.find(x=>x.id===plan.force)||(r<p?PLACINGS[0]:r<Math.min(.95,p*2+.05)?PLACINGS[1]:r<Math.min(.98,p*3+.15)?PLACINGS[2]:PLACINGS[3]);// `force`: the web previews only
 const purse=purseFor(s,'tourney'),shares=sharesOf('tourney',plan),won=Math.round(purse*placing.share*(1-shares/100));
 s.player.money+=won;
 const rating=ratingFor(plan.key,power),unitXp=xpUnit(s);
 const gains={fame:Math.round(unitXp*placing.fame),starQuality:Math.round(unitXp*rating/5)};
 addXp(s,gains);
 const d={kind:'tourney',key:plan.key,name:plan.name,week:s.week,placing:placing.id,placingName:placing.name,rating,craft,edge,power,
  purse,won,shares,team:plan.team,patron:plan.patron,talk:[],buzz:0,told:{},talkMult:placing.talk,gains};
 const f=ensureFeats(s);f.done.unshift(d);f.done=f.done.slice(0,20);f.plan=null;
 const patron=F.patrons.find(x=>x.id===plan.patron);
 mail(s,HERALD,`${placing.name} at ${plan.name}`,`${placing.id==='champion'?`You won ${plan.name}.`:`You finished ${placing.name.toLowerCase()} at ${plan.name}.`}${won?` Your purse: ${I.money(won)} after your entourage’s shares.`:' No purse this time.'}${patron?` You rode in the colours of ${patron.name}.`:''}`);
 if(placing.id==='champion')f.choice={kind:'tourney',key:d.key,ask:'Crown the Queen of Love and Beauty',options:[
  {how:'court',label:'Crown Sansa Stark',line:'The court applauds.'},{how:'common',label:'Crown Wren of The Prancing Pony',line:'The common stands roar.'}]};
 result.feats.scenes.push({type:'feat',kind:'tourney',key:d.key,name:d.name,placing:placing.id,placingName:placing.name,won,rating,talk:0,
  herald:shortName(plan.team?.herald||''),heraldId:plan.team?.herald||null,patron:patron?.name||null,choice:f.choice&&f.choice.key===d.key?f.choice:null});
 return d;
}

// ---- the feast night ----
function runFeast(s,plan,result){
 const u=xpUnit(s),f=ensureFeats(s),hall=hallOf(plan.hall);
 const rsvp=plan.guests.map(id=>{const c=Star.celebrity(id);return {id,name:c?.name||'',grade:c?.grade||'C',came:plan.force==='all'||I.rng(s)<guestOdds(s,id,plan)};});
 const came=rsvp.filter(g=>g.came);
 let pat=0;for(const g of came)pat+=Math.round(u*GUEST_WEIGHT[g.grade]*(g.id===plan.honour?2:1));
 const weight=came.reduce((t,g)=>t+GUEST_WEIGHT[g.grade],0);
 const craft=stageCraft(s,plan),edge=edgeOf(plan.readiness),power=craft*edge;
 const rating=clamp(ratingFor(plan.key,power)+Math.min(1.5,weight*.2)-(came.length?0:2),.5,10);
 const gains={celebrity:pat,starQuality:Math.round(u*rating/5)};addXp(s,gains);
 const honourCame=!!plan.honour&&came.some(g=>g.id===plan.honour);
 const d={kind:'feast',key:plan.key,name:plan.name,week:s.week,hall:plan.hall,placing:'hosted',placingName:`${came.length} of ${rsvp.length} came`,rating,craft,edge,power,
  purse:0,won:0,shares:0,team:plan.team,guests:rsvp,honour:plan.honour,honourCame,talk:[],buzz:0,told:{},talkMult:(1+.1*weight)*(plan.team?.minstrel?1.1:1),gains};
 f.done.unshift(d);f.done=f.done.slice(0,20);f.plan=null;
 mail(s,HERALD,`${plan.name}`,came.length?`${came.map(g=>g.name).join(', ')} came to ${plan.name} at ${hall.name}.${honourCame?' Your guest of honour was there.':plan.honour?' Your guest of honour sent regrets.':''} +${pat} Patronage XP from your guests.`:`Nobody came to ${plan.name}. The hall was very quiet.`);
 if(came.length)f.choice={kind:'feast',key:d.key,...SEATING,options:SEATING.options.map(o=>({...o}))};
 result.feats.scenes.push({type:'feat',kind:'feast',key:d.key,name:d.name,hall:hall.name,where:hall.where,place:hall.place,came:came.map(g=>g.id),invited:rsvp.length,
  honour:honourCame?plan.honour:null,rating,talk:0,patronage:pat,herald:shortName(plan.team?.minstrel||''),heraldId:came[0]?.id||plan.team?.minstrel||null,
  choice:f.choice&&f.choice.key===d.key?f.choice:null});
 return d;
}

// ---- the road ----
/** One stop a week: the shrine, the crowd and its offerings, the blessing. After the last stop you're home, and the
 * road is rated once and starts being talked about. */
function runStop(s,plan,result){
 const F=FEATS.pilgrimage,f=ensureFeats(s),i=plan.at,id=plan.stops[i],stop=stopOf(id),last=i===plan.stops.length-1;
 const shares=sharesOf('pilgrimage',plan),offered=offeringsAt(s,plan,id),won=Math.round(offered*(1-shares/100));
 s.player.money+=won;
 const u=xpUnit(s),gains={[stop.stat]:Math.round(u*(stop.big?4:1.5))};addXp(s,gains);
 if(!f.shrines.includes(id))f.shrines.push(id);
 plan.visits.push({id,week:s.week,won,gains});plan.at++;
 const weary=plan.team?.provisioner?ROAD_WEARY/2:ROAD_WEARY;s.energy.current=Math.max(0,s.energy.current-weary);
 let d=null;
 if(last){
  const craft=stageCraft(s,plan),edge=edgeOf(plan.readiness),forest=plan.road==='forest',risky=forest&&!plan.team?.protector;
  const power=craft*edge*(risky?.9:1);
  const rating=clamp(ratingFor(plan.key,power)+stopBonus(plan.stops.length)+(plan.team?.chronicler?.5:0),.5,10);
  const all=STOPS.filter(x=>stopOpen(s,x.id)).every(x=>f.shrines.includes(x.id));
  const title=all&&!f.pilgrim?(f.pilgrim=s.week,'Pilgrim of the Realms'):null;
  addXp(s,{starQuality:Math.round(u*rating/5)});
  const total=plan.visits.reduce((t,v)=>t+v.won,0);
  d={kind:'pilgrimage',key:plan.key,name:plan.name,week:s.week,placing:'home',placingName:'Home again',rating,craft,edge,power,
   purse:total,won:total,shares,team:plan.team,patron:plan.patron,stops:[...plan.stops],road:plan.road||null,title,talk:[],buzz:0,told:{},
   talkMult:(1+.15*(plan.stops.length-1))*(forest?1.15:1)};
  f.done.unshift(d);f.done=f.done.slice(0,20);f.plan=null;
  mail(s,HERALD,`Home from ${plan.name}`,`You knelt at ${plan.stops.length} shrines and came home with ${I.money(total)} in offerings after your company’s shares.${title?' The septons and the elves both call you Pilgrim of the Realms.':''}`);
 }
 if(i===0&&!last)f.choice={kind:'pilgrimage',key:plan.key,ask:'The road forks past Bree',options:ROADS.map(r=>({...r}))};
 const patron=F.patrons.find(x=>x.id===plan.patron);
 result.feats.scenes.push({type:'feat',kind:'pilgrimage',key:plan.key,stop:i,stops:plan.stops.length,stopId:id,stopName:stop.name,where:stop.where,place:stop.place,nextWhere:last?null:stopOf(plan.stops[i+1])?.where||null,
  name:plan.name,won,stat:stop.stat,xp:gains[stop.stat],home:last,rating:d?.rating??null,title:d?.title??null,talk:0,
  herald:shortName(plan.team?.chronicler||''),heraldId:plan.team?.chronicler||plan.team?.guide||null,patron:patron?.name||null,
  choice:f.choice&&f.choice.key===plan.key?f.choice:null});
 return d;
}

/** The answer to this week's decision in a feat's scene (WeeklyShowcase's two choices). Returns {text}. */
export function answerFeat(s,how){
 const f=ensureFeats(s),c=f.choice;if(!c)I.fail('There’s nothing to decide.');
 const opt=c.options.find(o=>o.how===how)||I.fail('Pick one of the two.');
 const u=xpUnit(s);let gains={};
 if(c.kind==='tourney')gains=how==='court'?{celebrity:Math.round(u*2.5)}:{fame:Math.round(u*2.5)};
 if(c.kind==='pilgrimage')gains=how==='forest'?{fame:Math.round(u*2)}:{starQuality:Math.round(u*2)};
 if(c.kind==='feast')gains=how==='cersei'?{celebrity:Math.round(u*2.5)}:{fame:Math.round(u*2.5)};
 addXp(s,gains);f.choice=null;
 const d=f.done.find(x=>x.key===c.key);if(d)d.decision=how;
 if(c.kind==='pilgrimage'&&f.plan?.key===c.key)f.plan.road=how;
 const stat=Object.keys(gains)[0],word={fame:'Renown',celebrity:'Patronage',starQuality:'Gracefulness'}[stat];
 const said=c.kind==='feast'?(how==='cersei'?'Cersei takes the seat at your right hand.':'Sansa takes the seat at your right hand.'):c.kind==='pilgrimage'?(how==='forest'?'You take the Old Forest.':'You keep to the East Road.'):opt.label.replace(/^Crown /,'You crown ')+'.';
 return {text:`${said} ${opt.line} +${gains[stat]} ${word} XP.`};
}

// ---- Talk, week by week ----
/** A finished feat's Talk this week (its weeks since the day, 1 = the week of it). */
function talkWeek(s,d,w){
 const A=Math.max(500,audience(s)),q=qualityOf(d.power),rush=w===1?A*.8*d.edge*(d.team?.herald?1.2:1):0;
 return Math.round((A*.6*(.4+q)*Math.pow(.7,w-1)*(d.talkMult||1)+.25*(d.buzz||0)+rush));
}
/** Where the week's Talk was heard, like Popstar's streams by platform. */
export const TALK_SPLIT=[['The Prancing Pony',.55],['The Three Broomsticks',.25],['Rosemary and Thyme',.20]];
export const totalTalk=d=>(d?.talk||[]).reduce((t,x)=>t+x,0);

/** Called from classic.js nextWeek after the date moves on. */
export function featsWeek(s,result){
 const f=ensureFeats(s);result.feats={scenes:[],lines:[]};
 f.choice=null;// a decision left unanswered last week doesn't carry over
 if(f.plan&&s.week>=f.plan.week){
  if(f.plan.kind==='tourney')runTourney(s,f.plan,result);
  else if(f.plan.kind==='pilgrimage')runStop(s,f.plan,result);
  else if(f.plan.kind==='feast')runFeast(s,f.plan,result);
 }
 for(const d of f.done){
  const w=s.week-d.week+1;if(w<1||d.quiet)continue;
  const t=talkWeek(s,d,w);
  if(w>TALK_WEEKS||(d.talk.length&&t<(d.talk[0]||0)*.02)){d.quiet=true;continue;}
  d.talk.push(t);d.buzz=Math.round((d.buzz||0)*.5);
  const sc=result.feats.scenes.find(x=>x.key===d.key);if(sc)sc.talk=t;
  const xp=Math.round(Math.min(150,Math.log10(1+t/1000)*8));if(xp>0)addXp(s,{fame:xp});
  if(!d.ballad&&w>=2&&I.rng(s)<.012*Star.luckOf(s)*(.4+qualityOf(d.power))){d.ballad=s.week;d.buzz+=Math.round((d.talk[0]||t)*1.5);
   result.feats.lines.push(`Dandelion’s ballad about ${d.name} has caught on in every inn.`);}
 }
 return result.feats;
}

/** The Feats tab's view of one feat: the plan, or the last one done. */
export function featView(s,kind){
 const p=planOf(s,kind);
 if(p&&kind==='pilgrimage'&&s.week>=p.week)return {kind,state:'road',plan:p,next:stopOf(p.stops[p.at]),visits:p.visits,edge:edgePct(p.readiness),rating:expectedRating(s,p),shares:sharesOf(kind,p)};
 if(p)return {kind,state:'preparing',plan:p,weeks:Math.max(0,p.week-s.week),edge:edgePct(p.readiness),chance:crownChance(s,p),rating:expectedRating(s,p),shares:sharesOf(kind,p),guests:kind==='feast'?expectedGuests(s,p):0};
 const d=lastOf(s,kind);
 if(d)return {kind,state:inWindow(s,d)?'telling':'done',done:d,talkNow:d.talk.at(-1)||0,total:totalTalk(d),windowLeft:Math.max(0,d.week+WINDOW_WEEKS-s.week)};
 return {kind,state:'open'};
}
/** Every deed on the map that helps the plan (or tells of the last feat) right now, with where it is. */
export function featGuide(s){
 return Star.promoGuide(s).filter(x=>x.promo?.kind==='feat');
}
