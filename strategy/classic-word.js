// Word gets round: how loud the noise around you is, who is making it, and how an offer's caller says they heard.
// Everything here only reads the save. It never rolls the game's dice, so offers, odds and rewards are unchanged:
// the same call is just told in a way that fits what actually happened (a song charting, a TikTok that blew up, a
// release, a post) and how big you are next to the person calling.

/** A steady number from 0 to 1 for this offer and a salt: the same call always reads the same. */
export function hashOf(offer,salt=''){
 let h=7+(Number(offer?.key)||0)*131;
 for(const ch of `${salt}:${offer?.id||''}`)h=(h*31+ch.charCodeAt(0))%1000003;
 return (h%9973)/9973;
}
export const pickBy=(offer,salt,list)=>list[Math.floor(hashOf(offer,salt)*list.length)%list.length];

// ---- who's talking ----
/** The kind of person calling, from their job or who they are:
 * exec (labels, managers, distributors, publishers, business people), booker (promoters, bookers, producers, organisers),
 * brand (brands, fashion and styling), media (editors, publicists, radio), creator (curators, DJs, choreographers, coaches),
 * host (party hosts' people), star (a celebrity calling about business), friend (a celebrity calling you personally). */
export function speakerKind(offer,role=''){
 if(offer?.who)return 'friend';
 if(offer?.caller)return 'star';
 const r=String(role||'').toLowerCase();
 if(/host's assistant/.test(r))return 'host';
 if(/brand|fashion|couture|designer|stylist/.test(r))return 'brand';
 if(/playlist|\bdj\b|dj's|choreographer|coach/.test(r))return 'creator';
 if(/editor|magazine|publicist|station/.test(r))return 'media';
 if(/a&r|label|distributor|publisher|manager|lawyer|founder|business partner/.test(r))return 'exec';
 return 'booker';
}

// ---- the noise around you ----
const songsOf=s=>(s?.packages?.released||[]).filter(p=>p.isPlayerPackage&&p.type==='Studio Recording');
const lastOf=a=>a?.length?a[a.length-1]:null;
/** What is really going on around you this week, strongest first. Each fact names the song or post it's about. */
export function buzzFacts(s){
 const out=[],week=s?.week??0,songs=songsOf(s);
 // A song trending, with what set it off (a TikTok trend, a meme, a celebrity posting it, a TV sync, a playlist).
 for(const p of songs){const b=p.sales?.buzz;if(b?.trending&&b.value>0){const t=lastOf(b.triggers);out.push({kind:'trend',song:p.name,via:t?.kind||'tiktok',power:3});}}
 // On the Hot 100 this week.
 for(const p of songs){const pos=p.sales?.chart?.position;if(pos&&pos<=100)out.push({kind:'chart',song:p.name,n:pos,power:pos<=10?3:pos<=40?2:1});}
 // A TikTok of yours that went viral in the last two weeks.
 for(const t of (s?.tiktok?.posts||[]))if(t.viral&&week-(t.week??-99)<=2){out.push({kind:'viral',song:t.packageName,power:3});break;}
 // Climbing at radio.
 for(const p of songs){const st=p.sales?.radio?.status;if(st==='climbing'||st==='peaked'){out.push({kind:'radio',song:p.name,power:2});break;}}
 // Released in the last three weeks.
 const fresh=songs.filter(p=>p.releaseWeek!=null&&week-p.releaseWeek<=3).sort((a,b)=>b.releaseWeek-a.releaseWeek)[0];
 if(fresh)out.push({kind:'release',song:fresh.name,power:1});
 // An Instagram post in the last two weeks.
 const post=(s?.packages?.released||[]).find(p=>p.isPlayerPackage&&p.type==='Content Creation'&&p.releaseWeek!=null&&week-p.releaseWeek<=2);
 if(post)out.push({kind:'post',power:1});
 return out.sort((a,b)=>b.power-a.power);
}
/** How loud the noise is, next to whoever is calling: 'low' (they talk down to you), 'mid', or 'high' (they defer to
 * you and hurry). `gap` is how many grades the caller sits above you (negative when you're above them). */
export function buzzLevel(s,{gap=0,fame=1,momentum=1,artistRank=0}={}){
 const facts=buzzFacts(s),hot=facts.some(f=>f.power>=3)||momentum>=1.35;
 const warm=hot||facts.some(f=>f.power>=2);
 if(gap>=2&&!hot)return 'low';
 if(hot&&gap<2)return 'high';
 if(artistRank>=4&&gap<=0)return 'high';
 if(!warm&&fame<3&&momentum<1.05)return 'low';
 return 'mid';
}

// ---- how they say it ----
// The opener before why they called: low buzz talks down, high buzz is deferential and in a hurry.
const OPEN={
 low:{
  exec:["I'll be honest with you. I don't usually take a chance on someone at your stage.","You're not on many people's radar yet, so I'll keep this short.","Most people at my level wouldn't bother, but I like to find people early.","Nobody in my hall had heard your name last month."],
  booker:["Nobody is lining up to book you yet, so this could be a real break for you.","I had a place to fill in the lists, and your name was on a scroll someone gave me.","You don't fill the stands yet, but everyone has to start somewhere."],
  brand:["Our guild usually works with much bigger names, but the masters wanted to try someone new.","You're a little unknown for us, but one of our journeymen spoke up for you."],
  media:["You're not a name the taverns know yet, so think of this as a favour.","We don't usually write about people this early, but the archmaester wanted a fresh tale."],
  creator:["You don't have many bannermen yet, but I've got a good ear for these things."],
  host:["The guest list was mostly full, but there's room for one more if you behave."],
  star:["I'm not going to pretend I knew who you were until recently.","Not many people know your name yet, but I have a feeling about you.","I don't usually go out on a limb for someone this new.","You're still new, so let me give you a little push."],
  friend:[],
 },
 high:{
  exec:["Thank you for making time for me. I know everyone wants a piece of you right now.","I'll get straight to the point, because I know the ravens haven't stopped coming.","Before anyone else gets to you, hear me out."],
  booker:["I'm so glad I reached you before someone else did.","I've been sending riders after you all week. Everyone is asking for you."],
  brand:["Every master in our guild has been begging me to write to you.","I'll be honest, we've been racing the other guilds to reach you first."],
  media:["Every bard wants your story right now, and I'd love it to be me.","The archmaester told me not to come back without you."],
  creator:["Every tavern in the Realms is singing about you right now."],
  host:["Everyone keeps asking if you're coming, so I had to ask myself."],
  star:["Every tavern is singing about you. I had to write.","I don't usually write myself, but you're the name everyone keeps saying."],
  friend:["Every tavern is singing about you right now!"],
 },
};
// The same attitude, written in a note (anyone but a friend). Fantasy World: notes come by owl or messenger.
const OPEN_DM={
 low:["Not sure you read notes from strangers, but here goes.","You don't have many bannermen yet, but your last deed caught my eye.","Writing early, before anyone else has heard of you."],
 high:["I know the owls must be queuing at your window, so I'll keep this short.","Sorry for the note. I know everyone is writing to you right now.","Had to get a note to you before anyone else did."],
};
// Said face to face by a messenger they sent, or over a speaking fire (the call scene).
const OPEN_CALL={
 low:["I'll keep this short.","I don't usually send for people this early in their road."],
 high:["Thanks for hearing me out. I know the ravens haven't stopped coming.","I'll be quick, because I know everyone is sending for you right now."],
};
// Face to face, right after they watched you: nobody wrote or heard it second-hand. They walked over.
const OPEN_HERE={
 low:["I'll be honest, I almost didn't come over.","Nobody in here knew your name when you walked in.","You're not on many people's radar yet, so I'll keep this short.","I don't usually walk up to someone this new."],
 high:["I had to come over before somebody else did.","I know everyone in here wants a minute with you, so I'll be quick.","Before anyone else gets to you, hear me out.","Sorry, I had to catch you while you're here."],
};
// Who's talking about you, in the speaker's own world.
const CROWD={exec:'my household',booker:'my heralds',brand:'our guild masters',media:'the taverns',creator:'my listeners',host:'everyone at my table',star:'my bannermen',friend:'the whole company'};
const TREND={
 tiktok:song=>`${song} is in every tavern I walk into.`,
 meme:song=>`The children in the square keep singing ${song} at me.`,
 celebrity:song=>`A great lord asked his minstrel for ${song}, and now everyone is asking about you.`,
 tv:song=>`Someone heard ${song} at a feast in the Red Keep and came straight to me about you.`,
 playlist:song=>`Dandelion added ${song} to his songbook, and people noticed.`,
};
const ordinal=n=>`number ${n}`;
/** One sentence about a real fact, said the way this kind of speaker would say it. */
export function factLine(fact,kind,level,offer){
 const crowd=CROWD[kind]||'people',song=fact.song;
 switch(fact.kind){
  case 'trend':{
   const base=(TREND[fact.via]||TREND.tiktok)(song);
   if(level==='high'&&kind==='star')return pickBy(offer,'fans',[`${base} My bannermen keep singing it at me.`,`My fans won't stop asking me about ${song}.`]);
   if(level==='high'&&kind==='exec')return pickBy(offer,'fans',[`${base} ${crowd[0].toUpperCase()+crowd.slice(1)} won't stop playing it.`,`${song} is everywhere, and folk keep knocking at our door asking about you.`]);
   return base;
  }
  case 'chart':
   if(kind==='exec')return pickBy(offer,'chart',[`A herald read out the Bards' Board this morning, and ${song} is at ${ordinal(fact.n)}.`,`${song} is at ${ordinal(fact.n)} on the Bards' Board, and the whole hall is talking about it.`]);
   if(kind==='booker')return `${song} is at ${ordinal(fact.n)} on the Bards' Board, and ${crowd} haven't stopped asking about you.`;
   if(kind==='star'||kind==='friend')return `You're at ${ordinal(fact.n)} with ${song}. I see you!`;
   return `${song} is at ${ordinal(fact.n)} on the Bards' Board, and ${crowd} keep asking about you.`;
  case 'viral':
   if(kind==='creator')return `Your tale with ${song} is in every tavern right now.`;
   return pickBy(offer,'viral',[`That tale of yours with ${song} spread like fire. Somebody told it to me twice in one day.`,`I heard your tale with ${song}. Everyone did.`]);
  case 'radio':
   if(kind==='exec')return `${crowd[0].toUpperCase()+crowd.slice(1)} hush the hall every time ${song} is sung.`;
   return `I heard a minstrel sing ${song} on the road this morning.`;
  case 'release':
   if(level==='low')return `I gave ${song} a listen. It's not bad at all.`;
   return pickBy(offer,'release',[`I've been humming ${song} since the day it was first sung.`,`I heard ${song} the day it was first sung.`]);
  case 'post':
   if(kind==='brand')return 'Our guild masters read the notice you nailed up this week.';
   return 'I read the notice you nailed up at the Pony the other day.';
 }
 return '';
}
/** A friend telling them about you, for when nothing else is going on. */
export const NOBODY_LINES=['A friend of mine mentioned your name.','Someone I trust told me to keep an eye on you.'];

/**
 * How they heard of you, as one or two sentences. `seen` is what they saw you do ("I saw you nail a vocal in one take"), when
 * the offer came from something you did, as a whole clause; `after` is the last booking that led here. Facts are only used if true.
 */
export function heardLine(s,offer,ctx={}){
 const line=heardText(s,offer,ctx);
 return isDm(offer)&&(ctx.level||'mid')!=='low'?withEmoji(offer,line):line;
}
function heardText(s,offer,{kind='booker',level='mid',seen=null,after=null}={}){
 // A friend asking you out doesn't talk down to you, however big they are.
 if(kind==='friend'&&level==='low')level='mid';
 if(offer?.inPerson&&seen)return hereText(offer,kind,level,seen);
 const facts=buzzFacts(s),top=facts[0]||null;
 // Not every call leads with an attitude: a third of them get straight to it.
 // In a DM or on the phone, the attitude is said the way that medium says it.
 const lists=[...(OPEN[level]?.[kind]||[]),...(mediumOf(offer)==='call'&&kind!=='friend'?OPEN_CALL[level]||[]:[])];
 const own=isDm(offer)&&kind!=='friend'?OPEN_DM[level]||[]:lists;
 const open=own.length&&hashOf(offer,'attitude')<.67?pickBy(offer,'open',own):'';
 const say=(...parts)=>parts.filter(Boolean).join(' ');
 if(seen){
  // What they saw, coloured by the noise: low is lukewarm, high is "so did everyone".
  const saw=level==='low'?pickBy(offer,'saw',[`${seen}. It wasn't bad.`,`${seen}. You've got potential.`])
   :level==='high'?pickBy(offer,'saw',[`${seen}, and so did half the room.`,`${seen}. People haven't stopped talking about it.`])
   :`${seen}. Honestly? I was impressed.`;
  // In a loud week, what else they've heard backs it up.
  const extra=level==='high'&&top&&top.power>=2?factLine(top,kind,level,offer):'';
  // Two beats at most, so the reason doesn't run longer than the offer: the attitude, or the extra noise.
  return extra&&open?(hashOf(offer,'beat')<.5?say(open,saw):say(saw,extra)):say(open,saw,extra);
 }
 if(after){
  const press=level==='low'?`I heard a little about how ${after}.`
   :level==='high'?pickBy(offer,'press',[`Ever since ${after}, your name is in every tale I hear.`,`After ${after}, everyone wants a piece of you.`])
   :pickBy(offer,'press',[`Ever since ${after}, your name keeps coming up.`,`I heard how ${after}. Word travels fast.`]);
  return say(open,press);
 }
 if(top)return say(open,factLine(top,kind,level,offer));
 return say(open,pickBy(offer,'nobody',NOBODY_LINES));
}

/** Someone in the room who just watched you do it: what they saw is the reason, said as something they saw with their
 * own eyes. No chart, TikTok, radio or post on top, and no "I had to reach out". */
function hereText(offer,kind,level,seen){
 const own=kind==='friend'?[]:OPEN_HERE[level]||[];
 const open=own.length&&hashOf(offer,'attitude')<.67?pickBy(offer,'open',own):'';
 const saw=level==='low'?pickBy(offer,'saw',[`${seen}. It wasn't bad.`,`${seen}. You've got potential.`])
  :level==='high'?pickBy(offer,'saw',[`${seen}, and so did the whole room.`,`${seen}. Nobody in here could look away.`,`${seen}. I had to say something.`])
  :pickBy(offer,'saw',[`${seen}. Honestly? I was impressed.`,`${seen}. I had to say something.`,`${seen}. That was something.`]);
 return [open,saw].filter(Boolean).join(' ');
}

// ---- introducing themselves ----
/** Half the time a caller skips saying their own name: the nameplate already shows who's talking. */
export const skipsIntro=offer=>hashOf(offer,'intro')<.5;

// ---- how the offer reaches you ----
// Mediums: 'scene' (they ask you in person, the way every offer used to arrive), 'call' (a phone call, played as a
// comic split screen), 'instagram' and 'tiktok' (a DM in that app, answered there). Only the delivery changes: the
// offer, its odds, its rewards and what Yes and No do are the same whichever way it comes.
export const MEDIUMS=['scene','call','instagram','tiktok'];
export const isDm=offer=>offer?.medium==='instagram'||offer?.medium==='tiktok';
export const mediumOf=offer=>offer?.medium||'scene';
// A DM's flavour: Instagram is warm and polished, TikTok is loud.
const EMOJI={instagram:['✨','🤍','👀'],tiktok:['🔥','😭','👀']};
/** A typed line gets an emoji at the end, about half the time, the way people DM. */
export function withEmoji(offer,line,salt='emoji'){
 const list=EMOJI[offer?.medium];if(!list||!line||/[\u{1F300}-\u{1FAFF}\u2728\u{1F90D}]$/u.test(line))return line;
 return hashOf(offer,salt)<.55?`${line} ${pickBy(offer,salt+'pick',list)}`:line;
}
/** "So here's what I've got for you:" said the way the medium says it. */
export const DEAL_LEAD={scene:"So here's what I've got for you:",call:"So here's what I've got for you:",instagram:"Here's what we have in mind:",tiktok:"Okay so here's the idea:"};
export const dealLead=offer=>DEAL_LEAD[mediumOf(offer)]||DEAL_LEAD.scene;
/** How the ask ends: "Are you in?" in person and on the phone, typed in a DM. */
export function closeFor(offer,kind='booker'){
 const m=mediumOf(offer);
 if(m==='instagram')return pickBy(offer,'close',kind==='brand'||kind==='media'||kind==='host'?["Would love to make this happen. Let me know! ✨","Let me know if you're in 🤍"]:["Let me know if you're in! ✨","You in? 🙌"]);
 if(m==='tiktok')return pickBy(offer,'close',kind==='creator'||kind==='friend'?["You in?? 👀","Say yes 🙏","Let me know asap!! 🔥"]:["Let me know if you're in! 🔥","You in? 👀"]);
 if(m==='call')return pickBy(offer,'close',['Are you in?','What do you say, are you in?']);
 return 'Are you in?';
}
// Base weights by who's offering: execs and bookers pick up the phone, brands and hosts slide into Instagram DMs,
// curators, DJs and choreographers live on TikTok, stars and friends do a bit of everything.
const WEIGHTS={
 exec:{scene:35,call:50,instagram:10,tiktok:5},
 booker:{scene:40,call:40,instagram:12,tiktok:8},
 brand:{scene:25,call:15,instagram:45,tiktok:15},
 media:{scene:35,call:35,instagram:22,tiktok:8},
 creator:{scene:20,call:10,instagram:25,tiktok:45},
 host:{scene:30,call:15,instagram:45,tiktok:10},
 star:{scene:35,call:30,instagram:25,tiktok:10},
 friend:{scene:20,call:30,instagram:35,tiktok:15},
};
/**
 * How this offer reaches you. Renown (1-10) shifts it: nobody has an unknown's number, so they DM; once you're big,
 * your team takes calls. A DM needs an account in that app (`accounts`). Storylines, summonses, love-life plans and
 * people already in the room keep the in-person scene, and a once-in-a-career offer always comes by phone.
 */
export function mediumFor(offer,{role='',fame=1,accounts={instagram:false,tiktok:false},plan=false}={}){
 if(!offer||offer.inPerson||offer.story)return 'scene';
 if(offer.jackpot)return 'call';
 if(plan)return hashOf(offer,'medium')<.6?'call':'scene';
 const w={...(WEIGHTS[speakerKind(offer,role)]||WEIGHTS.booker)},f=Math.max(1,Math.min(10,fame||1));
 w.call+=3*(f-1);w.instagram+=2*(10-f);w.tiktok+=1.5*(10-f);
 if(!accounts.instagram){w.scene+=w.instagram;w.instagram=0;}
 if(!accounts.tiktok){w.scene+=w.tiktok;w.tiktok=0;}
 const total=MEDIUMS.reduce((t,m)=>t+w[m],0);let at=hashOf(offer,'medium')*total;
 for(const m of MEDIUMS){if(at<w[m])return m;at-=w[m];}
 return 'scene';
}
