// Miami's social feeds. In Popstar's cities, Instagram, TikTok and X fill up with the music industry. In Streamer
// Life they come from the city's own streamers and creators (classic-data/vice-people.js) instead: stream days, collabs
// and clips on Instagram and TikTok, and streamer drama on X (who sniped whose subathon record, who ended a collab).
// These posts are kept apart from the music sim (s.viceSocial.posts), so nothing here is ever charted or sold.
import {internals as I} from './classic.js';
import {VICE_PEOPLE} from './classic-data/vice-city.js';
import {cityOf} from './classic-cities.js';
import {isVice} from './classic-vice.js';

export const inVice=s=>isVice(cityOf(s)?.id||'vicecity');
const FANS={S:2400000,A:900000,B:320000,C:110000,D:28000};
export const fansOf=c=>FANS[c?.grade]||60000;
const KEEP=60;

/** Captions for the city's streamers' posts. {place} is filled with somewhere in the city. */
export const VICE_CAPTIONS=[
 'Live from {place} in 10 minutes 🔴',
 'Ended stream at 6 AM. Worth it.',
 'New setup just dropped 🖥️',
 'Chat made me do this at {place}. I regret nothing.',
 'Thank you for 100 gifted subs, you’re insane 💜',
 'Collab with the GOAT tomorrow. Guess who 👀',
 'Subathon timer says 3 days. My body says 3 hours.',
 'Got kicked out of {place}. Clip in bio.',
 'Day off. Phone off. Kidding, I’m going live.',
 'Ranked grind tonight, come watch me lose 🎮',
 'Thumbnail face practice 😮',
 '{place} at sunrise after a 14-hour stream 🌅',
 'Merch restock tonight. Don’t sleep on it.',
 'Who’s pulling up to {place}? 📍',
 'Mod appreciation post. These people never sleep 🛡️',
 'The Edgewater studio is finally done. Studio tour soon.',
 'Mukbang at {place}. Pray for me.',
 'Me and the crew went IRL and it went exactly as badly as you think',
 'Raid me if you love me',
 'Back where it all started: {place}',
];
export const VICE_TAGS=['lumenbay','streamer','live','irl','subathon','twitchclips','gaming','fyp','foryou','clips','chat','contentcreator'];
const PLACES=['Bayfront Park','Crandon Park','Versailles','Island Gardens','the Grove House','the Rickenbacker Causeway','the Design District','Bird Bowl','Club Space','The Biltmore','Jungle Island','the Venetian Pool'];

/** X drama between streamers: a stolen bit, a dead collab, a sniped record, a raid that went wrong. */
export const VICE_BEEF={
 start:[
  'Funny how @{target} streamed my exact idea the day after I announced it.',
  '@{target} ended our collab early and didn’t even say bye to chat. Noted.',
  'Not @{target} buying viewers and calling it “organic growth”.',
  'Saw @{target} at Bird Bowl trying to act like a pro. Cute.',
  '@{target} had my name in their stream title again. Last warning.',
  '@{target} raided me with 4 people and called it a raid.',
  '@{target} knows what they said on stream. I’m not clipping it. Yet.',
 ],
 startStan:[
  '{name} has been streaming since before @{target} had a webcam.',
  '@{target} really thought they could come for {name}? Bold.',
  'Everybody knows {name} is the real one. @{target} is just noise.',
  'Watching @{target} try to keep up with {name} is the funniest thing on here.',
 ],
 end:[
  'Me and @{target} talked it out on stream. We’re good now.',
  'Squashed it with @{target}. Collab coming soon.',
  'Respect to @{target} for the apology. Moving on.',
  'All love with @{target}. The internet is big enough for both of us.',
 ],
 endStan:[
  '{name} and @{target} on the same stream? Miami is healing.',
  'Glad {name} and @{target} sorted it out.',
  '{name} made peace with @{target}. That’s growth.',
 ],
};
const STAN=['Fan','Loyal','Army','Crew','Stan'];

export function ensureViceSocial(s){
 s.viceSocial||={posts:[],beefs:[]};
 s.viceSocial.posts||=[];s.viceSocial.beefs||=[];
 return s.viceSocial;
}
const people=()=>VICE_PEOPLE;
const findPerson=id=>VICE_PEOPLE.find(c=>c.id===id)||null;
const handle=name=>`@${String(name).toLowerCase().replace(/[^a-z0-9]/g,'')}`;

/** One Instagram-style post by a Vice City person. Same shape as a music sim post, so the apps can show it. */
function makePost(s,c){
 const fans=fansOf(c),place=I.pick(s,PLACES);
 return {id:`vs${s.nextId++}`,type:'Content Creation',vice:true,name:I.pick(s,VICE_CAPTIONS).replace('{place}',place),tag:I.pick(s,VICE_TAGS),
  isPlayerPackage:false,isReleased:true,collaborators:[{id:c.id,name:c.name,role:'Streamer',fans,quality:50,genre:''}],
  weeksOut:0,releaseWeek:s.week,genre:'',weeklySales:[],totalSales:0,hype:0};
}
function tweet(s,author,content,{fans,stanOf=null,personId=null}){
 s.social||={tweets:[]};s.social.tweets||=[];
 const likes=Math.floor(fans*(.004+I.rng(s)*.004));
 s.social.tweets.unshift({id:`tw${s.nextId++}`,author,handle:handle(author),npcId:null,celebId:personId,...(stanOf?{idol:stanOf,role:'fan'}:{}),content,verified:!stanOf&&fans>1e6,
  week:s.week,date:s.date,likes,retweets:Math.floor(likes*.18),replies:Math.floor(likes*.06)});
}
function beef(s,a,b,start){
 const fill=t=>t.replace(/{target}/g,b.name.replace(/\s+/g,'')).replace(/{name}/g,a.name);
 tweet(s,a.name,fill(I.pick(s,start?VICE_BEEF.start:VICE_BEEF.end)),{fans:fansOf(a),personId:a.id});
 tweet(s,a.name+I.pick(s,STAN),fill(I.pick(s,start?VICE_BEEF.startStan:VICE_BEEF.endStan)),{fans:Math.floor(fansOf(a)*.1),stanOf:a.name});
}

/** The week's Vice City posts and beefs. Classic's weekly apps step calls this in place of the music feeds. */
export function viceSocialWeek(s){
 const v=ensureViceSocial(s),list=people();if(!list.length)return;
 for(const p of v.posts)p.weeksOut=Math.max(0,(s.week||0)-(p.releaseWeek||0));
 const recent=new Set(v.posts.filter(p=>p.weeksOut<3).map(p=>p.collaborators[0].id));
 const fresh=I.shuffle(s,list.filter(c=>!recent.has(c.id))).slice(0,v.posts.length?3:8);
 for(const c of fresh)v.posts.push(makePost(s,c));
 if(v.posts.length>KEEP)v.posts.splice(0,v.posts.length-KEEP);
 // Beefs: a 15% chance a week that two people fall out, and each beef has a 15% chance a week to end.
 if(I.rng(s)<.15){
  const busy=new Set(v.beefs.flatMap(b=>[b.a,b.b])),free=list.filter(c=>!busy.has(c.id));
  if(free.length>=2){const a=I.pick(s,free),b=I.pick(s,free.filter(c=>c.id!==a.id));v.beefs.push({a:a.id,b:b.id,week:s.week});beef(s,a,b,true);beef(s,b,a,true);}
 }
 v.beefs=v.beefs.filter(bf=>{
  const a=findPerson(bf.a),b=findPerson(bf.b);if(!a||!b)return false;
  if(I.rng(s)<.15){beef(s,a,b,false);beef(s,b,a,false);return false;}
  return true;
 });
 if(s.social?.tweets?.length>120)s.social.tweets.length=120;
}

/** Vice City's posts, newest first. */
export const vicePosts=s=>[...(ensureViceSocial(s).posts)].sort((a,b)=>(b.releaseWeek||0)-(a.releaseWeek||0));
/** Who made a Vice City post: the person, with a following that fits their standing. */
export function vicePoster(p){const c=p?.collaborators?.[0];const person=c&&findPerson(c.id);return person?{id:person.id,name:person.name,fans:fansOf(person),celebId:person.id,look:person.look}:c||null;}
