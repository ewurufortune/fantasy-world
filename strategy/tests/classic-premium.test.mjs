import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as T from '../classic-travel.js';
import {setPremiumAccess,cityLocked,slotLocked,PREMIUM_CITIES,FREE_CITIES} from '../classic-premium.js';
import {CITIES} from '../classic-cities.js';

const game=(money=500000)=>{const s=C.createClassicGame({name:'Nova',seed:7,startDate:'2026-01-05T12:00:00Z'});s.player.money=money;return s;};

test('every city on the map is either free or Premium',()=>{
 assert.deepEqual([...FREE_CITIES,...PREMIUM_CITIES].sort(),CITIES.map(c=>c.id).sort());
});

test('without Premium Atlanta and the cities abroad are locked; Vice City, Poppywood and New York are free',()=>{
 assert.deepEqual(FREE_CITIES.filter(id=>!id.startsWith('sl_')),['vicecity','poppywood','newyork'],'plus Streamer Life\'s cities (stream-cities/), all free');
 assert.ok(PREMIUM_CITIES.includes('atlanta'));
 setPremiumAccess(false);
 for(const id of PREMIUM_CITIES)assert.ok(cityLocked(id),id);
 for(const id of FREE_CITIES)assert.ok(!cityLocked(id),id);
 const s=game();
 assert.throws(()=>T.fly(s,'london','first'),/Premium/);
 assert.equal(s.star?.city||'vicecity','vicecity','a refused flight changes nothing');
 T.fly(s,'newyork','first');
 assert.equal(s.star.city,'newyork');
});

test('Premium opens every city, and a lapsed player abroad can still fly home',()=>{
 setPremiumAccess(true);
 const s=game();T.fly(s,'tokyo','first');assert.equal(s.star.city,'tokyo');
 setPremiumAccess(false);
 assert.throws(()=>T.fly(s,'seoul','first'),/Premium/);
 T.fly(s,'poppywood','first');assert.equal(s.star.city,'poppywood');
});

test('a save already in Atlanta keeps playing there without Premium and can fly home',()=>{
 setPremiumAccess(false);
 const s=game();s.star.city='atlanta';
 T.ensureTravel(s);
 assert.equal(T.residenceOf(s).city,'atlanta','it settles where it is');
 assert.throws(()=>T.fly(s,'london','first'),/Premium/);
 T.fly(s,'newyork','first');assert.equal(s.star.city,'newyork');
 assert.throws(()=>T.fly(s,'atlanta','first'),/Premium/,'once it leaves, going back needs Premium');
 setPremiumAccess(true);
 T.fly(s,'atlanta','first');assert.equal(s.star.city,'atlanta');
 setPremiumAccess(false);
});

test('only the first Classic save slot is free for a new career',()=>{
 assert.equal(slotLocked(0,false),false);
 for(const n of [1,2,3,4])assert.equal(slotLocked(n,false),true);
 for(const n of [0,1,2,3,4])assert.equal(slotLocked(n,true),false);
});

test('Premium refills Classic energy to 150 each week instead of 100',()=>{
 const s=game();
 setPremiumAccess(false);s.energy.current=10;C.nextWeek(s);assert.equal(s.energy.current,100);assert.equal(C.classicStatus(s).maxEnergy,100);
 setPremiumAccess(true);s.energy.current=10;C.nextWeek(s);assert.equal(s.energy.current,150);assert.equal(C.classicStatus(s).maxEnergy,150);
 assert.equal(s.energy.max,100,'the save keeps its base, so a lapsed Premium goes back to 100');
 setPremiumAccess(false);
});

test('the Famous parent backstory needs Premium; the others are free',async()=>{
 const {originLocked,PREMIUM_ORIGINS}=await import('../classic-premium.js');
 const {ORIGINS}=await import('../classic-paths.js');
 assert.deepEqual(PREMIUM_ORIGINS,['famous-parent']);
 setPremiumAccess(false);
 for(const o of ORIGINS)assert.equal(originLocked(o.id),o.id==='famous-parent',o.id);
 setPremiumAccess(true);
 assert.equal(originLocked('famous-parent'),false);
 assert.equal(originLocked('famous-parent',false),true,'an explicit flag wins');
 setPremiumAccess(false);
});

test('founding your own label needs Premium; a label already founded keeps running without it',async()=>{
 const M=await import('../classic-imprint.js');
 const {imprintLocked}=await import('../classic-premium.js');
 const s=game(2e6);s.star.xp.fame=5000;
 setPremiumAccess(false);
 assert.equal(imprintLocked(s),true);
 assert.throws(()=>M.foundImprint(s,{name:'Night Shift Records'}),/Premium/);
 assert.equal(M.isFounded(s),false);
 setPremiumAccess(true);
 assert.equal(imprintLocked(s),false);
 M.foundImprint(s,{name:'Night Shift Records'});
 setPremiumAccess(false);
 assert.equal(imprintLocked(s),false,'a founded label is never locked');
 const v=M.imprintView(s);assert.equal(v.isFounded,true);
 const p=v.prospects[0];if(p)M.signArtist(s,p.id,Object.keys(M.SPLITS||{fair:1})[0]);
 C.nextWeek(s);assert.equal(M.isFounded(s),true);
});

test('God Mode: 300 energy a week, never without Premium',async()=>{
 const {setPremiumAccess,godModeAccess,energyMax}=await import('../classic-premium.js');
 setPremiumAccess(true,true);assert.equal(godModeAccess(),true);assert.equal(energyMax({energy:{max:100}}),300);
 setPremiumAccess(false,true);assert.equal(godModeAccess(),false);assert.equal(energyMax({energy:{max:100}}),100);
 setPremiumAccess(true);assert.equal(godModeAccess(),false);assert.equal(energyMax({energy:{max:100}}),150);
 setPremiumAccess(false);
});

test('Going Live: Miami and Los Angeles are free; Tokyo, Sao Paulo, Sydney, London and Lagos need Premium',()=>{
 setPremiumAccess(false);
 for(const id of ['vicecity','sl_losangeles'])assert.ok(!cityLocked(id),id);
 for(const id of ['sl_tokyo','sl_saopaulo','sl_sydney','sl_london','sl_lagos'])assert.ok(cityLocked(id),id);
 setPremiumAccess(true);
 for(const id of ['sl_tokyo','sl_saopaulo','sl_sydney','sl_london','sl_lagos'])assert.ok(!cityLocked(id),id);
 setPremiumAccess(false);
});

test('God Mode doubles the followers a stream brings',async()=>{
 const {rollStream}=await import('../classic-stream.js');
 const run=god=>{setPremiumAccess(true,god);const s=game();return rollStream(s,{tier:1});};
 const plain=run(false),boosted=run(true);
 assert.equal(boosted.viewers,plain.viewers);
 assert.ok(Math.abs(boosted.gained-2*plain.gained)<=1,`${boosted.gained} vs ${plain.gained}`);
 setPremiumAccess(false);
});
