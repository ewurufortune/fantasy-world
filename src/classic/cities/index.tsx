// The map art for each Classic city (ids from strategy/classic-cities.js). Each city's day and night images, pin
// boxes and traffic loops are rendered by scripts/build-city-map.mjs <id> from scripts/city-map/<id>.js.
// pinAt: where each place's pin floats, over its landmark in the art (map units, 2000x1200). Visual only.
// ground: the colour behind the art while it loads.
import type {ComponentType} from 'react';
import poppywoodMeta from '../../../assets/city/city-map.json';
import {PoppywoodExtras} from './poppywood';
import seoulMeta from '../../../assets/city/seoul/map.json';
import {SeoulExtras} from './seoul';
import londonMeta from '../../../assets/city/london/map.json';
import {LondonExtras} from './london';
import {AtlantaExtras} from './atlanta';
import atlantaMeta from '../../../assets/city/atlanta/map.json';
import tokyoMeta from '../../../assets/city/tokyo/map.json';
import {TokyoExtras} from './tokyo';
import parisMeta from '../../../assets/city/paris/map.json';
import {ParisExtras} from './paris';
import lagosMeta from '../../../assets/city/lagos/map.json';
import {LagosExtras} from './lagos';
import rioMeta from '../../../assets/city/rio/map.json';
import {PIN_AT_RIO,RioExtras} from './rio';
import newyorkMeta from '../../../assets/city/newyork/map.json';
import {NewYorkExtras} from './newyork';
import viceMeta from '../../../assets/city/vicecity/map.json';
import {ViceCityExtras} from './vicecity';
import {STREAM_UI} from './stream';

export type CityExtrasProps={k:number;night:boolean};
export type CityArt={
 day:any;night:any;meta:{pins:Record<string,any>;traffic:any[];cars:{span:number;colors:number;headings?:number;[key:string]:any};runway?:number[][]|null;[key:string]:any};
 /** The moving cars' sprite sheets, rendered from the map camera (see the traffic notes in CityScreens). Poppywood's has 4
  * headings; a city with diagonal or curved roads ships its own 16-heading sheet and sets meta.cars.headings to 16. */
 cars:{day:any;night:any};
 pinAt:Record<string,[number,number]>;ground:{day:string;night:string};
 /** City-specific animation drawn over the art (boats, planes, searchlights). Skipped when Reduce Motion is on. */
 Extras?:ComponentType<CityExtrasProps>;
 /** At most this many moving cars, spread evenly over the traffic loops (a dense street grid would otherwise run 200+). */
 maxCars?:number;
};

// Every city shares the map camera, so they can share Poppywood's car sprites.
// New York's pins sit on each landmark's roof; the label's pin rides lower on its tower so it clears your home's.
const PIN_AT_NEWYORK:Record<string,[number,number]>={arena:[951,696],label:[1120,600],events:[1417,498],court:[680,1020],police:[1296,787],club:[876,1025],studio:[734,658],backlot:[1791,818],yacht:[818,472],jet:[1750,986],home:[1193,441]};
export const CARS={day:require('../../../assets/city/cars-day.webp'),night:require('../../../assets/city/cars-night.webp')};
export const CITY_ART:Record<string,CityArt>={
 vicecity:{day:require('../../../assets/city/vicecity/day.webp'),night:require('../../../assets/city/vicecity/night.webp'),meta:viceMeta as any,
  cars:{day:require('../../../assets/city/vicecity/cars-day.webp'),night:require('../../../assets/city/vicecity/cars-night.webp')},
  pinAt:{designdistrict:[370,72],home:[700,157],club:[601,282],events:[962,229],edgewater:[880,96],frost:[1071,338],bayfront:[1166,420],metromover:[920,384],worldcenter:[770,369],knightcenter:[1060,425],gym:[520,572],police:[700,533],court:[381,403],mia:[150,650],versailles:[321,849],loandepot:[577,905],birdbowl:[300,1048],venetianpool:[880,850],umiami:[1110,962],vizcaya:[1270,664],grovehouse:[1449,756],crandon:[1945,262],jungleisland:[1195,172],yacht:[1352,262],speedway:[1794,984]},
  ground:{day:'#e7dfcb',night:'#0b1630'},Extras:ViceCityExtras,maxCars:60},
 poppywood:{day:require('../../../assets/city/poppywood-day.webp'),night:require('../../../assets/city/poppywood-night.webp'),meta:poppywoodMeta as any,cars:CARS,
  pinAt:{arena:[1000,118],label:[989,336],events:[1296,232],court:[499,392],police:[219,478],club:[672,636],studio:[1290,598],backlot:[1590,452],jet:[1650,904],yacht:[640,1036],home:[677,186],wellness:[1764,248],lantern:[1003,888]},
  ground:{day:'#cfe4d8',night:'#0b1530'},Extras:PoppywoodExtras},
 seoul:{day:require('../../../assets/city/seoul/day.webp'),night:require('../../../assets/city/seoul/night.webp'),meta:seoulMeta as any,
  cars:{day:require('../../../assets/city/seoul/cars-day.webp'),night:require('../../../assets/city/seoul/cars-night.webp')},
  pinAt:{arena:[1636,880],label:[1262,850],events:[1300,410],court:[932,1010],police:[880,462],club:[463,446],studio:[1548,500],backlot:[191,450],jet:[300,960],yacht:[748,690],home:[1186,585]},
  ground:{day:'#cdc8be',night:'#0a1230'},Extras:SeoulExtras},
 london:{day:require('../../../assets/city/london/day.webp'),night:require('../../../assets/city/london/night.webp'),meta:londonMeta as any,
  cars:{day:require('../../../assets/city/london/cars-day.webp'),night:require('../../../assets/city/london/cars-night.webp')},
  pinAt:{arena:[231,130],studio:[533,224],club:[1012,141],home:[641,427],events:[1000,531],court:[1147,380],police:[686,811],label:[446,800],backlot:[184,923],jet:[1443,983],yacht:[1502,706]},
  ground:{day:'#d3cdc0',night:'#141a33'},Extras:LondonExtras},
 atlanta:{day:require('../../../assets/city/atlanta/day.webp'),night:require('../../../assets/city/atlanta/night.webp'),meta:atlantaMeta as any,
  cars:{day:require('../../../assets/city/atlanta/cars-day.webp'),night:require('../../../assets/city/atlanta/cars-night.webp')},
  pinAt:{arena:[745,590],events:[1062,440],label:[1075,150],court:[912,745],police:[425,570],club:[1330,640],studio:[580,262],backlot:[400,880],jet:[1700,925],yacht:[205,1020],home:[1530,100]},
  ground:{day:'#d4cbb9',night:'#0b1530'},Extras:AtlantaExtras,maxCars:50},
 tokyo:{day:require('../../../assets/city/tokyo/day.webp'),night:require('../../../assets/city/tokyo/night.webp'),meta:tokyoMeta as any,
  cars:{day:require('../../../assets/city/tokyo/cars-day.webp'),night:require('../../../assets/city/tokyo/cars-night.webp')},
  pinAt:{arena:[1125,150],label:[700,560],studio:[640,330],club:[382,705],events:[1300,450],backlot:[860,945],jet:[1810,1010],yacht:[1232,1110],police:[790,370],court:[1035,560],home:[150,1010]},
  ground:{day:'#d3d0c9',night:'#0a1230'},Extras:TokyoExtras},
 paris:{day:require('../../../assets/city/paris/day.webp'),night:require('../../../assets/city/paris/night.webp'),meta:parisMeta as any,
  cars:{day:require('../../../assets/city/paris/cars-day.webp'),night:require('../../../assets/city/paris/cars-night.webp')},
  pinAt:{arena:[1822,625],label:[1057,222],events:[593,499],court:[1210,560],police:[1451,746],club:[901,423],studio:[1541,422],backlot:[1756,113],jet:[1703,1024],yacht:[500,723],home:[1083,836]},
  ground:{day:'#cfc5b2',night:'#121c3c'},Extras:ParisExtras},
 lagos:{day:require('../../../assets/city/lagos/day.webp'),night:require('../../../assets/city/lagos/night.webp'),meta:lagosMeta as any,
  cars:{day:require('../../../assets/city/lagos/cars-day.webp'),night:require('../../../assets/city/lagos/cars-night.webp')},
  pinAt:{arena:[561,179],events:[385,373],label:[902,466],court:[673,588],police:[192,561],club:[1086,851],studio:[835,105],backlot:[1672,789],jet:[253,87],yacht:[514,877],home:[1262,394]},ground:{day:'#3e9a9e',night:'#0a1428'},Extras:LagosExtras},
 rio:{day:require('../../../assets/city/rio/day.webp'),night:require('../../../assets/city/rio/night.webp'),meta:rioMeta as any,
  cars:{day:require('../../../assets/city/rio/cars-day.webp'),night:require('../../../assets/city/rio/cars-night.webp')},
  pinAt:PIN_AT_RIO,ground:{day:'#2a8fbf',night:'#0a1430'},Extras:RioExtras},
 newyork:{day:require('../../../assets/city/newyork/day.webp'),night:require('../../../assets/city/newyork/night.webp'),meta:newyorkMeta as any,
  cars:{day:require('../../../assets/city/newyork/cars-day.webp'),night:require('../../../assets/city/newyork/cars-night.webp')},
  pinAt:PIN_AT_NEWYORK,ground:{day:'#d7d1c6',night:'#0b1530'},Extras:NewYorkExtras},
};
// Streamer Life's other cities bring their own map art (./stream.ts).
for(const [id,ui] of Object.entries(STREAM_UI))CITY_ART[id]=ui.art;
export const artFor=(id:string)=>CITY_ART[id]||CITY_ART.vicecity;
