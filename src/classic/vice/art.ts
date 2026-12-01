import type {ImageSourcePropType} from 'react-native';
import {CREW_FACES} from './crew-faces';

// Where Vice City's illustrations plug in. Every <ArtSlot name="…"> on screen looks its name up here.
// The final art comes the same way Popstar 2's does: Blender renders exported as PNG/JPG into assets/vice/,
// and Rive (.riv) files for anything that moves, played through the bundled Rive runtime (see src/Character.tsx
// for native and src/Character.web.tsx for the web). Until a slot has art it draws a quiet matte panel, so the
// layout is final and only the picture is missing.
//
// To add art:  'op.club': {image: require('../../../assets/vice/op-club.png')}
// For motion:  'op.boat': {image: require(…poster.png), rive: require('../../../assets/vice/op-boat.riv')}
export type ViceArt={image?:ImageSourcePropType;rive?:number};
// Blender renders from scripts/blender-vice/operations.py (night: op-<scene>, the morning after: day-<scene>; the kinds reuse the scenes that fit: the marina for the drug trade, the bodega for protection, the dock for heists) and crew
// faces baked from the character rig by scripts/build-vice-faces.mjs.
export const VICE_ART:Record<string,ViceArt>={
 // Operations, one per kind (strategy/classic-operations.js OPERATION_KINDS).
 'op.drugs':{image:require('../../../assets/vice/op-boat.webp')},
 'op.club':{image:require('../../../assets/vice/op-club.webp')},
 'op.racket':{image:require('../../../assets/vice/op-dice.webp')},
 'op.cars':{image:require('../../../assets/vice/op-cars.webp')},
 'op.gambling':{image:require('../../../assets/vice/op-cards.webp')},
 'op.heist':{image:require('../../../assets/vice/op-warehouse.webp')},
 'op.laundering':{image:require('../../../assets/vice/op-condos.webp')},
 // The morning after: the same places by daylight, printed flat on Sun Paper. day.invoice is the marina.
 'day.drugs':{image:require('../../../assets/vice/day-boat.webp')},
 'day.club':{image:require('../../../assets/vice/day-club.webp')},
 'day.racket':{image:require('../../../assets/vice/day-dice.webp')},
 'day.cars':{image:require('../../../assets/vice/day-cars.webp')},
 'day.gambling':{image:require('../../../assets/vice/day-cards.webp')},
 'day.heist':{image:require('../../../assets/vice/day-warehouse.webp')},
 'day.laundering':{image:require('../../../assets/vice/day-condos.webp')},
 'day.invoice':{image:require('../../../assets/vice/day-boat.webp')},
 // Streamer Life's Live tab: the Going Live rooms flattened by scripts/build-live-art.py.
 'live.hero':{image:require('../../../assets/vice/live-hero.webp')},
 'live.premiere':{image:require('../../../assets/vice/live-premiere.webp')},
 'live.irl24':{image:require('../../../assets/vice/live-irl24.webp')},
 'live.charity':{image:require('../../../assets/vice/live-charity.webp')},
 'live.subathon':{image:require('../../../assets/vice/live-subathon.webp')},
 'live.fightcard':{image:require('../../../assets/vice/live-fightcard.webp')},
 'live.festival':{image:require('../../../assets/vice/live-festival.webp')},
 'live.chart':{image:require('../../../assets/vice/live-chart.webp')},
 'live.rival':{image:require('../../../assets/vice/live-rival.webp')},
 'live.deals':{image:require('../../../assets/vice/live-deals.webp')},
 // Crew portraits: crew.<id> (ids from strategy/classic-data/crew.js).
 ...Object.fromEntries(Object.entries(CREW_FACES).map(([id,image])=>[`crew.${id}`,{image}])),
};
export const artFor=(name:string):ViceArt|undefined=>VICE_ART[name];
