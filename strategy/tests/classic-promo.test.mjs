import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as M from '../classic-market.js';
import * as P from '../classic-promo.js';
import * as St from '../classic-star.js';
import * as A from '../classic-apps.js';
import {popstarCity} from './popstar-city.mjs';

const game=(seed=7)=>{const s=popstarCity(C.createClassicGame({name:'Nova',seed,startDate:'2026-01-02T12:00:00Z'}));s.player.money=5e7;return s;};
const track=(s,name)=>{s.energy.current=100;const t=C.createTrack(s,name);t.readyWeek=0;return t;};
const fresh=s=>{s.energy.current=100;for(const k of Object.keys(s.star.cooldowns))delete s.star.cooldowns[k];};

test('the shown percent counts from the push a single gets on release day',()=>{
 const s=game(),t=track(s,'Midnight');t.craft=55;
 // A $400 Release Snippet (+15) used to read "+6%". It really adds under 2% to the release week.
 const shown=M.pushEffect(t,15);
 assert.equal(shown,'+2% release-week sales');
 assert.equal(M.launchLift(t),0,'no promo yet');
 t.hype=260;
 const lift=M.launchLift(t);
 assert.ok(lift>=13&&lift<=17,`a full rollout lifts a single's release week about 15% (${lift})`);
 // An album's physical week scales with push directly.
 assert.equal(M.launchLift({type:'Album',hype:260,isReleased:false}),M.launchBoost(260));
});

test('a scheduled single comes out by itself in its week, and can be moved or cancelled',()=>{
 const s=game(),t=track(s,'Midnight');
 assert.throws(()=>P.scheduleRelease(s,t.id,0),/1 to 6/);
 assert.throws(()=>P.scheduleRelease(s,t.id,7),/1 to 6/);
 const r=P.scheduleRelease(s,t.id,3);
 assert.equal(t.releaseOn,s.week+3);
 assert.ok(r.announced>0&&t.hype===r.announced,'three weeks ahead counts as announcing it');
 assert.match(r.text,/comes out/);
 P.scheduleRelease(s,t.id,2);
 assert.equal(t.hype,r.announced,'announcing only counts once');
 C.nextWeek(s);
 assert.equal(t.isReleased,false);
 const report=C.nextWeek(s);
 assert.equal(t.isReleased,true,'out on its week');
 assert.equal(t.releaseWeek,s.week);
 assert.equal(t.releaseOn,undefined);
 assert.deepEqual(report.scheduledReleases.map(x=>x.id),[t.id]);
 const u=track(s,'Later');P.scheduleRelease(s,u.id,1);P.unscheduleRelease(s,u.id);
 C.nextWeek(s);assert.equal(u.isReleased,false,'cancelled releases stay put');
});

test('a song still in the studio can only be scheduled once it will be ready',()=>{
 const s=game(),t=track(s,'Slow');t.readyWeek=s.week+3;
 assert.match(P.scheduleBlock(s,t,2),/at least 3 weeks/);
 assert.equal(P.scheduleBlock(s,t,3),null);
});

test('singles first: an album needs a single out or scheduled before it',()=>{
 const s=game(),a1=track(s,'One'),a2=track(s,'Two');
 const al=C.createAlbum(s,'Record',[a1.id,a2.id]);al.rollout='singles';
 assert.match(P.scheduleBlock(s,al,4),/Singles first/);
 P.scheduleRelease(s,a1.id,2);
 assert.equal(P.scheduleBlock(s,al,4),null);
 P.scheduleRelease(s,al.id,4);
 for(let i=0;i<4;i++)C.nextWeek(s);
 assert.ok(a1.isReleased&&al.isReleased&&a2.isReleased,'the single, then the album with the rest');
});

test('what you are promoting: release week first, then the soonest scheduled, and you can pin one',()=>{
 const s=game(),a=track(s,'A'),b=track(s,'B');
 assert.equal(P.promoFocus(s),null);
 P.scheduleRelease(s,b.id,4);P.scheduleRelease(s,a.id,2);
 assert.equal(P.promoFocus(s).id,a.id,'soonest first');
 P.setPromoFocus(s,b.id);assert.equal(P.promoFocus(s).id,b.id);
 assert.throws(()=>P.setPromoFocus(s,'nope'),/Schedule it first/);
 C.nextWeek(s);C.nextWeek(s);
 assert.equal(a.isReleased,true);
 s.promo.focus=null;
 assert.equal(P.promoFocus(s).id,a.id,'a release in its release week leads');
});

test('a promo action adds push before release, once at full size, and buzz after',()=>{
 const s=game(),t=track(s,'Midnight');
 P.scheduleRelease(s,t.id,2);
 const before=t.hype;
 const pre=P.promoFor(s,'backlot.talk-show');
 assert.equal(pre.kind,'push');assert.equal(pre.amount,P.PROMO_SIZE.big);
 assert.match(pre.effect,/release-week sales/);
 P.applyPromo(s,'backlot.talk-show');
 assert.equal(t.hype,before+P.PROMO_SIZE.big);
 assert.equal(P.promoFor(s,'backlot.talk-show').amount,P.PROMO_SIZE.big/2,'a repeat counts half');
 P.applyPromo(s,'backlot.talk-show');
 assert.equal(P.promoFor(s,'backlot.talk-show').spent,true,'then nothing');
 assert.equal(P.applyPromo(s,'backlot.talk-show'),null);
 assert.equal(P.promoFor(s,'club.release-party'),null,'the release party waits for the release week');
 assert.equal(P.promoFor(s,'club.dj-single'),null,'the DJ needs a single that is out');
 assert.equal(P.promoFor(s,'home.practice'),null,'craft actions do nothing for a release');
 C.nextWeek(s);C.nextWeek(s);
 assert.equal(P.phaseOf(s,t),'release');
 assert.equal(P.promoFor(s,'club.release-party').kind,'push');
 C.nextWeek(s);
 assert.equal(P.phaseOf(s,t),'post');
 const dj=P.promoFor(s,'club.dj-single');
 assert.equal(dj.kind,'buzz');assert.ok(dj.streams>0);
 const buzz=t.sales.buzz.value;P.applyPromo(s,'club.dj-single');
 assert.ok(t.sales.buzz.value>buzz,'buzz streams land on the song');
 C.nextWeek(s);C.nextWeek(s);
 assert.equal(P.phaseOf(s,t),null,'two weeks after, it is old news');
 assert.equal(P.promoFor(s,'club.dj-single'),null);
});

test('promoting a lead single gets its scheduled album talked about too; album promo gives its songs half',()=>{
 const s=game(),a1=track(s,'One'),a2=track(s,'Two');
 const al=C.createAlbum(s,'Record',[a1.id,a2.id]);
 P.scheduleRelease(s,a1.id,1);P.scheduleRelease(s,al.id,2);
 P.applyPromo(s,'backlot.podcast');
 assert.equal(a1.hype,P.PROMO_SIZE.small);
 assert.equal(al.hype,Math.floor(P.PROMO_SIZE.small*.25));
 P.setPromoFocus(s,al.id);
 const h2=a2.hype;P.applyPromo(s,'yacht.pitch');
 assert.equal(a2.hype,h2+Math.floor(P.PROMO_SIZE.medium*.5));
 assert.equal(P.promoFor(s,'club.dj-single'),null,'the DJ only plays singles');
});

test('place actions carry the promo: the tile previews it and the result says what it did',()=>{
 const s=game(),t=track(s,'Midnight');
 P.scheduleRelease(s,t.id,2);fresh(s);
 const tile=St.placeMoves(s,'home').find(m=>m.id==='home.live');
 assert.equal(tile.promo.name,'Midnight');
 const r=St.doMove(s,'home.live','home');
 assert.equal(r.promo.name,'Midnight');assert.equal(r.promo.kind,'push');
 assert.match(P.promoLine(r.promo),/Midnight/);
 assert.equal(t.hype,P.PROMO_SIZE.small);
});

test('tweets push what you are promoting, and TikTok offers it first',()=>{
 const s=game(),old=track(s,'Old');C.releaseTrack(s,old.id);for(let i=0;i<4;i++)C.nextWeek(s);
 const t=track(s,'Midnight');P.scheduleRelease(s,t.id,2);
 const r=A.postTweet(s,'Something is coming. Counting the days with you all.');
 assert.equal(r.hypeFor,'Midnight');assert.ok(t.hype>0);
 assert.equal(A.tiktokSongs(s)[0].id,t.id);
});

test('promo-only actions show only while there is something they can help',()=>{
 const s=game();fresh(s);
 const has=(pl,id)=>St.placeMoves(s,pl).some(m=>m.id===id);
 assert.equal(has('label','label.radio-run'),false,'nothing to promote yet');
 assert.throws(()=>St.doMove(s,'label.radio-run','label'),/nothing to promote/);
 const t=track(s,'Midnight');P.scheduleRelease(s,t.id,1);
 assert.equal(has('label','label.radio-run'),true);
 assert.equal(has('home','home.wipe'),false,'a feed wipe needs two weeks of mystery');
 P.scheduleRelease(s,t.id,3);
 assert.equal(has('home','home.wipe'),true);
 const r=St.doMove(s,'label.radio-run','label');
 assert.equal(r.promo.amount,P.PROMO_SIZE.big);
 const guide=St.promoGuide(s);
 assert.ok(guide.some(x=>x.id==='backlot.talk-show'&&x.placeName),'the guide lists where to go');
 assert.ok(guide.every(x=>x.promo));
});

test('city promo: the Seoul comeback stage is for the release week',()=>{
 const s=game();St.flyTo(s,'seoul');St.ensureStar(s);fresh(s);
 const t=track(s,'Midnight');P.scheduleRelease(s,t.id,1);
 const has=id=>St.placeMoves(s,'musicshow').some(m=>m.id===id);
 assert.equal(has('musicshow.comeback'),false);
 assert.equal(P.promoFor(s,'musicshow.prerecord').kind,'push','a pre-recorded stage promotes it before release');
 C.nextWeek(s);fresh(s);
 assert.equal(has('musicshow.comeback'),true);
 const r=St.doMove(s,'musicshow.comeback','musicshow');
 assert.equal(r.promo.name,'Midnight');assert.equal(r.promo.amount,P.PROMO_SIZE.big);
});
