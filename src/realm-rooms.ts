// Every room the app draws is medieval (src/realm-rooms.mjs). Importing this module points each old room id's art and
// layout at its medieval room, so anything that still looks a room up by an old id (tile art, tabloid snaps, feats,
// preloading) gets the medieval one; the scene views also swap the id itself (realmRoom) so no old room's sponsor
// walls, signs or furniture tiers are drawn over the new art.
import {locationAssets,type LocationId} from './location-assets';
import {locationLayouts} from './location-layouts';
import {realmRoomId,realmBackdropId} from './realm-rooms.mjs';

export const realmRoom=(id:LocationId):LocationId=>realmRoomId(id) as LocationId;
export function realmBackdrop<T extends string|null|undefined>(backdrop:T):T{return realmBackdropId(backdrop) as T;}

const assets=locationAssets as Record<string,any>,layouts=locationLayouts as Record<string,any>;
for(const id of Object.keys(assets)){
 const to=realmRoomId(id);
 if(to===id||!assets[to])continue;
 assets[id]=assets[to];
 if(layouts[to])layouts[id]=layouts[to];
}
