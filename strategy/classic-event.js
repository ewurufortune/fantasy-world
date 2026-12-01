// Classic mode: the arena's event this week. There is no "Headline a show" any more: touring covers your own shows.
// Instead, whatever is on at the arena this week (the "On this week" happening: someone's tour, a game, WrestleMania,
// Disney on Ice) is the event. Showing up costs nothing. Once you're there you pick what you do inside it: perform
// (debut a new song, give a single its first live outing, your biggest hit, open for the headliner, the anthem before
// tip-off…) or wear the stage outfit. Each of those costs its own energy and gives its own XP and calls.
//
// The event's fee is what headlining used to pay (the retired arena.headline move's pay, scaled the same way), and it
// rests the same way at the top tiers, so the money curve doesn't move. It's paid with the first thing you do there.
// Show up and do nothing, and nobody pays you; at Next Week it costs you a little Celebrity, like cancelling does.
//
// This module is data and plain helpers only; classic-star.js runs the rules (attendEvent, doMove, starWeek).

/** Moves Classic no longer offers. They stay in the data (2.5's export) so old saves and old calls still read. */
export const RETIRED_MOVES=new Set(['arena.headline']);
/** The place that has an event each week, and the retired move whose pay is the event's fee. */
export const EVENT_PLACES=new Set(['arena']);
export const FEE_MOVE='arena.headline';
/** Celebrity lost at Next Week for showing up to the event and doing nothing (cancelling a booking costs .3). */
export const IDLE_HIT=.15;

/** What kind of event a happening is: someone's 'concert', a sports 'game', a 'fight' night, or a 'family' show. */
export function eventKind(name){
 const n=String(name||'');
 if(/WWE|WrestleMania|UFC/.test(n))return 'fight';
 if(/\bgame\b|Game \d|match|basketball|Lakers|WNBA|NBA|Globetrotters|volleyball|roller derby|bull riding|gymnastics|cheerleading|tournament/i.test(n))return 'game';
 if(/Disney on Ice|Monster Jam|Sesame Street|PAW Patrol|Bluey|Hot Wheels|Cirque|graduation|revival|Drag Race|stage play|Streamer University/i.test(n))return 'family';
 return 'concert';
}
/** Who's top of the bill: "Taylor Swift" from "Taylor Swift's Eras Tour", or a plain stand-in. */
export function headlinerOf(name){
 const m=/^([A-Z][^|]*?)(?:'s|’s|s')\s/.exec(String(name||''));
 return m?m[1]:'the headliner';
}
/** Words for the event card, by kind. */
export const EVENT_BLURB={
 concert:'The arena is sold out and the headliner\'s people want you on the bill. Show up and see what you can do tonight.',
 game:'Courtside seats, a jumbotron and twenty thousand people who came for the game. Show up and steal the night.',
 fight:'Pyro, walkouts and a crowd that came to scream. Show up and give them something to scream about.',
 family:'A whole arena of families and kids who know every word to everything. Show up and win them over.',
};

const ALL=['concert','game','fight','family'];
const z=[0,0,0,0,0];
const mv=(id,stat,name,seen,kit,minutes,fits,opportunities,extra={})=>({id:`arena.${id}`,place:'arena',stat,name,seen,kit,needs:'',opportunities,restHours:10,minutes,cost:[...z],pay:[...z],event:true,group:'perform',fits,...extra});

/** The new things to do inside the event. Each names one specific moment; {headliner}, {song} and {hit} are filled
 * in from the event and your songs. */
export const NEW_EVENT_MOVES=[
 mv('live-debut','fame','Give "{song}" its first-ever live performance','give that song its live debut','sing',60,ALL,
  [{id:'radio-interview',chance:.2},{id:'playlist-add',chance:.15}],{song:'debut'}),
 mv('hit','fame','Perform "{hit}" and let the whole arena sing it back','sing that hit with the whole arena','sing',60,ALL,
  [{id:'concert-booking',chance:.25},{id:'festival-slot',chance:.1}],{song:'hit'}),
 mv('opener','fame','Open for {headliner} with a three-song set','open the show with that three-song set','sing',90,['concert'],
  [{id:'opening-slot',chance:.25},{id:'concert-booking',chance:.1}]),
 mv('encore-guest','celebrity','Jump onstage as a surprise guest in {headliner}\'s encore','crash that encore as the surprise guest','hype',30,['concert'],
  [{id:'collab-offer',chance:.2},{id:'tv-appearance',chance:.1}]),
 mv('b-stage','starQuality','Play a piano ballad on the B-stage in the middle of the crowd','play that ballad on the B-stage','sing',45,['concert'],
  [{id:'producer-session',chance:.15},{id:'vocal-coach',chance:.1}]),
 mv('dj-booth','celebrity','Take over the DJ booth for the changeover between sets','take over the DJ booth between sets','dj',40,['concert'],
  [{id:'remix-offer',chance:.2},{id:'party-invite',chance:.1}]),
 mv('anthem','starQuality','Sing the national anthem before the opening whistle','sing that anthem','sing',20,['game','fight'],
  [{id:'sports-invite',chance:.2},{id:'tv-appearance',chance:.1}]),
 mv('halftime','fame','Play two songs on the court at halftime','play that halftime set','sing',45,['game'],
  [{id:'festival-slot',chance:.15},{id:'brand-endorsement',chance:.1}]),
 mv('timeout-dance','celebrity','Lead the jumbotron dance break during a timeout','lead the dance break on the big screen','dance',20,['game'],
  [{id:'choreographer',chance:.15},{id:'guest-appearance',chance:.1}]),
 mv('ring-walk','fame','Sing a fighter all the way to the ring on their walkout','sing that fighter out to the ring','sing',30,['fight'],
  [{id:'sports-invite',chance:.2},{id:'interview-special',chance:.1}]),
 mv('singalong','starQuality','Lead fifteen thousand kids in a sing-along between acts','lead that kids\' sing-along','sing',40,['family'],
  [{id:'voice-role',chance:.15},{id:'tv-appearance',chance:.1}]),
 mv('character-dance','celebrity','Do a dance break with the show\'s costumed characters','dance with the costumed characters','dance',30,['family'],
  [{id:'guest-appearance',chance:.15},{id:'brand-endorsement',chance:.1}]),
];
/** The arena's moves from 2.5 that now happen inside the event, and where they fit. */
export const EVENT_FITS={
 'arena.new-song':{fits:ALL,song:'unreleased',name:'Debut "{song}" live before it\'s out'},
 'arena.big-note':{fits:['concert','family']},
 'arena.routine':{fits:['concert','game','family']},
 'arena.acoustic':{fits:['concert']},
 'arena.surprise-guest':{fits:['concert']},
 'arena.partner-onstage':{fits:['concert']},
 'arena.fan-onstage':{fits:['concert','family']},
 'arena.stage-outfit':{fits:ALL,group:'look'},
};
/** Marks 2.5's arena moves as event moves (once). */
export function markEventMoves(moves){
 for(const m of moves){const f=EVENT_FITS[m.id];if(f&&!m.event)Object.assign(m,{event:true,group:'perform'},f);}
 return moves;
}

// ---- your songs, for the song moves ----
const songs=(list)=>(list||[]).filter(p=>p.type==='Studio Recording');
const peakOf=p=>p.sales?.chart?.peak??p.peakPosition??999;
/** The next song you've scheduled to come out, else the newest song you've recorded and not put out. */
export const unreleasedSong=s=>{const list=songs(s.packages?.unreleased);return list.filter(p=>Number.isInteger(p.releaseOn)).sort((a,b)=>a.releaseOn-b.releaseOn)[0]||list.slice(-1)[0]||null;};
/** Your newest released song that hasn't been played live yet. */
export function debutSong(s){
 const live=new Set(s.star?.liveDebuts||[]);
 return songs(s.packages?.released).filter(p=>!live.has(p.id)).sort((a,b)=>(b.releaseWeek??0)-(a.releaseWeek??0))[0]||null;
}
/** Your best-known song: the best chart peak, then the newest. */
export function hitSong(s){
 return songs(s.packages?.released).slice().sort((a,b)=>peakOf(a)-peakOf(b)||(b.releaseWeek??0)-(a.releaseWeek??0))[0]||null;
}
export const SONG_FOR={unreleased:unreleasedSong,debut:debutSong,hit:hitSong};
export const SONG_LOCK={
 unreleased:'Record a new song in the studio first.',
 debut:'Every song you\'ve released has had its live debut. Release a new one.',
 hit:'Release a song first.',
};
