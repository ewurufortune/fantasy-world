// Classic: the same action or the same kind of opportunity done back to back used to play the exact same
// frame (the same TikTok caption, the same "what a night" story, the same headline). This dresses a frame
// differently each time without touching what it is for: the result, rewards and the action stay the same.
// What changes: the words (captions, titles, cover lines, comments), sometimes the frame itself (a story can
// become a TikTok, a post or a paparazzi shot), and a frame that follows one at the same place, with the same
// person or of the same kind says so ("back at Velour again", "{with} again?? 👀").
//
// Everything a player reads is written the way the internet, a TV channel or a tabloid would write it.
// {name}, {with} and {song} are filled in later by the frame; {place} is filled in here.

const pick=(list,rng)=>list[Math.floor(rng()*list.length)%list.length];
/** An index into `list` that isn't `avoid` (unless the list has only one entry). */
function freshIndex(n,rng,avoid){
 if(n<=1)return 0;
 const open=Array.from({length:n},(_,i)=>i).filter(i=>i!==avoid);
 return open[Math.floor(rng()*open.length)%open.length];
}

// ---- Words that used to repeat word for word. Index 0 is the original, so it stays in the rotation. ----
const CAPTIONS=[
 [/^what a night$/,['what a night','still not over tonight','core memory unlocked 🌙','the group chat is going to hear about this','10/10, no notes','we don\'t do quiet nights']],
 [/^work trip, apparently ✈️$/,['work trip, apparently ✈️','they call this work 😌','out of office (sort of) ✈️','business, but make it fun']],
 [/^gig night 🎸$/,['gig night 🎸','tiny room, loud crowd','soundcheck → showtime 🎸','played my heart out tonight']],
 [/^another year 🎂$/,['another year 🎂','birthday behaviour 🥳','make a wish 🕯️','older, not wiser 🎂']],
 [/^recent ✨$/,['recent ✨','lately 🤍','a few from this week','photo dump 📸']],
 [/^new look, who dis$/,['new look, who dis','switched it up 💇','new era loading','the mirror is in love']],
 [/^\{name\} live\. (.+)$/,['{name} live. $1','{name} at $1 and i\'m still shaking','i was at $1 tonight. no words','$1 will never be the same after that','front row at $1, i can\'t feel my legs']],
 [/^they headlined and i was RIGHT THERE$/,['they headlined and i was RIGHT THERE','headliner energy. i\'m not ok','i will be telling my kids about this show','that was a HEADLINE set']],
 [/^the choreo in person is something else$/,['the choreo in person is something else','not one step missed. NOT ONE','the dance break live??','i need the choreographer\'s number']],
];
const LINES=[
 ['THEY\'RE ON','THE VOCALS','THE BOW 😭'],
 ['HERE WE GO','I CAN\'T BREATHE','LOOK AT THEM'],
 ['FRONT ROW','SING IT','ENCORE ENCORE'],
 ['THE LIGHTS','THE CROWD','THE VOICE'],
 ['GOOSEBUMPS','NOT READY','STILL SCREAMING'],
];
const LINE_SETS=[
 LINES,
 [['coming up after the break','the interview everyone\'s talking about'],['after the break: a story they\'ve never told','stay with us'],['still to come: a surprise for the audience','you won\'t want to miss this'],['the guest everyone wanted','more after these messages']],
 [['next: the new single, live','plus the story behind it'],['next: a performance you\'ll want to clip','plus: a game you won\'t believe'],['coming up: the song of the summer, live','and a very honest interview']],
 [['“They looked so happy,” says an onlooker','A source says it\'s “the real thing”','“The whole street stopped,” says a fan'],['“They couldn\'t stop laughing,” says a waiter','Friends say it\'s “been a long time coming”','“Phones were out everywhere,” says a fan'],['“They didn\'t care who was watching,” says a witness','An insider calls it “very serious”','“It was like a movie,” says a passer-by']],
 [['“This is just the beginning”','the cover story','how a voice took over the world','the new generation'],['“I stopped asking for permission”','the cover story','the year everything changed','plus: the playlist that made them'],['“I know exactly who I am now”','exclusive','inside the fastest rise in pop','the next chapter']],
];
const TITLES=[
 [/^Tonight$/,['Tonight','Late Night Live','Prime Time','After Dark','The Evening Show']],
 [/^\{song\} · new session$/,['{song} · new session','{song} · take two','{song} · vocal comp','{song} · late session']],
 [/^\{name\} And \{with\}: It's Official\?$/,['{name} And {with}: It\'s Official?','{name} And {with}: Getting Serious?','Date Night For {name} And {with}','{name} And {with}, Hand In Hand']],
 [/^\{name\} And \{with\}: Picture Perfect$/,['{name} And {with}: Picture Perfect','{name} And {with} Strike A Pose','Double Trouble: {name} And {with}','{name} And {with} Light Up The Lens']],
 [/^ICON$/,['ICON','STATIC','IT LIST']],
];
const SUBS=[
 [/^special guest$/,['special guest','tonight\'s guest','in the chair tonight','first time on the couch']],
 [/^Spotted on a date night at Velour$/,['Spotted on a date night at Velour','A cosy corner booth at Velour','Seen sneaking out of Velour together']],
 [/^Spotted on a date and looking very cosy$/,['Spotted on a date and looking very cosy','Seen sharing dessert and a lot of smiles','Caught leaving dinner together, again and again']],
 [/^The two stars pose up a storm$/,['The two stars pose up a storm','The photo everyone is reposting','Two stars, one very good angle']],
];
// More of what people say under a frame, mixed with the frame's own so the first few aren't always the same.
const MORE_COMMENTS={
 igStory:['who took this 😭','i\'d pay to be there','the playlist??','ok but the outfit','living through this story'],
 tiktok:['how is this free','the algorithm finally loves me','the sound is stuck in my head','i\'ve shared this to every group chat'],
 igPost:['main character','frame it','this needs to be a poster','the angles are illegal'],
 fancam:['the crowd was so loud','best night of my life','i lost my voice screaming','they looked right at me i swear'],
 tv:['the host is a fan, it\'s obvious','i\'m watching this on repeat','they were so natural up there','tv gold'],
 paparazzi:['the paps are everywhere 😭','they look so good together','i need to know more','tabloid of the year'],
 studio:['run it back once more','that harmony though','we\'re keeping that','goosebumps on the playback'],
};

// ---- A few frames can become another frame entirely, so two in a row look different. ----
// Each swap keeps the original beats, so the character does the same thing inside the new frame.
const SWAPS={
 'party':[
  {kind:'tiktok',caption:'pov: you\'re at the party everyone wishes they were at',tag:'original sound · {name}',comments:['the vibes are unmatched','who\'s the DJ??','i need an invite','this is living on my fyp']},
  {kind:'igPost',caption:'last night 🥂',comments:['the photo dump of the year','everyone looks so good','where was my invite','iconic night'],photo:true},
  {kind:'paparazzi',title:'{name} Parties Until Sunrise',sub:'Spotted at {place} with a very famous crowd',lines:['“They were the last to leave,” says a bartender','A source says the night “went way too late”','“Everyone wanted a photo,” says a guest'],photo:true},
 ],
 'show':[
  {kind:'igPost',caption:'the view from up here 🎤 thank you for tonight',comments:['the crowd shot!!','i\'m in this photo somewhere','best show i\'ve ever been to','thank YOU'],photo:true},
  {kind:'igStory',caption:'look at them all 🥹',tag:'tonight',comments:['i was there!!','the lights','i\'m crying again','see you next time']},
 ],
};

// ---- When something repeats, the frame admits it. ----
const AGAIN_PLACE_CAPTION=[' (back at {place} again)',' · {place}, round two',' · can\'t stay away from {place}'];
const AGAIN_PLACE_COMMENT=['they\'re ALWAYS at {place} lol','{place} is basically their second home','didn\'t they just post from {place}?'];
const AGAIN_WITH_COMMENT=['{with} again?? 👀','them two again, i see you','ok {with} is ALWAYS there now'];
const AGAIN_KIND_COMMENT=['another one?? they\'re on a roll','didn\'t they just do this 😭 not complaining','back to back, we love to see it'];
const AGAIN_WITH_TITLE=['{name} And {with}: Together Again','{name} And {with}, Again','Round Two For {name} And {with}'];
const CAPTION_KINDS=new Set(['igStory','igPost','tiktok','x','live']);

function swapText(rules,text,rng,avoid){
 if(!text)return {text,index:-1};
 for(const [re,alts] of rules){
  const m=text.match(re);if(!m)continue;
  const index=freshIndex(alts.length,rng,avoid);
  return {text:alts[index].replace(/\$1/g,m[1]??''),index};
 }
 return {text,index:-1};
}
function swapLines(lines,rng,avoid){
 if(!lines?.length)return {lines,index:-1};
 const key=JSON.stringify(lines);
 for(const sets of LINE_SETS){
  if(!sets.some(set=>JSON.stringify(set)===key))continue;
  const index=freshIndex(sets.length,rng,avoid);
  return {lines:sets[index],index};
 }
 return {lines,index:-1};
}
/** The frame's own comments plus a few more, in a new order, leaving out the ones shown last time first. */
function mixComments(comments,kind,rng,lastShown){
 const pool=[...new Set([...(comments||[]),...(MORE_COMMENTS[kind]||[])])];
 if(pool.length<=1)return pool;
 const shuffled=pool.map(c=>({c,r:rng()})).sort((a,b)=>a.r-b.r).map(x=>x.c);
 const seen=new Set(lastShown||[]);
 return [...shuffled.filter(c=>!seen.has(c)),...shuffled.filter(c=>seen.has(c))].slice(0,Math.max(4,(comments||[]).length));
}

/**
 * Dresses `spec` for this play. `ctx` is {family, place, placeName, with}; `history` is the frames already
 * played this session, newest last. Returns the dressed spec and a record to add to the history.
 */
export function varyFrame(spec,ctx,history=[],rng=Math.random){
 const prev=history[history.length-1]||null;
 const lastSame=[...history].reverse().find(h=>h.family===ctx.family)||null;
 const picks={};
 let out={...spec};
 // A different frame entirely, when the last one looked like this one.
 const swaps=SWAPS[ctx.swap||''];
 if(swaps&&prev&&(prev.kind===spec.kind||prev.family===ctx.family)){
  const options=[null,...swaps];
  const at=freshIndex(options.length,rng,prev.family===ctx.family?prev.picks?.swap??0:0);
  picks.swap=at;
  if(options[at])out={...out,...options[at],beats:spec.beats,...(spec.kind==='fancam'&&spec.backdrop===undefined?{backdrop:'concert'}:{})};
 }else picks.swap=0;
 const caption=swapText(CAPTIONS,out.caption,rng,lastSame?.picks?.caption);out.caption=caption.text;picks.caption=caption.index;
 const title=swapText(TITLES,out.title,rng,lastSame?.picks?.title);out.title=title.text;picks.title=title.index;
 const sub=swapText(SUBS,out.sub,rng,lastSame?.picks?.sub);out.sub=sub.text;picks.sub=sub.index;
 const lines=swapLines(out.lines,rng,lastSame?.picks?.lines);out.lines=lines.lines;picks.lines=lines.index;
 let comments=mixComments(out.comments,out.kind,rng,lastSame?.comments||prev?.comments);
 // Say it when it repeats: the same person, the same place, or the same kind of thing straight after.
 const samePlace=!!(prev&&ctx.place&&prev.place===ctx.place);
 const sameWith=!!(prev&&ctx.with&&prev.with===ctx.with);
 const sameKind=!!(prev&&prev.family===ctx.family);
 const place=ctx.placeName||'the party';
 let again=null;
 if(sameWith){
  again='with';
  comments=[pick(AGAIN_WITH_COMMENT,rng),...comments];
  if(out.kind==='paparazzi'&&/\{with\}/.test(out.title||''))out.title=pick(AGAIN_WITH_TITLE,rng);
 }else if(samePlace){
  again='place';
  comments=[pick(AGAIN_PLACE_COMMENT,rng),...comments];
  if(CAPTION_KINDS.has(out.kind)&&out.caption)out.caption=out.caption+pick(AGAIN_PLACE_CAPTION,rng);
  if(out.kind==='igStory'&&out.tag)out.tag=`${out.tag} · again`;
  if(['paparazzi','carpet'].includes(out.kind))out.sub=`Back at ${'{place}'} again`;
  if(out.kind==='tv'&&out.lines?.length)out.lines=['welcome back. you know this face',...out.lines.slice(1)];
 }else if(sameKind){
  again='kind';
  comments=[pick(AGAIN_KIND_COMMENT,rng),...comments];
 }
 const put=text=>typeof text==='string'?text.replace(/\{place\}/g,place):text;
 // Only the words the frame has: a key set to undefined would hide the plan's empty default and crash the player.
 out={...out,comments:comments.map(put)};
 for(const k of ['caption','title','sub','tag'])if(out[k]==null)delete out[k];else out[k]=put(out[k]);
 if(out.lines)out.lines=out.lines.map(put);else delete out.lines;
 if(out.comments.length===0)delete out.comments;
 return {spec:out,again,record:{family:ctx.family,kind:out.kind,place:ctx.place||null,with:ctx.with||null,picks,comments:out.comments?.slice(0,3)||[]}};
}

// The frames played since the app opened. Back-to-back is what matters, so a handful is enough.
const HISTORY=[];
export const recentFrames=()=>HISTORY.slice();
export function rememberFrame(record){HISTORY.push(record);if(HISTORY.length>8)HISTORY.shift();}
export function forgetFrames(){HISTORY.length=0;}
