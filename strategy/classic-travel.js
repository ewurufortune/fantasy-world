// Classic mode: what it costs to get around the world, ported from Essential Popstar 2.5 (src/game/cities.js routes and
// flight classes, server/stats/hotel.js stays). Flying to another city is a flight in one of 2.5's classes: economy is
// cheap but you land worn out, first class and the private jet land you rested. Owning a jet (Apps → Shopping → Aircraft)
// makes the jet free. Wherever you land you choose where to stay (see "where you live" below): a rental, the city's
// hotel in the room your star tier gets you, or a home you own there. Like upkeep, the hotel bill and the rent are paid
// whether or not you have the money: short, your balance goes negative and you're in debt.
// Classic counts weeks where 2.5 counted days, so a hotel week is seven of 2.5's nights.
import {city,cityOf,flyTo,DEFAULT_CITY,CITIES} from './classic-cities.js';
import {energyFor,artistTier,homeKind} from './classic-star.js';
import {upkeep} from './classic-lifestyle.js';
import {internals as I} from './classic.js';
import {cityLocked} from './classic-premium.js';
import {tripPaid,useTrip} from './classic-socials.js';
import {isVice,streamCity} from './classic-vice.js';
import {STREAM_CITIES} from './stream-cities/index.js';

export const HOME_CITY=DEFAULT_CITY;
export const NIGHTS_PER_WEEK=7;

// Flight time between two cities, in hours (Poppywood stands in for Los Angeles).
const HOURS={
 'poppywood:seoul':13,'poppywood:london':11,'poppywood:atlanta':4,'poppywood:tokyo':11,'poppywood:paris':11,'poppywood:lagos':17,'poppywood:rio':13,'poppywood:newyork':5,
 'seoul:london':13,'seoul:atlanta':15,'seoul:tokyo':2,'seoul:paris':13,'seoul:lagos':17,'seoul:rio':24,'seoul:newyork':14,
 'london:atlanta':9,'london:tokyo':13,'london:paris':1,'london:lagos':6,'london:rio':12,'london:newyork':7,
 'atlanta:tokyo':14,'atlanta:paris':9,'atlanta:lagos':12,'atlanta:rio':10,'atlanta:newyork':2,
 'tokyo:paris':13,'tokyo:lagos':18,'tokyo:rio':24,'tokyo:newyork':13,
 'paris:lagos':6,'paris:rio':12,'paris:newyork':8,
 'lagos:rio':9,'lagos:newyork':11,
 'rio:newyork':10,
 // Vice City stands in for Miami
 'vicecity:poppywood':5,'vicecity:newyork':3,'vicecity:atlanta':2,'vicecity:london':9,'vicecity:paris':9,'vicecity:rio':8,'vicecity:lagos':12,'vicecity:seoul':15,'vicecity:tokyo':14,
};
export function flightHours(from,to){
 if(from===to)return 0;
 // Two streamer cities can each give the route a time: read them in a fixed order, so a flight takes as long both ways.
 const [a,b]=from<to?[from,to]:[to,from];
 return HOURS[`${a}:${b}`]??HOURS[`${b}:${a}`]??streamCity(a)?.hours[b]??streamCity(b)?.hours[a]??12;
}
/** The cities you can fly to from here: the streamer world's cities from a streamer city, Popstar's from Popstar's. */
export const destinations=from=>CITIES.filter(c=>c.id!==from&&isVice(c.id)===isVice(from));
const round=(n,step)=>Math.max(step,Math.round(n/step)*step);
/** What a seat costs on the route, by class. Priced from 2.5's routes: about $110 an hour in economy, seven times that in first, and a chartered jet by the hour. */
export function routeFares(from,to){
 const h=flightHours(from,to);
 return {hours:h,economy:round(110*h,10),first:round(720*h,100),charter:round(16500*h+12000,1000)};
}

// 2.5's flight classes (world.json flightClasses). `rested`: you land with your energy. A long economy flight costs energy like any other time spent.
export const FLIGHT_CLASSES=[
 // Fantasy World: the same four classes on the roads and seas of the Realms. Ids stay.
 {id:'economy',name:'The mail coach',icon:'🐴',blurb:'A hard bench, a long road and a night at every inn on the way.',rested:false},
 {id:'first',name:'A private carriage',icon:'🛞',blurb:'Cushions, a hamper and a driver who knows every road. You arrive fully rested.',rested:true},
 {id:'charter',name:'A Portkey from the Ministry',icon:'🗝️',blurb:'Touch the old boot at the hour and you are there. Half the time, and you arrive fully rested.',rested:true,speed:2},
 {id:'jet',name:'Your own ride',icon:'🧹',blurb:"Your own ride, saddled and waiting: half the time, you arrive fully rested, and there's no fare to pay.",rested:true,speed:2,free:true},
];
// Planes in the luxury store that can cross an ocean. A helicopter, a Cessna 152 or a single-engine turboprop can't.
const JET=/jet|Gulfstream|Bombardier|Falcon|Embraer|Citation|PC-24/i;
/** The private jet you own, if any (Apps → Shopping → Aircraft). */
export function ownJet(s){return (s.player?.properties||[]).filter(p=>p.type==='Aircrafts'&&JET.test(p.name)).sort((a,b)=>b.price-a.price)[0]||null;}

/** Your ways to fly from where you are to `to`: price, energy, hours and whether you can take it now. */
export function flightOptions(s,to){
 const from=cityOf(s).id,f=routeFares(from,to),jet=ownJet(s);
 // A trip you said yes to from a post pays for one flight there, in the class your tier gets (classic-socials).
 const trip=tripPaid(s,to);
 const list=FLIGHT_CLASSES.filter(c=>c.id==='jet'?!!jet:c.id==='charter'?(!jet||trip?.cls==='charter'):true);
 return list.map(c=>{
  const comped=!!trip&&trip.cls===c.id&&!c.free;
  const price=c.free||comped?0:f[c.id],hours=Math.max(1,Math.round(f.hours/(c.speed||1))),energy=c.rested?0:energyFor(hours*60);
  // Economy home is never out of reach: stranded and broke, you fly home on credit and pay it off later.
  const credit=to===HOME_CITY&&c.id==='economy';
  const blocked=!credit&&s.player.money<price?`You need ${I.money(price)}.`:s.energy.current<energy?`You need ⚡${energy} for the journey.`:'';
  return {...c,name:c.id==='jet'?jet.name:c.name,price,hours,energy,blocked,credit:credit&&s.player.money<price,
   ...(comped?{comped:true,paidBy:trip.by,trip:trip.title,blurb:`Paid for by ${trip.by}, for ${trip.title.replace(/^./,x=>x.toLowerCase())}. Your first week at the hotel is on them too.`}:{})};
 }).sort((a,b)=>Number(!!b.comped)-Number(!!a.comped));
}

// ---------- hotels (world.json hotels; 2.5's rooms where the city had one) ----------
const room=(name,blurb,rate)=>({name,blurb,rate});
export const HOTELS={
 london:{name:'The Mayfair Grand',icon:'🏨',rooms:[room('Classic room','A brass bed, a marble bathroom and a view over the square',420),room('Junior suite','A sitting room, a claw-foot tub and tea brought up at four',1100),room('Berkeley suite','Two rooms over Berkeley Square and a butler on call',3200),room('Rooftop suite','The top floor, the rooftop pool and London laid out below',9000),room('Penthouse suite','The whole top floor, a grand piano, a chef and a Rolls at the door',26000)]},
 paris:{name:'Hôtel Montaigne',icon:'🏨',rooms:[room('The chambre','A room on the penthouse floor, the Eiffel Tower over the rooftops',400),room('The suite','The bedroom and the marble bathroom, breakfast on the terrace',1150),room('The suite and the terrace','The suite, the terrace and the tower lit up at night',3300),room('The penthouse','Every room on the top floor, the terrace and the bath',9200),room('The penthouse, staffed','The penthouse with a butler, a chef and a driver',27000)]},
 tokyo:{name:'Azabu house',icon:'🏯',rooms:[room('The tatami room','Futons on the tatami and the zen garden through the screens',300),room('The garden rooms','The tatami room and the garden, with tea in the morning',850),room('The hinoki suite','The cypress bath, the futon and Tokyo through the glass',2600),room('The whole house','Every room, the koi pond and the cherry blossom to yourself',7500),room('The whole house, staffed','The whole house with a private chef and a driver on call',22000)]},
 seoul:{name:'The Han River Hotel',icon:'🏨',rooms:[room('Deluxe room','A wide bed and the river lit up below',280),room('Executive room','Lounge access, a soaking tub and Namsan Tower out the window',800),room('Gangnam suite','A living room, a dressing room and the whole of Gangnam at night',2400),room('Sky suite','A corner suite on the top floor with a private sauna',7000),room('Presidential suite','Three bedrooms, a piano and a butler on every shift',21000)]},
 atlanta:{name:'The Peachtree',icon:'🏨',rooms:[room('King room','A big bed, a rain shower and the Midtown skyline',250),room('Corner room','Floor-to-ceiling windows and a couch for your crew',700),room('Skyline suite','A living room, a bar and the whole city from the 40th floor',2000),room('Penthouse','The top floor, a terrace and a pool table',6000),room('The whole top floor','Every suite up top, a chef and a driver on call',18000)]},
 newyork:{name:'The Park Lane',icon:'🏨',rooms:[room('Classic room','A queen bed and a slice of Central Park between the towers',450),room('Park view room','The whole park out the window and a marble bath',1200),room('Fifth Avenue suite','Two rooms over Fifth Avenue and a butler on call',3600),room('Tower suite','A corner suite on the top floor with the skyline on three sides',10000),room('The penthouse','The whole top floor, a grand piano, a chef and a car waiting downstairs',30000)]},
 lagos:{name:'The Eko Grand',icon:'🏨',rooms:[room('Ocean room','A king bed and the Atlantic out of the window',180),room('Club room','Lounge access and the lagoon at sunset',500),room('Victoria Island suite','A living room, a balcony and a driver on call',1500),room('Royal suite','The top floor, a private pool and a chef',4500),room('Presidential villa','The villa in the gardens, staff and security around the clock',14000)]},
 rio:{name:'The Copacabana Palace',icon:'🏨',rooms:[room('City room','A bright room a block back from the beach',220),room('Ocean view room','A balcony over Copacabana',650),room('Beach suite','The beach out of every window and a terrace for breakfast',1900),room('Penthouse','The top floor, a plunge pool and Sugarloaf at sunset',5500),room('Penthouse, staffed','The penthouse with a butler, a chef and a boat on call',17000)]},
 vicecity:{name:'The Prancing Pony',icon:'🍺',rooms:[room('A small room off the yard','A narrow bed, a jug of water and the stable yard below',240),room('A front room on the East Road','A wide bed, a fire and the East Road through the window',700),room('The best room over the common room','A feather bed, a private fire and the singing coming up through the boards',2200),room('The two rooms at the top of the stairs','A sitting room and a bedroom, with supper brought up by Nob',8000),room('The whole top floor','Every room up top, Barliman Butterbur’s own cook and Bob at your door',26000)]},
 poppywood:{name:'The Sunset Marquee',icon:'🏨',rooms:[room('Garden room','A king bed and a patio under the palms',260),room('Pool bungalow','A bungalow by the pool, where the musicians stay',750),room('Hills suite','Two rooms, a terrace and the canyon lights at night',2200),room('Penthouse','The top floor, a piano and the whole Strip below',6500),room('The whole top floor','Every suite up top, a chef and a driver on call',20000)]},
};
/** The room you'd get in `cityId` at your star tier, priced by the week. */
for(const c of STREAM_CITIES)if(c.hotel)HOTELS[c.id]=c.hotel;
export function hotelRoom(s,cityId){
 const h=HOTELS[cityId];if(!h)return null;
 const i=Math.max(0,Math.min(h.rooms.length-1,artistTier(s))),r=h.rooms[i];
 // The top two rooms are as good as a penthouse; the rest are as good as an apartment (classic-star homes).
 return {city:cityId,hotel:h.name,icon:h.icon,room:r.name,blurb:r.blurb,nightly:r.rate,rate:r.rate*NIGHTS_PER_WEEK,home:i>=3?'penthouse':'home'};
}
/** The hotel room you're in, if you're staying at a hotel. */
export const hotelStay=s=>s.travel?.stay||null;
function checkIn(s,cityId){
 const r=hotelRoom(s,cityId);if(!r)return null;
 s.player.money-=r.rate;
 s.travel.stay={...r,since:s.week,weeks:1,spent:r.rate};
 return s.travel.stay;
}
function checkOut(s){
 const stay=s.travel.stay;if(!stay)return null;
 s.travel.stay=null;
 return {hotel:stay.hotel,room:stay.room,weeks:stay.weeks,spent:stay.spent};
}

// ---------- where you live ----------
// Wherever you are, you stay somewhere, and that's your residence: a place you rent, the city's hotel, or a home you
// own there (Apps → Shopping → Homes; you pick the city when you buy). Flying to another city asks where you'll stay, and the
// home pin on the map lets you move. Rent is paid a week up front when you move in and then every Next Week. It's always
// taken: if you don't have it, your balance goes below zero and you're in debt (debt left too long brings your
// creditors to court, see classic-drama). Owned homes cost no rent, only their running costs. The studio flat is never
// out of reach, even broke.
export const HOME_IDS=['starter','home','penthouse','mansion','beach','island'];
export const RENTALS=[
 {id:'starter',name:'Loft over the stables',icon:'🛏️',base:350,blurb:'One room of boards and straw over the Prancing Pony’s stables in Bree. Cheap, and never out of reach.'},
 {id:'home',name:'Thatched cottage',icon:'🏡',base:900,blurb:'A cottage off the East Road with a hearth and a front room. Room to have people over.'},
 {id:'penthouse',name:'Merchant’s tower',icon:'🏰',base:4500,blurb:'The top of a merchant’s tower in Novigrad, windows on every side and the harbour at your feet.'},
];
const rentName=r=>`Rent ${/^[aeiou]/i.test(r.name)?'an':'a'} ${r.name.toLowerCase()}`;
/** What renting costs in each city, against Poppywood. */
export const RENT_INDEX={vicecity:1.1,poppywood:1,newyork:1.3,london:1.25,paris:1.05,tokyo:.9,seoul:.75,atlanta:.7,rio:.5,lagos:.45};
/** A week's rent for one of the RENTALS in a city. */
for(const c of STREAM_CITIES)RENT_INDEX[c.id]=c.rent;
export function rentRate(cityId,rentalId){const r=RENTALS.find(x=>x.id===rentalId)||RENTALS[0];return round(r.base*(RENT_INDEX[cityId]??1),10);}
/** The city a home you own is in. Homes bought before you could choose are in your home city. */
export const homeCity=p=>p?.city||HOME_CITY;
/** The homes you own in a city, best first. */
export const homesIn=(s,cityId)=>(s.player?.properties||[]).filter(p=>p.type==='Real Estate'&&homeCity(p)===cityId).sort((a,b)=>homeKind(b.name)-homeKind(a.name)||b.price-a.price);

/**
 * Where you could stay in `cityId`: the homes you own there, the three rentals and the hotel. `spend` is money you'll
 * have paid by then (a plane ticket), so `blocked` says what you can't afford once you land.
 */
export function stayOptions(s,cityId=cityOf(s).id,spend=0){
 const cur=residenceOf(s),money=(s.player?.money||0)-spend;
 const owned=homesIn(s,cityId).map(p=>({kind:'owned',key:`owned:${p.id}`,propertyId:p.id,name:p.name,icon:'🔑',home:HOME_IDS[homeKind(p.name)],rate:0,upkeep:upkeep(s,p),
  blurb:'Your own home. No rent, only its upkeep.'}));
 const rent=RENTALS.map(r=>({kind:'rent',key:`rent:${r.id}`,rental:r.id,name:rentName(r),icon:r.icon,home:r.id,rate:rentRate(cityId,r.id),blurb:r.blurb}));
 const h=hotelRoom(s,cityId);
 const hotel=h?[{kind:'hotel',key:'hotel',name:`${h.hotel}: ${h.room}`,icon:h.icon,home:h.home,rate:h.rate,blurb:`${h.blurb}. Paid by the week, and the room gets better as your name grows.`}]:[];
 return [...owned,...rent,...hotel].map(o=>{
  const current=cur.city===cityId&&cur.key===o.key;
  const free=o.kind==='owned'||o.key==='rent:starter'||current;
  return {...o,current,blocked:!free&&money<o.rate?`You need ${I.money(o.rate)}.`:''};
 });
}
const findStay=(options,choice)=>{const key=typeof choice==='string'?choice:choice?.key||(choice?.kind==='owned'?`owned:${choice.propertyId}`:choice?.kind==='rent'?`rent:${choice.rental||'starter'}`:choice?.kind);return options.find(o=>o.key===key)||null;};
/** Where you'd stay if you don't say: a home you own, else the hotel away from Poppywood, else the studio flat. */
function defaultStay(s,options,cityId){
 return options.find(o=>o.kind==='owned')||(cityId!==HOME_CITY&&options.find(o=>o.kind==='hotel'&&!o.blocked))||options.find(o=>o.key==='rent:starter');
}
const record=(s,cityId,o,{weeks=0,spent=0}={})=>({city:cityId,kind:o.kind,key:o.key,name:o.name,icon:o.icon,propertyId:o.propertyId||null,rental:o.rental||null,home:o.home,rate:o.rate,since:s.week,weeks,spent});
/** Where you live now, filled in for a save from before residences (it isn't written until the game changes). */
export function residenceOf(s){
 const r=s.travel?.residence,here=cityOf(s).id;
 if(r&&r.city===here&&(r.kind!=='hotel'||s.travel.stay)&&(r.kind!=='owned'||(s.player?.properties||[]).some(p=>p.id===r.propertyId)))return r;
 const stay=s.travel?.stay;
 if(stay&&stay.city===here)return {city:here,kind:'hotel',key:'hotel',name:`${stay.hotel}: ${stay.room}`,icon:stay.icon||'🏨',propertyId:null,rental:null,home:stay.home||'home',rate:stay.rate,since:stay.since,weeks:stay.weeks,spent:stay.spent};
 const home=homesIn(s,here)[0];
 if(home)return record(s,here,{kind:'owned',key:`owned:${home.id}`,propertyId:home.id,name:home.name,icon:'🔑',home:HOME_IDS[homeKind(home.name)],rate:0});
 const flat=RENTALS[0];
 return record(s,here,{kind:'rent',key:'rent:starter',rental:flat.id,name:rentName(flat),icon:flat.icon,home:flat.id,rate:rentRate(here,flat.id)});
}

export function ensureTravel(s){
 s.travel=s.travel||{stay:null,flights:0,spent:0};
 // A save from before flights cost anything, already abroad: check in where you are.
 if(!s.travel.stay&&cityOf(s).id!==HOME_CITY&&!s.travel.checked){s.travel.checked=true;const r=hotelRoom(s,cityOf(s).id);if(r)s.travel.stay={...r,since:s.week,weeks:0,spent:0};}
 s.travel.checked=true;
 // Saves from when rent could go unpaid keep `owed` until the next Next Week takes it; `missed` is gone.
 s.travel.owed=s.travel.owed||0;delete s.travel.missed;
 // Homes bought before you picked a city are in Poppywood.
 for(const p of s.player?.properties||[])if(p.type==='Real Estate'&&!p.city)p.city=HOME_CITY;
 // No residence yet, one in another city, or a home you've sold: settle where you are without charging anything.
 const r=residenceOf(s);
 if(r!==s.travel.residence){
  if(s.travel.stay&&r.kind!=='hotel')s.travel.stay=null;
  s.travel.residence={...r};
 }
 return s.travel;
}

/** Move into one of the `stayOptions` in the city you're in now (or `cityId` as you land there). */
function settle(s,cityId,o){
 const left=s.travel.stay?checkOut(s):null,was=s.travel.residence;
 const moved=was&&was.kind==='rent'?{name:was.name,weeks:was.weeks,spent:was.spent}:null;
 let stay=null,paid=0;
 if(o.kind==='hotel'){stay=checkIn(s,cityId);paid=stay.rate;}
 // Rent is a week up front. Broke, the studio flat still lets you in and the week puts you in debt.
 else if(o.kind==='rent'){s.player.money-=o.rate;paid=o.rate;}
 s.travel.residence=record(s,cityId,o,{weeks:o.kind==='owned'?0:1,spent:paid});
 s.travel.spent+=paid;
 return {checkedOut:left,movedOut:moved,stay,residence:s.travel.residence,paid,debt:debtOf(s)};
}
/** Move somewhere else in the city you're in: `choice` is a stayOptions key ("rent:home", "hotel", "owned:<id>"). */
export function moveHome(s,choice){
 I.active(s);ensureTravel(s);
 const cityId=cityOf(s).id,o=findStay(stayOptions(s,cityId),choice)||I.fail('You can\'t stay there.');
 if(o.current)I.fail('You already live there.');
 if(o.blocked)I.fail(o.blocked);
 return settle(s,cityId,o);
}
/** "🔑 Moved into your Malibu Beachfront Estate." */
export function moveSummary(r){
 const o=r.residence,left=r.checkedOut?` Checked out of ${r.checkedOut.hotel}.`:'';
 const what=o.kind==='owned'?`Moved into your ${o.name}. No rent to pay here.`:o.kind==='hotel'?`Checked in at ${o.name} (${I.money(o.rate)} a week).`:`${o.name.replace(/^Rent/,'Rented')} for ${I.money(o.rate)} a week.${r.debt?` You're now ${I.money(r.debt)} in debt.`:''}`;
 return `${o.icon} ${what}${left}`;
}

/** Fly to `to` in `classId` and stay at `choice` (a stayOptions key; a home you own, the hotel or the studio flat if left out). */
export function fly(s,to,classId='economy',choice=null){
 I.active(s);ensureTravel(s);
 if(cityLocked(to))I.fail(`${city(to).name} is a Premium city. Get Premium to travel there.`);
 const option=flightOptions(s,to).find(o=>o.id===classId)||I.fail('That way to fly is not open to you.');
 if(option.blocked)I.fail(option.blocked);
 const options=stayOptions(s,to,option.price);
 const where=choice?findStay(options,choice)||I.fail('You can\'t stay there.'):defaultStay(s,options,to);
 if(where.blocked)I.fail(`You can't afford to stay there. ${where.blocked}`);
 const done=flyTo(s,to);
 s.player.money-=option.price;if(option.energy)s.energy.current=Math.max(0,s.energy.current-option.energy);
 s.travel.flights++;s.travel.spent+=option.price;
 const moved=settle(s,to,where);
 // A paid trip: the flight was free, and the first hotel week goes back to you.
 const trip=option.comped?tripPaid(s,to):null,refund=trip?useTrip(s,trip,moved.stay?moved.stay.rate:0):0;
 if(refund){s.travel.spent-=refund;}
 return {...done,flight:{id:option.id,name:option.name,icon:option.icon,price:option.price,energy:option.energy,hours:option.hours,...(trip?{paidBy:trip.by}:{})},...moved,...(refund?{hotelPaid:refund}:{})};
}
/** "✈️ Flew first class to Tokyo · $7,900. Checked in at Azabu house, The garden rooms ($5,950 a week)." */
export function flightSummary(r){
 const fare=r.flight.paidBy?` · paid by ${r.flight.paidBy}`:r.flight.price?` · ${I.money(r.flight.price)}`:'';
 const tired=r.flight.energy?` · ⚡${r.flight.energy}`:'';
 const left=r.checkedOut?` Checked out of ${r.checkedOut.hotel} after ${r.checkedOut.weeks} week${r.checkedOut.weeks===1?'':'s'} (${I.money(r.checkedOut.spent)}).`:'';
 const o=r.residence;
 const stay=r.stay?` Checked in at ${r.stay.hotel}, ${r.stay.room} (${r.hotelPaid?'first week paid by your host':`${I.money(r.stay.rate)} a week`}).`
  :o?.kind==='owned'?` Home to your ${o.name}.`:o?.kind==='rent'?` ${o.name.replace(/^Rent/,'Renting')} (${I.money(o.rate)} a week).`:'';
 return `${r.flight.icon} ${r.flight.name} to ${r.name}${fare}${tired}.${left}${stay}`;
}

/** How far below zero your money is: 0 when you're not in debt. */
export const debtOf=s=>Math.max(0,-(s.player?.money||0));
/** Next Week: another week at the hotel or in the rental, and any back rent from an old save. Always taken, even into debt. */
export function travelWeek(s,result){
 ensureTravel(s);const t=s.travel,r=t.residence,stay=t.stay;
 if(stay){
  s.player.money-=stay.rate;stay.weeks++;stay.spent+=stay.rate;t.spent+=stay.rate;r.weeks++;r.spent+=stay.rate;
  result.hotel={hotel:stay.hotel,room:stay.room,rate:stay.rate,weeks:stay.weeks,city:city(stay.city).name};
 }
 const rent=r.kind==='rent'?r.rate:0,back=t.owed,due=rent+back;
 if(r.kind==='owned')r.weeks++;
 if(!due)return;
 const where={name:r.kind==='rent'?RENTALS.find(x=>x.id===r.rental)?.name||'Rental':'Back rent',city:city(r.city).name,rate:rent,back};
 s.player.money-=due;t.spent+=due;t.owed=0;
 if(rent){r.weeks++;r.spent+=rent;}
 result.rent={...where,paid:due,debt:debtOf(s)};
}
export {CITIES};
