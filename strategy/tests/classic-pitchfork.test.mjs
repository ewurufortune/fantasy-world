import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as PF from '../classic-pitchfork.js';

const game=()=>C.createClassicGame({name:'Nova',seed:33,startDate:'2026-01-05T12:00:00Z'});

test('Pitchfork scores sit on its own harsh scale: mostly 6 to 8, 8+ uncommon, 9+ rare',()=>{
 const scores=[];for(let i=0;i<4000;i++)scores.push(PF.score({id:`a${i}`,criticScore:40+(i*37)%60}));
 const share=f=>scores.filter(f).length/scores.length;
 assert.ok(scores.every(v=>v>=1&&v<=10&&Math.round(v*10)===v*10));
 assert.ok(share(v=>v>=6&&v<8)>.5);
 assert.ok(share(v=>v>=9)<.08);
 assert.ok(share(v=>v===10)<.002);
 // Stable for the same release.
 assert.equal(PF.score({id:'x',criticScore:80}),PF.score({id:'x',criticScore:80}));
});

test('the front page reviews albums, and your album gets a review on your own page',()=>{
 const s=game();for(let i=0;i<20;i++)C.nextWeek(s);
 const h=PF.home(s);
 assert.ok(h.lead&&h.latest.length>0);
 assert.ok([h.lead,...h.latest].every(r=>r.dek&&r.body.length===3&&r.author&&r.label));
 assert.ok(h.bnm.every(r=>r.bnm&&r.score>=8.1));
 const album={...s.npcPackages.released.find(p=>p.type==='Album'),id:'pmine',isPlayerPackage:true,collaborators:[],criticScore:78,weeksOut:0};
 s.packages.released.push(album);
 const mine=PF.list(s,'artist:player');
 assert.equal(mine.rows.length,1);assert.equal(mine.rows[0].artist,'Nova');assert.equal(mine.isPlayer,true);
 assert.equal(PF.home(s).you.length,1);
 assert.deepEqual(PF.reviewOf(s,'pmine'),PF.reviewOf(s,'pmine'));
 assert.ok(PF.list(s,'year').rows.length<=20);
});
