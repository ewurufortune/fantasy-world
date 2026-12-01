import type {Spot} from '../frames/Stage';
import {TIKTOK_SHOT,type TikTokShot} from './tiktok-shots';

// The pictures you choose from when you post on Instagram or TikTok, by kind of post (strategy/classic-data/social-posts.js
// POST_TYPES). Each one is an illustration of you doing exactly that kind of post: a fit check is you posing in your
// outfit, a carpet look is you on the carpet with the photographers behind you, a live is you talking to your phone.
// They're TikTok templates (tiktok-shots.ts) with no text stickers, so a saved post finds its picture by id like any other.
//
// tier  0 anyone, 1 once you're known, 2 stars (the rooms your following has reached; see postShots).
// The first shot of each kind is its cover on the "What are you posting?" grid, so keep it a tier 0 room.

const at=(x:number,d=4.52,flip?:boolean):Spot=>({x,feet:Math.round(500+2304/d),scale:+(4.52/d).toFixed(3),...(flip?{flip}:{})});
const talk=(action=1)=>({action,talking:true});
const sing=(musicMode=1)=>({action:1,musicMode,talking:true});
type Def=[tier:0|1|2,shot:TikTokShot['shot'],live?:boolean];
// A duet is drawn split screen, the creator you're duetting on one side (TikTokPicture).

const DEFS:Record<string,{cat:TikTokShot['cat'];shots:Def[];overlay?:TikTokShot['overlay']}>={
 // ---- Instagram
 'ig.ootd':{cat:'grwm',shots:[
  [0,{room:'home-closet',pose:{action:48},spot:at(960,5),frame:'full'}],
  [0,{room:'street',pose:{action:38},spot:at(1000,4.9),frame:'full'}],
  [0,{room:'landmark-park',pose:{action:39},spot:at(900,5),frame:'full'}],
  [1,{room:'landmark-eiffel',pose:{action:43},spot:at(960,5),frame:'full'}],
  [2,{room:'jet-stairs',pose:{action:48},spot:at(960,5),frame:'full'}],
 ]},
 'ig.shoot':{cat:'bts',shots:[
  [1,{room:'backlot-photo',pose:{action:43},spot:at(1100,5.2),frame:'full',people:[['film-0',640,6.8]]}],
  [0,{room:'rooftop',pose:{action:19},spot:at(960,4.9),frame:'knees'}],
  [1,{room:'backlot-photo',pose:{action:19},spot:at(860,4.6,true),frame:'waist'}],
  [1,{room:'backlot-soundstage',pose:{action:48},spot:at(960,5),frame:'full',people:[['film-1',1300,6.9,true]]}],
  [2,{room:'yacht-bow',pose:{action:48},spot:at(960,5),frame:'full'}],
 ]},
 'ig.grwm':{cat:'grwm',shots:[
  [0,{room:'home-closet',pose:{action:46},spot:at(960,4.6),frame:'waist'}],
  [0,{room:'bedroom',pose:{action:46},spot:at(1000),frame:'chest'}],
  [1,{room:'hotel',pose:{action:38},spot:at(900,4.8),frame:'knees'}],
  [2,{room:'arena-dressing',pose:{action:46},spot:at(1000,5),frame:'knees'}],
 ]},
 'ig.travel':{cat:'vlog',shots:[
  [0,{room:'landmark-beach',pose:{action:42},spot:at(960,5),frame:'full'}],
  [0,{room:'landmark-pier',pose:{action:46},spot:at(960,4.8),frame:'knees'}],
  [0,{room:'landmark-market',pose:{action:14},spot:at(960,5),frame:'full'}],
  [1,{room:'landmark-eiffel',pose:{action:46},spot:at(900,4.7),frame:'knees'}],
  [2,{room:'yacht-sundeck',pose:{action:42},spot:at(1000,5),frame:'full'}],
  [2,{room:'jet-lounge',pose:{action:47},seated:true,frame:'waist'}],
 ]},
 'ig.carpet':{cat:'glam',shots:[
  [0,{room:'redcarpet',pose:{action:43},spot:at(960,5),frame:'full',people:[['film-0',560,7],['film-1',1380,7.2,true]]}],
  [0,{room:'redcarpet',pose:{action:48},spot:at(900,4.6),frame:'knees'}],
  [1,{room:'events-arrival',pose:{action:14},spot:at(960,5),frame:'full',people:[['film-1',1300,6.8,true]]}],
  [2,{room:'events-press',pose:{action:48},spot:at(1000,5),frame:'full'}],
  [2,{room:'events-afterparty',pose:{action:47},spot:at(960,5),frame:'knees'}],
 ]},
 'ig.product':{cat:'ad',shots:[
  [0,{room:'bedroom',pose:{action:26},spot:at(1000),frame:'chest'}],
  [0,{room:'home-kitchen',pose:{action:26},spot:at(960,4.8),frame:'waist'}],
  [0,{room:'cafe',pose:{action:25},spot:at(1150,5),frame:'waist'}],
  [1,{room:'backlot-soundstage',pose:{action:26},spot:at(960,4.8),frame:'knees'}],
 ]},
 'ig.studio':{cat:'studio',shots:[
  [0,{room:'home-studio',pose:sing(8),spot:at(900,4.7),frame:'knees'}],
  [1,{room:'studio-live',pose:sing(7),spot:at(1000,4.6),frame:'knees'}],
  [1,{room:'studio-lounge',pose:{action:24},spot:at(960,4.8),frame:'knees'}],
 ]},
 // ---- TikTok
 'tt.dance':{cat:'dance',shots:[
  [0,{room:'@home',pose:{action:33},spot:at(960,4.7),frame:'full'}],
  [0,{room:'street',pose:{action:35},spot:at(1100,4.8,true),frame:'full'}],
  [1,{room:'rooftop',pose:{action:31},spot:at(900,4.9),frame:'full'}],
  [1,{room:'velour-floor',pose:{action:34},spot:at(820),frame:'knees',people:[['cheer-0',560,6.8],['cheer-1',1150,7.2,true]]}],
  [2,{room:'yacht-sundeck',pose:{action:32},spot:at(1000,5),frame:'full'}],
 ]},
 'tt.challenge':{cat:'challenge',shots:[
  [0,{room:'street',pose:{action:31},spot:at(960,4.8),frame:'full'}],
  [0,{room:'livingroom',pose:{action:36},spot:at(960,4.8),frame:'full'}],
  [1,{room:'backlot-photo',pose:{action:33},spot:at(960,4.9),frame:'full'}],
  [2,{room:'landmark-timessquare',pose:{action:34},spot:at(960,5),frame:'full'}],
 ]},
 'tt.snippet':{cat:'snippet',shots:[
  [0,{room:'home-studio',pose:{action:41},spot:at(900,4.7),frame:'knees'}],
  [0,{room:'bedroom',pose:talk(19),spot:at(1100),frame:'chest'}],
  [1,{room:'studio-lounge',pose:{action:24},spot:at(1000,4.8),frame:'knees'}],
  [1,{room:'studio-live',pose:sing(1),spot:at(960,4.6),frame:'waist'}],
 ]},
 'tt.duet':{cat:'duet',overlay:{kind:'duet'},shots:[
  [0,{room:'@home',pose:{action:33},spot:at(960,4.7),frame:'full'}],
  [0,{room:'bedroom',pose:{action:16},spot:at(1000),frame:'chest'}],
  [0,{room:'livingroom',pose:{action:10},spot:at(960,4.8),frame:'waist'}],
 ]},
 'tt.live':{cat:'live',shots:[
  [0,{room:'bedroom',pose:talk(46),spot:at(1000),frame:'chest'},true],
  [0,{room:'livingroom',pose:talk(14),seated:true,frame:'waist'},true],
  [0,{room:'home-studio',pose:sing(8),spot:at(900,4.7),frame:'waist'},true],
  [1,{room:'tourbus',pose:talk(46),seated:true,frame:'waist'},true],
  [2,{room:'arena-wing',pose:talk(46),spot:at(700,4.8),frame:'knees'},true],
 ]},
 'tt.storytime':{cat:'storytime',shots:[
  [0,{room:'home-kitchen',pose:talk(22),spot:at(960,4.8),frame:'waist'}],
  [0,{room:'bedroom',pose:talk(22),spot:at(1000),frame:'chest'}],
  [1,{room:'podcast',pose:talk(),seated:true,frame:'waist'}],
  [2,{room:'talkshow',pose:talk(4),seated:true,frame:'waist'}],
 ]},
 // ---- Vice City (strategy/classic-data/social-posts.js VICE_POST_TYPES): its own streets, cars, boats and clubs
 'ig.vc-fit':{cat:'grwm',shots:[
  [0,{room:'gl-calleocho',pose:{action:48},spot:at(960,5),frame:'full'}],
  [0,{room:'home-closet',pose:{action:48},spot:at(960,5),frame:'full'}],
  [0,{room:'gl-wynwood',pose:{action:38},spot:at(1000,4.9),frame:'full'}],
  [1,{room:'club-door',pose:{action:43},spot:at(960,5),frame:'full'}],
  [2,{room:'yacht-bow',pose:{action:48},spot:at(960,5),frame:'full'}],
 ]},
 'ig.vc-ride':{cat:'flex',shots:[
  [0,{room:'vc-garage',pose:{action:48},spot:at(960,5),frame:'full'}],
  [0,{room:'gl-bodyshop',pose:{action:39},spot:at(960,5),frame:'full'}],
  [0,{room:'gl-wynwood',pose:{action:38},spot:at(1000,4.9),frame:'full'}],
 ]},
 'ig.vc-boat':{cat:'vlog',shots:[
  [0,{room:'landmark-beach',pose:{action:42},spot:at(960,5),frame:'full'}],
  [0,{room:'landmark-pier',pose:{action:46},spot:at(960,4.8),frame:'knees'}],
  [1,{room:'yacht-deck',pose:{action:42},spot:at(960,5),frame:'full'}],
  [2,{room:'yacht-sundeck',pose:{action:42},spot:at(1000,5),frame:'full'}],
  [2,{room:'yacht-hottub',pose:{action:47},spot:at(960,5),frame:'knees'}],
 ]},
 'ig.vc-night':{cat:'glam',shots:[
  [0,{room:'club-door',pose:{action:43},spot:at(960,5),frame:'full'}],
  [0,{room:'velour-floor',pose:{action:34},spot:at(820),frame:'knees',people:[['cheer-0',560,6.8],['cheer-1',1150,7.2,true]]}],
  [1,{room:'club-bar',pose:{action:47},spot:at(960,5),frame:'knees'}],
  [2,{room:'velour-vip',pose:{action:47},spot:at(960,5),frame:'knees'}],
 ]},
 'ig.vc-money':{cat:'flex',shots:[
  [0,{room:'@home',pose:{action:26},spot:at(960,4.8),frame:'waist'}],
  [0,{room:'rooftop',pose:{action:48},spot:at(960,4.9),frame:'knees'}],
  [1,{room:'casino-floor',pose:{action:47},spot:at(960,5),frame:'knees'}],
  [2,{room:'home-pool',pose:{action:42},spot:at(960,5),frame:'full'}],
 ]},
 'tt.vc-drive':{cat:'vlog',shots:[
  [0,{room:'gl-sandwich',pose:{action:38},spot:at(960,5),frame:'full'}],
  [0,{room:'vc-garage',pose:talk(46),spot:at(960,4.8),frame:'waist'}],
  [0,{room:'gl-calleocho',pose:{action:46},spot:at(1000,4.9),frame:'knees'}],
 ]},
 'tt.vc-crib':{cat:'flex',shots:[
  [0,{room:'@home',pose:talk(14),spot:at(960,4.8),frame:'full'}],
  [0,{room:'home-kitchen',pose:talk(22),spot:at(960,4.8),frame:'waist'}],
  [1,{room:'home-pool',pose:{action:42},spot:at(960,5),frame:'full'}],
  [2,{room:'home-beach',pose:{action:42},spot:at(960,5),frame:'full'}],
 ]},
 'tt.vc-live':{cat:'live',shots:[
  [0,{room:'bedroom',pose:talk(46),spot:at(1000),frame:'chest'},true],
  [0,{room:'@home',pose:talk(14),spot:at(960,4.8),frame:'waist'},true],
  [0,{room:'vc-motel',pose:talk(46),spot:at(960,4.8),frame:'waist'},true],
  [1,{room:'club-bar',pose:talk(46),spot:at(960,5),frame:'knees'},true],
  [2,{room:'yacht-salon',pose:talk(46),spot:at(960,5),frame:'knees'},true],
 ]},
 'tt.vc-story':{cat:'storytime',shots:[
  [0,{room:'home-kitchen',pose:talk(22),spot:at(960,4.8),frame:'waist'}],
  [0,{room:'bedroom',pose:talk(22),spot:at(1000),frame:'chest'}],
  [1,{room:'@home',pose:talk(22),spot:at(960,4.8),frame:'waist'}],
 ]},
 'tt.vc-haul':{cat:'ad',shots:[
  [0,{room:'bedroom',pose:{action:26},spot:at(1000),frame:'chest'}],
  [0,{room:'home-closet',pose:{action:25},spot:at(960,4.8),frame:'knees'}],
  [0,{room:'vc-warehouse',pose:{action:26},spot:at(960,4.8),frame:'waist'}],
  [2,{room:'yacht-sundeck',pose:{action:26},spot:at(1000,5),frame:'knees'}],
 ]},
 'tt.haul':{cat:'ad',shots:[
  [0,{room:'bedroom',pose:{action:26},spot:at(1000),frame:'chest'}],
  [0,{room:'home-closet',pose:{action:25},spot:at(960,4.8),frame:'knees'}],
  [0,{room:'livingroom',pose:{action:26},spot:at(960,4.8),frame:'waist'}],
  [2,{room:'yacht-sundeck',pose:{action:26},spot:at(1000,5),frame:'knees'}],
 ]},
};

export const POST_SHOTS:Record<string,TikTokShot[]>=Object.fromEntries(Object.entries(DEFS).map(([type,{cat,shots,overlay}])=>
 [type,shots.map(([tier,shot,live],i)=>({id:`post-${type.replace('.','-')}-${i}`,cat,tier,shot,...(live?{overlay:{kind:'live' as const}}:overlay?{overlay}:{})}))]));
// Saved posts keep the id of the picture you chose; the feeds look it up in the same map as every other template.
for(const list of Object.values(POST_SHOTS))for(const s of list)TIKTOK_SHOT.set(s.id,s);

/** The pictures you can post for a kind of post: the rooms your following has reached, at least three of them. */
export function postShots(typeId:string,tier:number):TikTokShot[]{
 const all=POST_SHOTS[typeId]||[];
 const reach=all.filter(s=>s.tier<=tier);
 return reach.length>=3?reach:all.slice(0,Math.max(3,reach.length));
}
/** The picture that stands for a kind of post (its tile on the grid, a deal's poster). */
export const coverShot=(typeId:string):TikTokShot|undefined=>POST_SHOTS[typeId]?.[0];
/** Vice City's own pictures (its streets, garages, boats and clubs, no stickers): what its people's posts show too. */
export const VICE_SHOTS:TikTokShot[]=Object.entries(POST_SHOTS).filter(([type])=>type.includes('.vc-')).flatMap(([,list])=>list).filter(s=>!s.overlay);
