import {memberOf} from '../../strategy/membership.js';
// Another artist asks the player to feature on their song. The answer pays (or not) and moves their support.
export const COLLAB={gap:28,support:8,decline:6};
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const clamp=v=>Math.max(0,Math.min(100,v));
const live=c=>c&&['available','busy'].includes(c.status??'available');
const WORDS=[['Midnight','Velvet','Paper','Golden','Second','Neon','Borrowed','Glass','Slow','Wild'],['Promises','Hearts','Summer','Lights','Chances','Mirrors','Tears','Hours','Habits','Roses']];
export function maybeOfferCollab(s){
 if(!s.annual)return null;
 const state=s.collabs??={offers:[],lastDay:-999};
 if(state.offers.some(o=>!o.answer)||s.day-state.lastDay<COLLAB.gap)return null;
 const pool=s.characters.filter(c=>c.id!=='ivan'&&c.recordingArtist&&live(c)&&s.groups.some(g=>g.side==='movement'&&memberOf(c,g.id))&&!state.offers.some(o=>o.artistId===c.id&&s.day-o.day<180)).sort((a,b)=>Math.max(...Object.values(b.movement||{}))-Math.max(...Object.values(a.movement||{}))||a.id.localeCompare(b.id)).slice(0,8);
 if(!pool.length)return null;
 const h=hash(`${s.seed}:collab:${s.day}`),artist=pool[h%pool.length];
 const offer={id:`collab-${s.day}-${artist.id}`,day:s.day,artistId:artist.id,artistName:artist.name,song:`${WORDS[0][h%10]} ${WORDS[1][(h>>>4)%10]}`,fee:4+(h>>>8)%6,answer:null};
 state.offers=[...state.offers,offer].slice(-30);state.lastDay=s.day;return offer;
}
export function answerCollab(s,id,accept){
 const offer=s.collabs?.offers.find(o=>o.id===id);if(!offer||offer.answer)return null;
 const artist=s.characters.find(c=>c.id===offer.artistId);
 offer.answer=accept?'accepted':'declined';offer.answeredDay=s.day;
 if(artist){const change=accept?COLLAB.support:-COLLAB.decline;for(const key of ['ideology','legitimacy'])artist.movement[key]=clamp(artist.movement[key]+change);if(accept)artist.enthusiasm=clamp(artist.enthusiasm+5);}
 if(accept)s.funds+=offer.fee;
 const feed=s.socialFeed??={seen:[],pending:[],lastDay:-10,copy:{}};
 feed.pending.push({key:`${offer.id}:${offer.answer}`,kind:accept?'collabYes':'collabNo',author:artist||null,song:offer.song,day:s.day});
 return offer;
}
