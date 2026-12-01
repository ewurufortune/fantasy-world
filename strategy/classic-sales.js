// Classic mode: the sales and charts engine's data contract.
//
// Everything a release earns is kept as separate kinds of consumption, the way the industry counts it:
// streams by platform (premium and free), radio audience by format, downloads, and physical copies.
// Each chart then mixes them its own way. The shapes here are documented in docs/classic-sales.md and typed in
// src/classic/sales-types.ts; visuals should read them through those, not through the older EP1 fields.
//
// This file holds the constants and pure helpers. The weekly simulation that fills these shapes lives in
// classic-market.js.

export const SALES_VERSION=1;

// ---- platforms (the phone apps: Spotify, A Music, YouTube; iTunes for downloads) ----
export const PLATFORMS=['spotify','aMusic','youtube'];
export const PLATFORM_NAMES={spotify:'Spotify',aMusic:'Music',youtube:'YouTube',itunes:'iTunes'};
/** Typical share of a song's on-demand streams by platform. A music video shifts plays toward YouTube. */
export const PLATFORM_SHARE={spotify:.55,aMusic:.25,youtube:.20};
/** Share of Spotify streams from paid accounts. A Music is all paid; YouTube plays count as free (ad-supported) video streams. */
export const SPOTIFY_PREMIUM_SHARE=.62;
/** What a stream pays the rights holders, in dollars, before the artist's royalty share. */
export const PAYOUT={spotifyPremium:.0045,spotifyFree:.0012,aMusic:.0068,youtube:.0008,download:.9,albumDownload:7,physical:9};

// ---- radio ----
export const RADIO_FORMATS=['pop','rhythmic','rnbHipHop','country','latin','adultContemporary','rock','alternative'];
export const RADIO_FORMAT_NAMES={pop:'Pop',rhythmic:'Rhythmic',rnbHipHop:'R&B/Hip-Hop',country:'Country',latin:'Latin',adultContemporary:'Adult Contemporary',rock:'Mainstream Rock',alternative:'Alternative'};
/** The most audience (weekly impressions) a song can reach on one format when every station is playing it heavily. */
export const RADIO_FORMAT_MAX={pop:110e6,rhythmic:45e6,rnbHipHop:60e6,country:70e6,latin:35e6,adultContemporary:55e6,rock:40e6,alternative:45e6};
/** Reporting stations per format, so "stations playing it" can be shown. */
export const RADIO_FORMAT_STATIONS={pop:160,rhythmic:65,rnbHipHop:80,country:150,latin:55,adultContemporary:90,rock:120,alternative:95};
/** Which formats a genre is worked to. The first is the main format. */
export const GENRE_FORMATS={Pop:['pop','adultContemporary','rhythmic'],Rap:['rnbHipHop','rhythmic'],'R&B':['rnbHipHop','rhythmic','adultContemporary'],Country:['country','adultContemporary'],Latin:['latin','rhythmic'],'K-Pop':['pop','rhythmic'],Rock:['rock','alternative'],Alternative:['alternative','rock','adultContemporary']};
/** Average listeners per spin, used to turn audience into a spins count. */
export const LISTENERS_PER_SPIN=22000;

// ---- charts ----
// Song chart (Hot 100 style): streams + radio audience + downloads, as points.
export const SONG_POINTS={premiumStream:1,freeStream:.5,radioImpression:.35,download:150};
/** A song's chart points for a week. */
export function songPoints({premium=0,free=0,radio=0,downloads=0}={}){
 return Math.round(premium*SONG_POINTS.premiumStream+free*SONG_POINTS.freeStream+radio*SONG_POINTS.radioImpression+downloads*SONG_POINTS.download);
}
// Album chart (Billboard 200 style): units. 1 pure sale = 1; 10 track downloads = 1; 1,000 paid or 2,500 free streams = 1.
export const ALBUM_UNITS={trackDownloads:10,premiumStreams:1000,freeStreams:2500};
export function albumUnits({pure=0,trackDownloads=0,premium=0,free=0}={}){
 const trackUnits=trackDownloads/ALBUM_UNITS.trackDownloads,streamUnits=premium/ALBUM_UNITS.premiumStreams+free/ALBUM_UNITS.freeStreams;
 return {units:Math.round(pure+trackUnits+streamUnits),pure:Math.round(pure),trackUnits:Math.round(trackUnits),streamUnits:Math.round(streamUnits)};
}
export const CHART_SIZE={hot100:100,bubbling:25,billboard200:200,videos:50};
/** The least a release needs in a week to chart at all, however thin the field is that week. A real Hot 100 #100 pulls
 *  several million streams plus radio; Bubbling Under (positions 101 to 125) sits just below; a Billboard 200 #200 sells
 *  a few thousand units. An unknown artist's few hundred streams never get near these. */
export const CHART_FLOOR={hot100:1500000,bubbling:900000,billboard200:2000};
/** Recurrent rules: a song leaves the Hot 100 after 20 weeks below #50, or 52 weeks below #25. */
export const RECURRENT={weeks:20,below:50,longWeeks:52,longBelow:25};

// ---- certifications (RIAA style) ----
// Songs: 1 unit = 1 download or 150 on-demand streams (audio and video). Albums: 1 unit = 1 sale, 10 track downloads or 1,500 streams.
export const CERT_UNITS={songStreams:150,albumStreams:1500,albumTrackDownloads:10};
export const CERT_LEVELS=[{level:'Gold',units:500000},{level:'Platinum',units:1000000},{level:'Diamond',units:10000000}];
/** The certification for a unit total: {level, times, units} or null below Gold. Platinum counts up in millions (2× Platinum). */
export function certificationFor(units){
 const u=Math.max(0,Math.floor(units||0));
 if(u>=10e6)return {level:'Diamond',times:Math.floor(u/10e6),units:u};
 if(u>=1e6)return {level:'Platinum',times:Math.floor(u/1e6),units:u};
 if(u>=5e5)return {level:'Gold',times:1,units:u};
 return null;
}
export const certificationName=c=>!c?'':c.level==='Platinum'&&c.times>1?`${c.times}× Platinum`:c.level==='Diamond'&&c.times>1?`${c.times}× Diamond`:c.level;
export const songCertUnits=({streams=0,downloads=0})=>Math.floor(streams/CERT_UNITS.songStreams+downloads);
export const albumCertUnits=({pure=0,trackDownloads=0,streams=0})=>Math.floor(pure+trackDownloads/CERT_UNITS.albumTrackDownloads+streams/CERT_UNITS.albumStreams);

// ---- tracking week: Friday to Thursday ----
export const DAYS=['Fri','Sat','Sun','Mon','Tue','Wed','Thu'];
const iso=d=>d.toISOString().slice(0,10);
/** The tracking week containing `date`: it starts on the Friday on or before it and ends the next Thursday. The chart is revealed the Tuesday after. */
export function trackingWeek(date){
 const d=new Date(date);d.setUTCHours(12,0,0,0);
 const back=(d.getUTCDay()-5+7)%7;const start=new Date(d);start.setUTCDate(d.getUTCDate()-back);
 const end=new Date(start);end.setUTCDate(start.getUTCDate()+6);
 const reveal=new Date(end);reveal.setUTCDate(end.getUTCDate()+5);
 return {start:iso(start),end:iso(end),chartDate:iso(reveal),days:DAYS.map((day,i)=>{const x=new Date(start);x.setUTCDate(start.getUTCDate()+i);return {day,date:iso(x)};})};
}
/** How a week's total spreads over Friday to Thursday. Release week is front-loaded on Friday. */
export const DAY_SHAPE={release:[.27,.17,.14,.11,.11,.10,.10],regular:[.15,.15,.14,.14,.14,.14,.14]};
export function splitDays(total,release=false){
 const shape=release?DAY_SHAPE.release:DAY_SHAPE.regular;let left=Math.round(total);
 return shape.map((f,i)=>{if(i===shape.length-1)return left;const v=Math.round(total*f);left-=v;return v;});
}

// ---- momentum: how hot the artist is right now, shown as a trend ----
export const MOMENTUM_RANGE={min:.25,max:3};
export const MOMENTUM_LABELS=[[2.2,'On fire','🔥🔥🔥'],[1.5,'Hot','🔥🔥'],[1.12,'Heating up','🔥'],[.9,'Steady','➖'],[.6,'Cooling','❄️'],[0,'Ice cold','🧊']];
export function momentumLabel(value){const [,label,icon]=MOMENTUM_LABELS.find(([min])=>value>=min);return {label,icon};}
/** up / down / flat from the last few weekly values. */
export function trendOf(history,key='value'){
 if(!history?.length||history.length<2)return 'flat';
 const a=history[history.length-1][key],b=history[Math.max(0,history.length-4)][key];
 const r=b?a/b:1;return r>1.05?'up':r<.95?'down':'flat';
}

// ---- where people listen ----
// Weights are each city's share of a typical pop artist's listeners. Genres tilt them (Latin to Mexico City and São Paulo, K-Pop to Seoul,
// Rock and Alternative to London, Berlin, Stockholm, Sydney and Toronto).
export const CITIES=[
 {city:'Poppywood',country:'US',weight:.06,home:true},{city:'Los Angeles',country:'US',weight:.07},{city:'New York',country:'US',weight:.07},
 {city:'Chicago',country:'US',weight:.04},{city:'Houston',country:'US',weight:.035},{city:'Atlanta',country:'US',weight:.035},
 {city:'Dallas',country:'US',weight:.03},{city:'Toronto',country:'CA',weight:.035},{city:'London',country:'GB',weight:.065},
 {city:'Paris',country:'FR',weight:.035},{city:'Berlin',country:'DE',weight:.03},{city:'Amsterdam',country:'NL',weight:.02},
 {city:'Stockholm',country:'SE',weight:.02},{city:'Madrid',country:'ES',weight:.025},{city:'Mexico City',country:'MX',weight:.055},
 {city:'São Paulo',country:'BR',weight:.055},{city:'Santiago',country:'CL',weight:.03},{city:'Lagos',country:'NG',weight:.025},
 {city:'Johannesburg',country:'ZA',weight:.015},{city:'Sydney',country:'AU',weight:.035},{city:'Manila',country:'PH',weight:.04},
 {city:'Jakarta',country:'ID',weight:.045},{city:'Seoul',country:'KR',weight:.025},{city:'Tokyo',country:'JP',weight:.03},
 {city:'Mumbai',country:'IN',weight:.03},
];
export const GENRE_CITY_TILT={Latin:{'Mexico City':3,'São Paulo':2,'Santiago':2.5,'Madrid':2,'Los Angeles':1.4,'Houston':1.4},'K-Pop':{'Seoul':5,'Tokyo':2,'Manila':2,'Jakarta':1.8},Country:{'Dallas':2.5,'Houston':2,'Atlanta':1.4,'Toronto':1.2,'Sydney':1.3,'São Paulo':.3,'Mexico City':.3,'Seoul':.3},Rap:{'Atlanta':2,'Houston':1.6,'Chicago':1.5,'Lagos':1.5,'London':1.2,'Toronto':1.3},'R&B':{'Atlanta':1.8,'Lagos':1.8,'London':1.3,'Houston':1.3},Rock:{'London':1.5,'Berlin':1.5,'Stockholm':1.4,'Sydney':1.3,'Toronto':1.2,'São Paulo':1.2,'Chicago':1.2,'Lagos':.3,'Jakarta':.5,'Manila':.6,'Seoul':.6},Alternative:{'London':1.6,'Berlin':1.3,'Amsterdam':1.4,'Stockholm':1.3,'Sydney':1.4,'Toronto':1.3,'Chicago':1.3,'New York':1.2,'Lagos':.3,'Mumbai':.5,'Jakarta':.5}};
/** Listeners split across the cities, biggest first. */
export function listenersByCity(monthly,genre='Pop',limit=CITIES.length){
 const tilt=GENRE_CITY_TILT[genre]||{},w=CITIES.map(c=>c.weight*(tilt[c.city]||1)),sum=w.reduce((a,b)=>a+b,0);
 return CITIES.map((c,i)=>({city:c.city,country:c.country,listeners:Math.round(monthly*w[i]/sum)})).sort((a,b)=>b.listeners-a.listeners).slice(0,limit);
}

// ---- empty shapes ----
export const emptyStreams=()=>({spotify:{premium:0,free:0},aMusic:0,youtube:0,premium:0,free:0,total:0});
export function emptyPackageSales(kind){
 const base={version:SALES_VERSION,kind,weeks:[],chart:{name:kind==='song'?'hot100':kind==='album'?'billboard200':kind==='video'?'videos':null,position:null,peak:null,weeksOn:0,weeksAtPeak:0,history:[],...(kind==='song'?{bubbling:null,bubblingPeak:null}:{})},certification:null,firstWeek:null};
 if(kind==='song')Object.assign(base,{totals:{streams:emptyStreams(),downloads:0,radioAudience:0,points:0,certUnits:0},buzz:{value:0,trend:'flat',trending:false,triggers:[]},radio:{formats:[],impactWeek:null,status:'not serviced',peakAudience:0,peakWeek:null,stations:0}});
 if(kind==='album')Object.assign(base,{totals:{units:0,pure:0,physical:0,digital:0,trackUnits:0,streamUnits:0,certUnits:0},variants:[]});
 if(kind==='video')Object.assign(base,{totals:{views:0},views24h:0,trendingPeak:null});
 if(kind==='tour')Object.assign(base,{shows:[],totals:{tickets:0,capacity:0,gross:0,shows:0,played:0,selloutPct:0,avgPrice:0,merch:0}});
 return base;
}
export function emptyPlayerSales(){
 return {version:SALES_VERSION,trackingWeek:null,fameFloor:0,audience:0,coreFans:0,
  momentum:{value:1,label:'Steady',icon:'➖',trend:'flat',history:[]},
  listeners:{monthly:0,byPlatform:{spotify:0,aMusic:0,youtube:0},byCity:[],history:[]},
  certifications:[],weekly:[],why:[]};
}
