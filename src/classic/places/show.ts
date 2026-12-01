// What a venue is showing this week, in the words its signs, walls and photo captions use. A place's art never has a
// show's name painted in: the awning, the boards, the step-and-repeat wall and the caption under the photo all read
// this week's event (the Cosmopolitan Influencer Awards at The Met), so no two shows look alike. No React Native
// here, so it can be checked in Node.

/** "the Streamy Awards|MrBeast up for…" or "the Streamy Awards (MrBeast up for…)" → "the Streamy Awards". */
export function eventTitle(raw:string|null|undefined):string{
 return String(raw||'').split('|')[0].replace(/\s*\([^)]*\)\s*$/,'').trim();
}
/** The name as a sign or a wall prints it: no article, no "in the side ballroom". */
export function eventMark(raw:string|null|undefined):string{
 return eventTitle(raw).replace(/\s+in the (side )?ballroom$/i,'').replace(/^(the|a|an)\s+/i,'').trim();
}

export type ShowKind='awards'|'gala'|'premiere'|'fashion'|'party'|'summit'|'other';
export function showKind(raw:string|null|undefined):ShowKind{
 const t=eventTitle(raw);
 if(!t)return 'other';
 if(/award|grammy|emmy|globe|oscar|tony|vmas|razzies|choice|hitmakers|of the year|mama\b|premios/i.test(t))return 'awards';
 if(/fashion|couture|runway|cfda|met gala|vogue/i.test(t))return 'fashion';
 if(/premiere|screening|film festival|cannes/i.test(t))return 'premiere';
 if(/gala|benefit|ball\b|dinner|auction|bingo|fundraiser/i.test(t))return 'gala';
 if(/summit|brunch|breakfast|lunch|luncheon|fair|panel/i.test(t))return 'summit';
 if(/party|mixer|prom|quincea|watch|wedding|night/i.test(t))return 'party';
 return 'other';
}
/** The few words on an awning over the door. */
export function awningWords(raw:string|null|undefined):string{
 const t=eventTitle(raw);
 if(!t)return 'OPEN TONIGHT';
 return ({awards:'AWARDS NIGHT',gala:'GALA NIGHT',premiere:'PREMIERE NIGHT',fashion:'FASHION NIGHT',party:'PRIVATE EVENT',summit:'TODAY',other:'TONIGHT'} as Record<ShowKind,string>)[showKind(t)];
}

/** A show's own colours and emblem on its wall, picked from its name so the same show always looks the same. */
export type ShowLook={board:string;ink:string;accent:string;emblem:string};
const LOOKS:ShowLook[]=[
 {board:'#0c0c10',ink:'#ffffff',accent:'#e8c46e',emblem:'★'},
 {board:'#0f2350',ink:'#ffffff',accent:'#e8c46e',emblem:'✦'},
 {board:'#f6f3ee',ink:'#1b1b22',accent:'#c0392b',emblem:'●'},
 {board:'#5a0f1f',ink:'#ffe9c2',accent:'#e8c46e',emblem:'♦'},
 {board:'#1d0f3a',ink:'#f4e9ff',accent:'#ff5fb7',emblem:'✶'},
 {board:'#0d3b33',ink:'#f2fbf6',accent:'#e8c46e',emblem:'❖'},
 {board:'#ffffff',ink:'#0f2350',accent:'#d4a84e',emblem:'★'},
 {board:'#2a2a2e',ink:'#f5f5f5',accent:'#3ccdfa',emblem:'◆'},
 {board:'#f2c14e',ink:'#2b1800',accent:'#8c1520',emblem:'✷'},
 {board:'#ff4fa3',ink:'#ffffff',accent:'#2b0a1d',emblem:'♥'},
];
const BY_KIND:Partial<Record<ShowKind,number[]>>={awards:[0,1,3,6,8],gala:[1,3,5,6],premiere:[0,3,4,7],fashion:[2,0,6,9],party:[4,7,9,8],summit:[2,6,7,5]};
export function showLook(raw:string|null|undefined):ShowLook{
 const t=eventMark(raw);let v=7;for(const ch of t)v=(v*31+ch.charCodeAt(0))%100003;
 const pool=BY_KIND[showKind(t)]||LOOKS.map((_,i)=>i);
 return LOOKS[pool[v%pool.length]];
}

/** "The Met" reads "the Met" inside a sentence; a name with no "The" stays as it is. */
export const midSentence=(name:string)=>name.replace(/^The /,'the ');
