import {luxuryFinishes} from '../luxury-finishes';

// The picture for each aircraft in the Luxury Store, listed in store (price) order so neighbours differ.
// Most use the store's two original jet paintings in different colourways: the seven finishes in
// src/luxury-finishes.ts plus emerald, violet and copper (scripts/build-aircraft-colourways.py).
// Three Blender renders (scripts/blender-aircraft) stay where the originals don't fit: the
// turboprop ATR 72 and the airliners 737 MAX and A380. 2.5's helicopter and private jet keep their own art.
const pj=luxuryFinishes['private-jet'],fj=luxuryFinishes['flagship-jet'];
export const AIRCRAFT_ART:Record<string,number>={
 'Secondhand Shooting Star broom':pj.ruby,
 'Comet 260 broom':pj.sapphire,
 'Cleansweep Eleven broom':pj.gold,
 'Firebolt broom':pj.rose,
 'Nimbus 2000 broom':require('../../assets/luxury/aircraft/private-jet-emerald.png'),
 'Nimbus 2001 broom':pj.graphite,
 'Thestral-drawn carriage':require('../../assets/luxury/aircraft/atr-72-600.png'),
 'Firebolt Supreme broom':require('../../assets/luxury/aircraft/private-jet-violet.png'),
 'Pair of thestrals':require('../../assets/luxury/aircraft/private-jet-copper.png'),
 'Royal flying carpet from Tashbaan':fj.turquoise,
 'Thestral team and black carriage':fj.ruby,
 'Hippogriff from Hagrid’s paddock':pj.turquoise,
 'Flying carpet woven in Calormen':fj.gold,
 'Beauxbatons carriage and twelve winged horses':fj.graphite,
 'Granian winged horse':fj.sapphire,
 'Aethonan winged horse':require('../../assets/luxury/aircraft/boeing-737-max.png'),
 'Abraxan winged horse team':fj.pearl,
 'Pair of hippogriffs from the Forbidden Forest':require('../../assets/luxury/aircraft/flagship-jet-emerald.png'),
 'Winged horse of Fledge’s line, from Narnia':fj.rose,
 'Great flying carriage of Beauxbatons':require('../../assets/luxury/aircraft/airbus-a380.png'),
};
