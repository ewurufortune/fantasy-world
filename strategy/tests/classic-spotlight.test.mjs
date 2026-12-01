import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as M from '../classic-market.js';
import * as SP from '../classic-spotlight.js';
import {RADIO_FORMAT_STATIONS} from '../classic-sales.js';

// A short career: two songs and an arena tour, with the audience held at 30M.
function career(){
 const s=C.createClassicGame({name:'Nova Reyes',seed:7,startDate:'2026-09-07T12:00:00Z',genre:'Pop'});
 M.setAudience(s,30_000_000);s.player.money=5e7;
 for(let w=0;w<14;w++){
  if(w===0||w===6){const t=C.createTrack(s,w?'Glass Heart':'Midnight Mirage','Pop');t.hype=500;C.releaseTrack(s,t.id);}
  if(w===2){const v=C.VENUES.filter(v=>v.type==='arena').slice(0,4).map(v=>v.id);const t=C.createTour(s,{name:'Afterglow Tour',venueIds:v,ticketPrice:120});C.launchTour(s,t.id);}
  s.energy.current=100;C.nextWeek(s);M.setAudience(s,30_000_000);
 }
 return s;
}
const s=career(),song=s.packages.released.find(p=>p.name==='Midnight Mirage');

test('spotlight screens never change the save',()=>{
 const before=JSON.stringify(s);
 SP.radioRun(s,song.id);SP.ticketDrop(s);SP.releaseDay(s,song.id);SP.listenerMap(s);SP.festivalPoster(s);SP.wrapped(s);
 assert.equal(JSON.stringify(s),before);
});

test('every format has its engine station count on the map',()=>{
 const stations=SP.radioStations();
 for(const [f,n] of Object.entries(RADIO_FORMAT_STATIONS))assert.equal(stations.filter(x=>x.format===f).length,n,f);
 for(const x of stations){assert.ok(x.x>-.05&&x.x<1.05&&x.y>-.05&&x.y<1.05,`${x.city} is on the map`);}
});

test('radio adds only grow, and each added station belongs to a played format',()=>{
 const r=SP.radioRun(s,song.id);
 assert.ok(r.weeks.length>0&&r.weeks.length<=song.weeklySales.length);
 r.weeks.reduce((a,w)=>{assert.ok(w.stations>=a);return w.stations;},0);
 assert.equal(r.stations.length,r.weeks.at(-1).stations);
 assert.ok(r.stations.every(x=>r.formats.some(f=>f.id===x.format)));
});

test('radio reads the engine rows when a song has them',()=>{
 const g=structuredClone(s),p=g.packages.released.find(x=>x.id===song.id);
 p.sales={kind:'song',weeks:[1,2,3].map(i=>({week:p.releaseWeek+i,streams:{total:1e6*i},days:[],radio:{audience:0,spins:900*i,adds:10,byFormat:{pop:{stations:40*i,spins:600*i,audience:1e7},rhythmic:{stations:5*i,spins:300*i,audience:3e6}}}})),radio:{formats:['pop','rhythmic'],status:'climbing',peakAudience:4.2e7,stations:135},chart:{peak:3}};
 const r=SP.radioRun(g,p.id);
 assert.deepEqual(r.weeks.map(w=>w.stations),[45,90,135]);
 assert.deepEqual(r.weeks.map(w=>w.spins),[900,1800,2700]);
 assert.equal(r.audience,4.2e7);assert.equal(r.status,'climbing');
});

test('ticket drop sells no more seats than the room and reads engine shows',()=>{
 const d=SP.ticketDrop(s);
 assert.ok(d.sold<=d.capacity&&d.yourPlace<d.queue&&d.presale.length===4);
 const g=structuredClone(s),tour=g.packages.released.find(p=>p.type==='Promotional Tours');
 tour.sales={kind:'tour',shows:[{venue:'The Forum',city:'Los Angeles',region:'North America',type:'arena',capacity:17500,price:95,week:20,status:'sold out',sold:17500,gross:1662500,history:[{week:15,sold:17500}]}]};
 const e=SP.ticketDrop(g,tour.id,0);
 assert.equal(e.venue,'The Forum');assert.ok(e.soldOut);assert.equal(e.gross,1662500);assert.ok(e.minutes>0);assert.equal(e.presale.at(-1).fill,1);
});

test('release day adds up and milestones arrive in order',()=>{
 const d=SP.releaseDay(s,song.id);
 assert.equal(d.hourly.length,24);assert.equal(d.hourly.reduce((a,b)=>a+b,0),d.total);
 d.milestones.reduce((a,m)=>{assert.ok(m.at>=a&&m.at<=1);return m.at;},0);
 const g=structuredClone(s),p=g.packages.released.find(x=>x.id===song.id);
 p.sales={kind:'song',weeks:[{week:p.releaseWeek+1,streams:{total:9e6},days:[{day:'Fri',streams:2_400_000}]}],chart:{peak:1}};
 const e=SP.releaseDay(g,p.id);
 assert.ok(Math.abs(e.total-2_400_000)<2_400_000*.12);assert.equal(e.debut,1);
});

test('listener map uses engine cities when present',()=>{
 const m=SP.listenerMap(s);assert.ok(m.weeks.length>0&&m.weeks.at(-1).cities.length>10);
 const g=structuredClone(s);
 g.sales={listeners:{monthly:1e6,byCity:[{city:'Mexico City',country:'MX',listeners:300000},{city:'Poppywood',country:'US',listeners:200000}],history:[{week:12,monthly:5e5},{week:13,monthly:1e6}]}};
 const e=SP.listenerMap(g);
 assert.equal(e.weeks.length,2);assert.equal(SP.topCities(e.weeks[1])[0].city,'Mexico City');assert.equal(e.weeks[1].monthly,1e6);
});

test('the festival poster puts you on exactly one tier',()=>{
 const p=SP.festivalPoster(s);
 assert.equal(p.tiers.flatMap(t=>t.names).filter(n=>n.you).length,1);
 assert.ok(p.tiers.find(t=>t.id===p.position).names.some(n=>n.you));
});

test('Wrapped counts this year only and opens in December',()=>{
 const w=SP.wrapped(s);
 assert.ok(w.totalStreams>0&&w.topSongs[0].streams>=w.topSongs.at(-1).streams);
 assert.equal(SP.wrapped(s,1999).totalStreams,0);
 assert.equal(SP.wrappedReady({date:'2026-12-03T00:00:00Z'}),true);
 assert.equal(SP.wrappedYear({date:'2027-01-05T00:00:00Z'}),2026);
 assert.equal(SP.wrappedReady({date:'2026-11-20T00:00:00Z'}),false);
});
