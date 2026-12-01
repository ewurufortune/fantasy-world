// The glam room at home: the character creator again, for a new look mid-career. Hair, makeup, clothes and
// accessories can change; your build, skin tone and nose stay yours (GLAM_LOCKED), because a stylist can't change those.
// Saving a look that differs from the current one replaces s.playerIdentity.appearance (every screen that pictures you
// reads it), keeps a short history in s.restyle, and logs `look.changed` for Career Paths (docs/career-paths.md).
import {internals as I} from './classic.js';
import {logPath,featureOn} from './classic-path-log.js';
import {artistGrade,gradeRank} from './classic-star.js';

featureOn('restyle');

/** Customizer rows the glam room hides, and keeps as they are when you shuffle. */
export const GLAM_LOCKED=['bodyType','skinTone','nose'];
const HISTORY=8;

// src/controls.json: hairSet 0 none, 1 short, 2 long. hairColor 0 your natural colour, then black, brown, platinum, blonde.
const DYE=['went back to your natural hair colour','dyed your hair black','dyed your hair brown','bleached your hair platinum','went blonde'];
const HAIR_STYLE=new Set(['maleHairStyle','femaleHairStyle','sideFringe']);
const MAKEUP=new Set(['eyes','eyebrows','mouth','lips','lipColor']);
const JEWELLERY=new Set(['necklace','pendant','jewelryColor','earrings','wristAccessory']);
const HEADWEAR=new Set(['headwear','headwearColor']);
const OUTFIT=/shirt|Shirt|vest|outerwear|Sleeve|Arm|Thigh|Shin|waist|Shoe|shoe|boot/;
// Animation and mode flags travel inside the appearance but aren't part of the look.
const IGNORED=new Set(['musicMode','talkMode','seated']);

const num=v=>Number(v)||0;
const differs=(a,b,k)=>num(a?.[k])!==num(b?.[k]);

/** What changed between two looks, as short phrases in the second person ("cut your long hair short"). */
export function lookChanges(before={},after={}){
 const keys=[...new Set([...Object.keys(before||{}),...Object.keys(after||{})])].filter(k=>!IGNORED.has(k)&&!GLAM_LOCKED.includes(k)&&differs(before,after,k));
 const has=test=>keys.some(test),out=[];
 const fromSet=num(before.hairSet),toSet=num(after.hairSet);
 if(fromSet!==toSet){
  out.push(toSet===0?'shaved your head':fromSet===0?'had a custom wig made':toSet===1?'cut your long hair short':'had long extensions put in');
 }else if(toSet>0&&has(k=>HAIR_STYLE.has(k))){
  out.push(toSet===1?'got a new haircut':'had your hair restyled');
 }
 if(toSet>0&&differs(before,after,'hairColor'))out.push(DYE[num(after.hairColor)]||'changed your hair colour');
 if(has(k=>MAKEUP.has(k)))out.push('tried a new makeup look');
 if(differs(before,after,'headStyle'))out.push(num(after.bodyType)===0?'reshaped your facial hair':'changed how your face is contoured');
 if(has(k=>OUTFIT.test(k)))out.push('put together a new wardrobe');
 if(differs(before,after,'glasses'))out.push(num(after.glasses)===0?'stopped wearing glasses':num(before.glasses)===0?'started wearing glasses':'picked out new glasses');
 if(has(k=>HEADWEAR.has(k)))out.push(num(after.headwear)===0?'stopped wearing anything on your head':'changed what you wear on your head');
 if(has(k=>JEWELLERY.has(k)))out.push('swapped your jewellery');
 return out;
}
/** "a, b and c". */
export const listChanges=parts=>parts.length<2?parts[0]||'':`${parts.slice(0,-1).join(', ')} and ${parts[parts.length-1]}`;
/** Hair length or colour: the kind of change people notice from across the street. */
const isBig=(before,after)=>num(before.hairSet)!==num(after.hairSet)||(num(after.hairSet)>0&&differs(before,after,'hairColor'));

/** How far a new look travels, by how famous you are. Only a big change (hair length or colour) gets talked about. */
function reaction(s,big){
 if(!big)return 'It is a quieter change, so mostly your team and your closest fans will notice it.';
 const rank=gradeRank(artistGrade(s));
 if(rank<=2)return 'Your friends noticed straight away, and a few fans in your comments asked who did your hair.';
 if(rank<=4)return 'Fan accounts are already posting before-and-after photos of the new look.';
 return 'The new look was trending before you even left the house, and fashion sites are writing about it.';
}

/** The glam room's summary for the home screen: how many new looks and the last one. */
export function glamStatus(s){
 const r=s.restyle;
 if(!r?.looks)return {looks:0,last:null,weeksAgo:null};
 const last=r.history[r.history.length-1]||null;
 return {looks:r.looks,last,weeksAgo:last?Math.max(0,s.week-last.week):null};
}

/** Saves a new look from the glam room. Returns {changes, big, line} for the toast. */
export function saveLook(s,appearance){
 I.active(s);
 if(!appearance||typeof appearance!=='object')I.fail('Pick a look first.');
 const before=s.playerIdentity?.appearance||{};
 // The locked parts always stay as they were, whatever the editor sent.
 const next={...appearance};for(const k of GLAM_LOCKED)if(k in before)next[k]=before[k];
 const changes=lookChanges(before,next);
 if(!changes.length)I.fail('That is the look you already have. Change something before you save.');
 const big=isBig(before,next);
 s.playerIdentity={...(s.playerIdentity||{}),appearance:JSON.parse(JSON.stringify(next))};
 const r=s.restyle||(s.restyle={looks:0,history:[]});
 r.looks++;r.history.push({week:s.week,changes,big});if(r.history.length>HISTORY)r.history.shift();
 logPath(s,'look.changed',{big,changes:changes.length});
 const did=`You ${listChanges(changes)}.`;
 I.note(s,`New look: you ${listChanges(changes)}.`);
 return {changes,big,line:`${did} ${reaction(s,big)}`};
}
