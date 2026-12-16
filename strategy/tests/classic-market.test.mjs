import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../classic-market.js';
import * as C from '../classic.js';
import * as K from '../classic-sales.js';

const game=(seed=7)=>C.createClassicGame({name:'Nova',seed,startDate:'2026-01-02T12:00:00Z'});
const weeks=(s,n)=>{const out=[];for(let i=0;i<n;i++){s.energy.current=100;out.push(C.nextWeek(s));}return out;};
const streamsOf=p=>p.sales.weeks.map(w=>w.streams.total);
function song(s,name,score){
 s.energy.current=100;const t=C.createTrack(s,name);C.releaseTrack(s,t.id);
 t.audienceScore=t.criticScore=t.craft=score;t.hype=0;return t;
}

test('famous with a bad song: a big first week, then a cliff, and momentum dips',()=>{
 const s=game();M.setAudience(s,2e7);
 const t=song(s,'Misfire',30);
 weeks(s,5);
 const [w1,w2,w3]=streamsOf(t);
 assert.ok(w1>5e6,`a famous name still opens big (${w1})`);
 assert.ok(w2<w1*.55,`week 2 falls off a cliff (${w1} → ${w2})`);
 assert.ok(w3<w2);
 assert.ok(s.sales.momentum.value<1,`momentum cools (${s.sales.momentum.value})`);
});

test('unknown with a viral song: buzz snowballs, Fame pours in, and a flop follow-up cools them',()=>{
 const s=game(2);// a seed where no surprise hit lands in the weeks after the flop
 const startFloor=M.fameFloor(s);
 const t=song(s,'Out of Nowhere',85);
 weeks(s,1);
 assert.ok(streamsOf(t)[0]<10000,'an unknown starts tiny');
 M.addBuzz(s,t,'tiktok',150000);
 weeks(s,4);
 const run=streamsOf(t);
 assert.ok(run[2]>run[1]&&run[3]>run[2],`buzz snowballs week to week (${run.join(', ')})`);
 assert.ok(run[4]>1e6,'it becomes a real hit');
 assert.ok(M.fameFloor(s)>startFloor*20,`the hit pours Renown in (${startFloor} → ${M.fameFloor(s)})`);
 const peak=s.sales.momentum.value;
 assert.ok(peak>1.3,`momentum heats up (${peak})`);
 assert.ok(t.sales.buzz.triggers.some(x=>x.kind==='tiktok'));
 // The follow-up flops and the hit fades: a one-hit wonder.
 t.sales.buzz.trending=false;t.sales.buzz.value=0;
 song(s,'Sophomore Slump',25);
 weeks(s,8);
 assert.ok(s.sales.momentum.value<peak-.3,`momentum falls back (${peak} → ${s.sales.momentum.value})`);
 assert.ok(M.fameFloor(s)>startFloor*20,'Renown stays: it never falls');
});

test('famous but cold: low momentum means weak numbers for the same song',()=>{
 const hot=game(3),cold=game(3);
 M.setAudience(hot,2e7);M.setAudience(cold,2e7);
 cold.sales.momentum.value=.4;
 const a=song(hot,'Same Song',70),b=song(cold,'Same Song',70);
 weeks(hot,1);weeks(cold,1);
 assert.ok(streamsOf(b)[0]<streamsOf(a)[0]*.55,`${streamsOf(b)[0]} vs ${streamsOf(a)[0]}`);
});

test('streams split by platform and add up; a music video moves plays to YouTube',()=>{
 const s=game();M.setAudience(s,5e6);
 const t=song(s,'Platforms',70);
 weeks(s,1);
 const w=t.sales.weeks[0].streams;
 assert.equal(w.total,w.spotify.premium+w.spotify.free+w.aMusic+w.youtube);
 assert.equal(w.premium+w.free,w.total);
 assert.ok(w.spotify.premium>w.spotify.free&&w.aMusic>0);
 const before=w.youtube/w.total;
 s.energy.current=100;const v=C.createVideo(s,t.id);C.releaseVideo(s,v.id);
 weeks(s,1);
 const w2=t.sales.weeks[1];
 assert.ok(w2.videoViews>0&&w2.streams.youtube/w2.streams.total>before);
 assert.ok(v.sales.views24h>0&&v.sales.views24h<v.sales.totals.views);
});

test('song chart points mix streams, radio and downloads; radio impacts after release and climbs',()=>{
 const s=game();M.setAudience(s,1e7);
 const t=song(s,'Radio Climber',80);
 assert.equal(t.sales.radio.impactWeek,s.week+2);
 assert.deepEqual(t.sales.radio.formats,K.GENRE_FORMATS.Pop);
 weeks(s,5);
 const r=t.sales.weeks.map(w=>w.radio.audience);
 assert.equal(r[0],0,'no radio in release week');
 assert.ok(r[1]>0&&r[2]>r[1]&&r[3]>r[2],`radio climbs (${r.join(', ')})`);
 const w=t.sales.weeks[3];
 assert.equal(w.points,K.songPoints({premium:w.streams.premium,free:w.streams.free,radio:w.radio.audience,downloads:w.downloads}));
 assert.ok(w.radio.byFormat.pop.stations>0&&w.radio.spins>0);
 assert.equal(t.weeklySales.at(-1),t.sales.weeks.at(-1).points);
});

test('album units: pure sales mostly in week 1, plus stream and track units, with variants',()=>{
 const s=game();M.setAudience(s,1e7);s.player.money=1e7;
 s.energy.current=100;const a=C.createTrack(s,'One');s.energy.current=100;const b=C.createTrack(s,'Two');
 s.energy.current=100;const album=C.createAlbum(s,'Debut',[a.id,b.id]);
 M.addAlbumVariant(s,album.id,'Signed CD');M.addAlbumVariant(s,album.id,'Red Vinyl');
 C.releaseAlbum(s,album.id);
 assert.equal(album.sales.firstWeek.metric,'units');
 weeks(s,3);
 const [w1,w2]=album.sales.weeks;
 assert.ok(w1.pure>0&&w1.physical>w1.digital);
 assert.ok(w2.physical<w1.physical*.2,'physical is mostly a first-week thing');
 assert.ok(Math.abs(w1.units-(w1.pure+w1.streamUnits+w1.trackUnits))<=2);
 assert.ok(w1.variants['Signed CD']>0&&w1.variants.Standard>0);
 assert.ok(w1.streams.total>0,'album streams come from its songs');
 assert.equal(album.sales.firstWeek.final,w1.units);
 assert.ok(album.sales.chart.history.length===3&&album.sales.chart.peak>=1);
});

test('chart runs, positions and certifications are recorded once per plaque',()=>{
 const s=game();M.setAudience(s,4e7);
 const t=song(s,'Smash',95);
 weeks(s,8);
 assert.ok(t.sales.chart.peak&&t.sales.chart.peak<=10,`peak #${t.sales.chart.peak}`);
 assert.equal(t.sales.chart.history.length,8);
 assert.equal(t.sales.weeks[0].position,t.sales.chart.history[0].position);
 assert.ok(t.sales.certification,'a smash gets certified');
 const mine=s.sales.certifications.filter(c=>c.packageId===t.id);
 assert.ok(mine.length>=1);
 assert.equal(new Set(mine.map(c=>`${c.level}${c.times}`)).size,mine.length,'no duplicate plaques');
 const row=s.music.chart.find(r=>r.id===t.id);
 assert.ok(row&&row.streams>0&&row.points>0&&row.certification);
});

test('first-week projection: a range by day, settled once the week closes',()=>{
 const s=game();M.setAudience(s,3e6);
 const t=song(s,'Projected',70);
 const f=t.sales.firstWeek;
 assert.equal(f.metric,'points');
 assert.equal(f.days.length,7);
 assert.ok(f.days[6].low===f.projected.low&&f.days[6].high===f.projected.high);
 assert.ok(f.days[0].high<f.days[3].high);
 weeks(s,1);
 assert.equal(f.final,t.sales.weeks[0].points);
 assert.equal(t.sales.weeks[0].days.reduce((a,d)=>a+d.streams,0),t.sales.weeks[0].streams.total);
});

test('tour tickets go on sale at launch and fill week by week until each show',()=>{
 const s=game();M.setAudience(s,3e6);s.player.money=1e8;
 const venues=C.VENUES.filter(v=>v.type==='theater'&&v.region==='North America').slice(0,4);
 s.energy.current=100;const tour=C.createTour(s,{name:'Road',venueIds:venues.map(v=>v.id),ticketPrice:50,intensity:1});
 C.launchTour(s,tour.id);
 assert.equal(tour.sales.shows.length,4);
 assert.deepEqual(tour.sales.shows.map(x=>x.week),[s.week+1,s.week+2,s.week+3,s.week+4]);
 weeks(s,4);
 const last=tour.sales.shows[3];
 assert.equal(last.history.length,4);
 for(let i=1;i<last.history.length;i++)assert.ok(last.history[i].sold>=last.history[i-1].sold);
 assert.ok(tour.sales.shows.every(x=>x.status==='played'&&x.gross===x.sold*x.price));
 const T=tour.sales.totals;
 assert.equal(T.played,4);
 assert.ok(T.tickets>0&&T.gross>0&&T.selloutPct>0&&T.avgPrice===50);
 assert.ok(tour.isFinished);
});

test('listeners: monthly from the last four weeks of streams, split by platform and city',()=>{
 const s=game();M.setAudience(s,5e6);
 song(s,'Listen',70);
 weeks(s,2);
 const L=s.sales.listeners;
 assert.equal(L.monthly,L.byPlatform.spotify+L.byPlatform.aMusic+L.byPlatform.youtube);
 assert.ok(L.monthly>=s.sales.weekly.at(-1).streams.total*.5,'monthly listeners keep pace with streams');
 assert.ok(L.monthly<=M.audience(s)*1.5+1);
 assert.ok(Math.abs(L.byCity.reduce((t,c)=>t+c.listeners,0)-L.monthly)<50);
 assert.equal(L.history.length,2);
 assert.equal(s.sales.weekly.length,2);
});

test('old saves move off fans and Reach: fans become Fame, momentum starts Steady',()=>{
 const s=game();weeks(s,1);
 const old=JSON.parse(JSON.stringify(s));
 delete old.sales;old.player.fans=2e6;old.player.reach=2.5e6;old.star.xp.fame=0;
 for(const p of [...old.packages.released,...old.npcPackages.released])delete p.sales;
 const m=C.normalizeClassic(old);
 assert.ok(!('fans' in m.player)&&!('reach' in m.player));
 assert.ok(Math.abs(M.fameFloor(m)/2e6-1)<.05,`floor ${M.fameFloor(m)}`);
 assert.equal(m.sales.momentum.label,'Steady');
 assert.ok(m.npcPackages.released.filter(p=>M.hasMarket(p)).every(p=>p.sales));
 weeks(m,2);
 // The chart still works after migration. Migrated AI songs lose their buzz, so a few drop under the chart floor.
 assert.ok(m.music.chart.length>=50&&m.music.chart.length<=100,`${m.music.chart.length} rows`);
 assert.ok(m.music.chart.every(x=>x.points>=K.CHART_FLOOR.hot100));
});

test('chart floors: an unknown never charts on a thin week, a breakout bubbles under, a star makes the Hot 100',()=>{
 for(const seed of [3,8,12]){
  const s=game(seed);weeks(s,1);
  const t=song(s,'Winter',60);const [r]=weeks(s,1);
  assert.equal(t.sales.chart.position,null,`seed ${seed}: a few hundred streams must not chart (#${t.currentPosition})`);
  assert.equal(t.sales.chart.bubbling,null);
  assert.ok(t.currentPosition>100+K.CHART_SIZE.bubbling);
  assert.ok(r.chartMisses.some(x=>x.id===t.id&&x.need===K.CHART_FLOOR.bubbling),'the report says how far off it was');
  assert.ok(s.music.chart.every(x=>x.points>=K.CHART_FLOOR.hot100),'every Hot 100 song clears the floor');
 }
 const b=game();weeks(b,1);M.setAudience(b,1e6);const bt=song(b,'Breakout',60);weeks(b,1);
 assert.equal(bt.sales.chart.position,null);assert.ok(bt.sales.chart.bubbling>=1&&bt.sales.chart.bubbling<=25,`bubbling #${bt.sales.chart.bubbling}`);
 const st=game();weeks(st,1);M.setAudience(st,2e7);const big=song(st,'Big',60);weeks(st,1);
 assert.ok(big.sales.chart.position<=20,`a star debuts high (#${big.sales.chart.position})`);
});

test('Reach is gone: every check reads the audience (Fame floor × Momentum)',()=>{
 const s=game();M.setAudience(s,1e6);
 assert.equal(M.audience(s),1e6);
 assert.equal(C.calculateReach(s),1e6);
 const st=C.classicStatus(s);
 assert.equal(st.audience,1e6);assert.ok(!('fans' in st)&&!('reach' in st));
 assert.equal(C.venueFit(s,C.VENUES.find(v=>v.type==='theater')),'Good');
});
