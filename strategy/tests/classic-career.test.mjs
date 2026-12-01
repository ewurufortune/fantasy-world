import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../classic-market.js';
import * as C from '../classic.js';
import {popstarCity} from './popstar-city.mjs';
import * as K from '../classic-career.js';

const game=(startDate='2026-01-05T12:00:00Z')=>C.createClassicGame({name:'Nova',seed:11,startDate});

test('without record labels you keep your full share of every song',()=>{
 const s=game(),t=C.createTrack(s,'Mine');
 assert.equal(t.playerPercentage,100);
 assert.ok(!t.collaborators.some(c=>c.role==='Label Exec'));
 assert.equal(s.player.label,undefined);assert.equal(s.labels,undefined);
 assert.equal(K.recordLabels,undefined,'label signing is gone');
 C.releaseTrack(s,t.id);
 const week=C.nextWeek(s);
 assert.equal(week.recouped,undefined,'no label keeps any income');
});

test('an older save with a label contract is freed and gets the label cut back',()=>{
 const s=game(),t=C.createTrack(s,'Signed');
 t.playerPercentage=87;t.royalties={};
 s.player.label={labelName:'Old Label',advanceGiven:5000,advanceRecouped:0};s.labels={offers:{},cooldowns:{}};
 K.ensureCareer(s);
 assert.equal(s.player.label,undefined);assert.equal(s.labels,undefined);
 assert.equal(t.playerPercentage,100);
});

test('full albums release without any label schedule',()=>{
 const s=game();
 const make=()=>{const ids=[];for(let i=0;i<8;i++){s.energy.current=100;ids.push(C.createTrack(s,`T${i}`).id);}s.energy.current=100;return C.createAlbum(s,'LP',ids);};
 C.releaseAlbum(s,make().id);
 assert.doesNotThrow(()=>C.releaseAlbum(s,make().id));
});

test('festivals no longer send invitations; they come as opportunities',()=>{
 const s=game('2026-01-05T12:00:00Z'),t=C.createTrack(s,'Hit');C.releaseTrack(s,t.id);
 M.setAudience(s,3e6);s.contracts=[];
 C.nextWeek(s);C.nextWeek(s);
 assert.ok(!(s.festival.invitations||[]).length);
 assert.ok(!s.mail.some(m=>/Festival Invitation/.test(m.subject)));
});

test('deluxe editions add unreleased tracks to a released album',()=>{
 const s=game(),a=C.createTrack(s,'A'),b=C.createTrack(s,'B'),album=C.createAlbum(s,'Debut',[a.id,b.id]);
 C.releaseAlbum(s,album.id);s.energy.current=100;
 const extra=C.createTrack(s,'Bonus');
 assert.deepEqual(K.deluxeTypes(s,album.id),['Deluxe']);
 const d=K.releaseDeluxe(s,album.id,{trackIds:[extra.id],suffix:'(Deluxe)'});
 assert.equal(d.name,'Debut (Deluxe)');
 assert.equal(d.childPackageIds.length,3);
 assert.ok(extra.isReleased);
 assert.equal(extra.name,'Bonus (Deluxe)');
});

test('achievements list records, the awards board and certifications',()=>{
 const s=game(),t=C.createTrack(s,'Big');C.releaseTrack(s,t.id);t.totalSales=500000000;t.sales.totals.streams.total=1.8e8;C.nextWeek(s);
 const recs=K.worldRecords(s);
 assert.equal(recs.length,12);
 assert.equal(recs[0].title,'Most #1 Hits');
 const cert=K.certifications(s).find(c=>c.id===t.id);
 assert.equal(cert.level,'Platinum');
 assert.equal(K.awardsBoard(s)[0].isPlayer,true);
});

test('the Grammy board ranks real leaders, links roster stars and slots you in place',()=>{
 const s=game(),b=K.grammyLeaderboard(s);
 assert.equal(b.rows[0].name,'Beyoncé');assert.equal(b.rows[0].rank,1);
 assert.ok(!b.rows.some(r=>r.isPlayer),'no Grammys, not on the board');
 const ties=b.rows.filter(r=>r.wins===27);assert.ok(ties.length>1&&ties.every(r=>r.rank===ties[0].rank));
 const npcCount=s.npcs.length;
 const bey=b.rows.find(r=>r.name==='Beyoncé'),npc=s.npcs.find(n=>n.name==='Beyoncé');
 if(npc){assert.equal(bey.npcId,String(npc.id));npc.grammys=2;assert.equal(K.grammyLeaderboard(s).rows[0].wins,37);}
 assert.ok(b.rows.some(r=>r.name==='Georg Solti'&&r.npcId===null),'non-roster names are listed without an NPC');
 assert.equal(s.npcs.length,npcCount);
 s.player.awards.push(...Array.from({length:16},(_,i)=>`${2030+i} Grammy Award - Best Pop Song: Hit ${i}`),'Top Pop Artist - BRIT Awards 2031');
 const me=K.grammyLeaderboard(s).rows.find(r=>r.isPlayer);
 assert.equal(me.wins,16);
 assert.equal(me.rank,K.grammyLeaderboard(s).rows.find(r=>r.name==='Adele').rank);
});

test('Grammy nominations come in January and the ceremony hands out awards',()=>{
 const s=popstarCity(game('2026-12-28T12:00:00Z'));// the Grammys are Popstar's: Vice City has the Pelicans
 C.nextWeek(s);C.nextWeek(s);
 assert.ok(s.grammy.generated);
 assert.ok(s.grammy.categories.length>0);
 for(let i=0;i<5&&!K.grammyCeremonyReady(s);i++)C.nextWeek(s);
 assert.ok(K.grammyCeremonyReady(s));
 const awards=s.npcs.reduce((t,n)=>t+(n.awards||0),0);
 K.finishGrammys(s);
 assert.ok(s.grammy.viewed);
 assert.ok(s.npcs.reduce((t,n)=>t+(n.awards||0),0)>awards);
});
