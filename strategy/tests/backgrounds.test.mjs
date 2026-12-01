import test from 'node:test';import assert from 'node:assert/strict';
import {runtime as E} from '../../src/strategy/engine-runtime.js';
const membership={expiresAt:Date.now()+86400000};
test('each background starts with a personal team plus exactly its selected circle and equal resources',()=>{
 for(const b of E.PLAYER_BACKGROUNDS.filter(b=>b.group)){const s=E.createGame(418,{background:b.id,name:'Nova',membership}),p=E.character(s,'ivan'),team=s.groups.find(g=>g.id==='playerTeam');assert.equal(team.name,'Team Nova');assert.equal(team.leader,'ivan');assert.equal(p.group,'playerTeam');assert.equal(p.location,'playerTeam');assert.equal(p.name,'Nova');assert.equal(s.characters.filter(c=>c.group==='playerTeam').length,4);assert.deepEqual(s.groups.filter(g=>g.side==='movement').map(g=>g.id).sort(),['playerTeam',b.group].sort());assert.equal(E.metrics(s).people,36);assert.equal(E.metrics(s).income,12);assert.equal(s.funds,130);assert.equal(s.alliances.movement.leader,'ivan');assert.ok(s.characters.some(c=>E.memberOf(c,b.group)&&c.side==='movement'));}
});
test('background teams survive save restore and turns without resetting alliances or names',()=>{const s=E.createGame(418,{background:'influencer',name:'Nova'});const restored=E.importGame(s);assert.equal(restored.background,'influencer');assert.equal(E.character(restored,'ivan').group,'playerTeam');assert.equal(E.character(restored,'ivan').name,'Nova');E.advance(restored,1);assert.deepEqual(restored.groups.filter(g=>g.side==='movement').map(g=>g.id).sort(),['playerTeam','spotify'].sort());assert.equal(E.metrics(restored).people,36);E.setPlayerIdentity(restored,'Stella');assert.equal(restored.groups.find(g=>g.id==='playerTeam').name,'Team Stella');assert.equal(E.character(E.importGame(restored),'ivan').name,'Stella');});
test('personal crew can coordinate tactics and unknown backgrounds fail',()=>{const s=E.createGame(418,{background:'alumni',name:'Nova'}),request={tactic:'community',coordinator:'playerCrew0',target:'playerTeam',objective:'crew'};assert.equal(E.validateAction(s,request),null);assert.ok(E.queueAction(s,request).action);assert.throws(()=>E.createGame(418,{background:'missing'}),/background/);});

test('starting from scratch has only the personal team, including after reload and a turn',()=>{const original=E.createGame(418,{background:'scratch',name:'Nova'});const s=E.importGame(original);E.advance(s,1);assert.equal(s.background,'scratch');assert.deepEqual(s.groups.filter(g=>g.side==='movement').map(g=>g.id),['playerTeam']);assert.equal(E.metrics(s).people,24);assert.equal(E.metrics(s).income,6);assert.equal(s.funds,130);assert.equal(s.characters.filter(c=>c.group==='playerTeam').length,4);assert.equal(E.character(s,'ivan').group,'playerTeam');});

test('only the personal team and a random subset of the background circle start as allies',()=>{
 for(const b of E.PLAYER_BACKGROUNDS.filter(b=>!b.custom))for(const seed of [1,2,3,418,999]){
  const s=E.createGame(seed,{background:b.id,name:'Nova',membership});
  assert.ok(s.characters.filter(c=>c.group==='playerTeam').every(c=>c.side==='movement'));
  for(const c of s.characters.filter(c=>c.group!=='playerTeam'&&!E.memberOf(c,b.group))){assert.notEqual(c.side,'movement',c.name);assert.ok(Math.max(...Object.values(c.movement))<60,c.name);}
  if(b.group){const members=s.characters.filter(c=>E.memberOf(c,b.group)),allies=members.filter(c=>c.side==='movement');assert.ok(allies.length>=1&&allies.length<members.length);}
  const restored=E.importGame(s);assert.deepEqual(restored.characters.map(c=>c.side),s.characters.map(c=>c.side));
 }
 const allies=seed=>E.createGame(seed,{background:'pop',name:'Nova',membership}).characters.filter(c=>E.memberOf(c,'students')&&c.side==='movement').map(c=>c.id).join(',');
 assert.equal(allies(418),allies(418));assert.ok(new Set(Array.from({length:20},(_,i)=>allies(i+1))).size>1);
});

test('every start is open without a membership, since Strategy Mode itself is Premium',()=>{
 for(const b of E.PLAYER_BACKGROUNDS)assert.ok(E.createGame(418,{background:b.id,name:'Nova',groups:['indie']}),b.id);
 assert.deepEqual(E.PLAYER_BACKGROUNDS.filter(b=>b.premium),[]);
});
test('premium custom start allies every chosen circle and survives reload and a turn',()=>{
 const groups=['indie','country','spotify'],s=E.createGame(418,{background:'custom',groups,name:'Nova',membership});
 assert.deepEqual(s.groups.filter(g=>g.side==='movement'&&!g.audience).map(g=>g.id).sort(),['playerTeam',...groups].sort());
 for(const id of groups)assert.ok(s.characters.some(c=>E.memberOf(c,id)&&c.side==='movement'),id);
 assert.equal(E.metrics(s).people,24+12*groups.length);assert.equal(E.metrics(s).income,6+6*groups.length);
 const restored=E.importGame(JSON.parse(JSON.stringify(s)));delete restored.membership;E.advance(restored,1);assert.deepEqual(restored.backgroundGroups,groups);assert.equal(E.metrics(restored).people,24+12*groups.length);
 assert.throws(()=>E.createGame(418,{background:'custom',groups:[],membership}),/circle/);assert.throws(()=>E.createGame(418,{background:'custom',groups:['public'],membership}),/circle/);
});
