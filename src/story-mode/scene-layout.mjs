import {standingStorySeats} from '../studio-movement.mjs';
/** Story scenes explicitly select furniture seating or a clear standing floor position.
 * Keep seated prop order authored: a table covers legs, a chair stays behind its occupant.
 * Standing scenes are subsequently sorted by feet/prop bottoms by standingSceneDrawOrder.
 */
export function questSceneLayout(base,setup,count=2){
 if(base.label==='Café / restaurant'&&count===3&&setup!=='quest-standing')return {...base,seats:[
  ...base.seats,
  {...base.seats[0],cast:'guest',label:'Second guest',x:565,chair:'Guest chair middle'},
 ],order:['Guest chair left','Guest chair right','Guest chair middle','@maya','@jordan','@guest','Cafe table']};
 if(base.label==='Living room'&&count===3&&setup!=='quest-standing')return {...base,seats:[
  {...base.seats[0],x:190},
  {...base.seats[1],x:500},
  {...base.seats[1],cast:'guest',label:'Second guest',x:810},
 ],order:base.order.flatMap(name=>name==='@jordan'?[name,'@guest']:[name])};
 // The publicist stands beside the podcast desk; the two microphones retain
 // their existing guest/host chairs instead of inventing a third seat.
 if(base.label==='Radio / podcast'&&count===3&&setup!=='quest-standing')return {...base,seats:[...base.seats,
  {cast:'guest',label:'Publicist',x:1430,y:105,size:.75,seated:false,flip:true},
 ],order:[...base.order,'@guest']};
 if(setup==='rooftop-meeting')return {...base,seats:[
  {cast:'maya',label:'Player',x:83,y:340,size:.7,seated:true,flip:false},
  {cast:'jordan',label:'Guest',x:323,y:340,size:.7,seated:true,flip:true},
  {cast:'guest',label:'Guest',x:563,y:340,size:.7,seated:true,flip:true},
 ],order:['Party bar','Lounge sofa','@maya','@jordan','@guest','Coffee table']};
 if(setup!=='quest-standing')return base;
 const ids=['maya','jordan','guest'];
 if(count>ids.length)throw Error('A quest scene needs an authored layout for more than three people.');
 // The Rive artboard contains transparent margins. Keep the room’s tested body
 // height/scale rather than pretending the artboard bottom is the visible floor.
 const center=base.label==='Rehearsal room'?(count===3?500:420):1037;
 const seats=standingStorySeats(base.seats,ids.slice(0,count),center,count===3?240:undefined);
 return {...base,seats,order:[...base.order.filter(n=>!n.startsWith('@')),...seats.map(s=>'@'+s.cast)]};
}

/** The third café guest gets a real chair, behind their body and the table. */
export function questSceneAssets(assets,location,setup,count){
 if(location!=='cafe'||count!==3||setup==='quest-standing')return assets;
 const chair=assets.find(a=>a.name==='Guest chair left');
 return chair?[...assets,{...chair,name:'Guest chair middle',x:chair.x+405}]:assets;
}
