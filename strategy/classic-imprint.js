// Classic mode: your own record label, an imprint distributed by Universal Records (Career Paths feature `own-label`,
// docs/career-paths.md). You found it at the label, scout unsigned D-list (later C-list) artists from the roster,
// sign them for an advance and a split, and fund their singles. Their releases are AI releases (s.npcPackages), so
// they chart like anyone else's; you take your split of what they earn, and their chart runs count for your goals.
// Rolls on its own side stream, so running a label never changes the rest of a seeded game.
import {internals as I} from './classic.js';
import {mail} from './classic-career.js';
import {level,artistTier} from './classic-star.js';
import {ensurePackageSales} from './classic-market.js';
import {GENRE_FORMATS} from './classic-sales.js';
import {logPath,featureOn} from './classic-path-log.js';
import * as Prod from './classic-producing.js';
import {imprintLocked} from './classic-premium.js';

featureOn('own-label');

export const DISTRIBUTOR='Universal Records';
/** Founding costs the lawyers, an office on Universal’s floor and the distribution deal. */
export const FOUND={cost:100000,fame:4};
export const ROSTER_MAX=5;
/** What each signed artist costs a week: studio time, a vocal coach and a stylist. */
export const UPKEEP=300;
export const SCOUT={cost:2500,energy:10,weeks:4,size:3};
export const PUSH_GAP=4;// weeks between funded singles for the same artist
export const INKS=[
 {id:'rose',name:'Rose',color:'#e2558f'},{id:'violet',name:'Violet',color:'#7a4fd6'},{id:'teal',name:'Teal',color:'#1f9fb0'},
 {id:'ember',name:'Ember',color:'#e0722f'},{id:'ink',name:'Ink',color:'#2f2f3a'},
];

/** The split you offer: how much of what their releases make you keep. The rest is the artist's. */
export const SPLITS={
 friendly:{name:'Artist-friendly',cut:.5,odds:.95,about:'Artists love this deal, and almost everyone says yes to it.'},
 standard:{name:'Standard',cut:.65,odds:.75,about:'It’s what most independent labels offer, and most artists will take it.'},
 tough:{name:'Label-friendly',cut:.8,odds:.45,about:'It’s the split a major label asks for. Plenty of artists will walk away rather than sign it.'},
};
/** What your A&R saw in them. Raw talent improves with every release; rare talent asks for a bigger advance. */
export const TALENT={
 raw:{name:'Raw',craft:0,growth:1.5,ask:.8,line:'Still finding {their} sound, but nobody in the room could look away while {they} performed.'},
 ready:{name:'Ready now',craft:5,growth:.5,ask:1,line:'Writes and arranges {their} own songs and could put out a single next week.'},
 rare:{name:'Rare',craft:9,growth:1,ask:1.7,line:'Your A&R says an artist like this comes along once every few years, and {they} know{s} it.'},
};
const ADVANCE={D:[8000,20000],C:[40000,90000]};
/** Budgets for a single you fund. Radio pushes service the song to radio stations. */
export const PUSHES={
 street:{name:'Street team and playlists',cost:3000,hype:60,craft:3,radio:false,about:'Flyers, a few paid playlist spots and the blogs that cover new artists.'},
 radio:{name:'Radio and a music video',cost:8000,hype:160,craft:10,radio:true,about:'A radio promoter works the song to stations, and a director shoots a proper video.'},
 full:{name:'The full campaign',cost:15000,hype:400,craft:18,radio:true,about:'Radio, a big-budget video, billboards in three cities and a late-night TV performance.'},
};
/** Producing an artist's single yourself takes a full studio day. */
export const PRODUCE_ENERGY=25;

// Where your A&R found them, by genre. {name} and the pronouns follow the artist.
const FOUND_AT={
 Rap:['{name} has a mixtape that went round every group chat back home last summer, and {they} still {have} no manager.',
  '{name} sells out 300-capacity rooms on word of mouth alone and has turned down two bad deals already.',
  '{name} has been ghostwriting verses for bigger rappers and wants {their} own name on the cover now.'],
 'R&B':['{name} posts covers from {their} bedroom, and the last one passed two million views in a week.',
  '{name} sang backing vocals on two arena tours and is ready to step to the front of the stage.'],
 Pop:['{name} has a run of independent singles that keep landing on editorial playlists without any label behind them.',
  '{name} writes everything on a cheap keyboard and has a small fan base that knows every word.',
  '{name} went viral once with a song {they} wrote in a night, and wants to prove it wasn’t luck.'],
 Country:['{name} has spent years playing bars four nights a week and has a notebook full of finished songs.'],
 Latin:['{name} blew up online with Spanish-language trap and has fans all over Latin America, but no deal in the States.'],
 Afrobeats:['{name}’s last single took off in Lagos clubs before anyone in the industry had heard of {them}.'],
 'K-Pop':['{name} trained for years at a big agency and walked out before debuting, because {they} wanted to do it {their} own way.'],
 Rock:['{name}’s band plays the same dive bar every Thursday, and the line now goes round the block.',
  '{name} has toured in a van for three years on money from a day job and has never missed a show.'],
 Alternative:['{name} recorded a whole album in a bedroom closet, and a college radio station has played it every night for a month.',
  '{name} has a cult following online for songs nobody can quite put in a genre.'],
};

// ---------- state and dice ----------
export function ensureImprint(s){
 const m=s.imprint||(s.imprint={});
 m.artists=m.artists||[];m.prospects=m.prospects||[];m.releases=m.releases||[];m.pending=m.pending||[];m.past=m.past||[];
 m.earned=m.earned||0;m.spent=m.spent||0;m.nextId=m.nextId||1;
 return m;
}
function side(s){const m=ensureImprint(s);if(!Number.isFinite(m.rng))m.rng=((s.rng??1)^0x1abe1f00)>>>0;return m;}
const roll=s=>I.rng(side(s));
const pickOn=(s,list)=>list[Math.floor(roll(s)*list.length)];
export const isFounded=s=>!!s.imprint?.name;
const say=(t,npc)=>Prod.say(String(t).replace(/\{have\}/g,npc?.pronoun==='they'?'have':'has'),npc);
const fameLevel=s=>s.star?.xp?level(s,'fame'):1;
const npcOf=(s,id)=>s.npcs.find(n=>n.id===id)||null;

// ---------- founding ----------
export function foundBlock(s){
 if(isFounded(s))return 'You already run a label.';
 if(fameLevel(s)<FOUND.fame)return `Universal will only distribute a label for an artist with Renown level ${FOUND.fame} or higher. You’re at level ${fameLevel(s)}.`;
 if(s.player.money<FOUND.cost)return `Setting up costs ${I.money(FOUND.cost)}. You have ${I.money(Math.max(0,s.player.money))}.`;
 return '';
}
export function nameSuggestions(s){
 const parts=String(s.player?.name||'').trim().split(/\s+/).filter(Boolean),first=parts[0]||'Nova',lastName=parts[1]||first;
 const initials=parts.slice(0,2).map(p=>p[0].toUpperCase()+'.').join('');
 return [`${lastName} Music Group`,`${first} Sound`,initials.length>2?`${initials} Records`:`${first} Records`,'Late Checkout Records','Second Floor Music','Night Shift Records'];
}
export function foundImprint(s,{name,ink='rose'}={}){
 I.active(s);
 const n=String(name||'').replace(/\s+/g,' ').trim();
 if(n.length<2)I.fail('Give your label a name.');
 if(n.length>28)I.fail('Keep the name under 28 characters.');
 if(imprintLocked(s))I.fail('Starting your own label needs Premium.');
 const block=foundBlock(s);if(block)I.fail(block);
 const m=ensureImprint(s);
 s.player.money-=FOUND.cost;m.spent+=FOUND.cost;
 Object.assign(m,{name:n,ink:INKS.some(x=>x.id===ink)?ink:'rose',founded:s.week});
 logPath(s,'label.started',{name:n});
 scout(s);
 mail(s,DISTRIBUTOR,`Welcome to the building, ${n}`,`${n} is official. Your office is on the fourth floor, next to our A&R team, and we’ll get every release you put out into stores and onto streaming. Our scouts have already sent over ${m.prospects.length} unsigned artists they think you should hear.`);
 I.note(s,`You founded ${n}.`);
 return {text:`${n} is open for business. Your A&R has ${m.prospects.length} artists for you to hear.`};
}

// ---------- scouting ----------
function prospectGrades(s){
 const m=ensureImprint(s),hit=m.releases.some(r=>r.peak);
 return hit||(s.star?.xp&&artistTier(s)>=2)?['D','C']:['D'];
}
function makeProspect(s,taken){
 const m=ensureImprint(s),grades=prospectGrades(s);
 const pool=s.npcs.filter(n=>n.role==='Artiste'&&grades.includes(n.grade)&&!taken.has(n.id));
 if(!pool.length)return null;
 const npc=pickOn(s,pool),r=roll(s),talent=r<.15?'rare':r<.55?'ready':'raw';
 const [lo,hi]=ADVANCE[npc.grade]||ADVANCE.D;
 const ask=Math.round((lo+(hi-lo)*roll(s))*TALENT[talent].ask/500)*500;
 const all=FOUND_AT[npc.genre]||FOUND_AT.Pop,used=new Set(m.prospects.map(p=>p.line)),lines=all.filter(l=>!used.has(l)).length?all.filter(l=>!used.has(l)):all,line=pickOn(s,lines);
 taken.add(npc.id);
 return {id:m.nextId++,npcId:npc.id,name:npc.name,celebId:npc.celebId||null,grade:npc.grade,genre:npc.genre,age:npc.age,fans:npc.fans,
  talent,line,note:say(line,npc),read:say(TALENT[talent].line,npc),ask,refused:[],week:s.week};
}
/** A fresh list of unsigned artists. Free every four weeks at Next Week, or now for the scout’s fee. */
function scout(s){
 const m=ensureImprint(s),taken=new Set(m.artists.map(a=>a.npcId));
 m.prospects=[];
 for(let i=0;i<SCOUT.size;i++){const p=makeProspect(s,taken);if(p)m.prospects.push(p);}
 m.scouted=s.week;
 return m.prospects;
}
export function scoutAgain(s){
 I.active(s);if(!isFounded(s))I.fail('Found your label first.');
 const m=ensureImprint(s);
 if(m.scouted===s.week)I.fail('Your A&R already went out this week. Send them again next week.');
 if(s.energy.current<SCOUT.energy)I.fail(`Going through the demos takes ${SCOUT.energy} energy. You have ${s.energy.current}.`);
 I.spendMoney(s,SCOUT.cost);I.spendEnergy(s,SCOUT.energy,'go through the demos');m.spent+=SCOUT.cost;
 scout(s);
 return {text:`Your A&R spent the week at showcases and came back with ${m.prospects.length} names.`};
}

// ---------- signing ----------
const hasHit=s=>ensureImprint(s).releases.some(r=>r.peak);
export function signOdds(s,prospectId,splitId){
 const p=ensureImprint(s).prospects.find(x=>x.id===prospectId),sp=SPLITS[splitId];
 if(!p||!sp)return 0;
 if(p.refused.some(id=>SPLITS[id].cut<=sp.cut))return 0;
 const t=s.star?.xp?artistTier(s):0;
 return Math.min(.98,sp.odds+.05*t+(hasHit(s)?.1:0)-(p.talent==='rare'?.1:0));
}
export function signBlock(s,prospectId,splitId){
 const m=ensureImprint(s),p=m.prospects.find(x=>x.id===prospectId);
 if(!isFounded(s))return 'Found your label first.';
 if(!p)return 'That artist is gone.';
 if(!SPLITS[splitId])return 'Choose a split.';
 if(m.artists.length>=ROSTER_MAX)return `Your roster is full at ${ROSTER_MAX}. Drop someone first.`;
 if(!signOdds(s,prospectId,splitId))return `${p.name} already said no to that split. Offer a better one.`;
 if(s.player.money<p.ask)return `${p.name} wants a ${I.money(p.ask)} advance. You have ${I.money(Math.max(0,s.player.money))}.`;
 return '';
}
/** Makes the offer. They say yes or no on the spot; a no rules out that split and anything tougher. */
export function signArtist(s,prospectId,splitId){
 I.active(s);const block=signBlock(s,prospectId,splitId);if(block)I.fail(block);
 const m=ensureImprint(s),p=m.prospects.find(x=>x.id===prospectId),sp=SPLITS[splitId],npc=npcOf(s,p.npcId);
 if(!npc){m.prospects=m.prospects.filter(x=>x!==p);I.fail(`${p.name} has left the industry.`);}
 if(roll(s)>=signOdds(s,prospectId,splitId)){
  p.refused.push(splitId);
  return {signed:false,text:say(`{name} passed. {They} didn’t want to give you ${Math.round(sp.cut*100)}% of everything {they} make{s}.`,npc)};
 }
 s.player.money-=p.ask;m.spent+=p.ask;
 const a={npcId:npc.id,name:npc.name,celebId:npc.celebId||null,grade:npc.grade,genre:npc.genre,signedWeek:s.week,advance:p.ask,
  cut:sp.cut,split:splitId,talent:p.talent,startFans:npc.fans,earned:0,best:null,lastPush:null,pushes:0,company:npc.company||''};
 m.artists.push(a);m.prospects=m.prospects.filter(x=>x!==p);
 npc.company=m.name;
 npc.relationship=[...(npc.relationship||[]),{text:`Signed to ${m.name}`,change:'positive'}];
 logPath(s,'label.signed',{artist:npc.name});
 mail(s,npc.name,`Thank you for believing in me`,say(`I signed the papers this morning. I know ${m.name} is new, and I know a lot of people would have waited to see if I blew up first. You didn’t. I’m going to make you look smart for this.`,npc));
 I.note(s,`${npc.name} signed to ${m.name}.`);
 return {signed:true,text:say(`{name} signed to ${m.name} for a ${I.money(p.ask)} advance. You keep ${Math.round(sp.cut*100)}% of what {their} releases make.`,npc)};
}
export function dropArtist(s,npcId){
 I.active(s);const m=ensureImprint(s),a=m.artists.find(x=>x.npcId===npcId)||I.fail('They aren’t on your roster.');
 m.artists=m.artists.filter(x=>x!==a);
 const npc=npcOf(s,npcId);if(npc&&npc.company===m.name)npc.company=a.company||'';
 m.pending=m.pending.filter(x=>x.npcId!==npcId);
 m.past.unshift({name:a.name,signedWeek:a.signedWeek,leftWeek:s.week,earned:a.earned,best:a.best});
 return {text:`You let ${a.name} go. You still keep your share of the songs ${Prod.say('{they}',npc||{pronoun:'they'})} put out with you.`};
}

// ---------- funding a single ----------
function craftFor(s,a,npc,push,produce){
 const t=TALENT[a.talent]||TALENT.ready,grown=Math.min(8,a.pushes*t.growth);
 return 50+25*Math.min(1,(npc.fans||0)/1e8)+t.craft+grown+push.craft+(produce?Prod.skillOf(s)+7:0);
}
export function pushBlock(s,npcId,pushId,produce){
 const m=ensureImprint(s),a=m.artists.find(x=>x.npcId===npcId),push=PUSHES[pushId];
 if(!a)return 'They aren’t on your roster.';
 if(!push)return 'Choose a budget.';
 if(m.pending.some(x=>x.npcId===npcId)||Prod.ensureProducing(s).credits.some(c=>c.pkg&&c.npcId===npcId))return `${a.name} already has a single coming out.`;
 if(a.lastPush!=null&&s.week-a.lastPush<PUSH_GAP)return `${a.name} just put out a single. Wait ${PUSH_GAP-(s.week-a.lastPush)} more week${PUSH_GAP-(s.week-a.lastPush)===1?'':'s'} so they don’t compete with each other.`;
 if(s.player.money<push.cost)return `That budget costs ${I.money(push.cost)}. You have ${I.money(Math.max(0,s.player.money))}.`;
 if(produce&&s.energy.current<PRODUCE_ENERGY)return `Producing it yourself takes ${PRODUCE_ENERGY} energy. You have ${s.energy.current}.`;
 return '';
}
export function pushForecast(s,npcId,pushId,produce){
 const m=ensureImprint(s),a=m.artists.find(x=>x.npcId===npcId),npc=a&&npcOf(s,npcId),push=PUSHES[pushId];
 if(!a||!npc||!push)return {error:pushBlock(s,npcId,pushId,produce),odds:null};
 return {error:pushBlock(s,npcId,pushId,produce)||null,odds:Prod.chartOdds(npc,craftFor(s,a,npc,push,produce),{label:true}),cost:push.cost,energy:produce?PRODUCE_ENERGY:0};
}
/** Pays for a single from one of your artists. It comes out next week. Producing it yourself also makes it your credit. */
export function fundSingle(s,npcId,pushId,{produce=false}={}){
 I.active(s);const block=pushBlock(s,npcId,pushId,produce);if(block)I.fail(block);
 const m=ensureImprint(s),a=m.artists.find(x=>x.npcId===npcId),npc=npcOf(s,npcId)||I.fail(`${a.name} has left the industry.`),push=PUSHES[pushId];
 s.player.money-=push.cost;m.spent+=push.cost;
 if(produce)I.spendEnergy(s,PRODUCE_ENERGY,'produce the single');
 const craft=Math.round(craftFor(s,a,npc,push,produce)+(roll(s)*2-1)*5),song=Prod.songName(s);
 a.lastPush=s.week;a.pushes++;
 let pkg;
 if(produce){
  pkg=Prod.creditForImprint(s,npc,{song,craft,hype:50+push.hype,due:s.week+1}).pkg;// producingWeek releases it
 }else{
  pkg=Prod.npcSong(s,npc,{name:song,craft,hype:50+push.hype});
  m.pending.push({npcId,due:s.week+1,pkg});
 }
 pkg.imprint={name:m.name,push:pushId,radio:push.radio};
 return {text:`“${song}” by ${npc.name} comes out next week with ${push.name.toLowerCase()} behind it.${produce?' You produced it, so it’s your credit too.':''}`};
}

// ---------- Next Week (from classic-label's labelWeek, after producingWeek) ----------
function serviceRadio(s,p){
 ensurePackageSales(s,p);
 Object.assign(p.sales.radio,{formats:GENRE_FORMATS[p.genre]||GENRE_FORMATS.Pop,impactWeek:s.week+2,status:'not serviced'});
}
export function imprintWeek(s,result){
 if(!isFounded(s))return null;
 const m=ensureImprint(s),out={paid:0,upkeep:0,released:[],charted:[]};
 // Funded singles you didn't produce come out now (the ones you produced came out in producingWeek).
 for(const x of [...m.pending])if(s.week>=x.due){Prod.releaseNpcSong(s,x.pkg);m.pending=m.pending.filter(y=>y!==x);}
 // Anything a signed artist puts out after signing is a release on your label: funded singles and their own.
 const signed=new Map(m.artists.map(a=>[a.npcId,a])),known=new Set(m.releases.map(r=>r.packageId));
 for(const p of s.npcPackages.released){
  if(known.has(p.id)||(p.type!=='Studio Recording'&&p.type!=='Album'))continue;
  const a=signed.get(p.collaborators?.[0]?.id);
  if(!a||(p.releaseWeek??-1)<a.signedWeek)continue;
  p.imprint=p.imprint||{name:m.name};
  if(p.imprint.radio&&p.type==='Studio Recording')serviceRadio(s,p);
  m.releases.unshift({packageId:p.id,npcId:a.npcId,artist:a.name,song:p.name,type:p.type,week:p.releaseWeek??s.week,cut:a.cut,earned:0,peak:null,funded:p.imprint.push||null});
  out.released.push({song:p.name,artist:a.name});
 }
 // Your split of what their releases made this week.
 for(const r of m.releases){
  const p=Prod.findNpcPackage(s,r.packageId);if(!p){r.done=true;continue;}
  const cut=Math.floor(Prod.weekRevenue(s,p)*r.cut);
  if(cut>0){r.earned+=cut;m.earned+=cut;out.paid+=cut;const a=m.artists.find(x=>x.npcId===r.npcId);if(a)a.earned+=cut;}
  const ch=Prod.chartNow(p);
  if(ch.position){
   const npc=npcOf(s,r.npcId);
   if(npc&&signed.has(r.npcId))npc.fans=Math.round(npc.fans*(1+(ch.position<=10?.1:ch.position<=40?.06:.03)));
  }
  if(!ch.peak||(r.peak&&ch.peak>=r.peak))continue;
  const first=!r.peak,was=r.peak;r.peak=ch.peak;
  const a=m.artists.find(x=>x.npcId===r.npcId);if(a&&(!a.best||ch.peak<a.best))a.best=ch.peak;
  Prod.logChart(s,'label.artist-chart',r.packageId,{peak:ch.peak,artist:r.artist,song:r.song,chart:ch.chart});
  if(first||(ch.peak<=10&&was>10)||(ch.peak===1&&was>1)){
   out.charted.push({song:r.song,artist:r.artist,peak:ch.peak,chart:ch.chart});
   const what=r.type==='Album'?'album':'single';
   mail(s,DISTRIBUTOR,ch.peak===1?`${m.name} has a number one`:first?`${r.artist} is on the ${ch.chart}`:`${r.artist} is top 10`,
    ch.peak===1?`“${r.song}” by ${r.artist} is number one on the ${ch.chart}. A year ago nobody outside ${r.artist}’s home town knew the name, and now every label in the building wants to know how you found them.`
    :first?`${r.artist}’s ${what} “${r.song}” entered the ${ch.chart} at number ${ch.peak}. That’s a chart entry for ${m.name}.`
    :`“${r.song}” by ${r.artist} climbed to number ${ch.peak} on the ${ch.chart}.`);
  }
 }
 out.upkeep=UPKEEP*m.artists.length;
 s.player.money+=out.paid-out.upkeep;m.spent+=out.upkeep;
 if(s.week-(m.scouted??-99)>=SCOUT.weeks)scout(s);
 if(m.releases.length>60)m.releases=m.releases.filter((r,i)=>i<60||!r.done);
 if(out.paid||out.upkeep||out.released.length||out.charted.length)result.imprint=out;
 return out;
}

// ---------- for the screens ----------
export function imprintView(s){
 const m=ensureImprint(s),founded=isFounded(s);
 const ink=(INKS.find(x=>x.id===m.ink)||INKS[0]).color;
 const artists=m.artists.map(a=>{
  const npc=npcOf(s,a.npcId),releases=m.releases.filter(r=>r.npcId===a.npcId);
  const pending=m.pending.some(x=>x.npcId===a.npcId)||Prod.ensureProducing(s).credits.some(c=>c.pkg&&c.npcId===a.npcId);
  const wait=a.lastPush!=null?Math.max(0,PUSH_GAP-(s.week-a.lastPush)):0;
  return {...a,fans:npc?.fans||0,grown:npc&&a.startFans?Math.round((npc.fans/a.startFans-1)*100):0,releases:releases.length,pending,wait,
   splitName:SPLITS[a.split]?.name||'',talentName:TALENT[a.talent]?.name||''};
 });
 const releases=m.releases.slice(0,20).map(r=>{const p=Prod.findNpcPackage(s,r.packageId),ch=Prod.chartNow(p);return {...r,position:ch.position,chart:ch.chart,live:!!p};});
 return {name:m.name||null,ink,foundedWeek:founded?m.founded:null,artists,prospects:m.prospects.map(p=>({...p,odds:Object.fromEntries(Object.keys(SPLITS).map(id=>[id,signOdds(s,p.id,id)]))})),
  releases,earned:m.earned,spent:m.spent,upkeep:UPKEEP*m.artists.length,charted:m.releases.filter(r=>r.peak).length,
  best:m.releases.reduce((b,r)=>r.peak&&(!b||r.peak<b)?r.peak:b,null),scouted:m.scouted??null,scoutedThisWeek:m.scouted===s.week,
  nextScout:founded?Math.max(0,SCOUT.weeks-(s.week-(m.scouted??s.week))):null,foundBlock:foundBlock(s),past:m.past,
  isFounded:founded};
}
