// The offers where an artist wants you on their record (classic-features.js has how they work). No imports, so
// classic-star can read it while it loads.
// names: the offer's titles, D to S, with {artist} for who it is. fallback: what an older save's offer (made before
// it named anyone) calls the artist. artists: who can make the call, by roster name; null is anyone on the roster.
// direct: how often the artist calls you themselves instead of their manager.
export const FEATURE_OPPS={
 'collab-offer':{direct:1,artists:null,fallback:'An artist',
  names:['{artist} wants a feature','{artist} wants you on a single','{artist} wants you on a remix','{artist} wants you on the new album','{artist} wants you on the next single']},
 'trap-feature':{direct:.4,fallback:'a rising Atlanta rapper',
  artists:['Future','Young Thug','Lil Baby','21 Savage','Quavo','Offset','Playboi Carti','Latto','JID','Ken Carson','Destroy Lonely','Lil Nas X'],
  names:["A verse on {artist}'s Zone 6 mixtape","Feature on {artist}'s new single","A verse on {artist}'s next trap album","Your verse on {artist}'s biggest record yet","Co-headline an Atlanta takeover album with {artist}"]},
 'afrobeats-collab':{direct:.4,fallback:'a rising Afrobeats star',
  artists:['Burna Boy','Wizkid','Tems','Tiwa Savage'],
  names:["Feature on {artist}'s Lagos street-pop single","Feature on {artist}'s new single","A collab single with {artist}","A worldwide single with {artist}","Your voice on the lead single of {artist}'s next album"]},
 'kpop-collab':{direct:.4,fallback:'a K-pop star',
  artists:['Jung Kook','JENNIE','LISA','Jimin'],
  names:["Feature on a B-side from {artist}'s mini album","Feature on {artist}'s comeback single","A duet single with {artist}","A collab single with {artist}, filmed in Seoul","Your voice on {artist}'s biggest release of the year"]},
 'funk-collab':{direct:.4,fallback:'a funk carioca star',
  artists:['Karol G','Becky G','Shakira','Rosalía','Bad Bunny'],
  names:["Feature on {artist}'s baile funk remix","Feature on {artist}'s funk carioca single","A collab single with {artist}, recorded in Rio","A worldwide single with {artist}","Your voice on the lead single of {artist}'s next album"]},
};
export const isFeatureOpp=id=>!!FEATURE_OPPS[id];

/** Puts the {artist} titles on the opportunities themselves, so every screen that reads a title gets them. */
export function applyFeatureNames(opps){
 for(const o of opps){const f=FEATURE_OPPS[o.id];if(!f)continue;o.tiers.forEach((t,i)=>{if(f.names[i])t.name=f.names[i];});o.feature=true;}
 return opps;
}

