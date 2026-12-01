// Lasting campaign recognition, derived from earned milestone history.
export const PROFILE_REWARDS={breakthrough:4,established:7,acclaimed:10,icon:15,legacy:20};
// Early honors alone cannot be farmed into superstar status.
export const PROFILE_CATEGORY_LIMITS={breakthrough:19,established:20,acclaimed:35,icon:50,legacy:50};
export function milestoneProfile(results,objectives){
 const totals=Object.fromEntries(Object.keys(PROFILE_REWARDS).map(k=>[k,0])),counts={},seen=new Set();
 for(const result of results||[]){
  if(!result.awarded)continue;
  const definition=objectives.find(o=>o.id===result.id),tier=definition?.tier;
  if(!PROFILE_REWARDS[tier])continue;
  const key=`${result.id}:${result.year}`;if(seen.has(key))continue;seen.add(key);
  const repeat=counts[result.id]||0;counts[result.id]=repeat+1;
  if(definition.once&&repeat)continue;
  totals[tier]+=PROFILE_REWARDS[tier]*Math.pow(.5,repeat);
 }
 return Math.min(100,Math.floor(Object.entries(totals).reduce((n,[tier,points])=>n+Math.min(points,PROFILE_CATEGORY_LIMITS[tier]),0)));
}
export function syncPublicProfile(s,objectives){
 if(!s.annual)return 0;
 const player=s.characters.find(c=>c.id==='ivan');if(!player)return 0;
 const before=player.profile||0;
 player.profile=milestoneProfile(s.annualResults,objectives);
 // Campaign player rank must use profile, not old authored/absolute-reach overrides.
 delete player.celebrityTier;delete player.reach;
 return player.profile-before;
}
