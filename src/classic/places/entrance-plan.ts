// The picture at the top of a place's screen: a still of its entrance, with you arriving. This file works out the shot
// (which street front, where the camera sits, who is outside and how you came) and has no React Native in it, so it can
// be checked and previewed in Node. ./entrance.tsx draws it.
//
// The street fronts are the arrival scene's art (assets/arrivals; Vice City's club, events, court, police, home, mansion,
// island and yacht fronts are rendered by scripts/blender/vice_entrances.py): 1200 × 800 units,
// the pavement from y 440, the kerb at 600, the traffic lane at 706 and the door at x 820. Each visit picks a set-up
// (stepping out of the car, walking up, posing for the press, the entourage, the queue) that suits the place and your
// tier, so no two visits look quite alike. People and cars never cover the building's name.

export const ART_W=1200,ART_H=800,DOOR_X=820,DOOR_Y=446,KERB=600,LANE=706;
/** How much bigger than the arrival scene people are drawn in the still (it reads as a closer photo). */
export const PLAYER_SCALE=1.25,CROWD_SCALE=1.2;
/** Car stills (assets/cars/stills, 768 × 360 crops of cars.riv's artboard): drawn this wide, in art units. */
export const CAR_W=540,CAR_IMG_W=768,CAR_IMG_H=360;
/** The helicopter (vehicle 11 in cars.riv) is drawn this wide in the street, about twice a car as it is in life. Its
 * nose is at 84% of the still's width. */
export const HELICOPTER=11,HELI_W=1000,HELI_NOSE=.84;
/** The airport front (scripts/blender-arrivals/airport.py): your jet's open door, the top step, and where the stairs
 * meet the carpet, in art units; and how tall a person standing in the doorway is drawn. */
export const JET_DOOR={x:808,sill:362,footX:776,footY:453,height:96};
/** The bottom of each vehicle's wheels in its still, in still pixels (their bounding boxes). */
export const CAR_GROUND=[330,335,336,303,303,306,307,348,347,355,356,333];
/** The pose picture (PortraitCache's 484 × 770 Character view): feet at 69% of its height, top of the head at 26%. */
export const POSE_W=484,POSE_H=770,POSE_FEET=.69,POSE_HEAD=.26;
/** A standing silhouette's height on the crowd sheet. */
export const CROWD_STANDING=102;

type Box=[number,number,number,number];// x0, x1, y0, y1
const JET_SIGN:Box=[10,489,59,103],JET_SKY={dusk:'#864dbc',night:'#0b0928'};
/** Each street front: the building's name (and the small signs that go with it), and the sky colour above the art. */
export const FRONTS:Record<string,{sign:Box|null;sky:string;kerb?:'right';
 /** Water or sand where the road would be: nobody drives up. */
 water?:boolean;
 /** The separate signs inside `sign`, when one box round them all would take in the doorway too. */
 parts?:Box[]}>={
 arena:{sign:[150,975,140,310],sky:'#0e0a24'},backlot:{sign:[690,950,140,200],sky:'#0f0d24'},club:{sign:[590,1040,130,195],sky:'#0E1240'},
 court:{sign:[320,875,115,170],sky:'#5E95E6'},events:{sign:[350,960,105,200],sky:'#0E1240'},home:{sign:[680,960,205,248],sky:'#5E95E6'},
 island:{sign:null,sky:'#5E95E6'},label:{sign:[405,1085,110,245],sky:'#281f4a'},
 mansion:{sign:[285,475,195,222],sky:'#5B4BB7'},police:{sign:[215,1100,125,178],sky:'#5E95E6',kerb:'right'},studio:{sign:[250,890,120,212],sky:'#0d0a23'},
 yacht:{sign:[190,460,265,308],sky:'#5E95E6'},
 'atlanta/club':{sign:[625,1005,75,128],sky:'#29204a'},'atlanta/studio':{sign:[605,1028,118,222],sky:'#281f4a'},
 'lagos/club':{sign:[630,1000,180,232],sky:'#0d0a23'},'lagos/studio':{sign:[615,1025,135,202],sky:'#281f4a'},
 'london/club':{sign:[665,975,135,198],sky:'#0d0a23'},'london/studio':{sign:[575,965,145,198],sky:'#50a2d4'},
 'newyork/club':{sign:[630,1002,132,238],sky:'#0d0a23'},'newyork/studio':{sign:[645,990,160,206],sky:'#0e0b23'},
 'paris/club':{sign:[75,965,205,288],sky:'#261d49'},'paris/studio':{sign:[555,945,135,202],sky:'#0d0a23'},
 'poppywood/club':{sign:[415,985,115,228],sky:'#281f4a'},'poppywood/studio':{sign:[595,1038,190,232],sky:'#281f4a'},
 'rio/club':{sign:[645,985,140,238],sky:'#281f4a'},'rio/studio':{sign:[615,1025,115,192],sky:'#3a2760'},
 'seoul/club':{sign:[605,1020,105,212],sky:'#0d0a23'},'seoul/studio':{sign:[565,1072,105,218],sky:'#0d0a23'},
 'tokyo/club':{sign:[465,995,35,420],sky:'#171528',parts:[[465,565,35,420],[645,995,200,240]]},'tokyo/studio':{sign:[605,1102,118,200],sky:'#281f4a'},
 // Streamer Life's Miami: a front of its own for every place (scripts/blender-streamer/fronts.py, emit_fronts.py).
 // streamer-fronts:start
 'vicecity/bayfront':{sign:[299, 601, 377, 407],sky:'#4FA6E0'},
 'vicecity/birdbowl':{sign:[332, 568, 153, 187],sky:'#071430'},
 'vicecity/club':{sign:[334, 606, 141, 195],sky:'#071430'},
 'vicecity/court':{sign:[296, 544, 255, 281],sky:'#4FA6E0'},
 'vicecity/crandon':{sign:[364, 576, 247, 273],sky:'#3F5EA8'},
 'vicecity/designdistrict':{sign:[382, 658, 157, 183],sky:'#4FA6E0'},
 'vicecity/edgewater':{sign:[229, 431, 398, 426],sky:'#3F5EA8'},
 'vicecity/events':{sign:[235, 545, 133, 167],sky:'#3F5EA8'},
 'vicecity/frost':{sign:[289, 511, 287, 313],sky:'#071430'},
 'vicecity/grovehouse':{sign:[243, 497, 287, 313],sky:'#3F5EA8'},
 'vicecity/gym':{sign:[316, 584, 197, 223],sky:'#4FA6E0'},
 'vicecity/home':{sign:[690, 950, 326, 372],sky:'#4FA6E0'},
 'vicecity/island':{sign:[222, 438, 221, 251],sky:'#4FA6E0',water:true},
 'vicecity/jungleisland':{sign:[352, 548, 219, 245],sky:'#4FA6E0'},
 'vicecity/knightcenter':{sign:[279, 521, 96, 124],sky:'#4FA6E0'},
 'vicecity/loandepot':{sign:[254, 506, 162, 190],sky:'#071430'},
 'vicecity/mansion':{sign:[521, 679, 202, 226],sky:'#4FA6E0'},
 'vicecity/metromover':{sign:[246, 414, 388, 412],sky:'#4FA6E0'},
 'vicecity/mia':{sign:[324, 876, 75, 263],sky:'#4FA6E0'},
 'vicecity/police':{sign:[367, 573, 312, 340],sky:'#4FA6E0'},
 'vicecity/speedway':{sign:[259, 541, 101, 139],sky:'#4FA6E0'},
 'vicecity/umiami':{sign:[306, 534, 107, 129],sky:'#4FA6E0'},
 'vicecity/venetianpool':{sign:[388, 572, 238, 262],sky:'#4FA6E0'},
 'vicecity/versailles':{sign:[302, 538, 159, 193],sky:'#071430'},
 'vicecity/vizcaya':{sign:[305, 535, 62, 94],sky:'#3F5EA8'},
 'vicecity/worldcenter':{sign:[433, 767, 148, 182],sky:'#071430'},
 'vicecity/yacht':{sign:[229, 491, 286, 314],sky:'#3F5EA8'},
 // streamer-fronts:end
 // The airports are one Blender render (scripts/blender-arrivals), at dusk or at night: the terminal's name board
 // above your jet's tail.
 ...Object.fromEntries(['jet','poppywood/jet','seoul/jet','atlanta/jet','tokyo/jet','paris/jet','lagos/jet','rio/jet'].map(k=>[k,{sign:JET_SIGN,sky:JET_SKY.dusk}])),
 ...Object.fromEntries(['london/jet','newyork/jet'].map(k=>[k,{sign:JET_SIGN,sky:JET_SKY.night}])),
};
const CITY_ART=new Set(['club','studio','jet']);

/** The street front for a place: the place's own front in its city (Streamer Life's Miami has one for every place),
 * else a city's own club, studio or airport, else the shared front for its kind. */
export function frontFor(place:string,base:string,city:string,home:string){
 // A streamer city's own front for one of its places (src/classic/cities/stream.ts).
 if(FRONTS[`${city}/${place}`])return `${city}/${place}`;
 const art=place==='home'?(({island:'island',mansion:'mansion'} as Record<string,string>)[home]||'home'):base;
 const mine=`${city}/${place==='home'?art:place}`;
 if(FRONTS[mine])return mine;
 const own=place===base&&CITY_ART.has(art)?`${city}/${art}`:'';
 return own&&FRONTS[own]?own:FRONTS[art]?art:'label';
}

export type Setup='car'|'stepOut'|'walk'|'carpet'|'entourage'|'queue'|'jetDoor';
/** One of your poses (PortraitCache's Pose), and where you stand; `height` when you're drawn at another size than
 * the street's (up in your jet's doorway). */
export type PlayerShot={x:number;y:number;flip:boolean;pose:{action:number;at:number};height?:number};
/** A vehicle in the still: which one in cars.riv, its left edge, and how wide it's drawn; `ground` is where its
 * wheels (or skids) touch, when it isn't parked in the traffic lane. */
export type Vehicle={vehicle:number;x:number;width?:number;ground?:number};
/** The ride you arrive in (classic-arrival.js rideOf). */
export type Ride={vehicle:number;kind:'car'|'helicopter'};
export type Person={x:number;y:number;flip:boolean;kind:'fan'|'camera'|'guard'|'door'|'queue';pick:number;flash:boolean;scale:number};
export type EntrancePlan={
 art:string;sky:string;setup:Setup;
 /** The camera: the art's left edge and top in screen points, its scale, and the picture's height. */
 ox:number;oy:number;s:number;height:number;
 player:PlayerShot;people:Person[];
 car:Vehicle|null;
};

// Poses that read as an arrival. Times are when in the move the picture is taken (where the move holds its pose).
const WALKING={action:29,at:.3},WAVE={action:14,at:.85};
const POSING=[{action:48,at:.45},{action:43,at:.45},{action:19,at:.7},{action:38,at:.35},{action:39,at:.35},{action:44,at:.45}];
// Getting out of your ride or standing in your jet's door: a wave, or any of the poses.
const ARRIVING=[WAVE,...POSING];
const CASUAL=[{action:24,at:1},{action:38,at:.35},{action:37,at:1},{action:46,at:.55}];

// By grade, Unknown to S: how many fans and photographers your name draws (Essential Popstar 2.5's arrival numbers).
const FANS=[2,4,6,9,13,18,22],PRESS=[0,0,1,2,4,6,8];
// How each kind of place pulls fans and press, and the set-ups that suit it ([set-up, weight, lowest grade rank]).
type Pick=[Setup,number,number?];
const VENUES:Record<string,{fans:number;press:number;setups:Pick[]}>={
 club:{fans:1,press:1.3,setups:[['queue',3,0],['walk',2],['car',2],['stepOut',2],['carpet',3,3],['entourage',2,4]]},
 arena:{fans:1.25,press:1.1,setups:[['carpet',3,2],['car',2],['stepOut',2],['entourage',2,3],['walk',1]]},
 events:{fans:1.2,press:1.6,setups:[['carpet',4],['stepOut',3],['car',2],['entourage',2,3]]},
 label:{fans:.9,press:.8,setups:[['walk',3],['car',2],['stepOut',2],['entourage',1,4],['carpet',1,4]]},
 studio:{fans:.7,press:.5,setups:[['walk',3],['car',2],['stepOut',2],['entourage',1,4]]},
 backlot:{fans:1.1,press:1,setups:[['walk',2],['car',2],['stepOut',2],['carpet',2,3],['entourage',1,4]]},
 yacht:{fans:1.1,press:1.3,setups:[['walk',3],['car',2],['stepOut',1],['carpet',2,3]]},
 jet:{fans:1,press:1.1,setups:[['walk',3],['car',2],['stepOut',2],['entourage',2,3]]},
 police:{fans:.4,press:1.5,setups:[['walk',2],['car',2],['stepOut',1],['entourage',2]]},
 court:{fans:.6,press:1.6,setups:[['walk',2],['stepOut',2],['car',1],['entourage',3]]},
 home:{fans:0,press:0,setups:[['walk',3],['car',3],['stepOut',2]]},
};

function seeded(seed:number){let v=Math.abs(Math.floor(seed))%2147483646+1;return ()=>(v=v*16807%2147483647)/2147483647;}
/** A person's height standing at depth y in the arrival scene: smaller up by the building, bigger at the kerb. */
export const heightAt=(y:number)=>128*(.82+.5*(y-440)/360);
const overlaps=(a:Box,b:Box)=>a[0]<b[1]&&b[0]<a[1]&&a[2]<b[3]&&b[2]<a[3];

export type EntranceInput={
 place:string;base:string;city:string;home:string;
 /** Your grade's rank, 0 (Unknown) to 6 (S). */
 rank:number;
 /** Your primary ride, or null when you have none and arrive on foot. */
 ride:Ride|null;
 /** Whether you own a plane: at the airport you step out of it. */
 plane:boolean;
 /** Screen width and the status bar's height, in points. */
 width:number;top:number;
 /** Picks this visit's set-up and crowd. */
 seed:number;
 /** A private place (the Linden Wellness Centre): nobody waits outside, there's no doorman and no carpet. */
 quiet?:boolean;
};

/** Works out the whole still for one visit. */
export function planEntrance(input:EntranceInput):EntrancePlan{
 const {place,base,rank,ride,plane,width:W,top,seed}=input;
 const art=frontFor(place,base,input.city,input.home),front=FRONTS[art],sign=front.sign;
 const random=seeded(seed*7919+[...place].reduce((n,c)=>n*31+c.charCodeAt(0),7));
 const venue=VENUES[place==='home'?'home':base]||VENUES.label;
 const water=art==='island'||!!front.water;

 // ---- the camera: the whole name in view with the door right of centre; it never crops into the name ----
 let view=Math.min(ART_W,Math.max(940,sign?sign[1]-sign[0]+80:0));
 let x0=Math.min(ART_W-view,sign?sign[0]-30:ART_W-view);
 if(sign)x0=Math.max(x0,sign[1]+30-view);
 x0=Math.max(0,x0);
 const s=W/view;
 // The name sits clear of the status bar, and of the back button when it's on the left.
 const pad=top*.8,clearTop=top+(sign&&(sign[0]-x0)*s<96?50:12);
 // Past the art's top edge the sky is filled with its colour.
 const yTop=Math.max(-90,Math.min(50,sign?sign[2]-(clearTop-pad)/s:50));
 const height=Math.round(pad+(ART_H-yTop)*s);
 const ox=-x0*s,oy=pad-yTop*s;

 // ---- this visit's set-up ----
 // Pulling up needs a ride of your own; with none you walk up (an entourage walks with you).
 const choices=venue.setups.filter(([id,,min])=>rank>=(min||0)&&!(water&&(id==='car'||id==='stepOut'||id==='entourage'))&&!(id==='queue'&&rank>2)
  &&!(!ride&&(id==='car'||id==='stepOut'))&&!(input.quiet&&id!=='car'&&id!=='stepOut'&&id!=='walk'));
 const total=choices.reduce((n,c)=>n+c[1],0);let roll=random()*total,setup:Setup=choices[0]?.[0]||'walk';
 for(const [id,w] of choices){if((roll-=w)<0){setup=id;break;}}
 // Your own jet at the airport: most visits you're up in its doorway.
 const airport=art.endsWith('jet');
 if(airport&&plane&&random()<.7)setup='jetDoor';

 // How you came: always your primary ride, never one you don't own.
 const byRide=!!ride&&!water&&(setup==='car'||setup==='stepOut'||setup==='entourage');
 const heli=ride?.kind==='helicopter';
 // A car parks short of the carpet, or past it where the street front has its own car there (the precinct's cruiser).
 // The helicopter sets down in the street with its nose short of the carpet, or on the apron at the airport.
 const car:Vehicle|null=!byRide?null:heli?(airport?{vehicle:HELICOPTER,x:20,width:640,ground:520}:{vehicle:HELICOPTER,x:DOOR_X-90-HELI_W*HELI_NOSE,width:HELI_W})
  :{vehicle:ride!.vehicle,x:front.kerb==='right'?DOOR_X+90:DOOR_X-70-CAR_W};

 // ---- you ----
 const pickOf=<T,>(list:T[])=>list[Math.floor(random()*list.length)];
 let player:PlayerShot;
 // Stepping out: just out of the driver's door, on the street side, the car behind you.
 if(setup==='jetDoor')player={x:JET_DOOR.x,y:JET_DOOR.sill,flip:random()<.5,pose:pickOf(ARRIVING),height:JET_DOOR.height};
 // Out of the helicopter: on the kerb just past its nose (on the carpet at the airport).
 else if(car?.vehicle===HELICOPTER&&setup!=='entourage')player=airport?{x:JET_DOOR.footX+20,y:560,flip:random()<.5,pose:pickOf(ARRIVING)}
  :{x:car.x+HELI_W*HELI_NOSE+70,y:648,flip:true,pose:pickOf(ARRIVING)};
 else if(setup==='stepOut')player={x:car!.x+CAR_W*.58,y:742,flip:false,pose:pickOf(ARRIVING)};
 else if(setup==='car')player={x:front.kerb==='right'?DOOR_X+24:DOOR_X-24,y:618,flip:random()<.5,pose:pickOf(ARRIVING)};
 else if(setup==='walk')player={x:water?DOOR_X:640+random()*40,y:water?560:572,flip:false,pose:WALKING};
 else if(setup==='carpet')player={x:DOOR_X+(random()-.5)*16,y:532,flip:random()<.5,pose:pickOf(POSING)};
 else if(setup==='entourage')player={x:DOOR_X-6,y:566,flip:random()<.5,pose:random()<.4?WALKING:pickOf(POSING)};
 else player={x:600,y:512,flip:random()<.5,pose:pickOf(CASUAL)};

 // ---- who's outside ----
 const people:Person[]=[];
 const add=(p:Omit<Person,'pick'|'flash'|'scale'>&{scale?:number;flash?:boolean})=>people.push({pick:random(),flash:false,scale:1,...p});
 // The doorman at the clubs, the label, the hotel and the halls.
 if(!input.quiet&&(['club','label','events','arena','backlot'].includes(base)||art==='home'))add({x:DOOR_X+92,y:468,flip:true,kind:'door'});
 // Your crew at the foot of your jet's stairs.
 if(setup==='jetDoor'){add({x:JET_DOOR.footX-58,y:JET_DOOR.footY+14,flip:false,kind:'guard'});add({x:JET_DOOR.footX+62,y:JET_DOOR.footY+18,flip:true,kind:'guard'});}
 if(setup==='entourage'){add({x:player.x-66,y:player.y+18,flip:false,kind:'guard',scale:1.12});add({x:player.x+70,y:player.y+22,flip:true,kind:'guard',scale:1.12});}
 if(setup==='queue')for(let i=0;i<7;i++)add({x:560-i*50+(random()-.5)*10,y:506+(i%2)*10,flip:false,kind:'queue'});
 if(setup==='queue')people.forEach(p=>{if(p.kind==='queue'&&Math.abs(p.x-player.x)<30)p.x-=40;});

 const shyness=setup==='walk'||setup==='queue'?.6:1;
 let fans=Math.round(FANS[rank]*venue.fans*shyness*(.8+random()*.4));
 // At home only the odd photographer waits, and only once you're famous.
 let press=place==='home'?(rank>=4?1+Math.floor(random()*2):0):Math.round((PRESS[rank]+(setup==='carpet'?2:0))*venue.press);
 if(place==='home')fans=0;
 if(input.quiet){fans=0;press=0;}
 // Photographers line the carpet at the front when you pose on it; everyone else waits behind the ropes.
 if(setup==='carpet'&&press>0){
  const front=[[700,610,false],[948,612,true],[662,642,false],[990,646,true],[730,662,false],[920,668,true]] as const;
  for(const [x,y,flip] of front.slice(0,Math.min(press,6))){add({x,y,flip,kind:'camera',flash:random()<.55});press--;}
 }
 const spots:{x:number;y:number;facing:number}[]=[];
 for(let row=0;row<3;row++){const y=480+row*38,stagger=row%2?28:0;
  if(setup!=='queue')for(let x=704-stagger;x>60;x-=56)spots.push({x:x+(random()-.5)*12,y,facing:1});
  for(let x=950+stagger;x<1170;x+=56)spots.push({x:x+(random()-.5)*12,y,facing:-1});}
 spots.sort((a,b)=>Math.abs(a.x-DOOR_X)+(a.y-480)*1.4-(Math.abs(b.x-DOOR_X)+(b.y-480)*1.4));
 const every=Math.max(1,Math.round((fans+press)/Math.max(1,press)));let placedFans=0,placedPress=0;
 for(const spot of spots){
  if(placedFans>=fans&&placedPress>=press)break;
  // Clear of where you stand.
  if(Math.abs(spot.x-player.x)<46&&Math.abs(spot.y-player.y)<70)continue;
  // Clear of your jet's stairs, so the crowd doesn't hide you coming down them.
  if(setup==='jetDoor'&&Math.abs(spot.x-JET_DOOR.footX)<230)continue;
  const camera=placedPress<press&&(placedFans>=fans||(placedFans+placedPress)%every===every-1);
  if(camera)placedPress++;else placedFans++;
  add({x:spot.x,y:spot.y,flip:spot.facing<0,kind:camera?'camera':'fan',flash:camera&&random()<.45});
 }

 // ---- nothing covers the name ----
 const names=front.parts||(sign?[sign]:[]);
 const kept=people.filter(p=>{const h=heightAt(p.y)*CROWD_SCALE*p.scale*1.25;return !names.some(n=>overlaps([p.x-h*.25,p.x+h*.25,p.y-h,p.y],n));});
 return {art,sky:front.sky,setup,ox,oy,s,height,player,people:kept,car};
}

/** Where the pose picture goes, in art units: its box, given where your feet are. */
export function playerBox(p:PlayerShot){
 const h=p.height??heightAt(p.y)*PLAYER_SCALE,boxH=h/(POSE_FEET-POSE_HEAD),boxW=boxH*POSE_W/POSE_H;
 return {left:p.x-boxW/2,top:p.y-boxH*POSE_FEET,width:boxW,height:boxH,figure:h};
}
/** Where a car still goes, in art units. */
export function carBox(car:Vehicle){
 const w=car.width??CAR_W,k=w/CAR_IMG_W,h=CAR_IMG_H*k;
 return {left:car.x,top:(car.ground??LANE+30)-(CAR_GROUND[car.vehicle]??330)*k,width:w,height:h};
}
