import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as L from '../classic-label.js';
import * as ST from '../classic-star.js';
import {STAR} from '../classic-data/star.js';

const game=()=>C.createClassicGame({name:'Nova',seed:11,startDate:'2026-01-05T12:00:00Z'});
const energy=s=>{s.energy.current=100;};
const single=(s,name='Hit')=>{energy(s);const t=C.createTrack(s,name);energy(s);C.releaseTrack(s,t.id);return t;};

test('showing up for a label meeting lands a term sheet instead of a cash lump',()=>{
 const s=game();ST.ensureStar(s);
 const o=STAR_OFFER(s,'label-offer',0);
 const money=s.player.money;
 const r=ST.showUp(s,o.key,o.place);
 assert.equal(r.cash,0);assert.equal(s.player.money,money+(r.stream?.tips||0));
 assert.ok(r.termSheet);assert.match(r.story,/Record Label page/);
 const v=L.labelView(s);
 assert.equal(v.offers.length,1);assert.equal(v.offers[0].type,'indie');
 assert.ok(v.offers[0].advance>=2000&&v.offers[0].advance<=3000,'early indie advances stay small');
 assert.equal(ST.offerInfo(s,STAR_OFFER(s,'label-offer',0)).cash,0);
});
function STAR_OFFER(s,id,tier){
 return ST.starInternals.offerNow(s,ST.starInternals.makeOffer(s,STAR.opportunities.find(o=>o.id===id),tier,'test'));
}

test('signing pays the advance, deal releases recoup it, and progress counts',()=>{
 const s=game();
 const o=L.termSheet(s,'label-offer',0),money=s.player.money;
 L.signOffer(s,o.id);
 assert.equal(s.player.money,money+o.advance);
 const c=s.recordLabel.contract;
 assert.equal(c.singles,2);assert.equal(c.albums,1);assert.equal(c.masters,'artist');
 const t=single(s);
 assert.equal(t.deal.label,c.label);assert.equal(c.delivered.singles,1);
 assert.ok(t.hype>=50+c.marketing);
 let recouped=0;for(let i=0;i<4;i++){const w=C.nextWeek(s);recouped+=w.recouped||0;}
 assert.ok(recouped>0,'royalties pay back the advance');
 assert.equal(c.recouped,recouped);
 assert.throws(()=>L.signOffer(s,L.termSheet(s,'label-offer',1).id),/signed/);
});

test('a major owns the masters, so its cut outlasts a buyout',()=>{
 const s=game();
 const o=L.termSheet(s,'label-offer',2);
 assert.equal(o.type,'major');assert.equal(o.masters,'label');assert.equal(o.royalty,.2);
 L.signOffer(s,o.id);
 const t=single(s);
 s.player.money=1e9;const r=L.buyOut(s);
 assert.ok(r.cost>0);assert.equal(s.recordLabel.contract,null);
 assert.equal(s.recordLabel.history[0].outcome,'bought');
 const p=C.findPackage(s,t.id),res={};
 assert.equal(L.labelShare(s,p,1000,res),200,'the label still takes its share of masters it owns');
});

test('an indie deal ends cleanly once bought out and your songs pay you in full',()=>{
 const s=game();
 L.signOffer(s,L.termSheet(s,'label-offer',0).id);
 const t=single(s);s.player.money=1e9;L.buyOut(s);
 assert.equal(L.labelShare(s,C.findPackage(s,t.id),1000,{}),1000);
});

test('going quiet gets you shelved, then dropped',()=>{
 const s=game();
 L.signOffer(s,L.termSheet(s,'label-offer',0).id);
 for(let i=0;i<27;i++){energy(s);C.nextWeek(s);}
 assert.equal(s.recordLabel.contract.shelved,true);
 for(let i=0;i<13;i++){energy(s);C.nextWeek(s);}
 assert.equal(s.recordLabel.contract,null);
 assert.equal(s.recordLabel.history[0].outcome,'dropped');
});

test('contract length Off owes nothing and leaving only repays the advance',()=>{
 const s=game();L.setContractLength(s,'off');
 const o=L.termSheet(s,'label-offer',0);
 assert.equal(o.singles+o.albums,0);assert.equal(o.weeks,0);
 L.signOffer(s,o.id);
 assert.equal(s.recordLabel.contract.endsWeek,null);
 assert.equal(L.buyoutCost(s),o.advance);
 L.setContractLength(s,'short');
 assert.equal(L.termSheet(s,'label-offer',2).albums,1);
});

test('a finished deal completes and declining always costs nothing',()=>{
 const s=game();L.setContractLength(s,'short');
 const d=L.termSheet(s,'distribution-deal',1);
 assert.equal(d.advance,0);assert.equal(d.royalty,.85);
 const money=s.player.money;L.declineOffer(s,d.id);
 assert.equal(s.player.money,money);assert.equal(s.recordLabel.history[0].outcome,'declined');
 L.signOffer(s,L.termSheet(s,'distribution-deal',1).id);
 for(let i=0;i<27;i++){energy(s);C.nextWeek(s);}
 assert.equal(s.recordLabel.contract,null);assert.equal(s.recordLabel.history[0].outcome,'completed');
});

test('a scout calls after your first release',()=>{
 const s=game();
 assert.equal(L.scoutFor(s),null);
 single(s);
 assert.equal(L.scoutFor(s).opp,'distribution-deal');
 let called=false;for(let i=0;i<40&&!called;i++){energy(s);const w=C.nextWeek(s);called=!!w.label?.call;}
 assert.ok(called);
});
