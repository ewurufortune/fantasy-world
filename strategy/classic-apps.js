// Classic mode, phase 4: the phone apps. X, TikTok, Instagram, Spotify, A Music, YouTube, Ticket Master,
// Metacritic and the Browser's My Website store. Each section names the Essential Popstar 1 file it follows.
// EP1 generated some X content (NPC tweets, comments, reactions) on its server with AI; Classic plays offline,
// so those come from EP1's own templates instead.
import {internals as I,findNPC,VENUES} from './classic.js';
import {score} from './classic-social.js';
import {BEEF_TWEETS} from './classic-data/tweets.js';
import {generateSocialMediaCaption,generateViceCaption} from './classic-data/names.js';
import {VICE_PEOPLE} from './classic-data/vice-city.js';
import {audience,addBuzz,PLAYS_PER_LISTENER,pushEffect} from './classic-market.js';
import * as MC from './classic-metacritic.js';
import {reviewOut,weeksUntilReview} from './classic-review-dates.js';
import {level as statLevel} from './classic-star.js';
import {promoFocus} from './classic-promo.js';
import {inVice,vicePosts,vicePoster} from './classic-vice-social.js';

const last=a=>a?.length?a[a.length-1]||0:0;
const allReleased=s=>[...s.packages.released,...s.npcPackages.released];
const handle=name=>`@${String(name).toLowerCase().replace(/\s+/g,'')}`;

export function ensureApps(s){
 s.player.country=s.player.country||'United States';
 s.x={followers:0,following:[],messages:[],comments:{},beefs:[],...(s.x||{})};
 s.tiktok={followers:100,likes:200,posts:[],...(s.tiktok||{})};
 // You're signed in to Instagram from the start (and old saves that never set it up are too), with a profile made
 // from your artist name. Edit profile in the app changes any of it.
 if(!s.instagram?.username)s.instagram={...defaultInstagram(s),...(s.instagram||{}),username:defaultInstagram(s).username};
 delete s.website; // Old saves: the My Website merch store was removed. Its listed items stop selling; merch now comes from brands and tours.
 return s;
}

/** The Instagram profile a new career starts with: your artist name as the username, display name and a short bio. */
export function defaultInstagram(s){
 // In the Realms you're a sellsword out of Bree, not a popstar in Miami.
 const vice=inVice(s),fallback=vice?'Wanderer':'Popstar';
 const name=String(s.player?.name||'').trim()||fallback;
 const username=name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9._]/g,'')||fallback.toLowerCase();
 return {username,name,bio:vice?'Sellsword out of Bree ⚔️':'Miami 🎥',picture:null,followingIds:[]};
}

// ---- X (store/twitterSlice.tsx, app/package/TwitterComponent.tsx) ----
const POSITIVE=['love','amazing','great','awesome','beautiful','talented','incredible','respect','admire'];
const NEGATIVE=['hate','terrible','awful','bad','stupid','disappointed','dislike','annoyed'];
const tone=text=>{const t=text.toLowerCase(),p=POSITIVE.some(w=>t.includes(w)),n=NEGATIVE.some(w=>t.includes(w));return p&&!n?'positive':n&&!p?'negative':null;};
const latestRelease=s=>[...s.packages.released].filter(p=>p.type!=='Promotional Tours').sort((a,b)=>(b.releaseWeek||0)-(a.releaseWeek||0))[0]||null;
export function postTweet(s,text){
 I.active(s);const content=String(text||'').trim();if(!content)I.fail('Write something first.');if(content.length>280)I.fail('Posts are 280 characters or fewer.');
 const followers=Math.floor(audience(s)*.0003);s.x.followers+=followers;
 const virality=.5+I.rng(s)*2,base=.01+I.rng(s)*.05;
 const likes=Math.floor(audience(s)*base*virality*(.8+I.rng(s)*.4));
 const t={id:`tw${s.nextId++}`,author:s.player.name,handle:handle(s.player.name),content,isPlayer:true,verified:audience(s)>=1e6,week:s.week,date:s.date,likes,retweets:Math.floor(likes*(.05+I.rng(s)*.15)),replies:Math.floor(likes*(.02+I.rng(s)*.08))};
 s.social.tweets.unshift(t);
 // Push for what you're promoting (classic-promo.js), else your latest release: longer tweets and emoji help.
 let hype=0;const p=promoFocus(s)||latestRelease(s);
 let effect=null;if(p){hype=Math.floor((5+I.rng(s)*15)*(content.length>50?1.2:.8)*(/\p{Extended_Pictographic}/u.test(content)?1.3:1));effect=pushEffect(p,hype);p.hype=(p.hype||0)+hype;}
 // Followed accounts react to what you say.
 const mood=tone(content),changed=[];
 if(mood)for(const id of s.x.following){const n=findNPC(s,id);if(n){n.relationship=[...(n.relationship||[]),{text:mood==='positive'?'Liked your post':'Was put off by your post',change:mood}];changed.push(n.name);}}
 return {tweet:t,followers,hype,effect,hypeFor:p?.name||null,changed,mood};
}
const findTweet=(s,id)=>s.social.tweets.find(t=>t.id===id)||I.fail('That post is gone.');
export function likeTweet(s,id){const t=findTweet(s,id);if(t.liked)return t;t.liked=true;t.likes+=Math.max(1,Math.floor(audience(s)*.03));return t;}
export function retweet(s,id,quote=''){
 const t=findTweet(s,id),q=String(quote||'').trim();
 if(q){t.replies+=1;s.social.tweets.unshift({id:`tw${s.nextId++}`,author:s.player.name,handle:handle(s.player.name),content:q,isPlayer:true,verified:audience(s)>=1e6,week:s.week,date:s.date,likes:Math.floor(audience(s)*.03),retweets:Math.floor(audience(s)*.002),replies:0,quoted:{author:t.author,handle:t.handle,content:t.content}});}
 else{if(t.retweeted)I.fail('You already reposted this.');t.retweeted=true;t.retweets+=Math.floor(audience(s)*.002);s.social.tweets.unshift({...t,id:`tw${s.nextId++}`,retweetedBy:'You',week:s.week,date:s.date,likes:Math.floor(audience(s)*.03),retweets:Math.floor(audience(s)*.002),replies:0});}
}
export function commentOnTweet(s,id,text){
 const t=findTweet(s,id),c=String(text||'').trim();if(!c)I.fail('Write a reply first.');
 (s.x.comments[id]||(s.x.comments[id]=[])).push({id:`c${s.nextId++}`,name:s.player.name,handle:handle(s.player.name),content:c,isPlayer:true});t.replies+=1;
 const n=t.npcId!=null&&s.x.following.includes(t.npcId)?findNPC(s,t.npcId):null,mood=tone(c);
 if(n&&mood){n.relationship=[...(n.relationship||[]),{text:mood==='positive'?'Liked your reply':'Did not like your reply',change:mood}];return n.name;}
 return null;
}
// postPage COMMENT_TEMPLATES and REACTIONS. A tweet's fan replies are fixed by its id so they don't reshuffle.
const COMMENTS=['no thoughts just vibes fr fr 🌊','living for this aesthetic bestie ✨','this hit different ngl 😮‍💨','slay queen/king! we love to see it 👑',"main character energy and i'm here for it 💅",'me rn: 👁👄👁','this made me ascend fr fr ⬆️','absolutely mothered this 💅💁‍♀️','the way i just screamed- 😭','ok but why did you eat this up tho? 🍽️','zero misses detected bestie 🎯',"it's giving everything it needs to give 💫","i'm obsessed actually 😩",'this cleared my skin and watered my crops 🌱','real ones know the impact 😤','POV: me watching this on repeat 🔄','the talent jumped OUT 🎨',"it's the slay for me 💅✨",'currently ascending to another dimension rn ⚡️','this is so based ngl 📈','why did this go so hard tho? 🔥',"caught me in my villain era and i'm living 😈",'period ahh period uhh 💅','okay go offff 💃',"this hit harder than my dad's flip flop fr 😭",'lowkey ate and left no crumbs 🍽️','respectfully, you SLAYED this 👑','insert keyboard smash ASDFGHJKL- 😩','the way i fell to my knees in walmart 😭','this is giving what needed to be gave 💁‍♀️','material gworl things 💅✨','literally screaming and crying rn 😭','no because why is this so iconic? 🤌','rent was due and you paid in FULL 💰','this cured my depression fr fr 🌈','living my best life through this post rn 🎉','the way i just dropped my hydroflask- oop 🤭','this is my roman empire fr fr ⚔️',"i'm literally shaking and crying rn bestie 😩",'this is the moment of all time 🏆'];
const REACTIONS=['💅','✨','😭','👑','🔥','💫','🤌','😩','🥵','💕','👁️👄👁️','✋😭','💅💅💅','🫶','🤪','😌','👏','🥺'];
function seeded(key){let h=2166136261;for(const c of String(key))h=Math.imul(h^c.charCodeAt(0),16777619);return ()=>{h=Math.imul(h^(h>>>15),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return (h>>>0)/4294967296;};}
// In the Realms the replies come from the people who heard the tale: Bree farmers, Novigrad dockhands, Hogsmeade
// shopkeepers (made-up locals), and once you're famous enough the Realms' heroes too (classic-data/vice-city.js).
const VICE_COMMENTERS=['Hob Ferny','Tansy Underhill','Old Mags of Bree','Willem the Cooper','Bessa from Flea Bottom','Tam Sandyman','Rosie Goodbody','Ned Thornapple','Marta of Novigrad','Jory the stable boy','Fenna Brightwater','Pell the lamplighter','Ilsa Greenhand','Dobbin Proudfoot','Cass of Hogsmeade','Bram Hayward','Gerd the Novigrad docker','Lotte Applewood','Wat the Winterfell stableman','Ysolde of the Lantern Waste'];
const VICE_COMMENTS=['They’ll sing about this one in Bree for a month 🍺','Told my whole village. Even the miller came out to hear it.','Riding with you to the end ⚔️','My grandmother says she hasn’t seen the like since the Battle of Five Armies','The Green Dragon went quiet when the tale got to this part','Hal on the Street of Steel should forge you a statue 🗡️','I’d follow you to the Wall and back ❄️','Saw it from the back of the crowd. Worth the walk from Hobbiton.','Bannerman for life 🛡️','This is going in my letter home','The bards are going to run out of rhymes','I dropped my ale. Twice. 🍺','Every inn on the East Road is talking about this','Somebody tell Dandelion. He needs a new verse 🎶','Took my little brother to watch. Now he wants a sword.','Not even a dragon could stop you 🐉','Barliman says you drink free forever. He won’t remember saying it.','Raising a cup in Novigrad tonight 🍷','My horse would ride for you too 🐎','All of Hogsmeade heard about it by supper','I’ve told this tale six times today and I’ll tell it again','A legend. No other word for it 👑','Honest work, honest sword. Respect.','Waited three days at the gate to see this. Worth it.','This made the long winter feel short ❄️'];
const VICE_REACTIONS=['⚔️','🛡️','🍺','👑','🔥','🐉','🏰','🎶','🐎','🌙','✨','🗡️'];
function viceComments(s,key,total){
 const r=seeded(key),famous=audience(s)>=1e7,heroes=famous?VICE_PEOPLE.filter(p=>p.crowd!=='locals').map(p=>p.name):[];
 const pool=[...VICE_COMMENTERS,...heroes],count=Math.floor(r()*8)+5;
 return Array.from({length:count},(_,i)=>{const name=pool[Math.floor(r()*pool.length)];return {id:`${key}-${i}`,name,handle:handle(name.normalize('NFD').replace(/[\u0300-\u036f]/g,'')).replace(/[^@a-z0-9]/g,''),content:VICE_COMMENTS[Math.floor(r()*VICE_COMMENTS.length)]+(r()>.5?` ${VICE_REACTIONS[Math.floor(r()*VICE_REACTIONS.length)]}`:''),likes:Math.floor(total*(r()*.019+.001))};});
}
// generateMockComments: 5–12 replies from people in your league (anyone once you pass 10M reach).
export function fanComments(s,key,total=1000){
 if(inVice(s))return viceComments(s,key,total);
 const r=seeded(key),pool=s.npcs.filter(n=>audience(s)>=1e7||n.fans<=3e6),count=Math.floor(r()*8)+5;
 return Array.from({length:count},(_,i)=>{const n=pool[Math.floor(r()*pool.length)];return {id:`${key}-${i}`,name:n?.name||'Anonymous',handle:handle(n?.name||'anonymous'),content:COMMENTS[Math.floor(r()*COMMENTS.length)]+(r()>.5?` ${REACTIONS[Math.floor(r()*REACTIONS.length)]}`:''),likes:Math.floor(total*(r()*.019+.001)),npcId:n?.id};});
}
export function follow(s,npcId){const n=findNPC(s,npcId)||I.fail('They left.');if(!s.x.following.includes(n.id))s.x.following.push(n.id);}
export function unfollow(s,npcId){s.x.following=s.x.following.filter(id=>id!==npcId);}
// generateResponse: how warmly they answer depends on how close you are.
const REPLIES={high:['Vibing with some epic plans ✨','Feeling those creative energy waves today! 🌟','Dropping hints about something big coming soon 💫','Behind-the-scenes magic in progress 🔥',"Behind-the-scenes magic, and you're part of it 🔥"],medium:['Exploring new creative directions.','Reflecting on recent industry developments.','Working on some exciting projects.','Appreciating the current moment.','Appreciate your message, {player}.','Caught up with your recent update.','Interesting perspective you shared.','Thanks for reaching out.'],low:['Moving forward.','Stay focused.','Maintaining momentum.','Noted.','Received.','Acknowledged.','Understood.']};
// In the Realms a message is a letter by raven, and the answer comes back the same way.
const VICE_REPLIES={high:['Your raven made me laugh out loud in the taproom. Write again soon.','Ride out with me when the snow clears, {player}. I mean it.','I kept your letter. Don’t tell anyone.','Already planning our next quest. You’re in it.','Come to supper when you’re next in town. I’ll set a place.'],medium:['Got your raven, {player}. Thank you.','Busy week on the road. I’ll write properly soon.','Good to hear from you.','I heard about your last deed. Well done.','Thanks for the letter.','Safe roads, {player}.','Interesting news. I’ll think on it.','My squire read me your letter. Kind words.'],low:['Noted.','Received.','I have no time for letters.','Hm.','Understood.','Don’t write again unless it matters.','Very well.']};
export function sendMessage(s,npcId,text){
 const n=findNPC(s,npcId)||I.fail('They left.'),c=String(text||'').trim();if(!c)I.fail('Write a message first.');
 const add=(from,content)=>s.x.messages.push({id:`m${s.nextId++}`,npcId:n.id,from,content,week:s.week,read:from==='player'});
 add('player',c);
 const sc=score(n),tier=sc>=75?'high':sc>=25?'medium':'low';
 const vice=inVice(s);
 add('npc',I.pick(s,(vice?VICE_REPLIES:REPLIES)[tier]).replace('{player}',s.player.name));
 if(sc>=85&&I.rng(s)<.2)add('npc',vice?`${n.isLoveInterest?'Would you like to':'How about we'} share a cup at The Prancing Pony sometime?`:`${n.isLoveInterest?'Would you like to':'How about we'} catch up properly sometime?`);
}
export function readChat(s,npcId){for(const m of s.x.messages)if(m.npcId===npcId)m.read=true;}
export function chats(s){
 const by=new Map();for(const m of s.x.messages){const c=by.get(m.npcId)||{npcId:m.npcId,messages:[],unread:0};c.messages.push(m);if(!m.read)c.unread++;by.set(m.npcId,c);}
 return [...by.values()].map(c=>({...c,npc:findNPC(s,c.npcId),last:c.messages[c.messages.length-1]})).filter(c=>c.npc).reverse();
}
// useNPCBeefSystem: each week a 12% chance two artists start a beef; each beef has a 15% chance to end.
function npcTweet(s,npc,content,{stan=false,suffixes}={}){
 const name=stan?npc.name+I.pick(s,suffixes):npc.name,fans=stan?Math.floor(npc.fans*.1):npc.fans;
 const likes=Math.floor(I.rng(s)*(fans*.001-fans*.0005+1))+Math.floor(fans*.005);
 s.social.tweets.unshift({id:`tw${s.nextId++}`,author:name,handle:handle(name),npcId:stan?null:npc.id,...(stan?{idol:npc.name,role:'fan'}:{}),content,verified:!stan&&npc.fans>1e6,week:s.week,date:s.date,likes,retweets:Math.floor(I.rng(s)*(fans*.001-fans*.0004+1))+Math.floor(fans*.0004),replies:Math.floor(I.rng(s)*(fans*.0005))+Math.floor(fans*.0002)});
}
const STAN=['Stan','Defender','Army','Nation','Squad'];
function beefTweets(s,a,b,start){
 const fill=t=>t.replace(/{initiatorName}/g,a.name).replace(/{targetName}/g,b.name.replace(/\s+/g,''));
 npcTweet(s,a,fill(I.pick(s,start?BEEF_TWEETS.startBeefTweets:BEEF_TWEETS.endBeefTweets)));
 npcTweet(s,a,fill(I.pick(s,start?BEEF_TWEETS.startBeefStanTweets:BEEF_TWEETS.endBeefStanTweets)),{stan:true,suffixes:STAN});
}
function weeklyBeefs(s){
 if(I.rng(s)<.12){
  const free=s.npcs.filter(n=>!s.x.beefs.some(b=>b.a===n.id||b.b===n.id));
  if(free.length>=2){const a=I.pick(s,free),b=I.pick(s,free.filter(n=>n.id!==a.id));s.x.beefs.push({id:`bf${s.nextId++}`,a:a.id,b:b.id,start:s.date});beefTweets(s,a,b,true);beefTweets(s,b,a,true);}
 }
 s.x.beefs=s.x.beefs.filter(bf=>{
  const a=findNPC(s,bf.a),b=findNPC(s,bf.b);if(!a||!b)return false;
  if(I.rng(s)<.15){beefTweets(s,a,b,false);beefTweets(s,b,a,false);return false;}
  return true;
 });
 if(s.social.tweets.length>120)s.social.tweets.length=120;
}

// ---- TikTok (app/package/TikTok.tsx, store/tiktokSlice.tsx) ----
export const TIKTOK_ENERGY=10;
export const TIKTOK_CAMPAIGNS=[
 {id:'organic',title:'Organic Post',tagline:'Natural reach with viral potential',cost:0,hype:1,reach:1,viral:.1},
 {id:'ugc',title:'UGC Campaign',tagline:'User-generated content promotion',cost:10000,hype:1.5,reach:2,viral:.15},
 {id:'spark_ads',title:'Spark Ads',tagline:"Boost organic content using TikTok's ad platform",cost:24000,hype:1.8,reach:2.5,viral:.18},
 {id:'in_feed_ads',title:'In-Feed Ads',tagline:'Targeted ads that look like regular TikToks',cost:50000,hype:2.2,reach:3.5,viral:.22},
 {id:'influencer',title:'Influencer Boost',tagline:'Partner with micro-influencers',cost:30000,hype:2,reach:3,viral:.2},
 {id:'trending',title:'Trending Boost',tagline:'Boost algorithm for trending page',cost:70000,hype:2.5,reach:4,viral:.25},
 {id:'branded_effects',title:'Branded Effects',tagline:'Custom AR filter/effect linked to your music',cost:90000,hype:2.8,reach:4.5,viral:.28},
 {id:'influencer_packages',title:'Influencer Packages',tagline:'Bundled creator content across 20-100 creators',cost:190000,hype:3.5,reach:6,viral:.35},
 {id:'branded_hashtag_challenge',title:'Branded Hashtag Challenge',tagline:'TikTok homepage-level campaign with banner placement',cost:300000,hype:4,reach:8,viral:.4},
];
export function tiktokCampaigns(s,packageId){
 const p=packageId?I.getPackage(s,packageId):null;
 const stars=(p?.collaborators||[]).filter(c=>c.role==='Artiste').map(c=>findNPC(s,c.id)||c);
 return [...TIKTOK_CAMPAIGNS,...stars.map(c=>({id:`celebrity_${c.id}`,title:`Feature with ${c.name}`,tagline:`Leverage ${c.name}'s fanbase for promotion`,cost:Math.floor(c.fans*.02),hype:3+c.fans/1e7,reach:4+c.fans/5e6,viral:.3+c.fans/2e7}))];
}
export const hypeCap=reach=>reach<1e5?200:reach<1e6?800:reach<1e7?4000:reach<1e8?20000:80000;
/** Your songs for a TikTok, the one you're promoting first. */
export const tiktokSongs=s=>{const f=promoFocus(s),list=[...s.packages.released,...s.packages.unreleased].filter(p=>p.type==='Studio Recording');return f?[...list.filter(p=>p.id===f.id),...list.filter(p=>p.id!==f.id)]:list;};
/** Posts a TikTok with one of your songs. `viral` scales the campaign's viral odds (a challenge spreads further than a snippet). */
export function postTikTok(s,packageId,campaignId,{viral:viralScale=1}={}){
 I.active(s);const p=I.getPackage(s,packageId);if(p.type!=='Studio Recording')I.fail('Pick a song.');
 const c0=tiktokCampaigns(s,packageId).find(x=>x.id===campaignId)||I.fail('Pick a campaign.'),c={...c0,viral:Math.min(.9,c0.viral*viralScale)};
 if(s.energy.current<TIKTOK_ENERGY)I.fail(`You need ${TIKTOK_ENERGY} energy to post.`);
 if(c.cost>s.player.money)I.fail(`This campaign costs ${I.money(c.cost)}.`);
 let fans=audience(s);if(fans>5e6){const l=Math.log10(fans/5e6)+1;fans=Math.floor(5e6*l*l);}
 const views=Math.floor(fans*(I.rng(s)*2+.5)*c.reach),likes=Math.floor(views*(I.rng(s)*.3+.1)),shares=Math.floor(likes*(I.rng(s)*.2+.05));
 const followers=Math.floor(views*(I.rng(s)*.01+.005)),sounds=Math.floor(shares*(I.rng(s)*.1+.05));
 const viral=I.rng(s)<c.viral,hype=Math.floor(I.rng(s)*Math.floor((viral?hypeCap(audience(s))*2:hypeCap(audience(s)))*c.hype));
 const effect=pushEffect(p,hype);s.energy.current-=TIKTOK_ENERGY;s.player.money-=c.cost;p.hype=(p.hype||0)+hype;
 // A viral post starts the song's buzz: views turn into streams for weeks, whoever you are.
 if(viral&&p.isReleased)addBuzz(s,p,'tiktok',Math.min(2e7,views*.15),'A TikTok trend took off with the song');
 const post={id:`tt${s.nextId++}`,packageId:p.id,packageName:p.name,views,likes,shares,sounds,campaign:c.title,viral,week:s.week};
 s.tiktok.posts.unshift(post);s.tiktok.followers+=followers;s.tiktok.likes+=likes;
 return {...post,followers,hype,effect,cost:c.cost};
}
/** A TikTok with no song of yours on it (a live, a storytime, a haul): views and followers from your audience, organic reach. */
export function postClip(s,{kind,caption=''}={}){
 I.active(s);if(s.energy.current<TIKTOK_ENERGY)I.fail(`You need ${TIKTOK_ENERGY} energy to post.`);
 let fans=audience(s);if(fans>5e6){const l=Math.log10(fans/5e6)+1;fans=Math.floor(5e6*l*l);}
 const views=Math.floor(fans*(I.rng(s)*1.6+.4)),likes=Math.floor(views*(I.rng(s)*.3+.1)),shares=Math.floor(likes*(I.rng(s)*.2+.05));
 const followers=Math.floor(views*(I.rng(s)*.01+.005));
 s.energy.current-=TIKTOK_ENERGY;
 const post={id:`tt${s.nextId++}`,kind,packageId:null,packageName:'original sound',caption:String(caption||'').trim(),views,likes,shares,sounds:0,campaign:'Organic Post',viral:false,week:s.week};
 s.tiktok.posts.unshift(post);s.tiktok.followers+=followers;s.tiktok.likes+=likes;
 return {...post,followers,hype:0,effect:'',cost:0};
}
export function deleteTikTok(s,id){s.tiktok.posts=s.tiktok.posts.filter(p=>p.id!==id);}

// ---- Instagram (contentCreation.tsx, profilePage, partiesComponent "Create Content") ----
export const POST_ENERGY=5;
export function createPost(s,caption,collaboratorIds=[],{energy=POST_ENERGY}={}){
 I.active(s);if(s.energy.current<energy)I.fail(`You need ${energy} energy to post.`);
 const name=String(caption||'').trim()||I.withNames(s,()=>inVice(s)?generateViceCaption():generateSocialMediaCaption());
 const collaborators=collaboratorIds.map(id=>findNPC(s,id)).filter(Boolean).map(n=>({id:n.id,name:n.name,role:n.role,fans:n.fans,quality:n.quality,genre:n.genre}));
 const p={id:`p${s.nextId++}`,type:'Content Creation',name,isPlayerPackage:true,isReleased:false,salesMultiplier:.06,priceMultiplier:.008,totalFutureSales:0,collaborators,royalties:{},hype:0,hypeIds:[],isSingle:false,playerPercentage:100,currentPosition:500,lastPosition:null,peakPosition:500,weeksAtPeak:0,weeksOnChart:0,movement:'new',possibleWeeklySales:0,weeklySales:[],totalSales:0,weeksOut:0,childPackageIds:[],genre:'social',releaseDate:null,setList:[],venues:[],isFinished:false};
 s.energy.current-=energy;s.packages.unreleased.push(p);I.releasePackage(s,p);
 return p;
}
export const suggestCaption=s=>I.withNames(s,()=>inVice(s)?generateViceCaption():generateSocialMediaCaption());
export function deletePost(s,id){const p=s.packages.released.find(x=>x.id===id&&x.type==='Content Creation')||I.fail('That post is gone.');s.packages.released=s.packages.released.filter(x=>x!==p);}
// npcSlice: each week up to 3 artists (8% each, not in the last 4 weeks) post on Instagram.
function npcPosts(s){
 const recent=new Set(s.npcPackages.released.filter(p=>p.type==='Content Creation'&&(p.weeksOut||0)<4).flatMap(p=>p.collaborators.map(c=>c.id)));
 const signed=new Set(s.contracts.map(c=>c.npcId));
 const ids=I.shuffle(s,s.npcs.filter(n=>n.role==='Artiste'&&!signed.has(n.id)&&!recent.has(n.id)&&I.rng(s)<.08).map(n=>n.id)).slice(0,3);
 for(const id of ids){const n=findNPC(s,id);s.npcPackages.released.push({id:`n${s.nextId++}`,type:'Content Creation',name:I.withNames(s,()=>generateSocialMediaCaption()),isPlayerPackage:false,isReleased:true,salesMultiplier:1+(I.rng(s)*.5+.15),priceMultiplier:1+(I.rng(s)*.5+.15),collaborators:[{id:n.id,name:n.name,role:n.role,fans:n.fans,quality:n.quality,genre:n.genre}],weeksOut:0,releaseWeek:s.week,genre:n.genre,weeklySales:[],totalSales:0,hype:0,currentPosition:500,lastPosition:null,peakPosition:500,weeksAtPeak:0,weeksOnChart:0,movement:'new',possibleWeeklySales:0,childPackageIds:[]});}
}
// In Vice City the feed is your own posts plus Vice City's people (classic-vice-social.js), not the music industry's.
export const instagramFeed=s=>(inVice(s)?[...s.packages.released.filter(p=>p.type==='Content Creation'),...vicePosts(s)]:allReleased(s).filter(p=>p.type==='Content Creation')).sort((a,b)=>(b.releaseWeek||0)-(a.releaseWeek||0));
const creatorOf=(s,p)=>p.vice?vicePoster(p):p.isPlayerPackage?{id:'player',name:s.player.name,isPlayer:true}:(findNPC(s,p.collaborators[0]?.id)||p.collaborators[0]);
export function postCreator(s,p){return creatorOf(s,p);}
const sumBy=(list,f)=>list.reduce((t,p)=>t+f(p),0);
function creatorRanking(s,type,weeks,factor){
 const pkgs=allReleased(s).filter(p=>p.type===type),totals=new Map();
 for(const p of pkgs){const v=sumBy([p],q=>(weeks?q.weeklySales.slice(-weeks):q.weeklySales).reduce((t,x)=>t+x,0));const keys=p.isPlayerPackage?['player']:p.collaborators.map(c=>c.id);for(const k of keys)totals.set(k,(totals.get(k)||0)+v);}
 return [...s.npcs.filter(n=>n.role==='Artiste').map(n=>({id:n.id,name:n.name,value:Math.floor((totals.get(n.id)||0)*factor)})),{id:'player',name:s.player.name,isPlayer:true,value:Math.floor((totals.get('player')||0)*factor)}].sort((a,b)=>b.value-a.value).slice(0,20);
}
export const topInstagramCreators=s=>creatorRanking(s,'Content Creation',4,.5);
/** Your Instagram followers: a share of your audience (Renown floor × Momentum) that grows with Patronage. */
export function instagramFollowers(s){const c=s.star?statLevel(s,'celebrity'):1;return Math.round(audience(s)*(.25+.05*(c-1)));}

// ---- Spotify (spotify.tsx, artistPage, spotifyCountryChart, spotifyPlaylistChart, spotifyArtistRadio) ----
export const COUNTRIES=[{name:'Brazil',code:'br',flag:'🇧🇷'},{name:'Puerto Rico',code:'pr',flag:'🇵🇷'},{name:'United States',code:'us',flag:'🇺🇸'},{name:'Canada',code:'ca',flag:'🇨🇦'},{name:'Nigeria',code:'ng',flag:'🇳🇬'},{name:'United Kingdom',code:'uk',flag:'🇬🇧'},{name:'France',code:'fr',flag:'🇫🇷'},{name:'Italy',code:'it',flag:'🇮🇹'},{name:'South Africa',code:'za',flag:'🇿🇦'},{name:'Australia',code:'au',flag:'🇦🇺'}];
export const SPOTIFY_GENRES=['Pop','Country','Rap','Latin','Afrobeats','R&B','K-Pop','Rock','Alternative'];
export function setCountry(s,name){if(!COUNTRIES.some(c=>c.name===name))I.fail('Pick a country.');s.player.country=name;}
const songs=s=>allReleased(s).filter(p=>p.type==='Studio Recording');
// You're on a song you made, and on one you're featured on (classic-features).
const madeBy=(p,id)=>id==='player'?!!p.isPlayerPackage||(p.collaborators||[]).some(c=>c.id==='player'):p.collaborators.some(c=>c.id===id);
// Spotify streams of the last week over four weeks, at the sales engine's plays per listener. Yours come from the engine's listeners.
// A Music reads its own share of the engine's streams ('amusic'); everything else reads Spotify's.
const isAMusic=service=>service==='amusic'||service==='aMusic';
const spotifyWeek=p=>{const w=p.sales?.weeks?.at(-1)?.streams;return w?w.spotify.premium+w.spotify.free:last(p.weeklySales);};
const aMusicWeek=p=>{const w=p.sales?.weeks?.at(-1)?.streams;return w?(w.aMusic||0):last(p.weeklySales);};
const weekOn=(p,service)=>isAMusic(service)?aMusicWeek(p):spotifyWeek(p);
export function monthlyListeners(s,id,pool=songs(s),service='spotify'){
 if(id==='player'&&s.sales)return s.sales.listeners.byPlatform[isAMusic(service)?'aMusic':'spotify']||0;
 const total=pool.filter(p=>madeBy(p,id)).reduce((t,p)=>t+weekOn(p,service),0);
 return Math.floor(total*4/PLAYS_PER_LISTENER);
}
export function topArtists(s,service='spotify'){const pool=songs(s);return [...s.npcs.filter(n=>n.role==='Artiste').map(n=>({id:n.id,name:n.name,listeners:monthlyListeners(s,n.id,pool,service)})),{id:'player',name:s.player.name,isPlayer:true,listeners:monthlyListeners(s,'player',pool,service)}].sort((a,b)=>b.listeners-a.listeners);}
const artistsOf=(s,p)=>[...(p.isPlayerPackage?[s.player.name]:[]),...p.collaborators.filter(c=>c.role==='Artiste').map(c=>c.name)].join(', ');
const row=(s,p,extra={})=>({id:p.id,name:p.name,artists:artistsOf(s,p),isPlayer:!!p.isPlayerPackage,lastWeek:last(p.weeklySales),weeksOut:p.weeksOut||0,type:p.type,...extra});
const countryOf=(s,p)=>p.isPlayerPackage?s.player.country:(findNPC(s,p.collaborators[0]?.id)?.country||'');
function spill(from,to,boosts){const a=COUNTRIES.findIndex(c=>c.name===from),b=COUNTRIES.findIndex(c=>c.name===to);if(a<0||b<0)return 0;const d=(b-a+COUNTRIES.length)%COUNTRIES.length;return boosts[Math.min(d,3)];}
// Spotify boosts home-country songs more (2.5/1/0.7/0.2) than A Music (1/0.5/0.3/0.05).
export function countryChart(s,code,service='spotify'){
 const country=COUNTRIES.find(c=>c.code===code)?.name||'',boosts=isAMusic(service)?[1,.5,.3,.05]:[2.5,1,.7,.2];
 return songs(s).map(p=>({p,v:weekOn(p,service)*(1+spill(countryOf(s,p),country,boosts))})).sort((a,b)=>b.v-a.v).slice(0,100).map(({p,v})=>row(s,p,{streams:Math.floor(v)}));
}
export function globalChart(s,service='spotify'){return songs(s).sort((a,b)=>weekOn(b,service)-weekOn(a,service)).slice(0,100).map(p=>row(s,p,{streams:weekOn(p,service)}));}
// EP1 sorted this playlist low to high, so the weakest songs led it; Classic leads with the biggest, your own songs included.
export function genrePlaylist(s,genre){return songs(s).filter(p=>p.genre===genre).sort((a,b)=>last(b.weeklySales)-last(a.weeklySales)).slice(0,20).map(p=>row(s,p));}
export function playlistPreview(s,genre){const a=s.npcs.filter(n=>n.role==='Artiste'&&n.genre===genre).sort((x,y)=>y.fans-x.fans).slice(0,5);return a.map(n=>n.name);}
export function artistRadio(s,npcId){
 const n=findNPC(s,npcId);if(!n)return [];
 const own=songs(s).filter(p=>madeBy(p,n.id)).sort((a,b)=>last(b.weeklySales)-last(a.weeklySales)).slice(0,10);
 const r=seeded(`${npcId}-${s.week}`),others=songs(s).filter(p=>!madeBy(p,n.id)&&p.genre===n.genre).map(p=>({p,k:r()})).sort((a,b)=>a.k-b.k).slice(0,10).map(x=>x.p);
 return [...own,...others].map(p=>({p,k:r()})).sort((a,b)=>a.k-b.k).map(x=>row(s,x.p));
}
export const radioArtists=s=>{const r=seeded(`radio-${s.week}`);return s.npcs.filter(n=>n.role==='Artiste').map(n=>({n,k:r()})).sort((a,b)=>a.k-b.k).slice(0,20).map(x=>x.n);};
export function artistProfile(s,id,service='spotify'){
 const isPlayer=id==='player',npc=isPlayer?null:findNPC(s,id);if(!isPlayer&&!npc)return null;
 const pool=songs(s),ranking=topArtists(s,service),top=pool.filter(p=>madeBy(p,id)).sort((a,b)=>last(b.weeklySales)-last(a.weeklySales));
 const fans=isPlayer?audience(s):npc.fans,artists=s.npcs.filter(n=>n.role==='Artiste'&&n.id!==id).sort((a,b)=>b.fans-a.fans);
 const at=Math.max(0,artists.findIndex(n=>n.fans<=fans));
 return {id,name:isPlayer?s.player.name:npc.name,genre:isPlayer?s.genre.last:npc.genre,country:isPlayer?s.player.country:npc.country,fans,isPlayer,
  listeners:monthlyListeners(s,id,pool,service),rank:ranking.findIndex(a=>a.id===id)+1,topSongs:top.slice(0,10).map(p=>row(s,p)),
  albums:allReleased(s).filter(p=>p.type==='Album'&&madeBy(p,id)).map(p=>row(s,p)),
  alsoLike:[...artists.slice(Math.max(0,at-5),at),...artists.slice(at,at+5)].map(n=>({id:n.id,name:n.name,fans:n.fans}))};
}

// ---- A Music (amazon.tsx, countryChart, amazonArtistPage) ----
export function aMusicFeatured(s){
 const all=allReleased(s).reverse(),single=all.find(p=>p.type==='Studio Recording');
 return [...(single?[single]:[]),...all.filter(p=>p.type==='Album')].slice(0,10).map(p=>row(s,p));
}
export const musicVideos=(s,limit=10)=>allReleased(s).filter(p=>p.type==='Video Shoots').sort((a,b)=>last(b.weeklySales)-last(a.weeklySales)).slice(0,limit).map(p=>row(s,p,{views:p.weeklySales.reduce((t,x)=>t+x,0)}));

// ---- YouTube (productionFees.tsx, videoPage) ----
export const topYouTubeCreators=s=>creatorRanking(s,'Video Shoots',0,.5);
const sumOf=a=>(a||[]).reduce((t,x)=>t+(Number(x)||0),0);
/** A music video's lifetime views, from the sales engine (older saves: its weekly totals). */
export const videoViewsOf=p=>p?.sales?.totals?.views??sumOf(p?.weeklySales);
/** A song's YouTube plays without its music video's views, which the engine also counts in the song's YouTube streams. */
export function songYouTubePlays(p){
 const yt=p?.sales?.totals?.streams?.youtube||0;if(!yt)return 0;
 const video=(p.sales.weeks||[]).reduce((t,w)=>t+(w.videoViews||0),0);
 return Math.max(0,yt-video);
}
/** A YouTube channel: its music videos' views plus its songs' plays. Pass 'player' or an artist id. */
export function youTubeChannel(s,id){
 const mine=p=>id==='player'?!!p.isPlayerPackage:(p.collaborators||[]).some(c=>c.id===id);
 const list=(id==='player'?s.packages.released:allReleased(s)).filter(mine);
 const videos=list.filter(p=>p.type==='Video Shoots'),tracks=list.filter(p=>p.type==='Studio Recording');
 const videoViews=videos.reduce((t,p)=>t+videoViewsOf(p),0),songPlays=tracks.reduce((t,p)=>t+songYouTubePlays(p),0);
 return {videoViews,songPlays,total:videoViews+songPlays,
  songs:tracks.map(p=>({id:p.id,name:p.name,plays:songYouTubePlays(p)})).filter(x=>x.plays>0).sort((a,b)=>b.plays-a.plays)};
}

/** Subscribers a channel has earned from its lifetime views: bigger channels convert a little better. */
export const youTubeSubscribers=views=>Math.floor(views*(views>1e6?.04:views>5e5?.035:views>1e5?.03:views>5e4?.025:.02));
// Each upload keeps its own like, comment and share rates, so the numbers hold steady between visits.
const rateOf=(id,key,lo,hi)=>lo+(hashOf(`${id}:${key}`)%1000)/1000*(hi-lo);
/** Likes, comments and shares for one upload, drawn from its views. */
export function youTubeEngagement(id,views){
 const v=Math.max(0,views||0);
 return {likes:Math.round(v*rateOf(id,'likes',.02,.045)),comments:Math.round(v*rateOf(id,'comments',.0008,.003)),shares:Math.round(v*rateOf(id,'shares',.0012,.004))};
}
/** One week of an upload's YouTube views: a video's views, or a song's plays without its video. */
const weekViewsOf=(p,w)=>p.type==='Video Shoots'?(w.views||0):Math.max(0,(w.streams?.youtube||0)-(w.videoViews||0));
/** YouTube Studio's numbers for your channel: totals, engagement, the last seven weeks of views, the latest upload and top songs. */
export function youTubeAnalytics(s){
 const ch=youTubeChannel(s,'player'),uploads=s.packages.released.filter(p=>p.type==='Video Shoots'||p.type==='Studio Recording');
 const byWeek=new Map();let last=-1;
 for(const p of uploads)for(const w of p.sales?.weeks||[]){const v=weekViewsOf(p,w);byWeek.set(w.week,(byWeek.get(w.week)||0)+v);if(w.week>last)last=w.week;}
 if(last<0)last=s.week;
 const recent=Array.from({length:7},(_,i)=>{const week=last-6+i;return {week,views:Math.round(byWeek.get(week)||0),date:new Date(new Date(s.date).getTime()-(6-i)*7*864e5).toISOString()};});
 const per=uploads.map(p=>{const views=p.type==='Video Shoots'?videoViewsOf(p):songYouTubePlays(p);return {id:p.id,views,...youTubeEngagement(p.id,views)};});
 const sum=k=>per.reduce((t,x)=>t+x[k],0);
 const videos=uploads.filter(p=>p.type==='Video Shoots');
 const latest=[...videos].sort((a,b)=>(b.releaseWeek??0)-(a.releaseWeek??0))[0]||null;
 return {subscribers:youTubeSubscribers(ch.total),views:ch.total,likes:sum('likes'),comments:sum('comments'),shares:sum('shares'),
  recent,lastWeek:recent[6].views,recentTotal:recent.reduce((t,x)=>t+x.views,0),
  latest:latest?{id:latest.id,name:latest.name,views:videoViewsOf(latest),weeksOut:latest.weeksOut||0}:null,
  topSongs:ch.songs.slice(0,10)};
}

// ---- Ticket Master (EP1's Ticket King, promotionalTours.tsx): every tour's dates, seat tiers and the player's tickets ----
// The player's own tours use their real show-by-show sales. NPC tours carry no dates in the simulation, so their
// dates are drawn from the venue list with a stable seed and sell toward a demand set by the artist's fanbase.
const hashOf=str=>{let h=2166136261;for(const c of String(str)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
export const venueLayout=capacity=>capacity>=40000?'stadium':capacity>=10000?'arena':capacity>=3000?'theatre':'club';
// [name, share of the room, price multiple, how fast it sells next to the rest]
const TIERS={
 club:[['Floor GA',.78,1,1.25],['Balcony',.22,.8,.8]],
 theatre:[['Front stalls',.3,1.7,1.6],['Stalls',.42,1,1],['Balcony',.28,.7,.75]],
 arena:[['Floor',.22,2,1.7],['Lower bowl',.43,1.2,1],['Upper bowl',.35,.7,.7]],
 stadium:[['Pitch',.2,1.9,1.6],['Lower tier',.42,1.15,1],['Upper tier',.38,.7,.72]],
};
/** Front sections fill first: each fills at its pull rate until it sells out, and the parts add up to the overall fill. */
export function sectionFill(layout,overall){
 const parts=TIERS[layout]||TIERS.arena;let lo=0,hi=50;
 for(let i=0;i<40;i++){const k=(lo+hi)/2,total=parts.reduce((n,p)=>n+p[1]*Math.min(1,k*p[3]),0);if(total<overall)lo=k;else hi=k;}
 return parts.map(p=>overall>=1?1:overall<=0?0:Math.min(1,hi*p[3]));
}
/** Seat tiers for one show: a small VIP package on top of the room's sections, each with its price and seats left. */
export function showTiers(show){
 const layout=venueLayout(show.capacity),fills=sectionFill(layout,show.capacity?show.sold/show.capacity:0),parts=TIERS[layout],over=show.status==='played';
 const tiers=parts.map((p,i)=>{const seats=Math.round(show.capacity*p[1]);return {id:p[0].toLowerCase().replace(/\s+/g,'-'),name:p[0],price:Math.max(5,Math.round(show.price*p[2])),seats,fill:fills[i],left:over?0:Math.max(0,seats-Math.round(seats*fills[i]))};});
 const vipSeats=Math.max(10,Math.round(show.capacity*.01)),vipFill=Math.min(1,fills[0]*1.1);
 return {layout,tiers:[{id:'vip',name:'VIP package',price:Math.round(show.price*4.5),seats:vipSeats,fill:vipFill,left:over?0:Math.max(0,Math.round(vipSeats*(1-vipFill))),vip:true},...tiers]};
}
const dayMs=864e5;
const showDate=(s,week,offset)=>new Date(new Date(s.date).getTime()+((week-s.week)*7+offset)*dayMs).toISOString();
function playerShows(s,p){
 const list=p.sales?.shows?.length?p.sales.shows:(p.venues||[]).map((v,i)=>({id:v.id,venue:v.name,region:v.region,type:v.type,capacity:v.capacity,price:Math.round(Math.min(v.ticketPrice||p.ticketPrice||v.minimumTicketPrice,v.maximumTicketPrice*3)),week:(p.releaseWeek??s.week)+Math.max(1,p.leadWeeks||1)+Math.floor(i/Math.max(1,p.tourIntensity||1)),status:v.hasHappened?'played':'on sale',sold:v.attendance||0}));
 return list.map((x,i)=>({id:`${x.id}_${i}`,venue:x.venue,region:x.region,type:x.type,capacity:x.capacity,price:x.price,week:x.week,date:showDate(s,x.week,4+(i%2)),status:x.status,sold:x.sold||0}));
}
function npcShows(s,p,fans){
 const r=seeded(`tm${p.id}`),fit=VENUES.filter(v=>fans>=1e7?v.capacity>=10000:fans>=1e6?v.capacity>=2500&&v.capacity<40000:v.capacity<=5000),pool=fit.length>=4?fit:VENUES,count=Math.min(pool.length,4+Math.floor(r()*9)),start=s.week-Math.max(1,p.weeksOut||1)+1,per=1+Math.floor(r()*2),picked=[];
 while(picked.length<count){const v=pool[Math.floor(r()*pool.length)];if(!picked.includes(v))picked.push(v);}
 const appeal=Math.min(1.25,Math.max(.12,Math.log10(Math.max(10,fans))/7-.15+r()*.35));
 return picked.map((v,i)=>{
  const week=start+1+Math.floor(i/per),price=Math.round(v.minimumTicketPrice+(v.maximumTicketPrice-v.minimumTicketPrice)*(.08+appeal*.3)),fin=Math.round(v.capacity*Math.min(1,appeal*(.85+r()*.3)));
  const played=week<s.week,progress=played?1:Math.min(1,Math.max(.05,(s.week-start+1)/Math.max(1,week-start+1)));
  const sold=Math.min(v.capacity,Math.round(fin*(.52*(1-Math.pow(1-progress,2.4))+.48*Math.pow(progress,2.6))));
  return {id:`${v.id}_${i}`,venue:v.name,region:v.region,type:v.type,capacity:v.capacity,price,week,date:showDate(s,week,4+(i%2)),status:played?'played':sold>=v.capacity?'sold out':'on sale',sold};
 });
}
/** The lowest price a fan pays for a show: its cheapest section. */
export const cheapestSeat=show=>Math.min(...showTiers(show).tiers.map(t=>t.price));
/** Every released tour as a Ticket Master event, with its dates. */
export function ticketMasterEvents(s){
 return allReleased(s).filter(p=>p.type==='Promotional Tours').map(p=>{
  const host=p.isPlayerPackage?null:(findNPC(s,p.collaborators[0]?.id)||p.collaborators[0]||{name:'Unknown'});
  const shows=p.isPlayerPackage?playerShows(s,p):npcShows(s,p,host?.fans||0),open=shows.filter(x=>x.status!=='played');
  const openCap=open.reduce((t,x)=>t+x.capacity,0);
  return {id:p.id,name:p.name,cover:p.cover||null,isPlayer:!!p.isPlayerPackage,artist:p.isPlayerPackage?s.player.name:host.name,artistId:p.isPlayerPackage?'player':String(host.id??''),
   genre:p.genre,lastWeek:last(p.weeklySales),gross:p.isPlayerPackage?(p.sales?.totals?.gross||p.totalSales||0):(p.totalSales||0),shows,next:open[0]||null,
   from:open.length?Math.min(...open.map(cheapestSeat)):null,sold:shows.reduce((t,x)=>t+x.sold,0),capacity:shows.reduce((t,x)=>t+x.capacity,0),finished:!open.length,
   selling:openCap?open.reduce((t,x)=>t+x.sold,0)/openCap:1};
 });
}
export const ticketWallet=s=>(s.ticketWallet||[]).map(t=>({...t,status:t.week<s.week?'attended':t.week===s.week?'this week':'upcoming'}));
export const TICKET_FEE={service:.12,facility:3.5,limit:8};
export const ticketTotal=(price,qty)=>{const sub=price*qty,fees=Math.round(sub*TICKET_FEE.service+TICKET_FEE.facility*qty);return {sub,fees,total:sub+fees};};
/** Buys tickets to someone else's show and keeps them in the player's wallet. */
export function buyTickets(s,{tourId,showId,tierId,qty}){
 I.active(s);
 const e=ticketMasterEvents(s).find(x=>x.id===tourId)||I.fail('That event is gone.');
 if(e.isPlayer)I.fail("You're headlining this one.");
 const show=e.shows.find(x=>x.id===showId)||I.fail('That date is gone.');
 if(show.status==='played')I.fail('This show already happened.');
 const tier=showTiers(show).tiers.find(x=>x.id===tierId)||I.fail('Pick a seat tier.');
 const n=Math.floor(Number(qty));if(!(n>=1&&n<=TICKET_FEE.limit))I.fail(`Pick 1 to ${TICKET_FEE.limit} tickets.`);
 if(tier.left<n)I.fail(tier.left?`Only ${tier.left} left in ${tier.name}.`:`${tier.name} is sold out.`);
 const {fees,total}=ticketTotal(tier.price,n);
 if(s.player.money<total)I.fail(`You need $${total.toLocaleString('en-US')}.`);
 s.player.money-=total;
 const ticket={id:`tk${s.nextId++}`,tourId,showId,tour:e.name,artist:e.artist,venue:show.venue,region:show.region,date:show.date,week:show.week,tier:tier.name,qty:n,price:tier.price,fees,total,order:String(hashOf(`${s.nextId}${tourId}${showId}`)).padStart(10,'0')};
 (s.ticketWallet=s.ticketWallet||[]).unshift(ticket);
 return ticket;
}

// ---- Metacritic (metacritic/page.tsx, [id].tsx) ----
// Real Metacritic scores albums, so the site lists albums; your songs keep a page of track reviews. Scores and the
// review panel come from classic-metacritic.js.
const weeksAgo=(s,p)=>p.releaseWeek!=null?Math.max(0,s.week-p.releaseWeek):(p.weeksOut||0);
const releasedOn=(s,p)=>p.releaseDate||new Date(new Date(s.date).getTime()-weeksAgo(s,p)*7*864e5).toISOString();
// An album whose Metascore hasn't landed yet (classic-review-dates.js) shows as tbd, with no reviews and no user score.
const meta=(s,p)=>{const out=reviewOut(s,p,'metacritic');
 return row(s,p,{critic:out?p.criticScore||0:0,audience:out?p.audienceScore||0:0,criticCount:out?p.criticCount||0:0,userRatings:out?p.userRatings||0:0,
 verdict:out?MC.verdict(p.criticScore).label:'Awaiting reviews',pending:!out,dueIn:weeksUntilReview(s,p,'metacritic'),genre:p.genre||null,releaseDate:releasedOn(s,p),weeksAgo:weeksAgo(s,p)});};
const scoreNow=(s,p)=>reviewOut(s,p,'metacritic')?p.criticScore||0:0;
const byScore=(a,b)=>(b.criticScore||0)-(a.criticScore||0)||(b.criticCount||0)-(a.criticCount||0);
export function metacritic(s){
 const listed=allReleased(s).filter(p=>p.type==='Album'&&p.criticScore>0),albums=listed.filter(p=>scoreNow(s,p)>0),mine=s.packages.released;
 const year=new Date(s.date).getUTCFullYear(),thisYear=albums.filter(p=>new Date(releasedOn(s,p)).getUTCFullYear()===year);
 const fresh=albums.filter(p=>weeksAgo(s,p)<8);
 return {
  year,
  // The best-reviewed album of the last two months leads the page.
  featured:fresh.length?meta(s,[...fresh].sort(byScore)[0]):null,
  // New releases include albums still awaiting their Metascore (shown as tbd), as the real site does.
  newReleases:listed.filter(p=>weeksAgo(s,p)<8).sort((a,b)=>weeksAgo(s,a)-weeksAgo(s,b)||scoreNow(s,b)-scoreNow(s,a)).slice(0,20).map(p=>meta(s,p)),
  // Year-end lists only count albums with at least 7 reviews, as Metacritic's do.
  bestOfYear:thisYear.filter(p=>(p.criticCount||0)>=7).sort(byScore).slice(0,25).map(p=>meta(s,p)),
  mustHear:albums.filter(p=>p.criticScore>=81&&(p.criticCount||0)>=15).sort(byScore).slice(0,15).map(p=>meta(s,p)),
  myAlbums:mine.filter(p=>p.type==='Album').sort((a,b)=>scoreNow(s,b)-scoreNow(s,a)||byScore(a,b)).map(p=>meta(s,p)),
  mySongs:mine.filter(p=>p.type==='Studio Recording').sort(byScore).map(p=>meta(s,p)),
 };
}
export function releaseDetail(s,id){
 const p=allReleased(s).find(x=>x.id===id);if(!p)return null;
 const pool=allReleased(s),tracks=(p.childPackageIds||[]).map(c=>pool.find(x=>x.id===c)).filter(Boolean).map(c=>({id:c.id,name:c.name,critic:c.criticScore||0}));
 return {...meta(s,p),collaborators:p.collaborators.map(c=>c.name),totalSales:p.totalSales||0,weeklySales:p.weeklySales.slice(-12),creator:creatorOf(s,p),
  peak:p.peakPosition&&p.peakPosition<=200?p.peakPosition:null,tracks,...(reviewOut(s,p,'metacritic')?{reviews:MC.reviewPanel(p,8),split:MC.reviewSplit(p)}:{reviews:[],split:{positive:0,mixed:0,negative:0,total:0}})};
}

// ---- weekly hook ----
export function appsWeek(s,result){
 ensureApps(s);
 // Fantasy World has no social media: no feeds, posts or beefs fill up in the background. (Going Live's feed,
 // viceSocialWeek, stays in the repo for the template's other apps.)
 if(inVice(s))return;
 npcPosts(s);
 weeklyBeefs(s);
}
