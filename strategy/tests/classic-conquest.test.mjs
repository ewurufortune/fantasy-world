import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as Q from '../classic-conquest.js';
import * as F from '../classic-family.js';

const game=(seed=7)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});s.player.money=1e7;S.ensureStar(s);return s;};
const strong=s=>{s.star.xp.fame=1e9;s.star.xp.celebrity=1e9;s.star.xp.starQuality=1e9;s.energy.current=s.energy.max=999;return s;};

test('every place on the Realms map has a ruler, a champion and an army, and no family of its own',()=>{
 const ids=['bree','hobbiton','lanternwaste','hogsmeade','hogwarts','castleblack','kaermorhen','rivendell','novigrad','cairparavel','winterfell','minastirith','kingslanding','mountdoom'];
 for(const id of ids){
  const h=Q.REALM_HOLDS[id];
  assert.ok(h,id);assert.ok(h.ruler.name&&h.champion.name&&h.army>0&&h.treasury>0,id);
  assert.equal(h.family,undefined,`${id} keeps no family`);
 }
});

test('a new player can only raid Bree, and needs to hold a place before sacking it',()=>{
 const s=game();
 assert.equal(Q.blocked(s,'bree','raid'),'');
 assert.match(Q.blocked(s,'winterfell','capture'),/You need 40,000 men/);
 assert.match(Q.blocked(s,'bree','sack'),/once you hold it/);
});

test('capture, tithe, sack: a held place pays weekly and a sacked one goes back to its ruler',()=>{
 const s=strong(game());
 let r;for(let i=0;i<40&&!Q.ensureConquest(s).held.bree;i++){s.energy.current=999;try{r=Q.capture(s,'bree');}catch{}}
 assert.ok(Q.ensureConquest(s).held.bree,'took Bree');
 assert.equal(Q.holdView(s,'bree').yours,true);
 assert.equal(Q.holdView(s,'bree').deposed.name,'Barliman Butterbur');
 const before=s.player.money;Q.conquestWeek(s,{});assert.ok(s.player.money>before,'tithe paid');
 const spared=Q.sack(s,'bree',true);assert.equal(spared.kind,'spare');assert.ok(Q.ensureConquest(s).held.bree);
 const m=s.player.money,sacked=Q.sack(s,'bree');
 assert.ok(s.player.money>m&&sacked.loot>0);
 assert.equal(Q.ensureConquest(s).held.bree,undefined);
 assert.ok(Q.treasuryOf(s,'bree')<Q.REALM_HOLDS.bree.treasury,'nothing left to take after a sack');
});

test('a raid can only hit the same place once every few weeks',()=>{
 const s=strong(game());
 Q.raid(s,'bree');
 assert.match(Q.blocked(s,'bree','raid'),/still on its guard/);
 assert.throws(()=>Q.raid(s,'bree'));
});

test('Next Week pays the tithes of every place you hold',()=>{
 const s=strong(game());Q.ensureConquest(s).held.novigrad={since:0,ruler:'Sigismund Dijkstra'};
 const r=C.nextWeek(s);
 assert.equal(r.conquest.tithes,Math.round(Q.REALM_HOLDS.novigrad.treasury*Q.TITHE));
});

test('family trees belong to people: parents, siblings, spouse, children and grandchildren, for anyone',()=>{
 const sam=F.familyOf('Samwise Gamgee');
 assert.deepEqual(sam.spouse.map(x=>x.name),['Rosie Cotton']);
 assert.ok(sam.children.some(x=>x.name==='Elanor Gamgee'));
 assert.deepEqual(sam.grandchildren.map(x=>x.name),['Elfstan Fairbairn']);
 assert.deepEqual(sam.parents.map(x=>x.name),['Hamfast Gamgee']);
 const arya=F.familyOf('Arya Stark');
 assert.ok(['Sansa Stark','Bran Stark','Robb Stark'].every(n=>arya.siblings.some(x=>x.name===n)));
 assert.equal(F.familyOf('Lucy Pevensie').siblings.length,3);
 assert.ok(F.familyOf('Ciri').raisedBy.some(x=>x.name==='Geralt of Rivia'));
 assert.equal(F.familyOf('Gandalf').size,0);
 // Every ruler of a place has a tree, with our own people where the books gave them none.
 for(const [id,h] of Object.entries(Q.REALM_HOLDS)){
  if(['castleblack','kaermorhen','kingslanding','mountdoom','novigrad'].includes(id))continue;
  assert.ok(F.familyOf(h.ruler.name).size>0,`${h.ruler.name} has a family`);
 }
 assert.ok(F.familyOf('Sansa Stark').children.every(x=>x.madeUp));
});
