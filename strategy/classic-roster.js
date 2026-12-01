// Classic mode's celebrity NPCs come from Essential Popstar 2's own roster (STAR.celebrities, the 271 stars the Forbes
// list, the city places, the cliques and the love screens already use), not Essential Popstar 1's artist list.
// Every roster NPC keeps a `celebId` back to its STAR.celebrities entry so screens can show the same name, tier and look.
import {STAR} from './classic-data/star.js';
import {MUSICIANS} from './classic-data/musicians.js';
import {featureOn} from './classic-path-log.js';

// Rock and Alternative are playable genres, so the Career Paths goals that read them can show.
featureOn('rock-genres');

const MUSIC=['singer','rapper','dj','performer','songwriter'];
/** Recording artists: a music role among their first two roles. Producers, execs and athletes only if they sing or rap too. */
const isArtist=c=>c.roles[0]!=='songwriter'&&c.roles.slice(0,2).some(r=>MUSIC.includes(r))&&(!['producer','exec','athlete'].includes(c.roles[0])||['singer','rapper'].includes(c.roles[1]));
const roleOf=c=>isArtist(c)?'Artiste':c.roles[0]==='songwriter'?'Writer':c.roles.includes('producer')&&c.roles.some(r=>MUSIC.includes(r))||c.roles[0]==='producer'?'Music Producer':c.roles[0]==='actor'?'Actor':null;

// Genre, country and age for roster artists Popstar 1 didn't have (and Rosalía, whom Popstar 1 placed in Puerto Rico).
// Rock and Alternative have their own genres (and Grammy categories). Dance, stage and other singers Classic has no genre for
// file under Pop.
const META={
 dara:['Pop','United States',45],goran:['Pop','United States',55],leila:['Pop','United States',54],factory_3:['R&B','United States',43],
 alumni_0:['Pop','United States',32],alumni_1:['Pop','United States',33],spotify_1:['Pop','United States',25],
 rock_0:['Rock','United States',56],rock_1:['Rock','United States',36],rock_2:['Rock','United States',67],rock_3:['Rock','United States',61],
 country_0:['Country','United States',79],country_1:['Country','United States',47],country_3:['Country','United States',35],
 kpop_0:['K-Pop','Korea',28],kpop_1:['K-Pop','Korea',29],kpop_2:['K-Pop','Thailand',28],
 edm_0:['Pop','United Kingdom',41],edm_1:['Pop','France',57],edm_2:['Pop','Korea',34],edm_3:['Pop','Belgium',32],
 apple_1:['Pop','United States',61],apple_2:['Pop','United States',45],apple_3:['Alternative','Ireland',35],producers_2:['R&B','United States',52],
 drag_0:['Pop','United States',64],drag_1:['Pop','United States',36],drag_2:['Pop','United States',37],drag_3:['Pop','United States',45],
 social_parishilton:['Pop','United States',44],social_rosala:['Latin','Spain',33],social_kanyewest:['Rap','United States',48],aeg_4:['Pop','United Kingdom',33],
 social_snoopdogg:['Rap','United States',53],social_melb:['Pop','United Kingdom',50],social_beyonc:['R&B','United States',44],
 social_kellyrowland:['R&B','United States',44],social_michellewilliams:['R&B','United States',45],social_katehudson:['Pop','United States',46],
 social_justineskye:['R&B','United States',30],social_camilacabello:['Pop','United States',28],social_willowsmith:['Rock','United States',25],
 social_ellamai:['R&B','United Kingdom',31],social_janellemone:['R&B','United States',40],social_troyesivan:['Pop','Australia',30],
 social_kehlani:['R&B','United States',30],social_jessiebuckley:['Pop','Ireland',36],social_julienbaker:['Alternative','United States',30],
 social_katiegavin:['Alternative','United States',32],social_lucydacus:['Alternative','United States',30],indie_0:['Alternative','United States',31],
 social_teyanataylor:['R&B','United States',35],social_latto:['Rap','United States',27],social_sevynstreeter:['R&B','United States',39],
 social_chlebailey:['R&B','United States',27],social_jt:['Rap','United States',32],social_yungmiami:['Rap','United States',31],
 social_schoolboyq:['Rap','United States',39],social_absoul:['Rap','United States',38],social_doodielo:['Rap','United States',30],
 social_booka600:['Rap','United States',30],social_chiefwuk:['Rap','United States',28],social_bas:['Rap','United States',38],
 social_cozz:['Rap','United States',32],social_lute:['Rap','United States',36],social_omen:['Rap','United States',38],
};
const EP1=new Map(MUSICIANS.map(m=>[m.name,m]));
// Followers by tier, so an S-list star always out-draws an A-list one: [low, high].
export const FANS_BY_GRADE={S:[6e7,1.2e8],A:[2e7,6e7],B:[6e6,2e7],C:[1.5e6,6e6],D:[3e5,1.5e6]};
const AWARDS_BY_GRADE={S:[6,15],A:[2,7],B:[0,3],C:[0,1],D:[0,0]};

/** The roster celebrities Classic plays with, each with the Classic role they take (artists, actors, producers, writers). */
export const ROSTER_NPCS=STAR.celebrities.map(c=>({c,role:roleOf(c)})).filter(x=>x.role);

/** One Classic NPC from a roster celebrity. `r` is the game's seeded random source. */
export function rosterNPC(c,role,id,r,company){
 const m=EP1.get(c.name),meta=META[c.id];
 const [lo,hi]=FANS_BY_GRADE[c.grade]||FANS_BY_GRADE.D,[alo,ahi]=AWARDS_BY_GRADE[c.grade]||AWARDS_BY_GRADE.D;
 const fans=Math.round(lo*Math.pow(hi/lo,r())),awards=alo+Math.floor(r()*(ahi-alo+1));
 const genre=role==='Artiste'?(meta?.[0]||m?.genre||(c.roles.includes('rapper')?'Rap':'Pop')):'Pop';
 return {id,celebId:c.id,name:c.name,role,grade:c.grade,age:meta?.[2]||m?.age||Math.floor(r()*20)+25,pronoun:c.look?.bodyType===1?'she':'he',genre,
  country:meta?.[1]||m?.country||'United States',company,awards,nominations:awards*2+Math.floor(r()*6),fans,quality:Math.floor(r()*5)+1,relationship:[]};
}
// Saves from before Rock and Alternative filed these artists under Pop. They move to their own genre when the save opens.
const REGENRED=Object.fromEntries(Object.entries(META).filter(([,m])=>m[0]==='Rock'||m[0]==='Alternative').map(([id,m])=>[id,m[0]]));
/** Moves Pop-filed rock and alternative roster artists to their genre on older saves. Returns how many moved. */
export function regenreRoster(s){
 let moved=0;
 for(const n of s.npcs||[]){const g=n.role==='Artiste'&&REGENRED[n.celebId];if(g&&n.genre==='Pop'){n.genre=g;moved++;}}
 return moved;
}
export const isPopstar1Artist=n=>n.role==='Artiste'&&!n.celebId&&EP1.has(n.name);
