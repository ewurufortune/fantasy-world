import {extraCoverLayouts} from './cover-layouts-extra.mjs';
export const coverFamilies=['portrait','fashion','night-street','roadside','bedroom','landscape','theatre','contact-sheet','instant-photo','type','abstract','split-portrait','four-pane','monochrome','triptych','duotone','film-strip','waves','vinyl','diagonals',...extraCoverLayouts];
const palettes=[['#f0e7d4','#1a3931'],['#b8ccd9','#282d55'],['#932e38','#ffd6b4'],['#242126','#e8bd71'],['#c7c039','#253d30'],['#efd4dc','#8c304a'],['#557ab3','#ffded0'],['#bd6543','#efe0bc']];
export function coverDesign(item={}){
 // A draft keeps the cover chosen when it was opened, so typing its title does not reshuffle it.
 const key=`${item.kind==='album'?'album':'track'}:${item.coverKey||item.id||item.name||item.title||'untitled'}`;
 let h=2166136261;for(const c of key)h=Math.imul(h^c.charCodeAt(0),16777619)>>>0;
 // Avalanche sequential rival IDs so neighbouring chart rows do not share layouts.
 h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);h=(h^(h>>>16))>>>0;
 const index=h%480,layout=index<96?index%12:index<160?12+(index-96)%8:20+(index-160)%40,colors=palettes[index<96?Math.floor(index/12):index<160?Math.floor((index-96)/8):Math.floor((index-160)/40)];
 const fontScale=[.55,.65,.75,.85,1][(h>>>8)%5],font=['sans','serif','mono'][ (h>>>12)%3],weight=['400','600','900'][(h>>>16)%3];
 return {index,layout,family:coverFamilies[layout],colors,fontScale,font,weight,italic:((h>>>20)%4)===0};
}
