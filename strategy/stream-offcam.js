// Fantasy World: quiet hours. Every place on the map has one or two of these beside its deeds. Nobody is watching, so
// there are no onlookers, bannermen or tribute. Instead a quiet-hours action:
//  - takes weariness down (`ease`, classic-wellness.js afterMove),
//  - gives more XP than a deed at the same place would (`xpMul`, classic-star.js moveInfo),
//  - gives you a story to tell: your next deed draws more onlookers (`boost`, classic-stream.js streamMove).
// (Internal names say "offcam", from the template.) This file imports nothing from the game.
/** What each kind of off-camera action does. `stat` is where its XP goes. */
export const OFFCAM_KINDS={
 rest:{ease:14,xpMul:1.25,boost:.10,stat:'starQuality',kit:'rest',note:'🕯️ Quiet hours · rest'},
 practice:{ease:6,xpMul:1.75,boost:.15,stat:'starQuality',kit:'extra',note:'🕯️ Quiet hours · practice'},
 people:{ease:10,xpMul:1.5,boost:.18,stat:'celebrity',kit:'sitdown',note:'🕯️ Quiet hours · your people'},
 treat:{ease:12,xpMul:1.25,boost:.12,stat:'celebrity',kit:'rest',note:'🕯️ Quiet hours · treat yourself',cost:[25,45,90,180,350]},
 scout:{ease:5,xpMul:1.5,boost:.30,stat:'fame',kit:'interview',note:'🕯️ Quiet hours · plan something big'},
};
/** How much the next deed can be boosted at most, however many quiet hours you stack up. */
export const MAX_BOOST=.45;
/** How many weeks the stories you came back with stay fresh. */
export const BOOST_WEEKS=3;

// [place, key, kind, what the player is seen doing (src/classic/stream-activities.mjs OFFCAM), name]
// The name is what the tile says; the scene reads "You <name, lower-cased>."
const ROWS=[
 ['winterfell','offcam-godswood','rest','unwind','Sit under the heart tree in the godswood until the snow stops'],
 ['winterfell','offcam-springs','rest','swimming','Soak in the hot springs under the castle with nobody about'],
 ['castleblack','offcam-ravens','people','catchUp','Help Sam feed the ravens and talk until the candles burn down'],
 ['castleblack','offcam-yard','practice','boxing','Practise your sword forms alone in the yard before the watch changes'],
 ['kingslanding','offcam-smith','practice','crafting','Learn to fold steel at Hal’s forge on the Street of Steel'],
 ['kingslanding','offcam-lemoncakes','treat','quietEat','Buy lemon cakes on the Street of Sisters and eat them on the walls'],
 ['minastirith','offcam-archives','practice','plan','Read old maps in the Citadel archives until a guard sends you home'],
 ['minastirith','offcam-walls','scout','quietWalk','Walk the seventh circle at dusk and plan your next big deed'],
 ['rivendell','offcam-library','rest','unwind','Read in Elrond’s library with the waterfalls for company'],
 ['rivendell','offcam-hall','people','catchUp','Listen to the elves sing in the Hall of Fire, not saying a word'],
 ['hobbiton','offcam-garden','rest','quietWalk','Help Sam weed the garden at Bag End'],
 ['hobbiton','offcam-second-breakfast','treat','quietEat','Have second breakfast at the Green Dragon, then elevenses'],
 ['bree','offcam-corner','scout','plan','Sit in the Prancing Pony’s dark corner and listen to the travellers'],
 ['bree','offcam-pony','people','catchUp','Groom your pony in the stable yard and swap news with the stable lad'],
 ['hogwarts','offcam-greenhouse','practice','crafting','Repot Mandrakes with Neville in Greenhouse Three, earmuffs on'],
 ['hogwarts','offcam-lake','rest','unwind','Sit by the Black Lake and watch the giant squid'],
 ['hogsmeade','offcam-honeydukes','treat','quietEat','Fill a bag at Honeydukes and eat it on the way up the hill'],
 ['hogsmeade','offcam-broomsticks','people','catchUp','Share a butterbeer with an old friend at The Three Broomsticks'],
 ['novigrad','offcam-market','scout','quietWalk','Walk the Novigrad fish market at dawn and hear what’s being said'],
 ['novigrad','offcam-fountain','rest','unwind','Sit by the Hierarch Square fountain and let the city go past'],
 ['kaermorhen','offcam-gauntlet','practice','running','Run the Gauntlet at Kaer Morhen alone until you stop falling'],
 ['kaermorhen','offcam-stew','people','catchUp','Eat Vesemir’s terrible stew and hear the old witcher stories'],
 ['cairparavel','offcam-shore','rest','quietWalk','Walk the shore below Cair Paravel at low tide'],
 ['cairparavel','offcam-archery','practice','balance','Practise archery with Queen Susan on the castle lawn'],
 ['lanternwaste','offcam-tea','people','catchUp','Take tea and sardines on toast in Mr. Tumnus’s cave'],
 ['lanternwaste','offcam-lamp','rest','unwind','Stand under the lamp-post and watch the snow fall'],
 ['mountdoom','offcam-plan','scout','plan','Study the road up the mountain from the ash plain, and plan'],
];
// Home goes wherever you live (classic-star.js streamMoveHere), so its quiet hours belong to the Realms (vc.home.…).
const HOME_ROWS=[
 ['home','offcam-sleep','rest','unwind','Sleep until noon in your room over the inn yard'],
 ['home','offcam-letters','people','callHome','Write letters home by candlelight'],
];

const lowerFirst=t=>t[0].toLowerCase()+t.slice(1);
function build(city,[place,key,kind,act,name],prefix=''){
 const k=OFFCAM_KINDS[kind];
 if(!k)throw new Error(`stream-offcam: ${place}.${key} has no kind ${kind}`);
 return {id:`${prefix}${place}.${key}`,city,place,stat:k.stat,name,seen:lowerFirst(name),kit:k.kit,needs:'',opportunities:[],restHours:24,minutes:kind==='rest'?120:90,
  cost:k.cost||[0,0,0,0,0],pay:[0,0,0,0,0],offStream:true,offKind:kind,act,ease:k.ease,xpMul:k.xpMul,boost:k.boost,note:k.note};
}
/** Every place's off-camera actions, by place id. */
export const OFFCAM_BY_PLACE={};
for(const r of ROWS)(OFFCAM_BY_PLACE[r[0]]??=[]).push(r);
/** Home's off-camera actions, as moves (Miami's, so they follow you to whichever city you live in). */
export const HOME_OFFCAM=HOME_ROWS.map(r=>build('vicecity',r,'vc.'));
/** Which scene activity each off-camera action plays (src/classic/stream-activities.mjs). */
export const OFFCAM_ACTIVITY=Object.fromEntries([...ROWS.map(r=>['',r]),...HOME_ROWS.map(r=>['vc.',r])].map(([pre,[place,key,,act]])=>[`${pre}${place}.${key}`,act]));

/** Adds each place's off-camera actions to its moves, for the streamer world's cities (Miami and stream-cities/).
 * Called by classic-cities.js before it reads the places' moves. Throws if a row names a place that doesn't exist. */
export function attachOffcam(cities){
 const seen=new Set();
 for(const c of cities){
  if(c.id!=='vicecity'&&!c.stream)continue;
  for(const p of c.unique||[]){
   const rows=OFFCAM_BY_PLACE[p.id];if(!rows)continue;seen.add(p.id);
   for(const r of rows){const m=build(c.id,r);if(!(p.moves||[]).some(x=>x.id===m.id))(p.moves??=[]).push(m);}
  }
 }
 const missing=Object.keys(OFFCAM_BY_PLACE).filter(id=>!seen.has(id));
 if(missing.length)throw new Error(`stream-offcam: no such place ${missing.join(', ')}`);
}

/** The next stream's boost from what you did off camera, or 0. Stored on the save's stream state as `fresh`. */
export function freshBoost(st,week){const f=st?.fresh;return f&&week-f.week<BOOST_WEEKS?f.boost:0;}
/** After an off-camera action: the next stream draws more (stacks up to MAX_BOOST). Returns the boost now waiting. */
export function addFresh(st,m,week,where=''){
 const had=freshBoost(st,week);
 st.fresh={boost:Math.min(MAX_BOOST,Math.round((had+m.boost)*100)/100),week,from:where};
 return st.fresh.boost;
}
/** Takes the waiting boost for a stream that's starting. Returns {boost, from} or null. */
export function takeFresh(st,week){
 const b=freshBoost(st,week),from=st?.fresh?.from||'';
 if(st)delete st.fresh;
 return b?{boost:b,from}:null;
}

// What the scene says after quiet hours: how it felt, then what it did for you.
const FELT={
 rest:['Nobody asked you to tell the story again. It was quiet in your head for once.','Two hours with no one wanting anything from you. Your shoulders came down from your ears.','You forgot to count your bannermen. That’s the whole point.'],
 practice:['No crowd to perform for, so you got to be bad at it until you weren’t.','With nobody watching you tried the hard way, and failed, and tried again.','You learned more in an hour alone than in a week of deeds.'],
 people:['Nobody called you by your title once.','You laughed at things no bard would ever sing about.','For a few hours you were just someone’s friend again.'],
 treat:['You did it for you. Not for a song.','It tasted better with no one watching.','No crowd, no herald. Just nice.'],
 scout:['By the end you had a page of ideas, and one of them is really good.','You worked out what your next big deed should be.','You came back with a plan, not a story.'],
};
/** The lines the scene shows after an off-camera action, with what it did: burnout, and the next stream's boost. */
export function offcamLines(m,{eased,boost,pick=0}){
 const felt=FELT[m.offKind]||FELT.rest;
 const out=[felt[Math.abs(pick)%felt.length]];
 // Burnout itself stays hidden (classic-wellness.js), so the scene says how it feels.
 out.push(`🕯️ Quiet hours: no onlookers, no tribute.${eased>=10?' You feel a lot less weary.':eased>0?' You feel a little less weary.':''}`);
 if(boost)out.push(`You’ve got stories nobody’s heard yet. Your next deed draws ${Math.round(boost*100)}% more onlookers.`);
 return out;
}
