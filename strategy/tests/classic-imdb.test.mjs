import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as L from '../classic-lifestyle.js';
import * as M from '../classic-market.js';
import * as I from '../classic-imdb.js';

const game=()=>{const s=C.createClassicGame({name:'Nova',seed:33,startDate:'2026-01-05T12:00:00Z'});s.player.money=1e9;return s;};

test('IMDb home lists a Top 10, films in theaters and fan favorites with roster casts',()=>{
 const s=game(),h=I.imdbHome(s);
 assert.equal(h.top10.length,10);assert.ok(h.showing.length>0);assert.ok(h.fanFavorites.every(t=>t.rating>=8));
 const actors=new Set(s.npcs.filter(n=>n.role==='Actor').map(n=>n.id));
 for(const t of h.top10){assert.equal(t.cast.length,3);assert.ok(t.cast.every(c=>actors.has(c.id)));assert.ok(t.boxOffice.gross>0&&t.votes>0);}
 // Rolled from the title id, so the same on every visit.
 assert.deepEqual(I.imdbTitle(s,h.top10[0].id),I.imdbTitle(s,h.top10[0].id));
});

test('your released documentary gets a page, credits you as Self and joins your name page',()=>{
 const s=game();M.setAudience(s,2000000);
 const club=C.VENUES.find(v=>v.type==='club'),song=C.createTrack(s,'Anthem');C.releaseTrack(s,song.id);
 const tour=C.createTour(s,{name:'Doc Tour',venueIds:[club.id],ticketPrice:club.minimumTicketPrice,intensity:1});
 C.setSetList(s,tour.id,[song.id]);
 const choices=Object.fromEntries(Object.entries(L.documentaryChoices(s)).map(([k,v])=>[k,v[0].option]));
 s.energy.current=100;const doc=L.createDocumentary(s,tour.id,choices);
 assert.equal(I.imdbTitle(s,doc.id),null);assert.equal(I.imdbPerson(s,'me').credits.length,0);
 C.launchTour(s,tour.id);for(let i=0;i<30&&new Date(s.date)<new Date(doc.releaseDate);i++)C.nextWeek(s);
 const t=I.imdbTitle(s,doc.id);
 assert.equal(t.mine,true);assert.equal(t.rating,doc.rating);assert.equal(t.cast[0].you,true);assert.equal(t.cast[0].character,'Self');
 assert.equal(t.boxOffice.budget,doc.productionCost);
 assert.ok(I.imdbHome(s).featured.some(x=>x.id===doc.id));
 const me=I.imdbPerson(s,'me');assert.equal(me.credits[0].title.id,doc.id);assert.ok(me.professions.includes('Self'));
});

test('roster actors have name pages built from the titles they are cast in',()=>{
 const s=game(),t=I.imdbHome(s).top10[0],a=I.imdbPerson(s,String(t.cast[0].id));
 assert.equal(a.name,t.cast[0].name);assert.ok(a.credits.some(c=>c.title.id===t.id));assert.ok(a.starmeter>=1);
});

test('STARmeter climbs with your audience and search finds titles and people',()=>{
 const s=game(),low=I.starmeter(s,'me');
 M.setAudience(s,50000000);const high=I.starmeter(s,'me');
 assert.ok(high<low);assert.ok(low>100000);
 const actor=s.npcs.find(n=>n.role==='Actor');
 assert.ok(I.imdbSearch(s,actor.name.slice(0,5)).people.some(p=>p.id===actor.id));
 assert.ok(I.imdbSearch(s,'nova').people.some(p=>p.you));
 assert.ok(I.imdbSearch(s,'Crescendo').titles.length>0);
});

test('a screen role you show up for is listed on your IMDb page with its studio, part, week and fee',async()=>{
 const S=await import('../classic-star.js');
 const s=game();S.ensureStar(s);
 const o=S.opportunity('acting-role');
 s.star.offers.push({key:991,id:o.id,tier:2,from:'test',place:o.place,expires:s.week+2});
 s.energy.current=100;const r=S.showUp(s,991,o.place);
 assert.equal(r.title,'A role in an A24 film');
 const me=I.imdbPerson(s,'me'),c=me.credits.find(x=>x.title.role);
 assert.ok(c,'the A24 role is on your name page');
 assert.equal(c.title.title,'Untitled A24 Film');assert.equal(c.title.studio,'A24');assert.equal(c.title.fee,r.cash);
 assert.equal(c.title.releaseYear,2026);assert.equal(c.title.week,s.week);assert.equal(c.title.rating,null);
 assert.ok(me.professions.includes('Actor'));
 assert.deepEqual(I.imdbTitle(s,c.title.id).cast[0].you,true);
 // Rated catalog lists don't pick up an unrated role.
 assert.ok(!I.imdbHome(s).top10.some(t=>t.role));
});

test('roles from older saves, only counted in star.done, still show up once each, without a date',()=>{
 const s=game();s.star.done={'acting-role:2':1,'voice-role:3':2,'tv-appearance:1':4};
 const roles=I.imdbPerson(s,'me').credits.filter(c=>c.title.role).map(c=>c.title);
 assert.deepEqual(roles.map(t=>t.title),['Untitled A24 Film','Untitled DreamWorks Film','Untitled DreamWorks Film']);
 assert.ok(roles.every(t=>t.week==null&&t.fee==null&&t.releaseYear==null));
 // A logged role isn't counted twice.
 s.star.credits=[{id:'acting-role',tier:2,week:0,title:'A role in an A24 film',cash:13000}];
 assert.equal(I.roleTitles(s).filter(t=>t.title==='Untitled A24 Film').length,1);
 assert.equal(I.roleTitles(s).find(t=>t.title==='Untitled A24 Film').fee,13000);
});
