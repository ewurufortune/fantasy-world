// Streamer Life's cities beyond Miami. Miami stays the home city (internal id 'vicecity', classic-cities.js VICECITY);
// every city here is part of the same streamer world: isVice() is true there, only streamer opportunities roll,
// everything you do is a stream, and the Travel app flies between these cities only (never to Popstar's).
//
// To add a city, keep everything in its own files and register it with one line each:
//   strategy/stream-cities/<id>.js   defineCity({...}) from kit.js: places, actions, opportunities, people
//   src/classic/cities/<id>.tsx      the map's moving extras (boats, planes), optional
//   assets/city/<id>/                day.jpg, map.json, cars, travel card
//   one import + one entry below, and one entry in src/classic/cities/stream.ts
// Ids are sl_<city> (sl_lagos, sl_london...), so Popstar's own Lagos, London and Tokyo keep theirs.

import sl_tokyo from './sl_tokyo.js';
import LOSANGELES from './sl_losangeles.js';
import SAOPAULO from './sl_saopaulo.js';
import sl_sydney from './sl_sydney.js';
import LONDON from './sl_london.js';
import lagos from './sl_lagos.js';

// Fantasy World has one map, The Realms (classic-cities.js VICECITY). Going Live's other cities stay in the repo but
// are not registered, so nothing from them reaches a career.
void [sl_tokyo,LOSANGELES,SAOPAULO,sl_sydney,LONDON,lagos];
export const STREAM_CITIES=[];
