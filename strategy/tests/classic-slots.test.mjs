import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import {createClassicSlots,slotSummary,CLASSIC_SLOTS} from '../classic-slots.js';

const memory=(seed={})=>{const m=new Map(Object.entries(seed));return {m,read:async k=>m.get(k)??null,write:async(k,v)=>{m.set(k,v);},remove:async k=>{m.delete(k);}};};

test('the single save from before slots moves into slot 1',async()=>{
 const old=C.createClassicGame({name:'Nova',seed:7}),backend=memory({legacy:JSON.stringify(old)}),slots=createClassicSlots(backend);
 const list=await slots.list();
 assert.equal(list.length,CLASSIC_SLOTS);
 assert.equal(list[0].occupied,true);assert.equal(list[0].name,'Nova');assert.equal(list[0].last,true);
 assert.ok(list.slice(1).every(x=>!x.occupied));
 assert.equal(backend.m.has('legacy'),false);
 assert.equal((await slots.load(0)).player.name,'Nova');
});

test('migration never overwrites a career already in slot 1',async()=>{
 const a=C.createClassicGame({name:'Kept',seed:1}),b=C.createClassicGame({name:'Old',seed:2});
 const backend=memory({legacy:JSON.stringify(b),'slot:0':JSON.stringify(a)}),slots=createClassicSlots(backend);
 assert.equal((await slots.load(0)).player.name,'Kept');
 assert.equal(backend.m.has('legacy'),false);
});

test('slots save, list, and delete independently',async()=>{
 const slots=createClassicSlots(memory());
 const a=C.createClassicGame({name:'Ari',seed:3}),b=C.createClassicGame({name:'Bo',seed:4});
 b.playerIdentity={profile:{name:'Bo',stageName:'Bo Star'},appearance:{}};b.week=9;b.player.money=250;
 await slots.save(0,a);await slots.save(2,b);
 let list=await slots.list();
 assert.deepEqual(list.map(x=>x.occupied),[true,false,true,false,false]);
 assert.equal(list[2].name,'Bo Star');assert.equal(list[2].week,10);assert.equal(list[2].money,250);assert.equal(list[2].last,true);assert.equal(list[0].last,false);
 await slots.remove(2);
 list=await slots.list();
 assert.deepEqual(list.map(x=>x.occupied),[true,false,false,false,false]);
 assert.equal(await slots.load(2),null);
 assert.equal((await slots.load(0)).player.name,'Ari');
});

test('a slot that does not exist is refused',async()=>{
 const slots=createClassicSlots(memory());
 await assert.rejects(()=>slots.save(CLASSIC_SLOTS,{}));
 await assert.rejects(()=>slots.load(-1));
});

test('the summary reads the star grade without changing the game',()=>{
 const g=C.createClassicGame({name:'Zed',seed:5}),before=JSON.stringify(g);
 const sum=slotSummary(g,1);
 assert.equal(sum.name,'Zed');assert.equal(sum.week,1);assert.equal(typeof sum.tierName,'string');
 assert.equal(JSON.stringify(g),before);
 assert.equal(slotSummary(null,1).name,'Your career');
});

test('a save can be handed its JSON already made, and loads the same',async()=>{
 const backend=memory(),slots=createClassicSlots(backend),g=C.createClassicGame({name:'Raw',seed:5});g.week=4;
 const raw=JSON.stringify(g);await slots.save(1,g,raw);
 assert.equal(backend.m.get('slot:1'),raw);
 assert.deepEqual(await slots.load(1),JSON.parse(raw));
 const list=await slots.list();assert.equal(list[1].occupied,true);assert.equal(list[1].week,5);assert.equal(list[1].last,true);
});
