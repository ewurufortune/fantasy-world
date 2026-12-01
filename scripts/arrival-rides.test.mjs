// Entrances show you arriving only in a vehicle you own: your primary ride (a car or the helicopter), your own jet at
// the airport, or nothing (on foot). Run: node --experimental-strip-types --test scripts/arrival-rides.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import {rideOf,ridesOf,ownsPlane,setPrimaryRide,HELICOPTER} from '../strategy/classic-arrival.js';
import {VEHICLES_25} from '../strategy/classic-data/vehicles.js';
import {planEntrance,carBox,HELI_W,CAR_W,JET_DOOR} from '../src/classic/places/entrance-plan.ts';

const item=id=>({...VEHICLES_25.find(v=>v.id===id),id:`lx-${id}`});
const game=(...ids)=>({player:{properties:ids.map(item)}});
const PLACES=[['club','club'],['events','events'],['label','label'],['studio','studio'],['jet','jet'],['police','police'],['home','home']];
function visits(input,n=300){
 const out=[];
 for(const [place,base] of PLACES)for(let seed=1;seed<=n;seed++)out.push(planEntrance({place,base,city:'poppywood',home:'home',rank:4,width:390,top:47,seed,...input}));
 return out;
}

test('the primary ride defaults to your priciest car, then the helicopter, then on foot', ()=>{
 assert.equal(rideOf(game()),null);
 assert.equal(rideOf(game('street-coupe','supercar-red')).name,'Red supercar');
 assert.equal(rideOf(game('helicopter')).kind,'helicopter');
 assert.equal(rideOf(game('helicopter','street-coupe')).name,'Street coupe');
 assert.equal(rideOf(game('jet')),null,'a plane is never the primary ride');
 assert.ok(ownsPlane(game('jet')));
 assert.ok(!ownsPlane(game('helicopter')));
});

test('you can make any car or the helicopter your primary ride, but not a plane or something you sold', ()=>{
 const g=game('supercar-red','street-coupe','helicopter','jet');
 setPrimaryRide(g,'lx-helicopter');
 assert.equal(rideOf(g).vehicle,HELICOPTER);
 setPrimaryRide(g,'lx-street-coupe');
 assert.equal(rideOf(g).name,'Street coupe');
 assert.throws(()=>setPrimaryRide(g,'lx-jet'));
 g.player.properties=g.player.properties.filter(p=>p.id!=='lx-street-coupe');
 assert.equal(rideOf(g).name,'Red supercar','a sold primary falls back to the priciest car');
 assert.deepEqual(ridesOf(g).map(r=>r.kind),['car','helicopter']);
});

test('with no ride you never arrive in a car', ()=>{
 for(const p of visits({ride:null,plane:false}))assert.equal(p.car,null,`${p.art} ${p.setup}`);
});

test('with a car, the only car ever shown is yours', ()=>{
 const shown=new Set(visits({ride:{vehicle:4,kind:'car'},plane:false}).filter(p=>p.car).map(p=>p.car.vehicle));
 assert.deepEqual([...shown],[4]);
});

test('the helicopter is drawn about twice as big as a car, and lands on the apron at the airport', ()=>{
 const plans=visits({ride:{vehicle:HELICOPTER,kind:'helicopter'},plane:false}).filter(p=>p.car);
 assert.ok(plans.length);
 for(const p of plans){
  assert.equal(p.car.vehicle,HELICOPTER);
  if(p.art.endsWith('jet'))assert.ok(p.car.ground<600,'on the apron');
  else assert.ok(carBox(p.car).width>=CAR_W*1.8);
 }
 assert.ok(HELI_W>=CAR_W*1.8);
});

test('owning a plane puts you in its doorway at the airport, and only there', ()=>{
 const plans=visits({ride:null,plane:true});
 const door=plans.filter(p=>p.setup==='jetDoor');
 assert.ok(door.length>100);
 for(const p of door){assert.ok(p.art.endsWith('jet'));assert.equal(p.player.x,JET_DOOR.x);assert.equal(p.car,null);}
 assert.ok(!visits({ride:null,plane:false}).some(p=>p.setup==='jetDoor'));
});

test('you strike different poses from visit to visit, whatever you arrive in', ()=>{
 for(const ride of [{vehicle:HELICOPTER,kind:'helicopter'},{vehicle:4,kind:'car'}]){
  const poses=new Set(visits({ride,plane:true}).filter(p=>p.car||p.setup==='jetDoor').map(p=>p.player.pose.action));
  assert.ok(poses.size>=5,`${ride.kind}: only ${[...poses]}`);
 }
});
