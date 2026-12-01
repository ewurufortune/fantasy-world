import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as ST from '../classic-studio.js';
import * as E from '../classic-economy.js';
import {playCareer} from '../scripts/money-curve.mjs';

const game=(seed=7)=>C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});

test('feature fees land near real-world rates by list',()=>{
 const s=game();s.star.xp={fame:9000,celebrity:9000,starQuality:9000}; // as big as anyone, so nobody charges the "bigger than you" premium
 const fee=n=>C.collaboratorPrice(s,null,n.id,ST.HIRE_ROYALTY.feature,'Studio Recording').cost;
 const artists=s.npcs.filter(n=>n.role==='Artiste');
 const top=artists.reduce((a,b)=>b.fans>a.fans?b:a),small=artists.reduce((a,b)=>b.fans<a.fans?b:a);
 assert.ok(fee(top)>=300000&&fee(top)<=2000000,`biggest star's verse: ${fee(top)}`);
 assert.ok(fee(small)<=50000,`smallest artist's verse: ${fee(small)}`);
 for(const n of artists)assert.ok(fee(n)<=C.FEE_CAP*1.35,`${n.name}: ${fee(n)}`);
 // A feature takes a few points, not 20%.
 assert.ok(ST.HIRE_ROYALTY.feature<=5&&ST.HIRE_ROYALTY.producer<=5&&ST.HIRE_ROYALTY.writer<=5);
});

test('prices are rounded to two significant figures',()=>{
 assert.deepEqual([0,12,148,4321,87650,1234567].map(E.nice),[0,10,150,4300,88000,1200000]);
 assert.equal(E.nice(-4321),-4300);
});

test('top-tier paid work is scaled down, rests longer and pays by your overall grade',()=>{
 const tour=S.careerAction('fame.tour');
 // The exported data paid $15M for the S-tier tour, ready again every week.
 assert.equal(tour.tiers[4].pay,E.nice(15000000*E.PAY_SCALE[4]));
 assert.equal(tour.tiers[4].restHours,E.PAID_REST_WEEKS[4]*168);
 assert.equal(tour.tiers[0].pay,1000); // D-tier gigs are untouched
 const s=game();s.star.xp={fame:9000,celebrity:0,starQuality:0};
 const low=S.actionInfo(s,tour);
 s.star.xp={fame:9000,celebrity:9000,starQuality:9000};
 const high=S.actionInfo(s,tour);
 assert.equal(low.tierIndex,4);assert.equal(high.tierIndex,4);
 assert.ok(low.pay<high.pay/5,`a famous unknown is paid less than an S-lister (${low.pay} vs ${high.pay})`);
 assert.ok(low.pay>low.cost,'paid work still pays more than it costs');
 // The small jobs pay in full whatever your grade, so a new career makes rent.
 const t=game(),concert=S.actionInfo(t,S.careerAction('fame.concert'));
 assert.equal(concert.tierIndex,0);assert.equal(concert.pay,S.careerAction('fame.concert').tiers[0].pay);
});

test('offers pay at the grade you were when they were made; older offers pay as listed',()=>{
 const o=S.opportunity('acting-role'),listed=S.offerTier(o,4).cash;
 assert.equal(S.offerTerms({id:o.id,tier:4}).cash,listed);
 assert.ok(S.offerTerms({id:o.id,tier:4,standing:3}).cash<listed);
 assert.equal(S.offerTerms({id:o.id,tier:0,standing:0}).cash,S.offerTier(o,0).cash);
});

test('share-of-cash losses have a ceiling at each tier',()=>{
 assert.equal(E.capShareLoss(1e9,4),E.SHARE_LOSS_CAP[4]);
 assert.equal(E.capShareLoss(1000,4),1000);
 assert.equal(E.capShareLoss(1e9,0),E.SHARE_LOSS_CAP[0]);
});

test('money curve: an active career takes most of a year to make $1M and years to make $100M',()=>{
 const r=playCareer({seed:1,weeks:156});
 assert.ok(r.first[1e6]>=26,`$1M at week ${r.first[1e6]}`);
 assert.ok(r.first[1e6]<=104,`$1M at week ${r.first[1e6]}`);
 assert.equal(r.first[1e8],undefined,'no $100M in the first three years');
 assert.equal(r.first[1e9],undefined);
 const casual=playCareer({seed:1,weeks:52,actionsPerWeek:1,offersPerWeek:1});
 assert.ok(casual.money.at(-1)>0,'a casual first year stays out of debt');
});
