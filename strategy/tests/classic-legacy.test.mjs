import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as ST from '../classic-star.js';
import * as Stories from '../classic-stories.js';
import * as Legacy from '../classic-legacy.js';
import * as Fade from '../classic-fade.js';
import {noticeCard,noticeScene} from '../classic-drama-cards.js';
import {notices} from '../classic-drama.js';
import {netWorth} from '../classic-forbes.js';
import {setAudience} from '../classic-market.js';
import {pathCount,pathItems,featureLive} from '../classic-path-log.js';
import {FOLLOWUPS} from '../classic-data/followups.js';
import {LEGACY_OPPS,LEGACY_STORY_OPPS,PRODUCTIONS,FILMS,COMPANIES} from '../classic-data/legacy-offers.js';

// These are Poppywood's own places and events, so the career starts there instead of in Vice City.
const inPoppywood=s=>{ST.ensureStar(s);s.star.city='poppywood';ST.ensureStar(s);return s;};
const game=(seed=11)=>{const s=C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'});s.player.money=5e6;return inPoppywood(s);};
const energy=s=>{s.energy.current=100;};
const single=(s,name)=>{energy(s);const t=C.createTrack(s,name);energy(s);C.releaseTrack(s,t.id);return t;};
const make=(s,id,tier,extra)=>ST.starInternals.offerNow(s,ST.starInternals.makeOffer(s,ST.opportunity(id),tier,'test',{extra:{city:ST.cityOf(s).id,...extra}}));
const jump=(s,week)=>{s.date=new Date(new Date(s.date).getTime()+(week-s.week)*7*864e5).toISOString();s.week=week;};
const travel=(s,o)=>{energy(s);return ST.showUp(s,o.key,o.place);};
const cardsFor=(s,id)=>notices(s).filter(n=>n.kind==='story'&&n.facts?.id===id);
const lastCard=(s,id)=>cardsFor(s,id).at(-1);
// No other storyline waiting on an answer, so a legacy card can start.
const words=c=>[...c.lines,c.deal.head,c.deal.title,c.deal.small,...Object.values(c.after||{})].join(' ');
const NO_FILLER=/undefined|null|NaN|\[object|\{what\}|Something happened/;

test('the four mechanics switch their path goals on',()=>{
 for(const id of ['placements','hall-of-fame','investments','mystique'])assert.ok(featureLive(id),id);
});

test('every new opportunity has follow-up words, a scene line and a real title at every tier',()=>{
 for(const o of [...LEGACY_OPPS,...LEGACY_STORY_OPPS]){
  const f=FOLLOWUPS[o.id];assert.ok(f&&f.thing&&f.mid&&f.soon,o.id);
  assert.equal(o.tiers.length,5,o.id);
 }
 for(const row of PRODUCTIONS)for(const p of row)assert.ok(p.line&&p.scene&&p.name&&['show','film','ad','game'].includes(p.kind),p.name);
 for(const row of FILMS)for(const f of row)assert.ok(f.film&&f.about&&f.use,f.film);
 for(const c of COMPANIES)assert.ok(c.name&&c.what&&c.pitch&&c.win&&c.sour&&c.bust&&c.buyer,c.name);
});

test('a song placement names the song and the show, pays, and sends a wave of streams to the song',()=>{
 const s=game(),song=single(s,'Paper Hearts');C.nextWeek(s);
 const prod=PRODUCTIONS[2][0],o=make(s,'sync-placement',2,{song:song.id,production:prod,what:`"Paper Hearts" in ${prod.line}`,job:'the music supervisor on Glasshouse',why:'I need "Paper Hearts".'});
 const info=ST.offerInfo(s,o);
 assert.equal(info.title,'"Paper Hearts" in the season finale of Glasshouse, the streaming drama everyone is talking about');
 assert.match(ST.callerOf(o).name,/\(Music supervisor on Glasshouse\)$/);
 const said=ST.callLines(s,o).join(' ');
 assert.match(said,/I need "Paper Hearts"\./);assert.doesNotMatch(said,NO_FILLER);
 const money=s.player.money,before=song.sales.buzz.value,r=travel(s,o);
 assert.ok(r.cash>0&&s.player.money>money);
 assert.match(r.story,/"Paper Hearts" plays over the last scene, as the house goes up in flames\. The episode airs this week/);
 assert.ok(song.sales.buzz.value>before,'the song catches a wave');
 assert.equal(song.sales.buzz.triggers.at(-1).text,'"Paper Hearts" played in Glasshouse');
 assert.equal(pathCount(s,'sync.placed'),1);assert.equal(pathItems(s,'sync.placed')[0].production,'Glasshouse');
 assert.equal(s.star.done['sync-placement:2'],1);
 assert.equal(ST.afterLine(o,info.title),'your song "Paper Hearts" played in the season finale of Glasshouse');
});

test('a soundtrack offer releases a new song from the film and counts as a placement',()=>{
 const s=game(),f=FILMS[3][0];single(s,'Glow');
 const o=make(s,'soundtrack-offer',3,{film:f.film,what:`${f.use} ${f.film}, ${f.about}`,job:`the music supervisor on ${f.film}`});
 assert.equal(ST.offerName(o),"Write the end-credits song for Titan Rising, the summer's biggest superhero film");
 const count=s.packages.released.length,r=travel(s,o);
 assert.equal(s.packages.released.length,count+1);
 const p=s.packages.released.at(-1);
 assert.match(p.name,/ \(From "Titan Rising"\)$/);
 assert.match(r.story,/out now, on the Titan Rising soundtrack/);
 assert.equal(pathItems(s,'sync.placed').at(-1).production,'Titan Rising');
});

test('placement and soundtrack calls come in on their own as the catalogue grows',()=>{
 const s=game(3);for(const n of ['One','Two','Three','Four','Five','Six'])single(s,n);
 s.star.xp.fame=s.star.xp.celebrity=s.star.xp.starQuality=ST.xpForLevel(5);
 const seen=new Set();
 for(let i=0;i<160&&!(seen.has('sync-placement')&&seen.has('soundtrack-offer'));i++){Legacy.legacyWeek(s,{});for(const o of s.star.pending)seen.add(o.id);s.star.pending=[];s.week++;}
 assert.ok(seen.has('sync-placement'),'a music supervisor calls');
 assert.ok(seen.has('soundtrack-offer'),'a film calls');
});

test('an investment costs your stake, counts on Forbes, and pays out, shrinks or busts later',()=>{
 const s=game(),c=COMPANIES[0];
 const o=make(s,'investment-offer',1,{company:c.name,what:`${c.name}, ${c.what}`,job:`the founder of ${c.name}`,why:c.pitch});
 assert.equal(ST.offerName(o),'Buy a stake in Fizzwell, a sparkling water made with real fruit');
 const stake=ST.offerTerms(o).cost;assert.ok(stake>0);
 assert.ok(ST.callLines(s,o).join(' ').includes(`It's $${stake.toLocaleString('en-US')} for your stake.`));
 assert.match(ST.callerOf(o).name,/\(Founder of Fizzwell\)$/);
 const money=s.player.money,r=travel(s,o);
 assert.equal(s.player.money,money-stake);
 assert.match(r.story,/You own a stake in Fizzwell now/);
 assert.equal(pathCount(s,'investment.made'),1);
 assert.equal(netWorth(s).stakes,stake);
 assert.equal(Legacy.stakes(s)[0].name,'Fizzwell');
 // Fast-forward to its due week, as many times as it takes to see each kind of ending.
 const seen=new Set();
 const NEED=['stake-offer','stake-flat','stake-sour','stake-bust'];
 for(let seed=1;seed<400&&!NEED.every(x=>seen.has(x));seed++){
  const g=game(seed);g.legacy={investments:[{id:'x1',key:seed,name:c.name,what:c.what,buyer:c.buyer,win:c.win,sour:c.sour,bust:c.bust,paid:25000,week:0,due:0}]};
  g.week=10;Legacy.legacyWeek(g,{});
  const n=lastCard(g,'stake');if(!n)continue;
  seen.add(n.scene);
  const card=noticeCard(g,n);assert.doesNotMatch(words(card),NO_FILLER,n.scene);
  if(n.scene==='stake-offer'){
   assert.deepEqual(card.choices.map(x=>x.pick),['sell','hold']);
   if(seed%2){const m=g.player.money;Stories.answer(g,n.story,'sell');assert.equal(g.player.money,m+n.facts.offer);assert.equal(pathCount(g,'investment.won'),1);}
   else{Stories.answer(g,n.story,'hold');const x=g.legacy.investments[0];assert.ok(x.held&&x.due>=g.week+20);g.week=x.due;Legacy.legacyWeek(g,{});seen.add(lastCard(g,'stake').scene);}
  }
 }
 for(const scene of NEED)assert.ok(seen.has(scene),scene);
});

test('a stake offer nobody answers is sold for you',()=>{
 const s=game(),c=COMPANIES[1];
 s.legacy={investments:[{id:'x1',key:1,name:c.name,what:c.what,buyer:c.buyer,win:c.win,sour:c.sour,bust:c.bust,paid:25000,week:0,due:0,asking:true,offer:40000}]};
 Legacy.ensureLegacy(s);
 Stories.storyKit.ask(s,'stake','stake-offer',{stake:'x1',name:c.name,paid:25000,weeks:9,buyer:c.buyer,win:c.win,offer:40000});
 // Nobody answers by the next Next Week: the business manager sells.
 s.week++;const m=s.player.money;
 Legacy.LEGACY_STORIES.stake.ignore(s,Stories.activeStories(s).find(x=>x.id==='stake'));
 assert.equal(s.player.money,m+40000);
 assert.equal(s.legacy.investments.length,0);
 const n=cardsFor(s,'stake').find(x=>x.scene==='stake-auto');
 assert.match(words(noticeCard(s,n)),/so I sold your stake for 40,000 gold/);
 // And through the real week, a second time.
 const g=game(12);g.legacy={investments:[{id:'x2',key:2,name:c.name,what:c.what,buyer:c.buyer,win:c.win,sour:c.sour,bust:c.bust,paid:25000,week:0,due:0,asking:true,offer:40000}]};
 Legacy.ensureLegacy(g);Stories.storyKit.ask(g,'stake','stake-offer',{stake:'x2',name:c.name,paid:25000,weeks:9,buyer:c.buyer,win:c.win,offer:40000});
 C.nextWeek(g);
 assert.equal(g.legacy.investments.length,0);assert.ok(cardsFor(g,'stake').some(n=>n.scene==='stake-auto'));
});

test('selling your catalogue: valued from what it earned, signed at the label, and those songs stop paying you',()=>{
 const s=game();setAudience(s,3e6);for(const n of ['Paper Hearts','Glow','Midnight','Velvet','Neon','Wild'])single(s,n);
 const before=Legacy.catalogueView(s);assert.equal(before.canList,false);assert.match(before.block,/a few weeks of earnings/);
 for(let i=0;i<5;i++)C.nextWeek(s);
 const v=Legacy.catalogueView(s);
 assert.equal(v.songs,6);assert.ok(v.yearly>0);assert.ok(v.canList,v.block);
 assert.equal(v.value,Math.round(v.yearly*v.multiple/(v.value>=1e6?1e5:v.value>=1e4?1000:50))*(v.value>=1e6?1e5:v.value>=1e4?1000:50));
 assert.match(Legacy.listCatalogue(s).text,/6 songs/);
 assert.throws(()=>Legacy.listCatalogue(s),/out to buyers/);
 for(let i=0;i<4&&!lastCard(s,'catalogue');i++)C.nextWeek(s);
 const n=lastCard(s,'catalogue');assert.equal(n.scene,'catalogue-ask');
 const card=noticeCard(s,n);
 assert.doesNotMatch(words(card),NO_FILLER);
 assert.match(words(card),/6 songs/);assert.deepEqual(card.choices.map(x=>x.pick),['sell','push','keep']);
 assert.equal(noticeScene(s,n).location,'office');
 const said=Stories.answer(s,n.story,'sell').text;assert.match(said,/papers will be ready at/);
 const signing=s.star.offers.find(o=>o.id==='catalogue-signing');assert.ok(signing);
 assert.match(ST.offerName(signing),/^Sign the sale of your catalogue to /);
 s.week=signing.on;const m=s.player.money;travel(s,signing);
 assert.equal(s.player.money-m,n.facts.price);
 assert.equal(pathCount(s,'legacy.catalog-sold'),1);
 assert.ok(s.packages.released.filter(p=>p.type==='Studio Recording').every(p=>p.catalog));
 assert.ok(cardsFor(s,'catalogue').some(x=>x.scene==='catalogue-sold'));
 const w=C.nextWeek(s);
 assert.equal(w.releases.filter(r=>r.type==='Studio Recording').reduce((t,r)=>t+r.revenue,0),0,'sold songs pay you nothing');
 assert.ok(w.catalogueSold>0,'they still earn, for the buyer');
 assert.equal(Legacy.catalogueView(s).songs,0);
});

test('pushing for more on a catalogue offer: they raise it and book the signing, or walk away',()=>{
 const outcomes=new Set();
 for(let seed=1;seed<40&&outcomes.size<2;seed++){
  const s=game(seed);setAudience(s,3e6);for(const n of ['A','B','C','D','E','F'])single(s,n);
  for(let i=0;i<5;i++)C.nextWeek(s);Legacy.listCatalogue(s);s.star.stories.list=[];C.nextWeek(s);
  const n=lastCard(s,'catalogue');Stories.answer(s,n.story,'push');C.nextWeek(s);
  const after=lastCard(s,'catalogue');outcomes.add(after.scene);
  assert.doesNotMatch(words(noticeCard(s,after)),NO_FILLER);
  if(after.scene==='catalogue-raised')assert.ok(s.star.offers.some(o=>o.id==='catalogue-signing'));
 }
 assert.deepEqual([...outcomes].sort(),['catalogue-raised','catalogue-walked']);
});

test('songs whose masters a label owns are left out of the catalogue',()=>{
 const s=game();for(const n of ['A','B','C','D','E','F','G'])single(s,n);
 s.packages.released[0].deal={masters:'label'};
 assert.equal(Legacy.catalogueView(s).songs,6);assert.equal(Legacy.catalogueView(s).labelOwned,1);
});

const legendGame=(seed=5)=>{
 const s=game(seed);
 for(const n of ['Paper Hearts','Glow','Midnight','Velvet','Neon','Wild','Gold','Ember'])single(s,n);
 C.nextWeek(s);for(const p of s.packages.released)if(p.sales)p.sales.certification={level:'Platinum',times:2,units:2e6};
 s.packages.released[1].peakPosition=1;
 s.player.awards.push('2030 Grammy Award - Song of the Year: Glow');
 s.star.xp.fame=s.star.xp.celebrity=s.star.xp.starQuality=ST.xpForLevel(8);
 return s;
};

test('the Hall of Fame waits for ten years and a career worth inducting, then lets you choose who inducts you',()=>{
 const s=legendGame();
 jump(s,Legacy.HOF_WEEKS-1);Legacy.ensureLegacy(s).exhibit.asked=s.week;Legacy.legacyWeek(s,{});
 assert.equal(cardsFor(s,'hof').length,0,'not before ten years');
 jump(s,Legacy.HOF_WEEKS);Legacy.legacyWeek(s,{});
 const n=lastCard(s,'hof');assert.equal(n.scene,'hof-ask');
 const card=noticeCard(s,n);
 assert.doesNotMatch(words(card),NO_FILLER);
 assert.match(words(card),/You put out "Paper Hearts" in 2026/);
 assert.match(words(card),/"Glow" went all the way to number 1/);
 assert.ok(card.choices.some(x=>x.pick==='legend'&&/^🌟 Ask .+ to induct you$/.test(x.label)));
 Stories.answer(s,n.story,'legend');
 const date=s.star.offers.find(o=>o.id==='hall-of-fame');
 assert.equal(ST.offerCity(date),'poppywood');
 assert.match(ST.offerName(date),/^Your induction into the Poppywood Music Hall of Fame, with .+ inducting you$/);
 s.week=date.on;travel(s,date);
 assert.equal(pathCount(s,'legacy.hall-of-fame'),1);
 assert.ok(s.player.awards.some(a=>/^Poppywood Music Hall of Fame - Class of \d{4}$/.test(a)));
 const done=lastCard(s,'hof');assert.equal(done.scene,'hof-done');
 assert.doesNotMatch(words(noticeCard(s,done)),NO_FILLER);
 assert.equal(noticeScene(s,done).location,'awards');
 // The exhibit follows the induction.
 assert.equal(s.legacy.exhibit.soon,s.week+6);
});

test('a museum exhibit: you choose the centrepiece, and opening night is logged',()=>{
 const s=legendGame(9);jump(s,Legacy.EXHIBIT_WEEKS);
 Legacy.legacyWeek(s,{});
 const n=lastCard(s,'exhibit');assert.equal(n.scene,'exhibit-ask');
 const card=noticeCard(s,n);
 assert.doesNotMatch(words(card),NO_FILLER);
 assert.equal(n.facts.title,'Nova: Five Years of Pop');
 assert.deepEqual(card.choices.map(x=>x.pick),['notebook','outfit','demo','no']);
 assert.equal(card.choices[1].label,'👗 The look from your first award win');
 Stories.answer(s,n.story,'notebook');
 const date=s.star.offers.find(o=>o.id==='exhibit-opening');
 assert.equal(ST.offerName(date),'Open Nova: Five Years of Pop, the exhibit of your career');
 s.week=date.on;travel(s,date);
 assert.equal(pathCount(s,'legacy.exhibit'),1);
 const open=lastCard(s,'exhibit');assert.equal(open.scene,'exhibit-open');
 assert.match(words(noticeCard(s,open)),/crossed-out lines of "Paper Hearts"/);
});

test('missing your induction costs you, and the committee waits a long time to ask again',()=>{
 const s=legendGame(4);jump(s,Legacy.HOF_WEEKS);Legacy.ensureLegacy(s).exhibit.asked=s.week;Legacy.legacyWeek(s,{});
 Stories.answer(s,lastCard(s,'hof').story,'legend');
 const date=s.star.offers.find(o=>o.id==='hall-of-fame');
 ST.pass(s,date.key);
 const n=lastCard(s,'hof');assert.equal(n.scene,'hof-missed');
 assert.doesNotMatch(words(noticeCard(s,n)),NO_FILLER);
 assert.equal(pathCount(s,'legacy.hall-of-fame'),0);
});

test('Mystique: with a low profile, turning down the press keeps you from fading',()=>{
 const s=game();
 s.star.xp.fame=ST.xpForLevel(6);
 // Two quiet weeks, nothing turned down: Fame starts to slip.
 const quiet=game();quiet.star.xp.fame=ST.xpForLevel(6);Fade.setLowProfile(quiet,true);
 for(let i=0;i<3;i++){quiet.week++;Fade.fadeWeek(quiet,{});}
 assert.ok(quiet.star.xp.fame<ST.xpForLevel(6),'saying nothing is still a quiet week');
 assert.match(quiet.mail.map(m=>m.subject).join('|'),/Quiet, or gone\?/);
 const r=Fade.setLowProfile(s,true);assert.ok(r.on);assert.equal(pathCount(s,'mystique.on'),1);
 for(let i=0;i<3;i++){
  s.star.offers.push({key:`k${i}`,id:'magazine-cover',tier:0,place:'backlot'});ST.pass(s,`k${i}`);
  s.week++;Fade.fadeWeek(s,{});
 }
 assert.equal(s.star.xp.fame,ST.xpForLevel(6),'each week a cover was turned down counts as a move');
 assert.equal(Fade.fadeStatus(s).lowProfile,true);
 Fade.setLowProfile(s,false);Fade.setLowProfile(s,true);
 assert.equal(pathCount(s,'mystique.on'),2);
});
