// The Realms' feeds (seeded from Going Live's). In Popstar's cities, Instagram, TikTok and X fill up with the music
// industry. In Fantasy World they come from the Realms' heroes (classic-data/vice-people.js) instead: ravens, herald
// proclamations and Daily Prophet notes about their deeds, and tavern gossip when two of them fall out.
// These posts are kept apart from the music sim (s.viceSocial.posts), so nothing here is ever charted or sold.
import {internals as I} from './classic.js';
import {VICE_PEOPLE} from './classic-data/vice-city.js';
import {cityOf} from './classic-cities.js';
import {isVice} from './classic-vice.js';

export const inVice=s=>isVice(cityOf(s)?.id||'vicecity');
const FANS={S:2400000,A:900000,B:320000,C:110000,D:28000};
export const fansOf=c=>FANS[c?.grade]||60000;
const KEEP=60;

/** What the Realms' heroes send out by raven, herald and broadsheet. {place} is filled with somewhere in the Realms. */
export const VICE_CAPTIONS=[
 'Riding into {place} within the hour. Come and watch. 🐎',
 'Finished the tale at dawn. Worth every candle.',
 'New armour from Hal on the Street of Steel. I can finally lift my arms. ⚔️',
 'The crowd dared me to do it at {place}. I regret nothing.',
 'A hundred new bannermen in one night. I don’t know what to say except thank you. 🛡️',
 'Riding out with an old friend tomorrow. Guess who. 👀',
 'Three nights holding the gate. My legs say three hours.',
 'Thrown out of {place}. The bards have the rest.',
 'A day off. Sword on the wall. Who am I fooling, I’m going out.',
 'Gwent at The Chameleon tonight, for the fun of it. Come and watch Zoltan beat me. 🃏',
 'Practising my brave face for the portrait painter.',
 '{place} at sunrise after fourteen hours in the saddle. 🌅',
 'New banners stitched. Come and get one before Hot Pie buys them all.',
 'Who’s riding to {place}? 📍',
 'A cup raised to my squires. They never sleep, and neither do I. 🍺',
 'My room at The Prancing Pony is finally fit for guests. Barliman says no more than six at a time.',
 'Second breakfast at {place}. Pray for me.',
 'Took the whole company to Weathertop and it went exactly as badly as you’d think.',
 'If you love me, send your bannermen.',
 'Back where it all started: {place}.',
];
export const VICE_TAGS=['therealms','deeds','bannermen','quest','tavern','tourney','heroes','ballad','sellsword','bards','greatquest','hallofheroes'];
const PLACES=['Hierarch Square','the Winterfell training yard','The Prancing Pony','the Green Dragon in Bywater','The Three Broomsticks','the Wall at Castle Black','the Street of Steel','the Tourney Grounds','The Chameleon','the Hall of Fire in Rivendell','the Lantern Waste','the White Tree in Minas Tirith'];

/** Gossip between the heroes: a stolen move, a ride gone wrong, a broken oath, an insult at The Chameleon. */
export const VICE_BEEF={
 start:[
  'Funny how @{target} rode my exact route to Weathertop the day after I told The Prancing Pony I would.',
  '@{target} left our hunt in the Wolfswood early and didn’t say a word to anyone. Noted.',
  'Not @{target} paying Flea Bottom lads to cheer and calling it “bannermen.”',
  'Saw @{target} at The Chameleon trying to play Gwent like Zoltan. Sweet.',
  '@{target} had my name in their ballad again. Last warning.',
  '@{target} swore an oath to ride with me to Rivendell and never turned up. I remember.',
  '@{target} knows what they said in the Castle Black mess hall. I’m not repeating it. Yet.',
 ],
 startStan:[
  '{name} was fighting monsters before @{target} could hold a wooden sword.',
  '@{target} really thought they could come for {name}? Bold.',
  'Everyone knows {name} is the real thing. @{target} is just noise in the taproom.',
  'Watching @{target} try to keep up with {name} is the best entertainment in Bree.',
 ],
 end:[
  'Me and @{target} shared a cup at The Prancing Pony and talked it out. We’re good now.',
  'Made peace with @{target}. We ride together next month.',
  'Respect to @{target} for the apology. Moving on.',
  'All love with @{target}. The Realms are big enough for both of us.',
 ],
 endStan:[
  '{name} and @{target} at the same table? The Realms are healing.',
  'Glad {name} and @{target} sorted it out.',
  '{name} made peace with @{target}. That’s growth.',
 ],
};
const STAN=['Sworn Sword','Shieldbearer','Bannerman','Squire','Bard'];

export function ensureViceSocial(s){
 s.viceSocial||={posts:[],beefs:[]};
 s.viceSocial.posts||=[];s.viceSocial.beefs||=[];
 return s.viceSocial;
}
const people=()=>VICE_PEOPLE;
const findPerson=id=>VICE_PEOPLE.find(c=>c.id===id)||null;
/** A person's name without the job in brackets: "Hal (Smith on the Street of Steel)" is Hal. */
const bare=name=>String(name).replace(/\s*\(.*\)\s*$/,'');
const handle=name=>`@${bare(name).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'')}`;

/** One Instagram-style post by a Vice City person. Same shape as a music sim post, so the apps can show it. */
function makePost(s,c){
 const fans=fansOf(c),place=I.pick(s,PLACES);
 return {id:`vs${s.nextId++}`,type:'Content Creation',vice:true,name:I.pick(s,VICE_CAPTIONS).replace('{place}',place),tag:I.pick(s,VICE_TAGS),
  isPlayerPackage:false,isReleased:true,collaborators:[{id:c.id,name:c.name,role:'Hero',fans,quality:50,genre:''}],
  weeksOut:0,releaseWeek:s.week,genre:'',weeklySales:[],totalSales:0,hype:0};
}
function tweet(s,author,content,{fans,stanOf=null,personId=null}){
 s.social||={tweets:[]};s.social.tweets||=[];
 const likes=Math.floor(fans*(.004+I.rng(s)*.004));
 s.social.tweets.unshift({id:`tw${s.nextId++}`,author,handle:handle(author),npcId:null,celebId:personId,...(stanOf?{idol:stanOf,role:'fan'}:{}),content,verified:!stanOf&&fans>1e6,
  week:s.week,date:s.date,likes,retweets:Math.floor(likes*.18),replies:Math.floor(likes*.06)});
}
function beef(s,a,b,start){
 const fill=t=>t.replace(/{target}/g,bare(b.name).replace(/\s+/g,'')).replace(/{name}/g,bare(a.name));
 tweet(s,a.name,fill(I.pick(s,start?VICE_BEEF.start:VICE_BEEF.end)),{fans:fansOf(a),personId:a.id});
 tweet(s,`${bare(a.name)}’s ${I.pick(s,STAN)}`,fill(I.pick(s,start?VICE_BEEF.startStan:VICE_BEEF.endStan)),{fans:Math.floor(fansOf(a)*.1),stanOf:a.name});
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
