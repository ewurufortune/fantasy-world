import {recordReview} from '../../strategy/project-requirements.js';
// Music-only catalog. Stored inside the campaign, independent of political tactics.
export function catalog(game) { return game.musicCatalog || []; }
function title(value) {
 const clean=String(value||'').trim();
 if(!clean || clean.length>80)throw Error('Use a title between 1 and 80 characters.');
 return clean;
}
/** @param {any} game @param {{kind:string,name:string,cover?:string|null,trackIds?:string[]}} options */
export function createRecord(game,{kind,name,cover=null,trackIds=[],coverKey=null}) {
 if(!['track','album'].includes(kind))throw Error('Choose a track or album.');
 const items=catalog(game),ids=[...new Set(trackIds)];
 if(kind==='album'&&(!ids.length||ids.some(id=>!items.some(r=>r.id===id&&r.kind==='track'))))throw Error('Choose at least one track for your album.');
 const record={id:`music-${Date.now()}-${Math.random().toString(36).slice(2,10)}`,...(coverKey?{coverKey}:{}),kind,name:title(name),cover,trackIds:kind==='album'?ids:[],createdDay:game.day,releasedDay:null,productionState:'draft'};
 game.musicCatalog=[...items,record];
 return record;
}
export function updateRecord(game,id,{name,cover,trackIds}) {
 const item=catalog(game).find(r=>r.id===id);
 if(!item)throw Error('This record could not be found.');
 if(item.releasedDay!==null)throw Error('Released records cannot be edited.');
 if(item.productionState==='producing')throw Error('Recall production before editing.');
 const clean=title(name),ids=[...new Set(trackIds||[])];
 if(item.kind==='album'&&(!ids.length||ids.some(id=>!catalog(game).some(r=>r.id===id&&r.kind==='track'))))throw Error('Choose at least one track for your album.');
 if(item.kind==='album'&&JSON.stringify(ids)!==JSON.stringify(item.trackIds))item.productionState='draft';
 Object.assign(item,{name:clean,cover,trackIds:item.kind==='album'?ids:[]});
}
export function releaseRecord(game,id) {
 const item=catalog(game).find(r=>r.id===id);
 if(!item)throw Error('This record could not be found.');
 if(item.releasedDay!==null)throw Error('This record is already released.');
 if(item.productionState!=='ready')throw Error('Finish production before releasing.');
 const tracks=item.kind==='album'?item.trackIds.map(id=>catalog(game).find(r=>r.id===id&&r.kind==='track')):[];
 if(item.kind==='album'&&(!tracks.length||tracks.some(t=>!t||(t.releasedDay===null&&t.productionState!=='ready'))))throw Error('The album needs a valid track list.');
 item.reviewScore=recordReview(game,item);
 item.releasedDay=game.day;
 for(const track of tracks)if(track.releasedDay===null){track.reviewScore=recordReview(game,track);track.releasedDay=game.day;}
 // A track released on an album keeps that first release date if used again.
}
