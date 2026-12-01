// Career Paths (strategy/classic-paths.js) tick goals from what the save already remembers: releases, charts, plaques,
// awards, purchases, love life, s.star.done (every place move as `loc:<move id>`, every offer shown up for as
// `<offer id>:<tier>`) and so on. This log is for the moments nothing else keeps: a rehab stay finished, a talent show
// won, a catalogue sold. Mechanics call logPath when the moment happens; goals read it with pathCount and pathLast.
// The event names are listed in docs/career-paths.md.

/** Records that `event` happened this week, with an optional small detail (kept for the last 12 times). */
export function logPath(s,event,detail){
 const log=s.pathLog||(s.pathLog={}),e=log[event]||(log[event]={count:0,first:s.week,last:s.week});
 e.count++;e.last=s.week;
 if(detail&&typeof detail==='object'){(e.items||(e.items=[])).push({week:s.week,...detail});if(e.items.length>12)e.items.shift();}
 return e;
}
/** How many times `event` has been logged. */
export const pathCount=(s,event)=>s.pathLog?.[event]?.count||0;
/** The week `event` last happened, or null. */
export const pathLast=(s,event)=>s.pathLog?.[event]?.last??null;
/** The details kept for `event`, oldest first. */
export const pathItems=(s,event)=>s.pathLog?.[event]?.items||[];

// Goals that need a mechanic stay hidden (and don't count towards finishing a path) until that mechanic's module
// switches its feature on, so a path never asks for something the game can't do yet. A module calls featureOn('<id>')
// once when it loads. Feature ids: wellness, lantern, talent-show, placements, hall-of-fame, investments, mystique,
// producing, own-label, restyle, rock-genres.
const LIVE=new Set();
export function featureOn(id){LIVE.add(id);}
export const featureLive=id=>!id||LIVE.has(id);
