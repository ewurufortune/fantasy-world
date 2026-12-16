// Classic mode: the Linden Wellness Centre and burnout (docs/career-paths.md, feature `wellness`).
//
// Burnout is hidden: no meter, no number on screen. It rises with partying, with weeks you end on an empty tank, with
// tour weeks (more when they come back to back) and with every big show. It falls a little each week on its own, and a
// lot with a session at the Linden, a holiday on the yacht or a full week off. What you see is how people talk to you:
// Dr. Hale's read on you after a session, Leo telling you you're running on empty, a voice doctor backstage.
//
// When it's high, three things get likelier: collapsing on stage (2.5's "Exhaustion on stage" event), your voice giving
// out the week of a booked show (the show is cancelled on a doctor's note: no fee, no lawsuit), and the intervention and
// public meltdown of the rehab storyline (classic-stories). The intervention's "check in" now checks you in here, and you
// can check yourself in from the Linden's own screen. A stay lasts the week and finishes at the next Next Week.
//
// Rolls use classic-drama's dice (R), so none of this shifts what the charts and the rest of the week would have done.
import {logPath,featureOn} from './classic-path-log.js';
import {STAR} from './classic-data/star.js';
import {energyMax} from './classic-premium.js';
import {DRAMA} from './classic-data/drama.js';
import {CITY_OPPORTUNITIES} from './classic-cities.js';
import {tourNights} from './classic-calendar.js';
import {addNotice,ensureDrama,fireEvent,help,R} from './classic-drama.js';
import {PARTY_MOVES,STAGE_MOVES} from './classic-stories.js';

featureOn('wellness');

// ---- the numbers (burnout runs 0 to 100) ----
export const HIGH=60,WORRY=40,MAX=100;
export const PARTY=9,STAGE=3,TOUR_WEEK=5,BACK_TO_BACK=5,EMPTY_WEEK=12,EMPTY_LEFT=10,DECAY=4,WEEK_OFF=30,YACHT_REST=8;
/** What each of the Linden's sessions takes off your burnout. */
export const EASES={'wellness.therapy':18,'wellness.vocal-rest':15,'wellness.trainer':10,'wellness.chef':8,'wellness.sleep':14};
/** A holiday on the yacht: the quiet things you do on board (a hot tub party doesn't count). */
export const YACHT_HOLIDAY=new Set(['yacht.sunset','yacht.partner']);
/** Weeks your voice holds after a week of vocal rest. */
export const VOICE_REST_WEEKS=3;
const COLLAPSE_ODDS=b=>Math.max(0,(b-HIGH+10)/100)*.9,VOICE_ODDS=b=>Math.max(0,(b-HIGH+15)/100);

// ---- the people at the Linden ----
export const LINDEN={
 therapist:{name:'Dr. Imani Hale',role:'Your therapist',grade:'C'},
 voice:{name:'Dr. Sunil Rao',role:'Voice doctor, the Linden',grade:'C'},
 trainer:{name:'Dex Navarro',role:'Personal trainer',grade:'D'},
 chef:{name:'Aiko Mori',role:'Private chef',grade:'D'},
 sleep:{name:'Nell Whitaker',role:'Sleep coach',grade:'D'},
 residential:{name:'Ruth Calloway',role:'Runs the residential wing',grade:'C'},
};
const manager=()=>({name:DRAMA.staff.manager.name,tag:DRAMA.staff.manager.role,grade:DRAMA.staff.manager.grade});
const person=p=>({name:p.name,tag:p.role,grade:p.grade});

// ---- state ----
export function ensureWellness(s){
 const w=s.wellness||(s.wellness={});
 w.burnout=w.burnout??0;w.tourWeeks=w.tourWeeks??0;w.voiceSafe=w.voiceSafe??-1;w.rehab=w.rehab??null;w.warned=w.warned??false;
 return w;
}
const W=ensureWellness;
const clamp=v=>Math.max(0,Math.min(MAX,Math.round(v)));
/** Your burnout, 0 to 100. Hidden from the player: read it for rules and tests, not for the screen. */
export const burnout=s=>W(s).burnout;
const raise=(s,by)=>{const w=W(s);w.burnout=clamp(w.burnout+by);return w.burnout;};
/** How worn out you are, in four steps: 0 fine, 1 tired, 2 worn, 3 running on empty. */
export const strain=s=>{const b=burnout(s);return b>=70?3:b>=50?2:b>=25?1:0;};
/** In the residential programme this week. */
export const inRehab=s=>W(s).rehab?.week===s.week;
/** The rehab storyline's intervention comes one party sooner, and its meltdown is likelier, when you're burnt out. */
export const partyLimitDrop=s=>burnout(s)>=HIGH?1:0;
export const meltdownBoost=s=>burnout(s)>=HIGH?.2:0;
const singing=new Set([...STAR.opportunities,...CITY_OPPORTUNITIES].filter(o=>o.kit==='sing').map(o=>o.id));
const nameOf=o=>{const def=[...STAR.opportunities,...CITY_OPPORTUNITIES].find(x=>x.id===o.id);return def?.tiers?.[Math.min(o.tier||0,def.tiers.length-1)]?.name||'your show';};

// ---- what you do ----
/** After a place action: what it did to your burnout, and the line said about it (shown after "You ..."), if any. */
export function afterMove(s,m){
 const w=W(s),before=w.burnout,lvl=strain(s);
 let note=null;
 if(PARTY_MOVES.has(m.id))raise(s,PARTY);
 if(STAGE_MOVES.has(m.id)){raise(s,STAGE);onStage(s);}
 if(YACHT_HOLIDAY.has(m.id))raise(s,-YACHT_REST);
 // Fantasy World's resting deeds (a soak in Winterfell's hot springs, the Houses of Healing, a day in bed) each take
 // some weariness off, like the Linden's sessions do in Popstar.
 if(m.ease)raise(s,-m.ease);
 if(EASES[m.id]){raise(s,-EASES[m.id]);note=SESSION_NOTES[m.id][lvl];}
 if(m.id==='wellness.vocal-rest')w.voiceSafe=s.week+VOICE_REST_WEEKS;
 if(m.id==='wellness.rehab'){const cleared=checkIn(s,'self');note=checkInNote(cleared);}
 if(m.place==='lantern')note=lanternNote(s,m.id);
 warn(s,before);
 return note;
}
/** After a booking you showed up for: a big show wears on you, and can be the night you collapse. */
export function afterShow(s,offer){
 if(!STAGE_MOVES.has(offer.id))return;
 const before=burnout(s);raise(s,STAGE);onStage(s);warn(s,before);
}
// The night your body gives out: only one event a week, so not if something else already happened tonight.
function onStage(s){
 const w=W(s),b=w.burnout,d=ensureDrama(s).star.drama;
 if(b<HIGH||d.eventWeek===s.week||w.collapsed===s.week||R.rng(s)>=COLLAPSE_ODDS(b))return;
 fireEvent(s,'collapse');d.eventWeek=s.week;w.collapsed=s.week;
 logPath(s,'burnout.collapse');raise(s,-15);
}
// The first time it gets high, Leo says so. Once you're back under WORRY, Leo can say it again next time.
function warn(s,before){
 const w=W(s);
 if(w.burnout<WORRY)w.warned=false;
 if(w.warned||before>=HIGH||w.burnout<HIGH)return;
 w.warned=true;addNotice(s,{kind:'wellness',scene:'warning'});
}

// ---- the residential programme ----
/** Check into the Linden's residential wing for the rest of the week: your bookings are cancelled without penalty, and
 * your energy goes to getting well. `how` is 'self' (from the Linden's screen) or 'intervention' (the rehab storyline). */
export function checkIn(s,how){
 const w=W(s),before=s.star.offers.length;
 s.star.offers=s.star.offers.filter(o=>o.story||!o.booked);
 const cleared=before-s.star.offers.length;
 s.energy.current=0;s.star.rehabWeek=s.week;
 w.rehab={week:s.week,how};w.burnout=Math.min(w.burnout,20);
 return cleared;
}
const checkInNote=cleared=>`${LINDEN.residential.name} takes your phone at the front desk and walks you to a quiet room at the end of the residential wing. ${cleared?`${cleared} booking${cleared>1?'s are':' is'} cancelled for you, and nobody pushes back.`:'There was nothing on your list to cancel.'}`;

// ---- Next Week ----
/** The week that just ended, before your energy refills (classic nextWeek calls this first). */
export function weekEnds(s){
 const w=W(s);
 if(w.endedWeek===s.week)return;
 w.endedWeek=s.week;
 if(w.rehab?.week===s.week)return;
 const before=w.burnout,nights=tourNights(s,s.week).length,out=ensureDrama(s).star.drama.outWeek===s.week;
 if(s.energy.current<=EMPTY_LEFT)raise(s,EMPTY_WEEK);
 if(nights){w.tourWeeks++;raise(s,TOUR_WEEK+(w.tourWeeks>=2?BACK_TO_BACK:0));}else w.tourWeeks=0;
 // A full week off: you never spent any energy, went nowhere and had no tour dates.
 if(s.energy.current>=energyMax(s)&&!nights&&!out){
  raise(s,-WEEK_OFF);logPath(s,'burnout.week-off');
  if(before>=WORRY)addNotice(s,{kind:'wellness',scene:'week-off'});
 }
 raise(s,-DECAY);
 warn(s,before);
}
/** The new week: a rehab stay finishes, and a voice that's been pushed too far can give out before this week's show. */
export function wellnessWeek(s,result){
 const w=W(s),out={};
 if(w.rehab&&w.rehab.week<s.week){
  const how=w.rehab.how;w.rehab=null;w.burnout=0;w.warned=false;w.cleanSince=s.week;
  logPath(s,'rehab.complete');
  addNotice(s,{kind:'wellness',scene:'rehab-out',how,got:help(s,[{stat:'starQuality',amount:1}])});
  out.rehab=true;
 }
 const b=w.burnout;
 if(b>=HIGH&&w.voiceSafe<s.week){
  const show=s.star.offers.find(o=>o.booked&&!o.story&&singing.has(o.id)&&(o.on==null||o.on===s.week));
  if(show&&R.rng(s)<VOICE_ODDS(b)){
   const name=nameOf(show);
   s.star.offers=s.star.offers.filter(o=>o!==show);
   logPath(s,'burnout.voice-out',{show:name});
   addNotice(s,{kind:'wellness',scene:'voice-out',show:name});
   w.voiceSafe=s.week;raise(s,-10);out.voiceOut=name;
  }
 }
 if(result)result.wellness=out;
}

// ---- what people say ----
// Each session's line depends on how worn out you were when you walked in (strain 0 to 3), so you can tell.
const SESSION_NOTES={
 'wellness.therapy':[
  'Dr. Hale says it\'s good to come in when nothing is on fire. You spend the hour on the songs you haven\'t finished, and why you keep stopping halfway through them.',
  'Dr. Hale notices you checking your phone and asks you to put it face down. Once you do, you talk about how fast the last few weeks went by.',
  'Dr. Hale asks when you last had a day with nothing booked. You can\'t remember, and she writes that down without saying anything.',
  'Dr. Hale tells you plainly that you are running on empty. She asks you to cancel one thing this week, and she makes you say which one before you leave.'],
 'wellness.vocal-rest':[
  'Dr. Rao scopes your throat and says your cords look clean. He sends you home with a humidifier and orders to whisper for the week anyway.',
  'Dr. Rao finds a little swelling on the scope. He gives you a week of silence, a whiteboard to write on, and a warning about singing over a loud band.',
  'Dr. Rao shows you the scope on his screen: your cords are red and puffy. He says a week of real silence should settle them, if you actually keep quiet.',
  'Dr. Rao goes quiet when he sees the scope. Your cords are swollen, and he says one more big night could have done real damage. You spend the week writing everything on a whiteboard.'],
 'wellness.trainer':[
  'Dex runs you through circuits under the linden tree until your legs shake. He says your stamina is good for someone who sleeps on tour buses.',
  'Dex keeps it to forty minutes of intervals and an hour of stretching. He says you carry all your stress in your shoulders.',
  'Dex cuts the session short when you get dizzy on the second circuit. He hands you water and says you need sleep more than squats.',
  'Dex takes one look at you and swaps the circuit for a long walk round the courtyard. He says training someone this tired only hurts them.'],
 'wellness.chef':[
  'Aiko plans a week of meals around your rehearsals: grain bowls, grilled fish and a ginger tea for before shows.',
  'Aiko asks what you actually ate yesterday. You tell her about the vending machine at the studio, and she starts writing a week of meals that fit your schedule.',
  'Aiko notices you have skipped breakfast all week. She packs the first three days of meals into labelled boxes so you can\'t forget.',
  'Aiko sits you down and makes you eat a proper lunch before she plans anything. She says nobody can perform on coffee and nerves.'],
 'wellness.sleep':[
  'Nell checks your sleep tracker and is happy with it. She gives you a wind-down routine for nights after shows, when your head won\'t stop.',
  'Nell asks you to keep your phone out of the bedroom for a week and to wake at the same hour, even the morning after a show.',
  'Nell sees you have averaged five hours a night this month. She blacks out your hotel windows in the plan and moves your calls to after ten.',
  'Nell tells you that you have been running on three or four hours for weeks. She books you two early nights in a row and calls your manager herself.'],
};
const LANTERN_NOTES={
 'lantern.open-mic':[
  'Mags, who has run the open mic since the print shop closed and the club opened, writes your name fifth on the chalkboard, under Jade and her cello. By the time you go on, the room is quiet enough to hear the lantern buzz.',
  'You go on after a comedian who bombed. The room is tense for the first verse, and then a table near the front starts singing your chorus back to you.',
  'Mags gives you the last slot of the night, when only the regulars are left. They stay in their seats until you finish, and one of them asks if you\'re back next week.'],
 'lantern.tips':[
  'The tip jar is an old pickle jar with a hand-lettered label. By the end of your set it\'s full of fives, and someone has folded a napkin with a song request into it.',
  'You play two hours of covers and three of your own songs. The bar staff keep the music off between sets so you can tell the room what\'s coming next.',
  'A group of nurses off a night shift stay for your whole set and empty their pockets into the jar on the way out.'],
 'lantern.demos':[
  'You burned forty CDs last night and wrote the tracklist on each one in marker. By closing time you\'ve sold most of them to people on their way out.',
  'Mags lets you set up a card table by the door under the coat hooks. A guy who books shows for a college radio station buys two and asks for your email.',
  'You sell the demos for whatever people want to pay. Most give you five dollars; one woman gives you twenty and tells you to buy better blank CDs.'],
 'lantern.acoustic':[
  'Sunday nights at The Lantern are seated and quiet, with the house lights low and the door shut. You play on the stool under the lantern, and nobody talks over the bridge.',
  'Mags turns the espresso machine off for your set so the steam doesn\'t cover the quiet parts. You play the slow songs you never get to play anywhere else.',
  'You play without a mic for the last song. The room leans in, and when you finish there is a second of silence before anyone claps.'],
};
const lanternNote=(s,id)=>{const list=LANTERN_NOTES[id];if(!list)return null;return list[((s.star.done?.[`loc:${id}`]||1)-1)%list.length];};

/** The card (and scene) for a wellness notice: classic-drama-cards hands `wellness` notices here. */
export function wellnessCard(s,n,me){
 const beats=lines=>lines.map(l=>Array.isArray(l)?{me:true,text:l[1]}:{me:false,text:l});
 const card=(who,lines,deal,room)=>({who,lines:lines.map(l=>Array.isArray(l)?`You: ${l[1]}`:l),beats:beats(lines),deal,room});
 switch(n.scene){
  case 'warning':return card(manager(),[
   `${me}, can I be honest with you? You have played, partied and flown for weeks without a real break, and it\'s starting to show.`,
   'You sounded hoarse at the last soundcheck, and you fell asleep in the car on the way here.',
   ['me','I\'m fine. Everybody is tired at this point in a year.'],
   'Not like this. The Linden, up the canyon road, has a voice doctor and a therapist who see half the people on the charts. Please book something before your body books it for you.'],
   {head:'🌿 Running on empty',title:'Leo is worried about you',small:'The Linden Wellness Centre is on the map'},'office');
  case 'week-off':return card(manager(),[
   'You didn\'t book a single thing this week, and honestly, it shows in a good way.',
   ['me','I slept until ten three days in a row.'],
   'Good. You look like yourself again. Keep a week like this in the calendar every so often, and you\'ll last a lot longer in this business.'],
   {head:'🛋️ A week off',title:'You took the whole week off',small:'You feel rested'},'livingroom');
  case 'voice-out':return card(person(LINDEN.voice),[
   'Your manager called me when you couldn\'t get through the warm-up. Open wide for me.',
   `Your cords are swollen, and there\'s a small bleed on the left one. You are not singing this week, so I\'ve told them “${n.show}” is off.`,
   ['me','I can\'t cancel. People bought tickets.'],
   'I\'ve already spoken to the promoter. It\'s a medical cancellation, so nobody is suing anyone. Come up to the Linden for a week of vocal rest before you sing again.'],
   {head:'🩺 Your voice gave out',title:`Cancelled: ${n.show}`,small:'A doctor\'s note: no fee, no penalty'},'backstage');
  case 'rehab-out':return card(person(LINDEN.residential),[
   n.how==='intervention'?'Seven days. Your team sent you here, but you were the one who stayed.':'Seven days. You walked in on your own, and you stayed the whole week.',
   'You slept, you ate, and you came to group every morning, even the mornings you didn\'t want to.',
   ['me','I didn\'t think I\'d make it past the second night.'],
   'Most people don\'t think they will. Your phone is at the front desk, and Dr. Hale keeps Thursdays open if you want to keep talking to someone.'],
   {head:'🌿 Finished the programme',title:'A week at the Linden',small:(n.got||[]).filter(x=>x.amount).map(x=>`+${x.amount} ${STAR.stats.find(t=>t.id===x.stat)?.name||x.stat} XP`).join(' · ')||'You feel clear-headed'},'landmark-wellness-suite');
 }
 return card(manager(),['Something happened.'],{head:'🌿 The Linden',title:'',small:''},'office');
}
