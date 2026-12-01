/** @type {{rank: keyof typeof reachPalettes, minimum:number}[]} */
export const reachTiers=[{rank:'S',minimum:100000000},{rank:'A',minimum:10000000},{rank:'B',minimum:1000000},{rank:'C',minimum:50000},{rank:'D',minimum:5000},{rank:'E',minimum:0}];
export function reachRank(reach=0){return reachTiers.find(t=>Math.max(0,reach)>=t.minimum)?.rank??'E';}
export const reachPalettes={
 S:['#ffe4e4','#ef7777','#cc262f','#790e23','#ed6067'],
 A:['#fff5c5','#f6d974','#d6ac43','#a67822','#ebc25b'],
 B:['#ffffff','#edf3fa','#b9c8d8','#8394a7','#e8f2ff'],
 C:['#e9edf1','#cbd2da','#9aa6b3','#73808d','#b9c5d0'],
 D:['#d9dde0','#b7bec4','#8e979f','#656f78','#a9b1b9'],
 E:['#cbd0d4','#a5adb4','#7f8891','#58636c','#98a2aa']};

/** Public profile is a 0–100 game stat; reach is the older absolute-audience stat.
 * Explicit story tiers override both, without changing simulation balance.
 * @returns {keyof typeof reachPalettes}
 */
export function celebrityRank(character,reach){
 if(Object.hasOwn(reachPalettes,character?.celebrityTier))return character.celebrityTier;
 if(Number.isFinite(character?.reach))return reachRank(character.reach);
 if(Number.isFinite(character?.profile)){
  const n=character.profile;
  return n>=90?'S':n>=75?'A':n>=60?'B':n>=40?'C':n>=20?'D':'E';
 }
 return reachRank(reach??0);
}
