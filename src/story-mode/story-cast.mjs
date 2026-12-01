// Story-only identities reuse existing wardrobe/appearance assets, never campaign identities.
import {ROMANTIC_INTERESTS} from './romance.mjs';
const people=[['story-chinedu','Chinedu Okeke','Footballer · Bodak’s boyfriend','athletes_0'],['story-inez','Inez Sol','Television producer','fashion_0'],['story-bodak','Bodak W.A.P.','Rapper','social_cardib'],...ROMANTIC_INTERESTS.map(c=>[c.id,c.name,c.role,c.template])];
export const STORY_CELEBRITY_TIERS={'story-bodak':'B','story-chinedu':'D','story-inez':'C'};
export const STORY_RIVAL_GROUP='closeFriends';
export function prepareStoryCast(s){
 s.roster=s.roster.filter(c=>!c.storyGuest||people.some(([id])=>id===c.id));
 const rival=s.groups.find(g=>g.id===STORY_RIVAL_GROUP);
 if(rival){s.rivalGroupId=rival.id;rival.storyRole='rival';rival.memberRoles={social_normani:'Singer',social_winnieharlow:'Model',social_loriharvey:'Model and entrepreneur',social_jordynwoods:'Model and entrepreneur'};}

 const manager=s.roster.find(c=>c.id===s.mentorId);
 if(manager){manager.name='Martin Vale';manager.celebrityTier='C';manager.role='Your uncle · Manager';manager.portraitKey='circle_social_benstiller';/* Preserve a player-customized appearance. */}
 for(const [id,name,role,template] of people){
  if(s.roster.some(c=>c.id===id))continue;
  const source=s.roster.find(c=>c.id===template);
  if(!source)throw Error(`Missing story appearance: ${template}`);
  s.roster.push({...structuredClone(source),id,name,role,group:'storyGuests',groups:[],xp:0,memories:[],storyGuest:true,...(ROMANTIC_INTERESTS.find(c=>c.id===id)?{celebrityTier:'E',age:ROMANTIC_INTERESTS.find(c=>c.id===id).age}:{})});
 }
 for(const c of s.roster)if(STORY_CELEBRITY_TIERS[c.id])c.celebrityTier=STORY_CELEBRITY_TIERS[c.id];
 const singer=s.roster.find(c=>c.id==='story-bodak');if(singer){singer.group='bardiFriends';singer.groups=['bardiFriends'];}
 s.version=3;s.gems??=0;return s;
}
