import {storyActionSeconds,storyActionHolds} from '../../character.mjs';

// How long each character move runs, in seconds, read from the Rive file (assets/character/episodes.riv,
// 60 fps). Frames time their beats from this table: the character's actionFinished event isn't reported for
// moves that loop or hold their last pose, and a move chained right as another finishes can be dropped.
// Dances, instruments, walking and the phone call loop: their entry is one full cycle.
const SECONDS:Record<number,number>={
 0:.25,1:2.4,2:1.15,3:1.6,4:1.9,5:2.3,6:1.8,7:2.1,8:1.6,9:2.5,10:1.65,11:2.1,12:3.6,13:2,14:2,15:2,16:.9,17:2.6,18:2.4,19:1.2,
 20:1.6,21:1.8,22:1.6,23:3.4,24:2,25:1,26:1.3,27:1.2,28:1.45,29:1.2,30:.8,31:4,32:4,33:4,34:4,35:4,36:4,37:3,
 // Streamer Life scene moves (scripts/rive-moves/scene.mjs): the loops' entries are one cycle.
 55:2,56:1.2,58:1,59:1.5,60:1,61:2,62:1.6,63:1.6,
};
/** Moves that loop until something else plays. */
export const LOOPING=new Set([1,16,29,30,31,32,33,34,35,36,37,55,56,58,59,60,61,62,63]);
export const DANCES=[31,32,33,34,35,36];
export const moveSeconds=(id:number)=>SECONDS[id]??(storyActionSeconds as (number|null)[])[id]??1.8;
/** Seconds into a move where each of its poses is fully struck: when a photo frame's flash goes off. */
export const poseHolds=(id:number):number[]=>(storyActionHolds as Record<number,number[]>)[id]||[];
/** One beat of a frame's performance: a move, how long to hold it, and what the character holds or sings with. */
export type Beat={action:number;seconds?:number;musicMode?:number;talking?:boolean};
export const beatSeconds=(b:Beat)=>b.seconds??moveSeconds(b.action);
export const clipSeconds=(beats:Beat[])=>beats.reduce((n,b)=>n+beatSeconds(b),0);
