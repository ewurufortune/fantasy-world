import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../classic.js';
import * as S from '../classic-star.js';
import * as D from '../classic-drama.js';
import {CITIES} from '../classic-cities.js';
import {popstarCity} from './popstar-city.mjs';

// Every opportunity is for one place in one city, fixed when it's made. It shows only at that place in that city, can
// only be taken there, and says the city wherever it's talked about.
const game=(seed=3)=>{const s=popstarCity(C.createClassicGame({name:'Nova',seed,startDate:'2026-01-05T12:00:00Z'}));S.ensureStar(s);return s;};
const make=(s,id,extra={})=>S.starInternals.makeOffer(s,S.opportunity(id),0,'test',{extra});
const put=(s,id,city,extra={})=>{const o={key:s.star.nextOffer++,id,tier:0,from:'',place:S.opportunity(id).place,city,expires:s.week+2,...extra};s.star.offers.push(o);return o;};

test('every new offer is pinned to a city: mostly where you are, sometimes the same kind of place elsewhere',()=>{
 const s=game();let away=0;const n=600;const where={};
 for(let i=0;i<n;i++){const o=make(s,'acting-role');assert.ok(o.city,'has a city');assert.equal(o.place,'backlot');if(o.city!=='poppywood'){away++;where[o.city]=(where[o.city]||0)+1;}}
 assert.ok(Math.abs(away/n-S.AWAY_SHARE)<.06,`about ${S.AWAY_SHARE*100}% away, got ${(100*away/n).toFixed(1)}%`);
 assert.ok(Object.keys(where).length>=4,'spread over several other cities');
 assert.ok(Object.keys(where).every(id=>CITIES.some(c=>c.id===id)));
});

test('dates, hangouts and plans with people stay in the city you are in',()=>{
 const s=game();S.flyTo(s,'tokyo');S.ensureStar(s);
 for(let i=0;i<200;i++){for(const id of ['date-call','hang-out','intro-call'])assert.equal(make(s,id).city,'tokyo',id);}
});

test("a city's own opportunity stays in its city, and the city roll leaves the main dice alone",()=>{
 const s=game();assert.equal(make(s,'broadway-lead').city,'newyork');
 const before=s.rng;
 for(let i=0;i<50;i++)S.starInternals.pinCity(s,{key:1000+i,id:'acting-role',place:'backlot'},S.opportunity('acting-role'));
 assert.equal(s.rng,before,'the city roll has its own dice');
});

test('your hometown, cities you own a home in and cities you have been to are likelier away cities',()=>{
 const s=game();S.flyTo(s,'lagos');S.ensureStar(s);S.flyTo(s,'paris');S.ensureStar(s);
 const w=Object.fromEntries(S.awayCities(s).map(c=>[c.id,c.weight]));
 assert.equal(w.paris,undefined,'not the city you are in');
 for(const id of Object.keys(w))assert.ok(!id.startsWith('sl_'),`a Popstar offer is never held in Streamer Life's ${id}`);
 assert.equal(w.vicecity,S.AWAY_WEIGHTS.home);assert.equal(w.lagos,S.AWAY_WEIGHTS.visited);assert.equal(w.tokyo,S.AWAY_WEIGHTS.other);
 s.player.properties=[...(s.player.properties||[]),{id:'x',type:'Real Estate',city:'tokyo',name:'Shibuya penthouse'}];
 assert.equal(Object.fromEntries(S.awayCities(s).map(c=>[c.id,c.weight])).tokyo,S.AWAY_WEIGHTS.home);
});

test('a backlot offer pinned to Lagos shows only at the Nollywood Lot, names Lagos, and needs the flight',()=>{
 const s=game();const o=put(s,'acting-role','lagos');
 assert.equal(S.offersAt(s,'backlot').length,0,'not at the Poppywood backlot');
 const info=S.allOffers(s).find(x=>x.key===o.key);
 assert.equal(info.placeName,'Nollywood Lot');assert.equal(info.cityName,'Lagos');assert.equal(info.away,true);assert.equal(info.where,'Nollywood Lot in Lagos');
 assert.ok(S.callLines(s,o).at(-1).includes('Nollywood Lot in Lagos'));
 assert.ok(S.offerWhen(s,o).includes('Lagos'));
 assert.throws(()=>S.showUp(s,o.key,'backlot'),/Lagos/);
 S.flyTo(s,'london');S.ensureStar(s);
 assert.equal(S.offersAt(s,'backlot').length,0,'not at the London backlot either');
 assert.throws(()=>S.showUp(s,o.key,'backlot'),/Lagos/);
 S.flyTo(s,'lagos');S.ensureStar(s);
 assert.equal(S.offersAt(s,'backlot').length,1);
 const r=S.showUp(s,o.key,'backlot');assert.equal(r.kind,'offer');
});

test('an offer in the city you are in says the city too',()=>{
 const s=game();S.flyTo(s,'lagos');S.ensureStar(s);const o=put(s,'radio-interview','lagos');
 assert.ok(S.callLines(s,o).at(-1).includes('Nollywood Lot in Lagos'));
 const t=game();const p=put(t,'radio-interview','tokyo');assert.ok(S.callLines(t,p).at(-1).includes('Odaiba TV Lot in Tokyo'));
});

test('follow-ups name the place and its city',()=>{
 const s=game();const o=put(s,'acting-role','lagos',{booked:true,bookedOn:s.week,on:s.week+4,day:5,medium:'call'});
 const f=S.followupLines(s,o,'soon');assert.ok(f.lines.join(' ').includes('Lagos'),f.lines.join(' '));
});

test('older saves: offers that could be taken anywhere are pinned to the city you load in; storyline dates are left alone',()=>{
 const s=game();S.flyTo(s,'atlanta');
 s.star.offers.push({key:900,id:'acting-role',tier:0,from:'',place:'backlot',expires:s.week+2},{key:901,id:'broadway-lead',tier:0,from:'',place:'broadway',expires:s.week+2},{key:902,id:'crypto-promo',tier:0,from:'',place:'backlot',story:7,booked:true,expires:s.week+2});
 s.star.pending.push({key:903,id:'magazine-cover',tier:0,from:'',place:'backlot'});
 S.ensureStar(s);
 const by=k=>[...s.star.offers,...s.star.pending].find(o=>o.key===k);
 assert.equal(by(900).city,'atlanta');assert.equal(by(901).city,'newyork');assert.equal(by(902).city,undefined);assert.equal(by(903).city,'atlanta');
 S.flyTo(s,'poppywood');S.ensureStar(s);assert.equal(by(900).city,'atlanta','stays put once pinned');
});

test('saying yes and never going to the city still counts as a no-show, naming where it was',()=>{
 const s=game();const o=put(s,'acting-role','lagos');S.book(s,o.key);
 for(let i=0;i<3;i++){s.energy.current=s.energy.max;C.nextWeek(s);}
 assert.ok(!s.star.offers.some(x=>x.key===o.key),'it ran out');
 assert.ok(JSON.stringify(D.notices(s)).includes('Nollywood Lot in Lagos'),'the no-show names the place in Lagos');
});

test('offers from actions all carry a city',()=>{
 const s=game(11);
 for(let w=0;w<12;w++){
  for(const m of S.placeMoves(s,'club').filter(x=>!x.locked&&!x.wait).slice(0,3)){try{S.doMove(s,m.id,'club');}catch{}}
  s.energy.current=s.energy.max;C.nextWeek(s);
 }
 const all=[...s.star.offers,...s.star.pending].filter(o=>!o.story&&o.place!=='jet');
 assert.ok(all.length>0,'some offers came in');
 for(const o of all)assert.ok(o.city,`${o.id} has a city`);
});
