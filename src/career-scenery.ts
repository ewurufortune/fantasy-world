import {locationAssets,type SceneAsset,type LocationId} from './location-assets';
export type CareerScenery='open-mic'|'press-room';
const walls={
 'open-mic':require('../assets/scene/career/open-mic/wall.webp'),
 'press-room':require('../assets/scene/career/press-room/wall.webp'),
};
/** Authored scenery stays a stack of independent props; Rive characters are not baked in. */
export function careerSceneAssets(location:LocationId,scenery?:CareerScenery):SceneAsset[]{
 const base=locationAssets[location];
 if(!scenery)return base;
 if(scenery==='open-mic'&&location!=='club'||scenery==='press-room'&&location!=='office')return base;
 return base.filter(a=>scenery==='open-mic'?['Wall','Floor','Stage microphone'].includes(a.name):!['Logo mounting panel','NIGHTWAVE','GOLDROOM'].includes(a.name)).map(a=>a.name==='Wall'?{...a,source:walls[scenery]}:a);
}
