import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../classic-market.js';
import * as C from '../classic.js';
import {STAR} from '../classic-data/star.js';
import {MUSICIANS} from '../classic-data/musicians.js';
const S={STAR};

const game=()=>C.createClassicGame({name:'Nova',seed:7,startDate:'2026-01-05T12:00:00Z'});

test('a Classic career starts like Essential Popstar 1, with Popstar 2\'s celebrities',()=>{
 const s=game();
 assert.equal(s.mode,'classic');
 assert.deepEqual([s.player.money,s.player.age,s.player.quality],[10000,20,2]);
 assert.ok(!('fans' in s.player)&&!('reach' in s.player),'fans and Reach are retired');
 assert.equal(M.fameFloor(s),500);
 assert.equal(s.sales.momentum.label,'Steady');
 assert.equal(s.energy.current,100);
 assert.equal(s.npcs.filter(n=>n.role==='Artiste').length,116);
 assert.equal(s.npcs.length,283);
 const celebs=new Map(S.STAR.celebrities.map(c=>[c.id,c]));
 for(const n of s.npcs.filter(n=>['Artiste','Actor'].includes(n.role))){
  const c=celebs.get(n.celebId);
  assert.ok(c&&c.name===n.name&&c.grade===n.grade,`${n.name} is a Popstar 2 celebrity`);
 }
 const tiers=['D','C','B','A','S'],artists=s.npcs.filter(n=>n.role==='Artiste');
 for(const a of artists)for(const b of artists)if(tiers.indexOf(a.grade)>tiers.indexOf(b.grade))assert.ok(a.fans>b.fans,`${a.name} (${a.grade}) out-draws ${b.name} (${b.grade})`);
 assert.equal(s.npcPackages.released.length,230);
 assert.equal(C.MARKETING_CAMPAIGNS.length,21);
 assert.ok(s.music.chart.length>0,'the Hot 100 is already populated by NPC releases');
});

test('Create Song costs 25 energy and a release adds a launch push and Metacritic scores',()=>{
 const s=game();
 assert.throws(()=>C.createTrack(s,''),/name/);
 const t=C.createTrack(s,'First Light');
 assert.equal(s.energy.current,75);
 assert.deepEqual([t.salesMultiplier,t.priceMultiplier,t.playerPercentage],[1.2,.02,100]);
 C.releaseTrack(s,t.id);
 assert.ok(t.isReleased&&t.isSingle);
 assert.equal(t.hype,50);
 assert.ok(t.craft>=45&&t.craft<=62,'the recipe roll sets the song\'s quality');
 assert.ok(t.criticScore>=1&&t.criticScore<=99&&t.criticCount>=1&&t.metaV===2,'critics publish a realistic score');
});

test('collaborator prices are about a cent a fan and royalties come out of your share',()=>{
 const s=game(),t=C.createTrack(s,'Duet');
 const npc=s.npcs.find(n=>n.role==='Writer'&&n.fans>1000000);
 const expected=Math.round(Math.min(npc.fans*.01,2000000)*1.35*(1-.2*.35));
 assert.equal(C.collaboratorPrice(s,t.id,npc.id,20).cost,expected);
 assert.equal(C.DEFAULT_ROYALTY,5);
 s.player.money=1e9;
 C.addCollaborators(s,t.id,[{npcId:npc.id,royalty:20}]);
 assert.equal(t.playerPercentage,80);
 assert.equal(s.energy.current,75-20);
 assert.equal(s.player.money,1e9-expected);
});

test('albums need two unreleased tracks and release them together',()=>{
 const s=game();
 const a=C.createTrack(s,'One'),b=C.createTrack(s,'Two');
 assert.throws(()=>C.createAlbum(s,'Short',[a.id]),/at least 2/);
 const album=C.createAlbum(s,'Debut',[a.id,b.id]);
 assert.equal(s.energy.current,25);
 C.releaseAlbum(s,album.id);
 assert.ok([album,a,b].every(p=>p.isReleased));
 assert.equal(a.isSingle,false);
});

test('marketing campaigns run once per project and share half the hype with album songs',()=>{
 const s=game(),a=C.createTrack(s,'One'),b=C.createTrack(s,'Two'),album=C.createAlbum(s,'Debut',[a.id,b.id]);
 s.energy.current=100;
 C.runCampaign(s,album.id,1);
 assert.equal(album.hype,10);assert.equal(a.hype,5);
 assert.equal(s.player.money,9500);
 assert.throws(()=>C.runCampaign(s,album.id,1),/already/);
});

test('marketing is described in sales terms and only offers campaigns for the release phase',()=>{
 const s=game(),t=C.createTrack(s,'Teaser');s.energy.current=100;s.player.money=1e7;
 const pre=C.campaigns(s,t.id,'pre-release');
 assert.ok(pre.every(c=>/^\+\d+(\.\d)?% release-week sales$/.test(c.effect)),'before release a campaign lifts release-week sales');
 assert.equal(C.launchBoost(0),0);assert.equal(C.launchBoost(50),15);
 const r=C.runCampaign(s,t.id,1);assert.match(r.effect,/release-week sales/);
 C.releaseTrack(s,t.id);
 assert.throws(()=>C.runCampaign(s,t.id,2),/before release/);
 t.weeksOut=3;
 assert.match(C.campaigns(s,t.id,'post-release')[0].effect,/chance to catch on/);
 const album=C.createAlbum(s,'Debut',[C.createTrack(s,'A').id,C.createTrack(s,'B').id]);
 assert.ok(C.campaigns(s,album.id).every(c=>c.id<100),'radio campaigns are for songs only');
});

test('a Live TV Performance gives a released song word of mouth and counts toward Momentum',()=>{
 const s=game(),t=C.createTrack(s,'On Air');C.releaseTrack(s,t.id);C.nextWeek(s);
 s.energy.current=100;s.player.money=1e6;
 const tv=C.campaigns(s,t.id,'post-release').find(c=>c.id===C.TV_PERFORMANCE.id);
 assert.ok(tv&&/extra streams/.test(tv.effect),'offered after release');
 assert.ok(!C.campaigns(s,t.id,'pre-release').some(c=>c.id===C.TV_PERFORMANCE.id),'not before release');
 const before=t.sales.buzz.value,viral=s.sales.viral||0,r=C.runCampaign(s,t.id,C.TV_PERFORMANCE.id);
 assert.ok(r.streams>0&&t.sales.buzz.value===before+r.streams&&t.sales.buzz.trending);
 assert.equal(s.sales.viral,viral+1);
 assert.throws(()=>C.runCampaign(s,t.id,C.TV_PERFORMANCE.id),/already/);
 s.energy.current=100;const album=C.createAlbum(s,'Debut',[C.createTrack(s,'A').id,C.createTrack(s,'B').id]);
 assert.ok(!C.campaigns(s,album.id).some(c=>c.id===C.TV_PERFORMANCE.id),'songs only');
});

test('released music sells weekly, pays royalties and is ranked on the shared charts',()=>{
 const s=game(),t=C.createTrack(s,'Chart Bound');C.releaseTrack(s,t.id);
 const r=C.nextWeek(s);
 assert.equal(t.weeksOut,1);
 assert.equal(t.weeklySales.length,1);
 assert.ok(t.weeklySales[0]>0&&t.weeklySales[0]<=514*1.3*10);
 assert.ok(t.currentPosition>0);
 assert.equal(r.week,1);
 assert.equal(s.week,1);
 assert.equal(s.energy.current,100);
 assert.equal(new Date(s.date).toISOString().slice(0,10),'2026-01-12');
 assert.equal(s.music.chart.length,100);
 assert.ok(s.music.chart.every((row,i)=>row.rank===i+1));
});

test('NPCs keep producing and releasing music each week',()=>{
 const s=game();
 for(let i=0;i<3;i++)C.nextWeek(s);
 assert.ok(s.npcPackages.released.some(p=>p.releaseWeek!==undefined),'new NPC releases reach the market');
});

test('contracts are judged against what the person is worth',()=>{
 const s=game(),npc=s.npcs.find(n=>n.role==='Tour Manager');
 assert.throws(()=>C.signContract(s,npc.id,{royalty:0,advance:0,weeks:10,options:['Security']}),/worth|insulting/);
 const worth=C.npcWorth(npc.fans,[C.CONTRACT_OPTIONS[0]]);
 s.player.money=1e12;
 C.signContract(s,npc.id,{royalty:0,advance:Math.ceil(worth*10),weeks:10,options:['Security']});
 assert.equal(s.contracts.length,1);
});

test('tours charge rent up front and play shows each week',()=>{
 const s=game(),club=C.VENUES.find(v=>v.type==='club')||C.VENUES[0];
 s.player.money=1e9;
 const tour=C.createTour(s,{name:'First Tour',venueIds:[club.id],ticketPrice:club.minimumTicketPrice,intensity:1});
 assert.equal(s.player.money,1e9-club.rentCost);
 C.launchTour(s,tour.id);
 const r=C.nextWeek(s);
 assert.equal(r.shows.length,1);
 assert.ok(tour.isFinished);
 assert.equal(s.energy.current,100-30);
});

test('saves round-trip and older Classic saves are rejected',()=>{
 const a=game(),b=C.normalizeClassic(JSON.parse(JSON.stringify(a)));
 C.nextWeek(a);C.nextWeek(b);
 assert.equal(M.audience(a),M.audience(b));
 assert.deepEqual(a.music.chart.map(r=>r.id),b.music.chart.map(r=>r.id));
 assert.throws(()=>C.normalizeClassic({mode:'campaign'}),/Classic/);
 assert.throws(()=>C.normalizeClassic({mode:'classic',classic:{}}),/older/);
});

test('a career saved with Popstar 1\'s artists switches them to Popstar 2\'s roster',()=>{
 const s=game(),staff=s.npcs.filter(n=>!['Artiste','Actor'].includes(n.role));
 // Rebuild the old cast: Popstar 1's 231 artists and a made-up actor, with releases credited to them.
 const old=MUSICIANS.map((m,i)=>({id:1000+i,name:m.name,role:'Artiste',age:m.age,pronoun:m.pronoun,genre:m.genre,country:m.country,company:'',awards:m.awards,nominations:m.nominations,fans:m.fans,quality:3,relationship:[]}));
 s.npcs=[...old,{id:2000,name:'Jamie Doe',role:'Actor',fans:1e6,relationship:[]},...staff];
 s.npcPackages.released.forEach((p,i)=>{const n=old[i%old.length];p.collaborators=[{id:n.id,name:n.name,role:'Artiste',fans:n.fans,quality:3,genre:n.genre}];});
 const smallest=old.reduce((a,b)=>a.fans<b.fans?a:b);
 s.x.following=[smallest.id];
 delete s.music.artistChart;
 const b=C.normalizeClassic(JSON.parse(JSON.stringify(s)));
 const names=new Set(STAR.celebrities.map(c=>c.name));
 assert.ok(b.npcs.filter(n=>['Artiste','Actor'].includes(n.role)).every(n=>n.celebId&&names.has(n.name)),'every artist and actor is a roster celebrity');
 assert.ok(b.npcs.some(n=>n.id===smallest.id),'someone you follow stays, as a roster star');
 assert.ok(b.npcPackages.released.every(p=>p.collaborators.every(c=>names.has(c.name))),'releases are credited to roster artists');
 assert.ok(b.music.artistChart.every(r=>r.isPlayer||names.has(r.name)),'the artist chart only shows roster stars');
 const again=JSON.stringify(C.normalizeClassic(JSON.parse(JSON.stringify(b))).npcs);
 assert.equal(again,JSON.stringify(b.npcs),'a second load changes nothing');
});
