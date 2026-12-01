// Classic mode: your ride, from Essential Popstar 2.5 (src/arrivals there). The vehicles you own that a place's
// entrance can show you arriving in: your cars, drawn as the nearest vehicle in cars.riv, and the helicopter. You pick
// one as your primary ride in Lifestyle → Collection (the garage); until you do, it's your priciest car. A plane
// can't pull up at a club, so planes are never the primary: owning one puts you at the top of your own jet's stairs
// at the airport. With no vehicle you arrive on foot, never in a car you don't own. The Luxury Store shows a car
// pulling up when you buy it.

// The vehicles in cars.riv's "Car" artboard (2.5's catalog `rive` numbers).
export const VEHICLES=['Street coupe','Silver sport coupe','Sports coupe','Orange supercar','Red supercar','Hypercar','Red hypercar','Luxury SUV','Green luxury SUV','White Sprinter van','Sprinter van','Helicopter'];
export const HELICOPTER=11;
// Cars bought from 2.5's catalog carry their vehicle (`rive`); EP1's car makes, from older saves, are drawn as the nearest one.
/** @type {[RegExp,number][]} */
const CAR_LOOKS=[[/bugatti|koenigsegg|pagani/i,5],[/ferrari/i,4],[/lamborghini|mclaren/i,3],[/escalade|xc90|g-wagon|g63/i,7],[/range rover|urus|cullinan/i,8],
 [/porsche|aston|acura|mustang|jaguar|bmw m|audi r8|amg gt|lexus lc|infiniti/i,1],[/./,0]];
export function vehicleFor(name){return CAR_LOOKS.find(([re])=>re.test(name||''))[1];}

const isHelicopter=p=>p.type==='Aircrafts'&&(p.rive===HELICOPTER||/helicopter/i.test(p.name||''));
/** A plane of yours (anything in Aircrafts but the helicopter). */
export const isPlane=p=>p.type==='Aircrafts'&&!isHelicopter(p);
/** The cars.riv vehicle a car or the helicopter is drawn as. Sports cars of 190k and up draw the newer coupe. */
function vehicleOf(p){
 if(isHelicopter(p))return HELICOPTER;
 const v=p.rive??vehicleFor(p.name);
 return p.rive==null&&v===1&&p.price>=190000?2:v;
}
/** Every vehicle of yours that can be your primary ride: your cars, priciest first, then the helicopter. */
export function ridesOf(s){
 return (s.player?.properties||[]).filter(p=>p.type==='Cars'||isHelicopter(p))
  .sort((a,b)=>(isHelicopter(a)?1:0)-(isHelicopter(b)?1:0)||b.price-a.price)
  // Older saves' cars have no id; their name stands in for one.
  .map(p=>({id:p.id??`name:${p.name}`,name:p.name,vehicle:vehicleOf(p),kind:isHelicopter(p)?'helicopter':'car'}));
}
/** How you get about: the primary ride you picked, else your priciest car, else the helicopter, else on foot (null). */
export function rideOf(s){const rides=ridesOf(s);return rides.find(r=>r.id===s.player?.primaryRide)||rides[0]||null;}
/** Whether you own a plane, which you step out of at the airport. */
export const ownsPlane=s=>(s.player?.properties||[]).some(isPlane);
/** Makes one of your cars, or the helicopter, the ride every entrance shows you arriving in. */
export function setPrimaryRide(s,id){
 const ride=ridesOf(s).find(r=>r.id===id);
 if(!ride)throw new Error('That isn’t one of your vehicles.');
 s.player.primaryRide=id;return ride;
}
