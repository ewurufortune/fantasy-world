export function stickVector(dx,dy){
 const distance=Math.hypot(dx,dy),strength=Math.min(1,distance/42);
 if(strength<.15)return {x:0,y:0,running:false};
 return {x:dx/Math.max(distance,42),y:dy/Math.max(distance,42),running:strength>.72};
}
export function moveInStudio(position,input,seconds){
 const speed=input.running?260:110;
 return {x:Math.max(100,Math.min(1800,position.x+input.x*speed*seconds)),y:Math.max(880,Math.min(1010,position.y+input.y*speed*seconds))};
}
export function nearRecordingChair(position,chair){return Math.hypot(position.x-chair.x,position.y-chair.y)<=200;}

/** Keep the authored furniture/NPC arrangement on either side of the player.
 * Seated actors inherit their next prop's depth instead of their oversized Rive bounds.
 * @param {string[]} order
 * @param {{name:string,y:number,height:number}[]} props
 * @param {number} playerY
 * @returns {string[]}
 */
export function studioDrawOrder(order,props,playerY){
 const bottoms=Object.fromEntries(props.map(prop=>[prop.name,prop.y+prop.height]));
 const fixed=order.filter(name=>name!=='@maya');
 const depths=fixed.map((name,index)=>{
  if(bottoms[name]!==undefined)return bottoms[name];
  const next=fixed.slice(index+1).find(item=>bottoms[item]!==undefined);
  const previous=fixed.slice(0,index).reverse().find(item=>bottoms[item]!==undefined);
  return next?bottoms[next]:previous?bottoms[previous]:0;
 });
 return [...fixed.filter((_,i)=>depths[i]<=playerY),'@maya',...fixed.filter((_,i)=>depths[i]>playerY)];
}

/** Standing scenes use each actor's feet as their floor depth. Seated scenes
 * keep the calibrated chair/table order instead of using the full Rive canvas.
 * @param {string[]} order
 * @param {{name:string,y:number,height:number}[]} props
 * @param {{cast:string,y:number,size:number,seated:boolean}[]} seats
 * @returns {string[]}
 */
export function standingSceneDrawOrder(order,props,seats){
 if(seats.some(seat=>seat.seated))return order;
 const bottoms=Object.fromEntries(props.map(prop=>[prop.name,prop.y+prop.height]));
 const feet=Object.fromEntries(seats.map(seat=>['@'+seat.cast,seat.y+1238*seat.size]));
 return order.map((name,index)=>({name,index,depth:feet[name]??bottoms[name]??0}))
  .sort((a,b)=>a.depth-b.depth||a.index-b.index).map(item=>item.name);
}

/** Keep each location's calibrated standing height and scale. Only group actors horizontally.
 * @param {import('./location-layouts').Seat[]} seats
 * @param {import('./location-layouts').CastId[]} ids
 * @returns {import('./location-layouts').Seat[]}
 */
export function standingStorySeats(seats,ids,center=1037,spacing,stretch=1){
 const standing=seats.filter(s=>!s.seated);
 const reference=standing[0]??seats[0];
 // `stretch` widens the usual gap (the deed scenes stand a sword's length apart).
 const gap=(spacing??180*(reference.size/.6))*stretch;
 return ids.map((id,index)=>{
  const authored=seats.find(s=>s.cast===id);
  const calibration=authored&&!authored.seated?authored:reference;
  return {...calibration,cast:id,label:authored?.label??'Guest',seated:false,
   x:center+(index-(ids.length-1)/2)*gap-396*calibration.size,
   flip:id!=='maya'};
 });
}
