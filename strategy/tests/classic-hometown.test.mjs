import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as D from '../classic-drama.js';
import * as St from '../classic-stories.js';
import * as PT from '../classic-paths.js';
import * as Msg from '../classic-messages.js';
import {HOME_CAST,HOME_SCENES} from '../classic-data/hometown.js';
import {HOME_FIRST,HOME_LAST,BLOCK_NICKS,ONLINE_HANDLES} from '../classic-data/hometown-names.js';
import {STRANGER_FIRST,STRANGER_LAST,SCENES} from '../classic-data/handouts.js';

const game=(origin,seed=7,money=300000)=>{const s=C.createClassicGame({name:'Nova Reyes',seed,startDate:'2026-01-05T12:00:00Z'});s.player.money=money;S.ensureStar(s);D.ensureDrama(s);St.ensureStories(s);Msg.ensureMessages(s);if(origin)PT.applyOrigin(s,origin,22);return s;};
const homeThreads=s=>Msg.threads(s).filter(t=>t.key.startsWith('home:'));

test('every backstory has its own cast and plenty of texts, with one opener each',()=>{
 assert.deepEqual(Object.keys(HOME_CAST).sort(),PT.ORIGINS.map(o=>o.id).sort());
 assert.equal(new Set(HOME_SCENES.map(x=>x.id)).size,HOME_SCENES.length,'ids are unique');
 for(const o of PT.ORIGINS){
  const mine=HOME_SCENES.filter(x=>x.origin===o.id),roles=HOME_CAST[o.id].map(r=>r.role);
  assert.ok(mine.length>=5,`${o.id} has ${mine.length} texts`);
  assert.equal(mine.filter(x=>x.on.includes('start')).length,1,`${o.id} opener`);
  for(const r of roles)assert.ok(mine.some(x=>x.role===r),`${o.id}/${r} says something`);
  for(const x of mine){
   assert.ok(roles.includes(x.role),x.id);
   assert.ok(!!x.texts!==!!x.ask,`${x.id} is a text or an ask`);
   if(x.ask){assert.ok(x.no.say||x.no.label,x.id);if(!x.size)assert.ok(x.yes.label,`${x.id} favour yes label`);}
  }
 }
 assert.doesNotMatch(JSON.stringify(HOME_SCENES.map(x=>String(x.texts)+String(x.ask)+String(x.yes?.reply)+String(x.no?.reply))),/\bf+u+c+k|shit/i);
});

test('the name pools are big, have no repeats and never overlap the handout strangers',()=>{
 for(const list of [...HOME_FIRST,HOME_LAST,BLOCK_NICKS,ONLINE_HANDLES])assert.equal(new Set(list).size,list.length,`repeat in ${list[0]}…`);
 assert.ok(HOME_FIRST[0].length>=150&&HOME_FIRST[1].length>=150&&HOME_LAST.length>=120);
 const strangers=new Set([...STRANGER_FIRST.flat(),...STRANGER_LAST]);
 for(const n of [...HOME_FIRST.flat(),...HOME_LAST])assert.ok(!strangers.has(n),n);
});

test('the first week brings the opener, and the cast never shares a name',()=>{
 for(const o of PT.ORIGINS){
  const s=game(o.id);C.nextWeek(s);
  const th=homeThreads(s);
  assert.equal(th.length,1,`${o.id} opener arrived`);
  assert.ok(th[0].msgs.length>=1&&th[0].msgs.every(m=>m.from==='them'));
  for(const r of HOME_CAST[o.id])Msg.homeContact(s,r.role);
  const names=Object.values(s.messages.home.cast).map(c=>c.name);
  assert.equal(new Set(names).size,names.length,`${o.id}: ${names}`);
  assert.equal(new Set(s.messages.home.names).size,s.messages.home.names.length,'no first/last/nick reused');
 }
});

test('different saves draw different people',()=>{
 const seen=new Set();
 for(let seed=1;seed<=12;seed++){const s=game('the-block',seed);seen.add(Msg.homeContact(s,'homie').name+'|'+Msg.homeContact(s,'store').name);}
 assert.ok(seen.size>=10,`${seen.size} distinct casts`);
});

test('the famous parent texts as Mom or Dad with their real name, and the absent-parent stranger never writes',()=>{
 const s=game('famous-parent');const c=Msg.homeContact(s,'parent'),p=s.paths.parent;
 assert.equal(c.name,/father/.test(p.role)?'Father':'Mother');
 assert.match(c.tag,new RegExp(p.name));
 const absent=SCENES.find(x=>x.id==='parent');
 assert.equal(absent.need(s),false);assert.equal(absent.need(game('small-town')),true);
});

test('texts keep coming over a long career',()=>{
 const s=game('small-town');
 for(let i=0;i<60;i++)C.nextWeek(s);
 const th=homeThreads(s),msgs=th.flatMap(t=>t.msgs.filter(m=>m.from==='them'));
 assert.ok(th.length>=3,`${th.length} people from home wrote`);
 assert.ok(msgs.length>=10,`${msgs.length} texts from home`);
 // Texts from another backstory are refused.
 const s2=game('the-block');C.nextWeek(s2);
 assert.equal(Msg.sendHome(s2,'st-eat'),null);
});

test('a save without a backstory gets no texts from home',()=>{
 const s=game(null);for(let i=0;i<10;i++)C.nextWeek(s);
 assert.equal(homeThreads(s).length,0);
});
