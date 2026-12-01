import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as R from '../classic-restyle.js';
import {pathCount,featureLive} from '../classic-path-log.js';

const LOOK={bodyType:1,skinTone:3,nose:2,hairSet:2,femaleHairStyle:4,hairColor:0,eyes:1,lipColor:1,femaleShirtStyle:3,glasses:0,necklace:0,musicMode:0};
const game=()=>{const s=C.createClassicGame({name:'Nova',seed:11,startDate:'2026-01-05T12:00:00Z'});S.ensureStar(s);s.playerIdentity={profile:{name:'Nova'},appearance:{...LOOK}};return s;};

test('the glam room switches the restyle goals on',()=>{assert.equal(featureLive('restyle'),true);});

test('a new look replaces the saved one, logs look.changed and says exactly what changed',()=>{
 const s=game();s.week=6;
 const r=R.saveLook(s,{...LOOK,hairSet:1,maleHairStyle:3,hairColor:3});
 assert.deepEqual(r.changes,['cut your long hair short','bleached your hair platinum']);
 assert.equal(r.big,true);
 assert.match(r.line,/^You cut your long hair short and bleached your hair platinum\. /);
 assert.equal(s.playerIdentity.appearance.hairSet,1);assert.equal(s.playerIdentity.profile.name,'Nova');
 assert.equal(pathCount(s,'look.changed'),1);
 assert.deepEqual(R.glamStatus(s),{looks:1,last:{week:6,changes:r.changes,big:true},weeksAgo:0});
});

test('build, skin tone and nose stay yours, and an unchanged look is refused',()=>{
 const s=game();
 assert.throws(()=>R.saveLook(s,{...LOOK}),/already have/);
 assert.throws(()=>R.saveLook(s,{...LOOK,skinTone:5,nose:4,musicMode:1}),/already have/);
 const r=R.saveLook(s,{...LOOK,skinTone:5,femaleShirtStyle:8});
 assert.deepEqual(r.changes,['put together a new wardrobe']);
 assert.equal(r.big,false);assert.equal(s.playerIdentity.appearance.skinTone,3);
});

test('each kind of change gets its own words',()=>{
 const c=(after,before=LOOK)=>R.lookChanges(before,{...before,...after});
 assert.deepEqual(c({hairSet:0}),['shaved your head']);
 assert.deepEqual(c({hairSet:2},{...LOOK,hairSet:1}),['had long extensions put in']);
 assert.deepEqual(c({femaleHairStyle:9}),['had your hair restyled']);
 assert.deepEqual(c({hairColor:4}),['went blonde']);
 assert.deepEqual(c({glasses:2,necklace:5,lipColor:3}),['tried a new makeup look','started wearing glasses','swapped your jewellery']);
 assert.equal(R.listChanges(['a','b','c']),'a, b and c');
});

test('the hair colour words follow the customizer\'s colour order',()=>{
 const controls=JSON.parse(readFileSync(new URL('../../src/controls.json',import.meta.url)));
 const hair=(Array.isArray(controls)?controls:controls.controls).find(x=>x.name==='hairColor');
 assert.deepEqual(hair.options.map(o=>o.label),['Original','Black','Brown','Light platinum','Blonde']);
});
