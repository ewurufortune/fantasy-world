import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../classic-market.js';
import * as C from '../classic.js';
import * as L from '../classic-lifestyle.js';
import {SCENE} from '../classic-social.js';

// The crisis rules have no screen since the Social tab was removed; keep testing them for a restore.
SCENE.council=true;

const game=()=>{const s=C.createClassicGame({name:'Nova',seed:33,startDate:'2026-01-05T12:00:00Z'});s.player.money=100000000;return s;};
const club=()=>C.VENUES.find(v=>v.type==='club');

test('luxury purchases cost their price and charge weekly upkeep',()=>{
 const s=game(),money=s.player.money,item=L.luxuryItems('Ships')[0];
 const p=L.buyLuxury(s,item.name);
 assert.equal(s.player.money,money-item.price);assert.equal(p.year,2026);
 const fee=L.upkeep(s,p),[pct,min]={S:[.06,1250],A:[.05,1000],B:[.04,700],C:[.03,500],D:[.02,250],E:[.012,190],F:[.01,150]}[p.tier];
 assert.equal(fee,Math.round(Math.max(min,p.price*pct)));
 const r=C.nextWeek(s);assert.equal(r.maintenance,fee);
 p.year=2024;assert.equal(L.upkeep(s,p),Math.round(Math.max(min,p.price*pct)*1.2));
 assert.throws(()=>L.buyLuxury(s,'Not a thing'),/for sale in the market/);
});

test('selling costs 40 energy and a giveaway always finds a buyer',()=>{
 const s=game(),item=L.LUXURY_ITEMS.find(i=>i.tier==='S'),p=L.buyLuxury(s,item.name);
 assert.ok(L.sellOptions('F').every(o=>o.value>0));
 assert.equal(L.sellChance('S',2),Math.min(.4/(2*.8),.98));
 const money=s.player.money,r=L.sellLuxury(s,p.id,.1);
 assert.equal(r.sold,true);assert.equal(s.player.money,money+Math.round(item.price*.1));
 assert.equal(s.energy.current,60);assert.equal(s.player.properties.length,0);
});

test('the lifestyle brand charges product quality and sells weekly',()=>{
 const s=game();M.setAudience(s,2000000);
 assert.throws(()=>L.addProduct(s,{name:'Tee',price:40,quality:'Basic'}),/brand/);
 L.setupBrand(s,'Nova Goods','Fashion');
 const money=s.player.money,p=L.addProduct(s,{name:'Graphic T-shirts',price:45,quality:'Premium'});
 assert.equal(s.player.money,money-15000);assert.ok(p.hype<1.5);
 L.promoteProduct(s,p.id,'social-campaign');assert.equal(p.activePromotions.length,1);
 assert.throws(()=>L.promoteProduct(s,p.id,'social-campaign'),/already/);
 const r=C.nextWeek(s);
 assert.ok(r.brand>0);assert.equal(s.lifestyle.brand.weeklyRevenue,r.brand);
 assert.equal(L.brandValuation(s),r.brand*156);
 assert.equal(L.brandSales(s,{price:1001,hype:5},1).sales,0);
});

test('Cinematography is gone and old saves drop its data; IMDb still lists films',()=>{
 const s=game();
 assert.equal(s.movies,undefined);
 s.movies={available:[{id:'mv1'}],projects:[],generatedYears:[2026]};
 C.nextWeek(s);
 assert.equal(s.movies,undefined);
 assert.equal(L.castingOffer,undefined);
 assert.ok(L.imdbMovies(s).length>0);
});

test('tour sponsors pay at launch, launch adds hype and a setlist holds 12',()=>{
 const s=game();M.setAudience(s,30000000);s.player.brand=['Party Animal'];
 const tour=C.createTour(s,{name:'Big Tour',venueIds:[club().id],ticketPrice:club().minimumTicketPrice,intensity:1});
 const list=L.sponsorsForTier(s,tour.id,'title'),red=list.find(x=>x.name==='Red Bull');
 assert.equal(red.isAvailable,true);assert.equal(red.finalAmount,Math.floor(1000000*1.4*1.2));
 const sp=L.requestSponsor(s,tour.id,'title','Red Bull');
 assert.throws(()=>L.requestSponsor(s,tour.id,'title','Apple Music'),/already/);
 sp.isConfirmed=true;
 const money=s.player.money;C.launchTour(s,tour.id);
 assert.equal(s.player.money,money+sp.amount);assert.equal(tour.hype,100);
 assert.throws(()=>C.setSetList(s,tour.id,Array(13).fill('x')),/12/);
});

test('documentaries charge at launch and pay out when the tour ends',()=>{
 const s=game();M.setAudience(s,2000000);
 const song=C.createTrack(s,'Anthem');C.releaseTrack(s,song.id);
 const tour=C.createTour(s,{name:'Doc Tour',venueIds:[club().id],ticketPrice:club().minimumTicketPrice,intensity:1});
 C.setSetList(s,tour.id,[song.id]);
 const opts=L.documentaryChoices(s),choices=Object.fromEntries(Object.entries(opts).map(([k,v])=>[k,v[0].option]));
 assert.throws(()=>L.createDocumentary(s,tour.id,{}),/Pick/);
 s.energy.current=100;const doc=L.createDocumentary(s,tour.id,choices);
 assert.equal(doc.productionCost,L.documentaryCost(choices));assert.equal(s.energy.current,75);
 assert.throws(()=>L.createDocumentary(s,tour.id,choices),/already/);
 const money=s.player.money;C.launchTour(s,tour.id);assert.equal(s.player.money,money-doc.productionCost);
 for(let i=0;i<4&&!tour.documentaryReleased;i++)C.nextWeek(s);
 assert.equal(tour.documentaryReleased,true);assert.equal(doc.status,'released');
 assert.ok(s.player.brand.includes('Fan Favorite'));
 assert.ok(s.packages.unreleased.some(p=>p.type==='Video Shoots'&&p.name==='Anthem (Live at '+club().name+')'));
});

test('designers dress you for award shows; purchases cost money and partners pay',()=>{
 const s=game();M.setAudience(s,6000000);
 const ev={id:'aw1',title:'BET Awards',description:'',date:s.date,eventType:'award',npcIds:[],effects:{},isCompleted:false};
 s.council.events.push(ev);
 const offers=L.outfitOffers(s,ev.id,2);
 assert.ok(offers.length>=3&&offers.length<=5);
 assert.deepEqual(L.outfitOffers(s,ev.id,2),offers);
 const o=offers[0],money=s.player.money,followers=s.x.followers;
 L.wearOutfit(s,ev.id,o.designerId);
 assert.equal(s.player.money,money-o.price);
 assert.equal(L.designerScore(s,o.designerId),10);
 assert.equal(s.x.followers,followers+Math.floor(Math.min(1e7,M.audience(s)/10)*500/1e7));
 assert.throws(()=>L.wearCustomOutfit(s,ev.id,1),/already/);
 assert.equal(L.customOutfitPrice(3),650000);
});

test('each crisis waiting on a decision costs 3% of fans a week',()=>{
 const s=game();M.setAudience(s,1000000);
 s.council.crises.push({id:'c1',roleAffected:'Manager',title:'x',prompts:['p'],duration:3,weeksElapsed:0,severity:1,pendingDecision:{prompt:'p',options:[]}});
 const r=C.nextWeek(s);assert.ok(r.crisisFans>=Math.floor(900000*.03));
});

test("the Realms sell no cars or jets: 2.5's vehicles stay in the data for old saves, off the shelves",async()=>{
 const A=await import('../classic-arrival.js');
 const cars=L.luxuryItems('Cars');
 assert.deepEqual(cars.map(c=>c.rive).sort((a,b)=>a-b),[0,1,2,3,4,5,6,7,8,9,10]);
 assert.equal(L.departmentOf('Cars'),null);assert.equal(L.departmentOf('Aircrafts'),null);
 assert.throws(()=>L.buyLuxury(game(),'Silver sport coupe'),/for sale in the market/);
 const s=game();s.player.properties.push({...cars.find(c=>c.rive===1),id:'old'});
 assert.equal(A.rideOf(s).vehicle,1,'a car from an old save is still the one you ride in');
});

test('every category has a department, and the Fashion department holds the ones without art',()=>{
 for(const c of L.LUXURY_CATEGORIES.filter(c=>!['Cars','Aircrafts'].includes(c)))assert.ok(L.departmentOf(c),c);
 assert.deepEqual(L.STORE_DEPARTMENTS.map(d=>d.id),['yachts','homes','fashion']);
 for(const c of ['Cars','Aircrafts'])assert.equal(L.departmentOf(c),null,c);
 assert.ok(L.STORE_DEPARTMENTS.find(d=>d.id==='fashion').categories.includes('Designer Fashion'));
});

test('brands: create a label, make a collection, and it sells once production finishes',()=>{
 const s=game();
 const b=L.createLabel(s,'Velvet Hour','Fragrance');
 assert.throws(()=>L.createLabel(s,'velvet hour','Makeup'));
 const draft={name:'Midnight',batch:'small',design:{bottleShape:2}};
 const f=L.collectionForecast(s,b.id,draft);assert.equal(f.error,null);assert.ok(f.cost>0&&f.unitPrice>0);
 const money=s.player.money,c=L.launchCollection(s,b.id,draft);
 assert.equal(s.player.money,money-f.cost);assert.equal(c.status,'preparing');
 const r=C.nextWeek(s);
 assert.equal(c.status==='preparing',false);const live=s.lifestyle.labels[0].collections[0];
 assert.ok(live.sold>0);assert.ok(r.brand>=live.revenue);
 for(let i=0;i<6;i++)C.nextWeek(s);
 assert.ok(['sold out','closed'].includes(s.lifestyle.labels[0].collections[0].status));
});
test('brands: at most three collections in the shops at once',()=>{
 const s=game(),b=L.createLabel(s,'Plum','Clothing');
 for(let i=0;i<3;i++)L.launchCollection(s,b.id,{name:`Drop ${i}`,batch:'large',design:{}});
 assert.match(L.collectionForecast(s,b.id,{name:'Four',batch:'small',design:{}}).error,/3 collections/);
 L.cancelCollection(s,b.id,s.lifestyle.labels[0].collections[0].id);
 assert.equal(L.collectionForecast(s,b.id,{name:'Four',batch:'small',design:{}}).error,null);
});
