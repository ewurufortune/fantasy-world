// Classic mode: reactions on X. When the public reacts to something you did (a feud clapback, an apology, a viral
// clip, a gig for a dictator), the game opens X on the conversation instead of having your manager read it out: a
// handful of posts from fans, critics, the press and gossip accounts, mostly on one side, with a few on the other.
// Pure text and a seeded roll per notice, so the same notice always shows the same feed.
import {isVice} from './classic-vice.js';
import {DRAMA} from './classic-data/drama.js';

const first=name=>String(name||'').trim().split(/\s+/)[0]||name;
const squash=t=>String(t||'').replace(/[^A-Za-z0-9]/g,'');
const upper=t=>t?t[0].toUpperCase()+t.slice(1):t;
// "you laughing so hard…" is how your manager says it; on X it's about you by name.
const clipAct=text=>String(text||'').replace(/^you /,'').replace(/\byou(?= fell\b)/g,'they').replace(/\byour\b/g,'their').replace(/\byou\b/g,'them');
function roller(text){let v=0;for(const ch of String(text))v=(v*31+ch.charCodeAt(0))%2147483647;v=v||7;return ()=>(v=v*16807%2147483647)/2147483647;}
const pick=(roll,list)=>list[Math.floor(roll()*list.length)%list.length];
function shuffle(roll,list){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(roll()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

// ---- who posts ----
const PRESS=[{author:DRAMA.staff.reporter.name,handle:'@carmendiaz_pw',verified:true},{author:'Popstar Weekly',handle:'@popstarweekly',verified:true},{author:'Chart Spy',handle:'@chartspy',verified:true}];
// In Vice City the press is the city's own gossip pages and street-watchers, not the music press.
const VICE_PRESS=[{author:DRAMA.staff.reporter.name,handle:'@carmendiaz_lbc',verified:true},{author:'Miami Confidential',handle:'@lumenbayconfidential',verified:true},{author:'StreamWatch',handle:'@streamwatch',verified:true}];
const VICE_CRITICS=[{author:'Rex Holloway',handle:'@rexhollowayvc',verified:true},{author:'The Night Shift',handle:'@thenightshiftvc',verified:true},{author:'Ines Park',handle:'@inesparkwrites',verified:false}];
const CRITICS=[{author:'Rex Holloway',handle:'@rexhearsmusic',verified:true},{author:'The Needle',handle:'@theneedlemag',verified:true},{author:'Ines Park',handle:'@inesparkwrites',verified:false}];
const GOSSIP=[{author:'Tasha Vine',handle:'@tashavine',verified:true},{author:'Spill Central',handle:'@spillcentral',verified:false},{author:'Pop Tea Daily',handle:'@popteadaily',verified:false}];
const PEOPLE=['maya ✨','jordy','kels 🌙','Dev','tori','nate','ash','brii','Lou','sammy','Rin','dante'];
const FAN_SUFFIX=[['Updates','updates'],['Daily','daily'],['Hive','hive'],['Nation','nation'],['HQ','hq'],['Angels','angels']];
function fanOf(roll,name){const [a,b]=pick(roll,FAN_SUFFIX),f=first(name);return {author:`${f} ${a}`,handle:`@${squash(f).toLowerCase()}${b}`,verified:false};}
function person(roll){const n=pick(roll,PEOPLE);return {author:n,handle:`@${squash(n).toLowerCase()}${Math.floor(roll()*900)+100}`,verified:false};}
function poster(roll,role,c){
 if(role==='press')return pick(roll,c.vice?VICE_PRESS:PRESS);
 if(role==='critic')return pick(roll,c.vice?VICE_CRITICS:CRITICS);
 if(role==='gossip')return pick(roll,GOSSIP);
 if(role==='fan')return fanOf(roll,c.me);
 if(role==='rival')return c.them?fanOf(roll,c.them):person(roll);
 return person(roll);
}

// ---- what they say ----
// Each line is [who, words]. {me} is your name, {Me} your first name; the rest are the notice's own facts.
// `good` lines are on your side and `bad` lines aren't; `mood` says which side most of the feed is on.
const WHAT={diss:'the diss track',prestige:'the diss track',callout:'that callout mid-show',dome:'the Dome callout',mic:'the club mic moment',spill:'the interview',parody:'the parody sketch',shade:'the red carpet shade',statement:'the label statement',flex:'the yacht photo dump',post:'the live',court:'the defamation suit',report:'the police report',receipts:'the receipts',highroad:'the "wishing them well" post'};
const REACTIONS={
 'feud-reply':{
  when:n=>!n.ignored&&n.clap!=='truce',
  facts:n=>{const c=DRAMA.clapbacks.find(x=>x.id===n.clap);return {them:n.who?.name,track:n.track||'',what:WHAT[c?.kind]||'the clapback',kind:c?.kind};},
  topic:c=>c.track?`"${c.track}"`:`${c.me} vs ${c.them}`,
  mood:n=>n.landed?'good':'bad',
  good:c=>[
   ['press','{Me} just answered {them} with {what}, and the internet has picked a side.'],
   ...(c.kind!=='highroad'?[['fan','{what} has me SCREAMING. {them} is never recovering 😭']]:[]),
   ['fan','{them} really thought {Me} would stay quiet. Imagine.'],
   ['gossip','👀 {them}\'s team has gone very quiet since {what}.'],
   ['critic','Petty, sharp and weirdly well done. {Me} won this round.'],
   ['person','whoever told {Me} to go after {them} deserves a raise'],
   ...(c.track?[['fan','"{track}" on repeat. {them} who?'],['critic','"{track}" is the meanest thing {Me} has ever recorded, and the best.']]:[]),
   ...(c.kind==='highroad'?[['person','{Me} wishing {them} well while {them} is melting down. That\'s class.']]:[]),
  ],
  bad:c=>[
   ['press','{Me}\'s answer to {them} is not landing. The replies are brutal.'],
   ['rival','{Me} came for {them} with THAT? 💀'],
   ...(c.kind!=='highroad'?[['critic','{what} was a misfire. {Me} looks bitter, and {them} didn\'t even have to answer.']]:[]),
   ['gossip','Sources say {Me}\'s own team begged them not to do it 👀'],
   ['fan','I love {Me} but this was not it. Please log off for a bit.'],
   ['person','{them} won this without lifting a finger'],
   ...(c.track?[['rival','"{track}" is the worst song {Me} has ever put out, and it\'s about someone else 💀']]:[]),
   ...(c.kind==='highroad'?[['person','"wishing them well" is the fakest thing {Me} has ever posted']]:[]),
  ],
 },
 fameLoss:{
  topic:c=>c.me,mood:()=>'bad',
  good:c=>[['fan','Y\'all love tearing {Me} down. They\'ll bounce back, they always do.'],c.vice?['fan','Still riding with {Me}. Unbothered.']:['fan','Still streaming {Me}. Unbothered.'],c.vice?['person','one bad week doesn\'t erase everything {Me} built in this city']:['person','one bad week doesn\'t erase the catalogue']],
  bad:c=>[c.vice?['press','{Me} is the talk of every stream this week, and not in a good way.']:['press','{Me} is trending this week, and not for the music.'],['gossip','What happened with {Me}?? Every group chat is talking about it 👀'],['person','{Me} is falling off in real time'],['critic','A rough week for {Me}, and every bit of it was avoidable.'],['fan','I\'m not mad, just disappointed, {Me}.'],['person','muted {Me}. too much']],
 },
 'regime-backlash':{
  topic:c=>`${c.me} × ${c.ruler}`,mood:()=>'bad',
  facts:n=>({ruler:n.facts?.ruler,occasion:n.facts?.occasion,country:n.facts?.country}),
  good:()=>[['fan','Artists play everywhere. Let {Me} work.'],['person','y\'all didn\'t care who {ruler} was until it trended'],['fan','Still seated for {Me}, sorry']],
  bad:()=>[['press','{Me} sang at {ruler}\'s {occasion} in {country}. Human rights groups are calling it a disgrace.'],['fan','I can\'t defend this one. {Me} sang for {ruler}??'],['critic','There is no fee that makes singing for {ruler} look okay. None.'],['gossip','The fee for {Me}\'s set for {ruler} was reportedly eye-watering 👀'],['person','unfollowing {Me}. done.'],['person','{Me} saw the money and stopped reading']],
 },
 'thrown-result':{
  topic:c=>`${c.me} and the ${c.thing}`,
  facts:n=>({thing:n.facts?.thing||'phone',pick:n.facts?.pick,ok:n.facts?.ok}),
  mood:n=>({back:n.facts?.ok?'good':'bad',curse:'mixed',sing:'good',froze:'bad'})[n.facts?.pick]||'mixed',
  good:c=>[
   ...(c.pick==='back'&&c.ok?[['fan','{Me} caught the {thing} and threw it right back. ICONIC 😭'],['person','the aim on {Me}?? sign them to a team']]:[]),
   ...(c.pick==='sing'?[['critic','A {thing} flies at {Me} mid-song, and they don\'t miss a note. That\'s a professional.'],['fan','{Me} didn\'t even flinch. Unbothered royalty.']]:[]),
   ...(c.pick==='curse'?[['fan','{Me} said what all of us were thinking. Don\'t throw stuff at artists!']]:[]),
   ['press','Someone threw a {thing} at {Me} mid-show. The clip is everywhere.'],
   ['fan','Whoever threw the {thing} at {Me} should be banned from every venue.'],
  ],
  bad:c=>[
   ...(c.pick==='back'&&!c.ok?[['press','{Me} threw a {thing} back into the crowd and hit a fan. The venue is reviewing footage.'],['person','{Me} really threw it at a FAN?']]:[]),
   ...(c.pick==='curse'?[['critic','Stopping the whole show to curse out one fan? {Me} let them win.'],['person','{Me} needs anger management fr']]:[]),
   ...(c.pick==='froze'?[['person','{Me} just stood there after the {thing}. the silence 😬'],['gossip','{Me} froze on stage. Is everything okay over there? 👀']]:[]),
   ['person','what kind of show is {Me} running where people throw a {thing}'],
   ['press','A {thing} came flying at {Me} mid-show, and the clip of how they handled it is everywhere.'],
  ],
 },
 'feat-stood':{
  topic:c=>`${c.me} and ${c.who}`,mood:()=>'bad',
  facts:n=>({who:n.facts?.who?.name,track:n.facts?.trackTitle||''}),
  good:()=>[['fan','{Me} standing by a friend when it\'s hard? That\'s loyalty.'],['person','respect to {Me} for not running']],
  bad:()=>[['press','{Me} says they\'re standing by {who}. Fans are not taking it well.'],['person','{Me} picked {who} over us. noted.'],['critic','Loyalty is a nice word for what {Me} is doing here.'],['gossip','Two labels are said to be "rethinking" plans with {Me} 👀'],['person','deleting "{track}" from my playlist']],
 },
 'posts-forgiven':{
  topic:c=>`${c.me}'s apology`,mood:()=>'good',
  good:()=>[['press','{Me}\'s apology video is being called "sincere" by fans and critics alike.'],['fan','That apology was real. We grow, we move on 🤍'],['critic','Rare thing: a celebrity apology that sounds like a person wrote it.'],['person','ok {Me} handled that well'],['fan','Proud of {Me} for owning it.']],
  bad:()=>[['person','an apology video doesn\'t delete {what}'],['gossip','The apology was good. The timing was very convenient 👀']],
  facts:n=>({what:n.facts?.what||'the old posts'}),
 },
 'posts-noshow':{
  topic:c=>`${c.me}'s apology`,mood:()=>'bad',
  facts:n=>({what:n.facts?.what||'the old posts'}),
  good:()=>[['fan','{Me} doesn\'t owe anyone a video. Move on.']],
  bad:()=>[['press','{Me} promised an apology for {what}. A week later, nothing.'],['person','still waiting on that apology {Me} 🕰️'],['gossip','We hear the video was filmed and scrapped 👀'],['critic','Saying you\'ll apologise and then going silent is worse than never saying it.'],['person','{Me} thought we\'d forget lol']],
 },
 'posts-denied':{
  topic:c=>`${c.me} old posts`,mood:()=>'good',
  facts:n=>({what:n.facts?.what||'the old posts'}),
  good:()=>[['press','{Me} says the posts about {what} were faked. Most fans believe them.'],['fan','Y\'all fell for a fake screenshot. Embarrassing.'],['person','photoshop has gone too far'],['fan','{Me} clearing their name in one post. As they should.']],
  bad:()=>[['gossip','"Faked." Sure. We\'re keeping the receipts 👀'],['person','convenient that {Me} says they\'re fake']],
 },
 'posts-deleted':{
  topic:c=>`${c.me} deactivated`,mood:()=>'mixed',
  good:()=>[['fan','Good for {Me}. Log off, protect your peace.'],['critic','Deleting the account is the only clean move left. Smart.'],['person','honestly respect']],
  bad:()=>[['press','{Me} has deleted their account overnight. Millions of followers, gone.'],['person','deleting everything is basically admitting it'],['fan','{Me} left without saying goodbye to the fans 💔'],['gossip','Screenshots are forever, babe 👀']],
 },
 'hoax-live':{
  topic:c=>`${c.me} is alive`,mood:()=>'good',
  good:()=>[['press','{Me} is alive. They went live from their kitchen: "I\'m alive, guys."'],['fan','"I\'m alive, guys" from the KITCHEN 😭 I love {Me} so much'],['person','{Me} being this normal about their own death hoax is so funny'],['critic','The best press week {Me} has had all year, and it cost them nothing.']],
  bad:()=>[['person','wait so who started the RIP {me} thing'],['gossip','Some are asking if {Me}\'s team started the rumour themselves 👀']],
 },
 'hoax-cryptic':{
  topic:c=>`RIP ${c.me}`,mood:()=>'mixed',
  good:()=>[['press','{Me}\'s streams more than doubled during the day fans thought they had died.'],['fan','A candle and nothing else. {Me} is a marketing genius.'],['critic','In poor taste, and it worked.']],
  bad:()=>[['person','{Me} let us grieve for a whole day for streams. sick.'],['person','I cried over a {Me} candle post. never again'],['gossip','Fans are calling the candle post "cruel" 👀']],
 },
 'hoax-memes':{
  topic:c=>`#RIP${squash(c.me)}`,mood:()=>'mixed',
  good:()=>[['person','the {Me} funeral playlist is genuinely a banger'],['fan','#RIP{squashMe} memes are so funny, {Me} if you see this, they love you'],['press','A fan-made funeral playlist for the very much alive {Me} is charting.']],
  bad:()=>[['person','{Me} still hasn\'t said a word?? are they okay'],['critic','The memes are writing the story now, and {Me} isn\'t in it.'],['gossip','Still no word from {Me}\'s camp 👀']],
 },
 'viral-ride':{
  topic:c=>`${c.me} clip`,mood:()=>'good',
  facts:n=>({act:clipAct(n.facts?.clip||'you going viral')}),
  good:()=>[['press','The clip of {Me} {act} is the most watched video of the week.'],['fan','{Me} posting every angle of the clip is the content I needed'],['person','I\'ve watched the clip of {Me} forty times today'],['critic','{Me} riding the clip like a pro. Strike while it\'s hot.']],
  bad:()=>[['person','ok we\'ve all seen the clip {Me}, enough'],['gossip','Is {Me} going to post anything that isn\'t the clip? 👀']],
 },
 'viral-quiet':{
  topic:c=>`${c.me} clip`,mood:()=>'good',
  facts:n=>({act:clipAct(n.facts?.clip||'you going viral')}),
  good:()=>[['press','The clip of {Me} {act} has gone around the world, and {Me} hasn\'t said a word.'],['fan','{Me} staying cool about the clip makes it even better'],['person','{Me} {act} cured my bad mood'],['critic','{Me} is the rare star who knows when to say nothing.']],
  bad:()=>[['person','why won\'t {Me} talk about the clip??'],['gossip','{Me}\'s silence on the clip is "strategic", we hear 👀']],
 },
 'viral-license':{
  topic:c=>`${c.me} clip`,mood:()=>'mixed',
  facts:n=>({act:clipAct(n.facts?.clip||'you going viral')}),
  good:()=>[['press','{Me} sold the viral clip of them {act} to a meme page. It\'s on every repost now.'],['fan','{Me} getting paid off a meme. Business mind.'],['person','that clip of {Me} is on my whole timeline']],
  bad:()=>[['person','{Me} sold the clip lol. nothing is sacred'],['critic','Selling your own viral moment drains every bit of charm out of it.'],['gossip','The clip fee was more than most people make in a year 👀']],
 },
 'tellall-faded':{
  topic:c=>`"${c.book}"`,mood:()=>'good',
  facts:n=>({book:n.facts?.book||'the book',who:n.facts?.who?.name||'their ex'}),
  good:()=>[['press','"{book}", {who}\'s tell-all about {Me}, has dropped off the bestseller list.'],['fan','{Me} never said one word about "{book}" and won. Silence is power.'],['critic','"{book}" had a week. {Me} has a career.'],['person','forgot "{book}" existed until now']],
  bad:()=>[['person','still think {Me} owes us an answer about "{book}"'],['gossip','We hear {who} is already writing a sequel 👀']],
 },
 'rehab-meltdown':{
  topic:c=>`${c.me} meltdown`,mood:()=>'bad',
  good:()=>[['fan','Leave {Me} alone. They need rest, not a million views.'],['person','praying for {Me} fr']],
  bad:()=>[['press','Video shows {Me} losing it in public after weeks of nonstop parties.'],['gossip','{Me}\'s friends saw this coming, we hear 👀'],['person','the {Me} meltdown video is so hard to watch'],['critic','Nobody around {Me} said no, and this is what that looks like.'],['person','{Me} needs a break from everything']],
 },
};

/** The X conversation a notice plays as, or null when it stays a scene: a topic, which way most of it goes
 * (good, bad or mixed) and five to seven posts. Posts carry who's posting, their handle and the words. */
export function reactionFeed(s,n){
 const key=n.kind==='story'?n.scene:n.kind,r=REACTIONS[key];
 if(!r||(r.when&&!r.when(n)))return null;
 const me=s.player.name,c={me,vice:isVice(s.star?.city||'vicecity'),...(r.facts?r.facts(n,me):{})};
 if(c.them===undefined)c.them=n.who?.name||'';
 const mood=r.mood(n),roll=roller(`x:${n.key??''}:${key}:${me}`);
 const fill=t=>t.replaceAll('{me}',me).replaceAll('{Me}',first(me)).replaceAll('{squashMe}',squash(me)).replace(/\{(\w+)\}/g,(m,k)=>c[k]==null||c[k]===''?m:String(c[k]));
 // The side most of it is on always has the press breaking the story.
 const side=(list,count,lead)=>{const press=lead?list.find(([role])=>role==='press'):null,rest=shuffle(roll,list.filter(l=>l!==press));return [...(press?[press]:[]),...rest].slice(0,count).map(([role,text])=>({role,text}));};
 const good=r.good(c),bad=r.bad(c);
 const [g,b]=mood==='good'?[4,2]:mood==='bad'?[2,4]:[3,3];
 // The press breaks it first; the rest is the replies, mixed together.
 const leadGood=mood==='good'||(mood==='mixed'&&good.some(([role])=>role==='press'));
 const lines=[...side(good,Math.min(g,good.length),leadGood).map(l=>({...l,side:'good'})),...side(bad,Math.min(b,bad.length),!leadGood).map(l=>({...l,side:'bad'}))];
 const want=leadGood?'good':'bad',at=lines.findIndex(l=>l.role==='press'&&l.side===want),lead=at>=0?at:lines.findIndex(l=>l.role==='press');
 const ordered=lead>=0?[lines[lead],...shuffle(roll,lines.filter((_,i)=>i!==lead))]:shuffle(roll,lines);
 const used=new Set();
 const posts=ordered.map((l,i)=>{
  let who=poster(roll,l.role,c);
  for(let tries=0;(used.has(who.handle)||used.has(who.author))&&tries<8;tries++)who=poster(roll,l.role==='press'||l.role==='critic'||l.role==='gossip'?l.role:'person',c);
  used.add(who.handle);used.add(who.author);
  const big=who.verified?4:1,likes=Math.round((200+roll()*4800)*big*(i===0?6:1));
  return {id:`rx${n.key??0}-${i}`,author:who.author,handle:who.handle,verified:who.verified,role:l.role,idol:l.role==='fan'?me:l.role==='rival'&&c.them?c.them:null,side:l.side,content:l.text.startsWith('{')?upper(fill(l.text)):fill(l.text),likes,retweets:Math.round(likes*(.08+roll()*.2)),replies:Math.round(likes*(.03+roll()*.08))};
 });
 return {key,topic:fill(r.topic(c)),mood,posts};
}

/** Puts a notice's reaction posts on your X timeline, once, so they're still there when you open X later. */
export function postReactions(s,n){
 const feed=reactionFeed(s,n);if(!feed)return null;
 s.x=s.x||{};const seen=s.x.reacted||(s.x.reacted=[]);
 if(seen.includes(n.key))return feed;
 seen.push(n.key);if(seen.length>60)seen.splice(0,seen.length-60);
 s.social=s.social||{tweets:[]};s.social.tweets=s.social.tweets||[];
 s.social.tweets.unshift(...feed.posts.map(p=>({id:p.id,author:p.author,handle:p.handle,content:p.content,verified:p.verified,week:s.week,date:s.date,likes:p.likes,retweets:p.retweets,replies:p.replies,role:p.role,idol:p.idol,reaction:feed.topic})));
 if(s.social.tweets.length>120)s.social.tweets.length=120;
 return feed;
}
