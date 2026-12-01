// Building blocks for Streamer Life's cities beyond Miami (see index.js). Same shapes as classic-cities.js's move() and
// opp() and classic-data/vice-city.js's, so classic-star.js reads them like any others. This file imports nothing from
// the game, so a city file can use it without an import cycle.

const GRADES=['D','C','B','A','S'];
const XP=[40,90,180,320,500];
/** One of a city's own actions at one of its places. Every action in a streamer city is a stream (classic-stream.js).
 * `followers` opens it later; `hype` makes it a bigger stream. */
export function move(cityId,place,key,stat,name,seen,kit,{needs='',opportunities=[],restHours=24,minutes=90,cost=[0,0,0,0,0],pay=[0,0,0,0,0],followers=0,hype=0}={}){
 return {id:`${place}.${key}`,city:cityId,place,stat,name,seen,kit,needs,opportunities,restHours,minutes,cost,pay,
  ...(followers?{followers}:{}),...(hype?{hype}:{})};
}
/** One of a city's own opportunities, tied to one of its places. `names` and `cash` run D to S. */
export function opp(cityId,id,place,stat,{blurb,caller='',kit,minutes=150,names,cash=[0,0,0,0,0],cost=[0,0,0,0,0],leadsTo=[],did,contactLine='',call=''}){
 return {id,city:cityId,place,stat,blurb,call,career:'',kit,caller,showMinutes:minutes,contacts:[],contactLine,did,leadsTo,
  tiers:names.map((name,i)=>({name,grade:GRADES[i],xp:[{stat,amount:XP[i]}],cash:cash[i],cost:cost[i]}))};
}
/** An opportunity an action can lead to, with its chance. */
export const op=(id,chance)=>({id,chance});

/**
 * A streamer city, checked so a typo shows up when the game loads rather than in a player's career.
 * Fields:
 *  id, name, region            internal id (sl_<city>), the name players see, the country under it in Travel
 *  places                      the city's own names for the shared places it keeps: {home, club, events, ...}
 *                              (each {name, blurb}); `hide` lists shared places the city doesn't have
 *  unique                      the city's own places: {id, name, icon, color, at:[x,y], like, room, blurb, moves}
 *  opportunities               the city's own opportunities (opp() above), each tied to one of its places
 *  hosts                       where Miami's everyday streamer opportunities (sl-collab, sl-brand...) happen in this
 *                              city: {[opportunityId]: placeId}, with `default` for the rest
 *  renames                     this city's titles for those everyday opportunities: {[opportunityId]: {names:[5], blurb}}
 *  people, hangouts            the city's locals (rows like classic-data/vice-people.js) and where each crowd hangs out
 *  looks, hair                 {key: rig look} to hand-dress someone, or {key: n} to take a later roll of the outfit
 *                              generator; `hair` limits the generator's hair colours (rig hairColor values), and
 *                              `dress(look)` turns down rolls that don't fit the city (the generator rolls again)
 *  hours                       flight hours to other cities: {vicecity: 12, sl_london: 6}
 *  hotel, rent                 the hotel for visitors ({name, icon, rooms}) and rent compared with Poppywood (1 = same)
 *  swaps                       [[RegExp, text]] applied to any Miami wording read in this city
 *  homeRoom                    the room (an sl-... id from the city's UI file) that actions at home play in, if the
 *                              city has its own; otherwise home plays in the shared living room
 */
export function defineCity(c){
 if(!/^sl_[a-z]+$/.test(c.id))throw new Error(`Streamer city ids look like sl_lagos, not ${c.id}`);
 const own=new Set((c.unique||[]).map(p=>p.id));
 for(const p of c.unique||[]){
  if(!p.name||!p.at)throw new Error(`${c.id}: place ${p.id} needs a name and a pin (at)`);
  for(const m of p.moves||[])if(m.city!==c.id||m.place!==p.id)throw new Error(`${c.id}: action ${m.id} belongs to another place`);
 }
 if(c.homeRoom&&!/^sl-/.test(c.homeRoom))throw new Error(`${c.id}: homeRoom is one of the city's rooms (sl-...), not ${c.homeRoom}`);
 if(!c.hotel)throw new Error(`${c.id}: a city needs a hotel for visitors ({name, icon, rooms})`);
 for(const o of c.opportunities||[])if(o.city!==c.id)throw new Error(`${c.id}: opportunity ${o.id} belongs to another city`);
 for(const [id,pl] of Object.entries(c.hosts||{}))if(!own.has(pl)&&!(c.places||{})[pl])throw new Error(`${c.id}: host ${id} → ${pl} isn't a place here`);
 return {region:'',places:{},hide:[],unique:[],opportunities:[],hosts:{},renames:{},people:[],hangouts:{},hours:{},hotel:null,rent:1,swaps:[],looks:{},hair:null,dress:null,homeRoom:null,...c};
}
