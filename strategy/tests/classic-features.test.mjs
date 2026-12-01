import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as F from '../classic-features.js';
import * as A from '../classic-apps.js';

// A feature offer names a real roster artist that fits the place, and the song you record with them comes out under
// their name with you credited on it, so it charts and shows on Spotify like any other single.
const game=(seed=5)=>{const s=C.createClassicGame({name:'Fortune',seed,startDate:'2027-01-05T12:00:00Z'});S.ensureStar(s);return s;};
const make=(s,id,tier)=>S.starInternals.makeOffer(s,S.opportunity(id),tier,'test');

test('every feature offer names an artist from its own pool, close to its tier',()=>{
 const s=game(),grades=['D','C','B','A','S'];
 for(const [id,def] of Object.entries(F.FEATURE_OPPS))for(let t=0;t<5;t++)for(let i=0;i<6;i++){
  const o=make(s,id,t),title=S.offerName(o);
  assert.ok(o.artist,`${id} names an artist`);
  assert.ok(title.includes(o.artist.name),`${title} says ${o.artist.name}`);
  assert.ok(!title.includes('{artist}'));
  if(def.artists)assert.ok(def.artists.includes(o.artist.name),`${o.artist.name} fits ${id}`);
  const npc=s.npcs.find(n=>n.id===o.artist.npc);assert.equal(npc.role,'Artiste');
  const pool=s.npcs.filter(n=>n.role==='Artiste'&&(!def.artists||def.artists.includes(n.name))),gap=n=>Math.abs(grades.indexOf(n.grade)-t);
  assert.ok(gap(npc)<=Math.max(1,Math.min(...pool.map(gap))),`${npc.name} (${npc.grade}) is as near tier ${grades[t]} as ${id}'s artists get`);
 }
});

test('Atlanta features come from Atlanta rappers, and over many calls from more than one of them',()=>{
 const s=game(),seen=new Set();
 for(let i=0;i<60;i++)seen.add(make(s,'trap-feature',2).artist.name);
 assert.ok(seen.size>=3,`several artists, got ${[...seen]}`);
 assert.ok([...seen].every(n=>F.FEATURE_OPPS['trap-feature'].artists.includes(n)));
});

test('the call names the artist: they call themselves, or their manager says whose record it is',()=>{
 const s=game();let direct=0,manager=0;
 for(let i=0;i<80;i++){
  const o=make(s,'trap-feature',1),who=S.callerOf(o),lines=S.callLines(s,o).join(' ');
  if(who.star){direct++;assert.equal(who.name,o.artist.name);}
  else{manager++;assert.match(who.name,new RegExp(`\\(${o.artist.name}'s manager\\)`));assert.ok(lines.includes(o.artist.name),lines);}
 }
 assert.ok(direct>0&&manager>0,`both kinds of call (${direct} direct, ${manager} by the manager)`);
});

test('naming the artist never moves the main dice',()=>{
 const s=game(),o={key:99,id:'trap-feature',tier:1},before=s.rng;
 F.castFeature(s,o,S.opportunity('trap-feature'));
 assert.equal(s.rng,before);assert.ok(o.artist);
});

test('an older offer with no artist still reads as a sentence',()=>{
 assert.equal(S.offerName({key:1,id:'trap-feature',tier:1,city:'atlanta'}),"Feature on a rising Atlanta rapper's new single");
 assert.equal(S.offerName({key:1,id:'collab-offer',tier:0}),'An artist wants a feature');
});

test('showing up records a real song: out under their name with you featured, on the charts and Spotify',()=>{
 const s=game();S.flyTo(s,'atlanta');S.ensureStar(s);
 const o=make(s,'trap-feature',1);o.expires=s.week+2;s.star.offers.push(o);S.book(s,o.key);
 const r=S.showUp(s,o.key,o.place);
 assert.match(r.story,new RegExp(`${o.artist.name} is calling the song`));
 const [c]=F.featuresView(s);assert.equal(c.artist,o.artist.name);assert.equal(c.released,false);
 for(let i=0;i<3;i++)C.nextWeek(s);
 const p=s.npcPackages.released.find(x=>x.id===c.packageId);
 assert.ok(p&&p.isReleased,'the song is out');
 assert.equal(p.collaborators[0].name,o.artist.name,'the artist leads it');
 assert.ok(F.featuresPlayer(p),'you are on it');
 assert.ok(s.mail.some(m=>m.subject===`“${c.song}” is out`));
 const me=A.artistProfile(s,'player');
 assert.ok(me.topSongs.some(x=>x.id===p.id&&x.artists===`${o.artist.name}, Fortune`),'it shows on your Spotify with both names');
});
