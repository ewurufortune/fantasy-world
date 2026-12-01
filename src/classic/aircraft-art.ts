import {luxuryFinishes} from '../luxury-finishes';

// The picture for each aircraft in the Luxury Store, listed in store (price) order so neighbours differ.
// Most use the store's two original jet paintings in different colourways: the seven finishes in
// src/luxury-finishes.ts plus emerald, violet and copper (scripts/build-aircraft-colourways.py).
// Three Blender renders (scripts/blender-aircraft) stay where the originals don't fit: the
// turboprop ATR 72 and the airliners 737 MAX and A380. 2.5's helicopter and private jet keep their own art.
const pj=luxuryFinishes['private-jet'],fj=luxuryFinishes['flagship-jet'];
export const AIRCRAFT_ART:Record<string,number>={
 'Cessna 152':pj.ruby,
 'Piper Seneca V':pj.sapphire,
 'Piper M600':pj.gold,
 'HondaJet Elite':pj.rose,
 'Beechcraft King Air 350i':require('../../assets/luxury/aircraft/private-jet-emerald.png'),
 'Pilatus PC-24':pj.graphite,
 'ATR 72-600':require('../../assets/luxury/aircraft/atr-72-600.png'),
 'Cessna Citation Longitude':require('../../assets/luxury/aircraft/private-jet-violet.png'),
 'De Havilland Canada Dash 8-400':require('../../assets/luxury/aircraft/private-jet-copper.png'),
 'Bombardier CRJ900':fj.turquoise,
 'Embraer Lineage 1000E':fj.ruby,
 'Dassault Falcon 8X':pj.turquoise,
 'Gulfstream G650':fj.gold,
 'Bombardier Global 7500':fj.graphite,
 'Airbus A320neo':fj.sapphire,
 'Boeing 737 MAX':require('../../assets/luxury/aircraft/boeing-737-max.png'),
 'Boeing 787 Dreamliner':fj.pearl,
 'Airbus A350':require('../../assets/luxury/aircraft/flagship-jet-emerald.png'),
 'Boeing 747-8':fj.rose,
 'Airbus A380':require('../../assets/luxury/aircraft/airbus-a380.png'),
};
