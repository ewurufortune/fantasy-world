import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as SR from '../classic-stream.js';

// The bannermen mechanic is off in the game (classic-stream.js BANNERMEN); these tests keep its engine honest.
SR.setBannermen(true);
import * as Pel from '../classic-pelicans.js';

const game=(seed=5,date='2026-01-05T12:00:00Z')=>{const s=C.createClassicGame({name:'Nova',seed,startDate:date});S.ensureStar(s);return s;};
const open=s=>S.placesHere(s).flatMap(p=>S.placeMoves(s,p.id).map(m=>({...m,at:p.id})));

test('every action in the Realms is a deed: onlookers, bannermen, tales and tribute',()=>{
 const s=game(),before=SR.totalFollowers(s),money=s.player.money;
 const m=open(s).find(x=>!x.locked&&!x.wait&&!x.cost&&!x.needs);
 const r=S.doMove(s,m.id,m.at);
 assert.ok(r.stream,'the result carries the stream');
 assert.ok(r.stream.viewers>0&&r.stream.followers>0);
 assert.equal(SR.totalFollowers(s),before+r.stream.followers+r.stream.clips);
 assert.equal(s.player.money,money+r.pay-r.cost+r.stream.tips);
 assert.match(SR.streamLine(r.stream),/Sung across Middle-earth/);
});

test('the platform you pick is where you grow, and subs pay at Next Week',()=>{
 const s=game();SR.setPlatform(s,'youtube');
 const yt=s.stream.followers.youtube,tw=s.stream.followers.twitch;
 const m=open(s).find(x=>!x.locked&&!x.wait&&!x.cost&&!x.needs);
 const r=S.doMove(s,m.id,m.at);
 assert.equal(s.stream.followers.youtube,yt+r.stream.followers);
 assert.equal(s.stream.followers.twitch,tw+r.stream.clips);
 s.stream.followers.youtube=50000;
 const w=C.nextWeek(s);assert.equal(w.stream.subPay,Math.round(Math.round(50000*.02)*SR.PLATFORMS.youtube.subPay));
 assert.throws(()=>SR.setPlatform(s,'myspace'),/Westeros, Middle-earth or the Continent/);
});

test('Kick is a third platform: it grows from your own streams there, clips spill to YouTube, and a sub pays the most',()=>{
 const s=game();SR.ensureStream(s);
 assert.equal(s.stream.followers.kick,0);
 SR.setPlatform(s,'kick');
 const k=s.stream.followers.kick,yt=s.stream.followers.youtube,tw=s.stream.followers.twitch;
 const m=open(s).find(x=>!x.locked&&!x.wait&&!x.cost&&!x.needs);
 const r=S.doMove(s,m.id,m.at);
 assert.equal(r.stream.platformName,'The Continent');
 assert.equal(s.stream.followers.kick,k+r.stream.followers);
 assert.equal(s.stream.followers.youtube,yt+r.stream.clips);
 assert.equal(s.stream.followers.twitch,tw);
 assert.ok(SR.PLATFORMS.kick.subPay>SR.PLATFORMS.youtube.subPay&&SR.PLATFORMS.youtube.subPay>SR.PLATFORMS.twitch.subPay);
 const board=SR.rankingsView(s,'kick');
 assert.ok(board.rows.some(x=>x.name==='Geralt of Rivia')&&board.rows.some(x=>x.name==='Yennefer of Vengerberg'));
 // Old saves without a Kick channel get one at zero.
 const old=game();old.stream={platform:'twitch',followers:{twitch:500,youtube:80}};SR.ensureStream(old);
 assert.equal(old.stream.followers.kick,0);
});

test('you stream on one platform; the other makes offers at follower tiers, and signing moves most of your audience',()=>{
 const s=game();SR.ensureStream(s);s.stream.platform='twitch';s.stream.followers.twitch=30000;s.stream.milestones=SR.MILESTONES.filter(m=>m<=30000);
 const w=C.nextWeek(s),o=s.stream.switchOffer;
 assert.ok(w.stream.moments.some(m=>m.type==='switch-offer'),'the offer plays as a weekly scene');
 assert.equal(o.from,'kick');assert.equal(o.tier,1,'the highest tier you have reached, once');
 assert.deepEqual(s.stream.switchTiers,[0,1]);
 const tw=s.stream.followers.twitch,money=s.player.money;
 const r=SR.answerSwitch(s,'accept');
 assert.equal(s.stream.platform,'kick');
 assert.equal(r.moved,Math.round(tw*o.share));
 assert.equal(s.stream.followers.kick,r.moved);
 assert.equal(s.stream.followers.twitch,tw-r.moved,'the rest stay behind on Twitch');
 assert.equal(s.player.money,money+o.bonus);
 assert.ok(s.stream.contract.exclusive&&s.stream.contract.platform==='kick');
 assert.throws(()=>SR.answerSwitch(s,'accept'),/isn’t on the table/);
 // Turning one down keeps you where you are, with a loyalty bonus and a partner deal.
 const t=game();SR.ensureStream(t);t.stream.platform='twitch';t.stream.followers.twitch=3000;t.stream.milestones=SR.MILESTONES.filter(m=>m<=3000);
 C.nextWeek(t);const before=t.player.money,offer=t.stream.switchOffer;
 SR.answerSwitch(t,'decline');
 assert.equal(t.stream.platform,'twitch');assert.equal(t.player.money,before+Math.round(offer.bonus*.25));
 assert.equal(t.stream.switchOffer,null);
});

test('a stream that starts a controversy plays it as a two-choice scene straight after',()=>{
 const s=game();SR.ensureStream(s);s.stream.followers.twitch=40000;s.stream.streams=6;
 s.stream.forceMoment='contro-dexerto';
 const m=open(s).find(x=>!x.locked&&!x.wait&&!x.cost&&!x.needs);
 const r=S.doMove(s,m.id,m.at),mo=r.stream.moment;
 assert.equal(mo.kind,'controversy');
 assert.match(mo.post.who,/Daily Prophet/);
 assert.equal(mo.options.length,2);
 assert.ok(mo.options[0].fx.heat<0&&mo.options[1].fx.heat>0,'one answer cools it down, the other makes it worse');
 s.stream.heat=1;SR.chooseMoment(s,mo.key,0);assert.equal(s.stream.heat,0);
});

test('follower milestones open actions, and events open at one place for a few weeks',()=>{
 const s=game();SR.ensureStream(s);
 const sub=open(s).find(x=>x.id==='rivendell.reforge');
 assert.match(sub.locked,/Unlocks at 100K bannermen/);
 assert.throws(()=>S.doMove(s,'rivendell.reforge','rivendell'),/Unlocks at 100K/);
 assert.ok(!open(s).some(x=>x.ev==='twitchcon'),'TwitchCon actions are hidden before it opens');
 s.stream.followers.twitch=12000;
 const w=C.nextWeek(s);
 assert.ok(w.stream.events.includes('twitchcon')&&w.stream.events.includes('nightmarket'));
 assert.ok(w.stream.milestones.includes(10000));
 const pix=open(s).filter(x=>x.ev==='twitchcon');
 assert.ok(pix.length>=3&&pix.every(x=>x.at==='hogwarts'));
 assert.equal(S.happeningAt(s,'hogwarts'),'The Quidditch Final');
 assert.ok(s.mail.some(m=>/The Quidditch Final is on/.test(m.subject)));
 for(let i=0;i<3;i++)C.nextWeek(s);
 assert.ok(!open(s).some(x=>x.ev==='twitchcon'),'and it closes when its weeks are up');
});

test('the rankings put you among the city’s streamers on each platform',()=>{
 const s=game();SR.ensureStream(s);
 const v=SR.rankingsView(s,'twitch');
 assert.equal(v.rows.length,SR.RANK_SIZE>v.rows.length?v.rows.length:SR.RANK_SIZE);
 assert.ok(v.you&&v.you.rank>1);
 s.stream.followers.twitch=9e7;
 assert.equal(SR.rankingsView(s,'twitch').you.rank,1);
 assert.ok(SR.roster().some(p=>p.name==='Jon Snow'),'the franchise heroes are on the boards');
});

test('the Streamer Awards: nominations from the year’s streams, and the awards-night actions once you’re past a million',()=>{
 const s=game(9,'2026-11-01T12:00:00Z');SR.ensureStream(s);
 s.stream.followers.twitch=2e6;s.stream.years[2026]={gained:1.5e6,streams:200,best:{viewers:90000,what:'A subathon',week:0},byPlatform:{twitch:1.4e6,youtube:1e5}};
 for(let i=0;i<6;i++)C.nextWeek(s);
 assert.ok(s.pelicans.generated,'nominations are out');
 assert.ok(s.pelicans.categories.some(c=>/Champion of the Realms/.test(c.title)));
 assert.ok(s.pelicans.categories.some(c=>c.nominees.some(n=>n.isPlayer)),'you are nominated');
 assert.ok(Pel.pelicansReady(s),'the night is on');
 const awards=open(s).filter(x=>x.ev==='awards');
 assert.ok(awards.length>=3&&awards.every(x=>x.at==='events'));
});

// ---- the deeper loop: Big Stream, outcomes, risk, yearly events, rivals ----
import * as Big from '../classic-stream-big.js';
import * as Deals from '../classic-stream-deals.js';
import * as Rivals from '../classic-stream-rivals.js';

test('a Big Stream: plan it, build hype with normal streams, and it goes live at Next Week with a chart spot',()=>{
 const s=game();SR.ensureStream(s);s.player.money=1e6;s.stream.followers.twitch=30000;
 assert.match(Big.bigView(s).formats.find(f=>f.id==='festival').locked,/Opens at 1M/);
 assert.throws(()=>Big.planBigStream(s,{format:'festival'}),/opens at 1M/);
 const line=Big.planBigStream(s,{format:'subathon',sponsor:'drink'});
 assert.match(line,/sets out in 2 weeks/);
 assert.throws(()=>Big.planBigStream(s,{format:'premiere'}),/already have/);
 s.energy.current=100;
 const m=open(s).find(x=>!x.locked&&!x.wait&&!x.cost&&!x.needs);
 const r=S.doMove(s,m.id,m.at);
 assert.ok(r.stream.hype&&r.stream.hype.hype>=1,'streaming builds hype');
 assert.match(SR.streamNotes(r.stream).join(' '),/Talk of your quest, A night-long vigil on the Wall/);
 const peakBefore=s.stream.streams;
 C.nextWeek(s);assert.ok(s.stream.big,'not yet');
 const w=C.nextWeek(s);
 assert.ok(w.stream.big,'the report carries the night');
 assert.equal(w.stream.big.format,'subathon');
 assert.ok(w.stream.big.viewers>0&&w.stream.big.followers>0);
 assert.ok(!s.stream.big&&s.stream.bigHistory.length===1);
 assert.ok(s.stream.streams>peakBefore);
 const chart=Big.watchChart(s,s.week);
 assert.equal(chart.top.length,10);
 assert.ok(chart.you&&chart.you.viewers===w.stream.big.viewers,'your night is on the week’s chart');
});

test('cancelling a Big Stream hands the sponsor money back',()=>{
 const s=game();SR.ensureStream(s);s.player.money=5000;
 Big.planBigStream(s,{format:'premiere',sponsor:'chair'});
 const paid=s.stream.big.sponsorPay,money=s.player.money;
 assert.ok(paid>0);
 Big.cancelBigStream(s);
 assert.equal(s.player.money,money-paid);assert.equal(s.stream.big,null);
});

test('fights and tournaments have results, and practice helps',()=>{
 const results=new Set();
 for(let seed=1;seed<40;seed++){const s=game(seed);SR.ensureStream(s);s.stream.streams=seed;results.add(Deals.offerOutcome(s,'sl-fight',1).result);}
 assert.ok(results.has('win')&&results.has('loss'),'you can win or lose');
 const s=game();SR.ensureStream(s);
 assert.equal(Deals.practice(s,'fight'),0);
 Deals.notePractice(s,'kaermorhen.spar');Deals.notePractice(s,'kaermorhen.spar');
 assert.equal(Deals.practice(s,'fight'),1,'once a week counts');
 s.week+=1;Deals.notePractice(s,'kaermorhen.spar');
 assert.equal(Deals.practice(s,'fight'),2);
 s.week+=10;assert.equal(Deals.practice(s,'fight'),0,'practice wears off');
 const places=new Set();
 for(let seed=1;seed<60;seed++){const g=game(seed);SR.ensureStream(g);g.stream.streams=seed;places.add(Deals.offerOutcome(g,'sl-showmatch',2).result);}
 assert.ok(places.size>=3,'tournaments have placings');
});

test('a brand deal sets a job: the right streams pay the rest, and a missed one is lost',()=>{
 const s=game();SR.ensureStream(s);
 const o=Deals.offerOutcome(s,'sl-brand',1);
 const d=o.duty;assert.ok(d&&d.need===2&&SR.DUTY_PLACES[d.cat]);
 const place=SR.DUTY_PLACES[d.cat][0],money=s.player.money;
 SR.record(s,{viewers:100,gained:10,clips:2,tips:0},'x',{place,id:place});
 assert.equal(s.stream.duties[0].done,1);
 const r=SR.record(s,{viewers:100,gained:10,clips:2,tips:0},'x',{place,id:place});
 assert.equal(s.player.money,money+d.bonus);assert.match(r.notes.join(' '),/paid the rest/);
 Deals.offerOutcome(s,'sl-brand',1);
 for(let i=0;i<3;i++)C.nextWeek(s);
 assert.equal(s.stream.duties.length,0,'an unfinished job runs out');
});

test('an exclusive platform contract locks your platform and pays subs more',()=>{
 const s=game();SR.ensureStream(s);s.stream.platform='twitch';s.stream.followers.twitch=50000;
 const o=Deals.offerOutcome(s,'sl-contract',2);
 assert.ok(o.contract.exclusive);assert.match(o.text,/You’re sworn to /);
 assert.throws(()=>SR.setPlatform(s,'youtube'),/sworn to Westeros/);
 const w=C.nextWeek(s);
 assert.ok(w.stream.subPay>Math.round(Math.round(50000*.02)*2));
});

test('wild actions can go viral or get you in trouble; trouble cools, and can be addressed or waited out',()=>{
 let viral=0,trouble=0;
 for(let seed=1;seed<80;seed++){
  const s=game(seed);SR.ensureStream(s);s.energy.current=100;
  for(let i=0;i<3;i++){const r=SR.streamMove(s,{id:'x',place:'club',kit:'hype',hype:1.6,name:'x'},{tier:0});if(r.viral)viral++;if(r.trouble)trouble++;}
 }
 assert.ok(viral>0&&trouble>0,'both happen');
 const s=game();SR.ensureStream(s);s.stream.heat=2;s.energy.current=100;
 const r=Rivals.addressHeat(s);
 assert.ok(r.stream&&/worked|worse/.test(r.text));
 assert.throws(()=>Rivals.addressHeat(s),/already addressed|nothing to apologise/);
 s.stream.heat=1;const f=s.stream.followers.twitch;Rivals.goDark(s);
 assert.equal(s.stream.heat,0);assert.ok(s.stream.followers.twitch<=f);
 s.stream.heat=2;C.nextWeek(s);assert.equal(s.stream.heat,1,'it cools a notch a week');
 s.stream.banUntil=s.week;assert.ok(SR.banned(s));assert.equal(SR.liveOn(s),SR.backupOf(s));
 C.nextWeek(s);C.nextWeek(s);assert.ok(!SR.banned(s));
});

test('events come back every year in their month, bigger',()=>{
 const s=game(5,'2026-08-03T12:00:00Z');SR.ensureStream(s);s.stream.followers.twitch=2000;
 C.nextWeek(s);
 assert.equal(s.stream.events.nightmarket.edition,1);
 assert.equal(SR.eventsView(s).on.find(e=>e.id==='nightmarket').edition,1);
 for(let i=0;i<60&&(s.stream.events.nightmarket.edition||1)<2;i++)C.nextWeek(s);
 assert.equal(s.stream.events.nightmarket.edition,2,'Bilbo’s party is back the next September');
 assert.equal(new Date(s.date).getUTCMonth(),8);
 assert.ok(s.mail.some(m=>/Bilbo’s Birthday Party is back/.test(m.subject)));
});

test('rivals call you out; clap back, make up or pass them',()=>{
 const s=game();SR.ensureStream(s);s.stream.platform='twitch';s.stream.followers.twitch=20000;s.energy.current=100;
 const r=Rivals.startRival(s,'callout');
 assert.ok(r&&r.name);assert.ok(s.mail.some(m=>/called you out/.test(m.subject)));
 assert.equal(Rivals.rivalView(s).rival.status,'callout');
 Rivals.answerRival(s,'clapback');
 assert.equal(s.stream.rival.status,'beef');assert.equal(s.stream.beef,3);
 SR.record(s,{viewers:10,gained:1,clips:0,tips:0},'x');assert.equal(s.stream.beef,2,'beef streams count down');
 // Passing them ends it.
 s.stream.followers.twitch=9e7;
 const w=C.nextWeek(s);
 assert.equal(s.stream.rival,null);
 assert.ok(w.stream.news.some(n=>/You passed/.test(n)));
 // Ignoring one ends it too.
 s.stream.followers.twitch=20000;Rivals.startRival(s,'callout');Rivals.answerRival(s,'ignore');assert.equal(s.stream.rival,null);
});

test('the new opportunities are Realms opportunities that some action can bring',async()=>{
 const {VICE_OPPORTUNITIES,VICE_MOVES}=await import('../classic-data/vice-city.js');
 const {city}=await import('../classic-cities.js');
 const moves=[...VICE_MOVES,...city('vicecity').unique.flatMap(p=>p.moves)];
 for(const id of ['sl-early-access','sl-adread','sl-raid-train','sl-creator-group','sl-frontpage','sl-platform-offer','sl-speedrun','sl-rp-server','sl-documentary','sl-reality','sl-book']){
  const o=VICE_OPPORTUNITIES.find(x=>x.id===id);
  assert.ok(o&&o.tiers.length===5,`${id} exists with five sizes`);
  assert.ok(moves.some(m=>m.opportunities.some(x=>x.id===id)),`${id} comes from some action`);
 }
});
